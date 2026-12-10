
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from "@nestjs/common";

import { readFile, unlink } from "node:fs/promises";
import { basename, extname } from "node:path";

import { PrismaService } from "../prisma/prisma.service.js";
import { DocumentStatus } from "../generated/prisma/client.js";
import { AiService } from "../ai/ai.service.js";

import { CreateDocumentDto } from "./dto/create-document.dto.js";
import { UpdateDocumentDto } from "./dto/update-document.dto.js";
import { DataCreateDocumentsDto } from "./dto/data-create-documents.dto.js";

@Injectable()
export class DocumentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService,
  ) {}

  // ==========================================
  // GET ALL DOCUMENTS
  // ==========================================

  async findAll() {
    return this.prisma.document.findMany({
      where: {
        statut: {
          not: "SUPPRIME",
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      include: {
        etablissement: {
          select: {
            id: true,
            code: true,
            nom: true,
          },
        },
        formation: {
          select: {
            id: true,
            nom: true,
            niveau: true,
            statut: true,
          },
        },
        versions: {
          orderBy: {
            version: "desc",
          },
          take: 1,
          select: {
            id: true,
            version: true,
            nomFichier: true,
            createdAt: true,
          },
        },
      },
    });
  }

  // ==========================================
  // GET ONE DOCUMENT
  // ==========================================

  async findOne(id: number) {
    const document = await this.prisma.document.findFirst({
      where: {
        id,
        statut: {
          not: "SUPPRIME",
        },
      },
      include: {
        etablissement: {
          select: {
            id: true,
            code: true,
            nom: true,
          },
        },
        formation: {
          select: {
            id: true,
            nom: true,
            niveau: true,
            statut: true,
          },
        },
        uploader: {
          select: {
            id: true,
            nom: true,
            prenom: true,
            email: true,
          },
        },
        versions: {
          orderBy: {
            version: "desc",
          },
          select: {
            id: true,
            version: true,
            nomFichier: true,
            hash: true,
            createdAt: true,
          },
        },
      },
    });

    if (!document) {
      throw new NotFoundException(
        `Document with ID ${id} not found`,
      );
    }

    return document;
  }

  // ==========================================
  // UPDATE DOCUMENT
  // ==========================================

  async update(id: number, dto: UpdateDocumentDto) {
    const document = await this.prisma.document.findFirst({
      where: {
        id,
        statut: {
          not: "SUPPRIME",
        },
      },
      select: {
        id: true,
        etablissementId: true,
        formationId: true,
        statut: true,
        versions: {
          orderBy: { version: "desc" },
          take: 1,
          select: {
            version: true,
            traitements: {
              orderBy: [{ createdAt: "desc" }, { id: "desc" }],
              take: 1,
              select: { statut: true, typeOperation: true },
            },
          },
        },
      },
    });

    if (!document) {
      throw new NotFoundException(
        `Document with ID ${id} not found`,
      );
    }

    const targetEtablissementId =
      dto.etablissementId ?? document.etablissementId;

    const targetFormationId =
      dto.formationId !== undefined
        ? dto.formationId
        : document.formationId;

    if (dto.etablissementId !== undefined) {
      const etablissement =
        await this.prisma.etablissement.findUnique({
          where: { id: targetEtablissementId! },
          select: { id: true },
        });

      if (!etablissement) {
        throw new NotFoundException(
          `Etablissement ${targetEtablissementId} not found.`,
        );
      }
    }

    if (targetFormationId !== null) {
      const formation = await this.prisma.formation.findUnique({
        where: { id: targetFormationId },
        select: {
          id: true,
          etablissementId: true,
        },
      });

      if (!formation) {
        throw new NotFoundException(
          `Formation ${targetFormationId} not found.`,
        );
      }

      if (
        targetEtablissementId === null ||
        formation.etablissementId !== targetEtablissementId
      ) {
        throw new BadRequestException(
          "The selected formation does not belong to the selected institution.",
        );
      }
    }

    const latest = document.versions[0];
    const processing = latest?.traitements[0];
    const publishing = dto.statutPublication === "PUBLIE";
    if (publishing && (
      document.statut !== "ACTIF" ||
      processing?.statut !== "TERMINE" ||
      processing.typeOperation === "SUPPRESSION"
    )) {
      throw new BadRequestException(
        "Seule la dernière version indexée d’un document actif peut être publiée.",
      );
    }

    return this.prisma.document.update({
      where: {
        id,
        statut: publishing ? "ACTIF" : { not: "SUPPRIME" },
        ...(publishing && {
          versions: { none: { version: { gt: latest.version } } },
        }),
      },
      data: {
        ...dto,
        etablissementId: targetEtablissementId,
        formationId: targetFormationId,
      },
      include: {
        etablissement: {
          select: {
            id: true,
            code: true,
            nom: true,
          },
        },
        formation: {
          select: {
            id: true,
            nom: true,
            niveau: true,
            statut: true,
          },
        },
      },
    });
  }

  // ==========================================
  // CREATE DOCUMENT
  // ==========================================

  async create(
    dto: CreateDocumentDto,
    file: Express.Multer.File,
    userId: number,
  ) {
    if (!file) {
      throw new BadRequestException(
        "A document file is required.",
      );
    }

    // Validate establishment only when provided
    if (dto.etablissementId !== undefined) {
      const etablissement =
        await this.prisma.etablissement.findUnique({
          where: {
            id: dto.etablissementId,
          },
          select: {
            id: true,
          },
        });

      if (!etablissement) {
        await unlink(file.path).catch(() => undefined);

        throw new NotFoundException(
          `Etablissement ${dto.etablissementId} not found.`,
        );
      }
    }

    // Validate the selected formation
    if (dto.formationId !== undefined) {
      const formation = await this.prisma.formation.findUnique({
        where: {
          id: dto.formationId,
        },
        select: {
          id: true,
          etablissementId: true,
        },
      });

      if (!formation) {
        await unlink(file.path).catch(() => undefined);

        throw new NotFoundException(
          `Formation ${dto.formationId} not found.`,
        );
      }

      // A formation must belong to the selected establishment
      if (
        dto.etablissementId === undefined ||
        formation.etablissementId !== dto.etablissementId
      ) {
        await unlink(file.path).catch(() => undefined);

        throw new BadRequestException(
          "The selected formation does not belong to the selected institution.",
        );
      }
    }

    try {
      const document = await this.prisma.document.create({
        data: {
          nom: dto.nom,
          type: dto.type,
          description: dto.description,
          ...(dto.etablissementId !== undefined
            ? { etablissementId: dto.etablissementId }
            : {}),
          formationId: dto.formationId,
          uploadedBy: userId,

          versions: {
            create: {
              version: 1,
              nomFichier: file.originalname,
              cheminFichier: `uploads/documents/${file.filename}`,
              taille: BigInt(file.size),
            },
          },
        },
        include: {
          etablissement: {
            select: {
              id: true,
              code: true,
              nom: true,
            },
          },
          formation: {
            select: {
              id: true,
              nom: true,
              niveau: true,
              statut: true,
            },
          },
          versions: true,
        },
      });

      return {
        ...document,
        versions: document.versions.map((version) => ({
          ...version,
          taille: version.taille?.toString() ?? null,
        })),
      };
        } catch (error: unknown) {
      console.error("DOCUMENT CREATION DATABASE ERROR:", error);

      await unlink(file.path).catch(() => undefined);

      throw new InternalServerErrorException(
        "Unable to save the document. The uploaded file was removed.",
      );
    }
  }

  // ==========================================
  // BULK UPLOAD DOCUMENTS
  // ==========================================

  async uploadFiles(
    dto: DataCreateDocumentsDto,
    files: Express.Multer.File[],
    userId: number,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException(
        "At least one document file is required.",
      );
    }

    if (files.length > 50) {
      throw new BadRequestException(
        "A maximum of 50 files is allowed.",
      );
    }

    const results: Array<Record<string, unknown>> = [];

    for (const file of files) {
      let documentId: number | undefined;
      let versionId: number | undefined;

      try {
        const documentName = basename(
          file.originalname,
          extname(file.originalname),
        );

        // Create an independent document and version
        const createdDocument = await this.create(
          {
            nom: documentName,
            type: dto.type,
            description: dto.description,
            etablissementId: dto.etablissementId,
            formationId: dto.formationId,
          },
          file,
          userId,
        );

        documentId = createdDocument.id;
        versionId = createdDocument.versions[0]?.id;

        if (!versionId) {
          throw new Error(
            "The document version was not created.",
          );
        }

        // Read uploaded file
        const fileBuffer = await readFile(file.path);

        // Process through existing FastAPI pipeline
        const processing = await this.aiService.processDocument(
          documentId,
          versionId,
          file.originalname,
          fileBuffer,
          file.mimetype,
        );

        // Return the same complete structure as GET /documents/:id
        const document = await this.findOne(documentId);

        results.push({
          status: "SUCCESS",
          document,
          processing,
        });

      } catch (error: unknown) {
        let document: unknown = null;

        if (documentId !== undefined) {
          try {
            document = await this.findOne(documentId);
          } catch {
            document = null;
          }
        }

        results.push({
          status: "FAILED",
          filename: file.originalname,
          document,
          documentId: documentId ?? null,
          versionId: versionId ?? null,
          error:
            error instanceof Error
              ? error.message
              : "Unknown document processing error.",
        });
      }
    }

    const succeeded = results.filter(
      (result) => result.status === "SUCCESS",
    ).length;

    return {
      totalFiles: files.length,
      succeeded,
      failed: files.length - succeeded,
      results,
    };
  }

  // ==========================================
  // CREATE NEW DOCUMENT VERSION
  // ==========================================

  async createVersion(
    documentId: number,
    file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException(
        "A document file is required.",
      );
    }

    const document = await this.prisma.document.findUnique({
      where: {
        id: documentId,
      },
      select: {
        id: true,
        statut: true,
      },
    });

    if (!document) {
      await unlink(file.path).catch(() => undefined);

      throw new NotFoundException(
        `Document with ID ${documentId} not found.`,
      );
    }

    if (document.statut !== "ACTIF") {
      await unlink(file.path).catch(() => undefined);

      throw new BadRequestException(
        "A new version cannot be published for an inactive document.",
      );
    }

    try {
      const latestVersion =
        await this.prisma.documentVersion.aggregate({
          where: {
            documentId,
          },
          _max: {
            version: true,
          },
        });

      const nextVersion =
        (latestVersion._max.version ?? 0) + 1;

      const { versions: [version] } = await this.prisma.document.update({
        where: { id: documentId, statut: "ACTIF" },
        data: {
          statutPublication: "BROUILLON",
          versions: {
            create: {
              version: nextVersion,
              nomFichier: file.originalname,
              cheminFichier: `uploads/documents/${file.filename}`,
              taille: BigInt(file.size),
            },
          },
        },
        select: {
          versions: { where: { version: nextVersion } },
        },
      });

      return {
        ...version,
        taille: version.taille?.toString() ?? null,
      };
    } catch {
      await unlink(file.path).catch(() => undefined);

      throw new InternalServerErrorException(
        "Unable to publish the new document version. The uploaded file was removed.",
      );
    }
  }

  // ==========================================
  // GET DOCUMENT VERSIONS
  // ==========================================

  async findVersions(documentId: number) {
    const document = await this.prisma.document.findUnique({
      where: {
        id: documentId,
      },
      select: {
        id: true,
      },
    });

    if (!document) {
      throw new NotFoundException(
        `Document with ID ${documentId} not found.`,
      );
    }

    const versions =
      await this.prisma.documentVersion.findMany({
        where: {
          documentId,
        },
        orderBy: {
          version: "desc",
        },
        select: {
          id: true,
          version: true,
          nomFichier: true,
          cheminFichier: true,
          taille: true,
          hash: true,
          createdAt: true,
        },
      });

    return versions.map((version) => ({
      ...version,
      taille: version.taille?.toString() ?? null,
    }));
  }

  // ==========================================
  // SOFT DELETE DOCUMENT
  // ==========================================

  async remove(id: number) {
    const document = await this.prisma.document.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        statut: true,
      },
    });

    if (!document) {
      throw new NotFoundException(
        `Document with ID ${id} not found.`,
      );
    }

    if (document.statut === DocumentStatus.SUPPRIME) {
      throw new BadRequestException(
        "This document has already been deleted.",
      );
    }

    return this.prisma.document.update({
      where: {
        id,
      },
      data: {
        statut: DocumentStatus.SUPPRIME,
      },
      select: {
        id: true,
        nom: true,
        statut: true,
        updatedAt: true,
      },
    });
  }
}
