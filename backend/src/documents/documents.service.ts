import { Injectable, NotFoundException, ForbiddenException, BadRequestException, ConflictException } from '@nestjs/common';
import { unlink } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import { CreateDocumentDto } from './dto/create-document.dto.js';
import { UpdateDocumentDto } from './dto/update-document.dto.js';
import { DataCreateDocumentsDto } from './dto/data-create-documents.dto.js';

// Scope is derived from the authenticated profile, never from a client-supplied ID.
// Historical general documents (null establishment) are manageable only by their uploader.
const detail = {
  etablissement: { select: { id: true, code: true, nom: true } },
  formation: { select: { id: true, nom: true, niveau: true, statut: true } },
  uploader: { select: { id: true, nom: true, prenom: true, email: true } },
  versions: { orderBy: { version: 'desc' as const }, include: {
    traitements: { orderBy: [{ createdAt: 'desc' as const }, { id: 'desc' as const }], take: 1 },
  } },
} satisfies Prisma.DocumentInclude;
const CATALOGUE_SYSTEM_TYPE = 'SMARTCAMPUS_CATALOGUE_AUTO_V1';
const job = (operation: 'AJOUT' | 'MODIFICATION' | 'SUPPRESSION') => ({ typeOperation: operation, statut: 'EN_ATTENTE' as const });

@Injectable()
export class DocumentsService {
  constructor(private readonly prisma: PrismaService) {}

  private async school(userId: number) {
    const profile = await this.prisma.responsable.findUnique({ where: { userId }, select: { etablissementId: true } });
    if (!profile) throw new ForbiddenException('Profil responsable absent.');
    return profile.etablissementId;
  }
  private scope(school: number, userId: number): Prisma.DocumentWhereInput {
    return { type: { not: CATALOGUE_SYSTEM_TYPE }, OR: [{ etablissementId: school }, { etablissementId: null, uploadedBy: userId }] };
  }
  private async formation(db: Prisma.TransactionClient, school: number, id?: number | null) {
    if (id == null) return;
    if (!await db.formation.findFirst({ where: { id, etablissementId: school }, select: { id: true } }))
      throw new BadRequestException('La formation doit appartenir à votre établissement.');
  }
  private publicData<T extends { versions: Array<{ taille: bigint | null; cheminFichier: string }> }>(doc: T) {
    return { ...doc, versions: doc.versions.map(({ taille, cheminFichier: _private, ...v }) => ({ ...v, taille: taille?.toString() ?? null })) };
  }
  // Serialise mutations on the same document. Scope is checked again inside the transaction.
  private async locked(tx: Prisma.TransactionClient, id: number, school: number, userId: number, includeDeleted = false) {
    await tx.$queryRaw`SELECT id FROM documents WHERE id = ${id} FOR UPDATE`;
    const doc = await tx.document.findFirst({ where: { id, ...this.scope(school, userId), ...(includeDeleted ? {} : { statut: { not: 'SUPPRIME' as const } }) }, include: detail });
    if (!doc) throw new NotFoundException('Document introuvable.');
    return doc;
  }
  async findAll(userId: number) {
    const school = await this.school(userId);
    const docs = await this.prisma.document.findMany({ where: { ...this.scope(school, userId), statut: { not: 'SUPPRIME' } }, include: detail, orderBy: { createdAt: 'desc' } });
    return docs.map(d => this.publicData(d));
  }
  async findOne(id: number, userId: number) {
    const school = await this.school(userId);
    const doc = await this.prisma.document.findFirst({ where: { id, ...this.scope(school, userId), statut: { not: 'SUPPRIME' } }, include: detail });
    if (!doc) throw new NotFoundException('Document introuvable.');
    return this.publicData(doc);
  }
  async findVersions(id: number, userId: number) { return (await this.findOne(id, userId)).versions; }

  async create(dto: CreateDocumentDto, file: Express.Multer.File, userId: number) {
    if (!file) throw new BadRequestException('Fichier obligatoire.');
    try {
      if (dto.type === CATALOGUE_SYSTEM_TYPE) throw new BadRequestException('Type documentaire réservé au système.');
      const school = await this.school(userId);
      if (dto.etablissementId != null && dto.etablissementId !== school) throw new ForbiddenException('Établissement non autorisé.');
      const doc = await this.prisma.$transaction(async tx => {
        await this.formation(tx, school, dto.formationId);
        return tx.document.create({ data: {
          nom: dto.nom, type: dto.type, description: dto.description, etablissementId: school,
          formationId: dto.formationId, uploadedBy: userId,
          versions: { create: { version: 1, nomFichier: file.originalname, cheminFichier: `uploads/documents/${file.filename}`, taille: BigInt(file.size), traitements: { create: job('AJOUT') } } },
        }, include: detail });
      });
      return this.publicData(doc);
    } catch (error) { await unlink(file.path).catch(() => undefined); throw error; }
  }
  async uploadFiles(dto: DataCreateDocumentsDto, files: Express.Multer.File[], userId: number) {
    if (!files?.length) throw new BadRequestException('Fichier obligatoire.');
    try {
      const school = await this.school(userId);
      if (dto.etablissementId != null && dto.etablissementId !== school) throw new ForbiddenException('Établissement non autorisé.');
      await this.formation(this.prisma, school, dto.formationId);
    } catch (error) {
      await Promise.all(files.map(file => unlink(file.path).catch(() => undefined)));
      throw error;
    }
    const results: Array<Record<string, unknown>> = [];
    for (const file of files) {
      try {
        const doc = await this.create({ ...dto, nom: basename(file.originalname, extname(file.originalname)) }, file, userId);
        results.push({ status: 'QUEUED', document: doc, processing: { status: 'EN_ATTENTE' } });
      } catch (error) {
        results.push({ status: 'FAILED', filename: file.originalname, error: error instanceof Error ? error.message : 'Import impossible.' });
      }
    }
    const queued = results.filter(r => r.status === 'QUEUED').length;
    // succeeded means files accepted, NOT completed indexing; queued is explicit.
    return { totalFiles: files.length, queued, succeeded: queued, failed: files.length - queued, results };
  }
  async update(id: number, dto: UpdateDocumentDto, userId: number) {
    if (dto.type === CATALOGUE_SYSTEM_TYPE) throw new BadRequestException('Type documentaire réservé au système.');
    const school = await this.school(userId);
    if (dto.etablissementId != null && dto.etablissementId !== school) throw new ForbiddenException('Établissement non autorisé.');
    return this.prisma.$transaction(async tx => {
      const doc = await this.locked(tx, id, school, userId);
      await this.formation(tx, school, dto.formationId === undefined ? doc.formationId : dto.formationId);
      const latest = doc.versions[0];
      const processing = latest?.traitements[0];
      const metadataChanged = (['nom', 'type', 'description', 'formationId'] as const).some(k => dto[k] !== undefined && dto[k] !== doc[k]) || doc.etablissementId === null;
      if (metadataChanged && dto.statutPublication === 'PUBLIE') throw new BadRequestException('Modifier les métadonnées puis publier après indexation.');
      const publishing = dto.statutPublication === 'PUBLIE';
      if (publishing && (doc.statut !== 'ACTIF' || processing?.statut !== 'TERMINE' || processing.typeOperation === 'SUPPRESSION'))
        throw new BadRequestException('Seule la dernière version indexée peut être publiée.');
      if (publishing) {
        const [counts] = await tx.$queryRaw<Array<{ total: bigint; valid: bigint }>>`
          SELECT count(*) AS total, count(*) FILTER (WHERE embedding IS NOT NULL AND vector_dims(embedding)=384 AND vector_norm(embedding)>0) AS valid
          FROM document_chunks WHERE "documentVersionId"=${latest.id}`;
        if (!counts || counts.total === 0n || counts.valid !== counts.total)
          throw new BadRequestException('Tous les fragments doivent être vectorisés avant publication.');
      }
      const updated = await tx.document.update({ where: { id }, data: {
        ...dto, etablissementId: doc.etablissementId ?? school,
        ...(metadataChanged ? { statutPublication: 'BROUILLON' as const } : {}),
      }, include: detail });
      if (metadataChanged && latest) {
        await tx.traitementDocument.create({ data: { documentVersionId: latest.id, ...job('MODIFICATION') } });
        return this.publicData(await tx.document.findUniqueOrThrow({ where: { id }, include: detail }));
      }
      return this.publicData(updated);
    });
  }
  async createVersion(id: number, file: Express.Multer.File, userId: number) {
    if (!file) throw new BadRequestException('Fichier obligatoire.');
    try {
      const school = await this.school(userId);
      return await this.prisma.$transaction(async tx => {
        const doc = await this.locked(tx, id, school, userId);
        if (doc.statut !== 'ACTIF') throw new BadRequestException('Document inactif.');
        const updated = await tx.document.update({ where: { id }, data: {
          statutPublication: 'BROUILLON',
          versions: { create: { version: (doc.versions[0]?.version ?? 0) + 1, nomFichier: file.originalname, cheminFichier: `uploads/documents/${file.filename}`, taille: BigInt(file.size), traitements: { create: job('MODIFICATION') } } },
        }, include: detail });
        return this.publicData(updated).versions[0];
      });
    } catch (error) { await unlink(file.path).catch(() => undefined); throw error; }
  }
  async retry(id: number, userId: number) {
    const school = await this.school(userId);
    return this.prisma.$transaction(async tx => {
      const doc = await this.locked(tx, id, school, userId, true);
      const latest = doc.versions[0];
      const previous = latest?.traitements[0];
      if (!latest || previous?.statut !== 'ECHEC') throw new ConflictException('Seul un traitement échoué peut être relancé.');
      if (doc.statut !== 'SUPPRIME') await tx.document.update({ where: { id }, data: { statutPublication: 'BROUILLON' } });
      return tx.traitementDocument.create({ data: { documentVersionId: latest.id, ...job(doc.statut === 'SUPPRIME' ? 'SUPPRESSION' : latest.version === 1 ? 'AJOUT' : 'MODIFICATION') } });
    });
  }
  async remove(id: number, userId: number) {
    const school = await this.school(userId);
    return this.prisma.$transaction(async tx => {
      const doc = await this.locked(tx, id, school, userId);
      const latest = doc.versions[0];
      const updated = await tx.document.update({ where: { id }, data: { statut: 'SUPPRIME', statutPublication: 'ARCHIVE' }, select: { id: true, nom: true, statut: true, updatedAt: true } });
      // Deletion is effective in both relational state and vector storage
      // in this transaction; keep version and job metadata for audit.
      await tx.$executeRaw`DELETE FROM document_chunks WHERE "documentVersionId" IN
        (SELECT id FROM document_versions WHERE "documentId"=${id})`;
      if (latest) await tx.traitementDocument.create({ data: { documentVersionId: latest.id, ...job('SUPPRESSION') } });
      return updated;
    });
  }
}
