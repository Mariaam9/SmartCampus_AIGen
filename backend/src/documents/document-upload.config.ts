
import { BadRequestException } from "@nestjs/common";
import { diskStorage } from "multer";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";

import { normalizeUploadName } from './upload-name.js';

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export const documentUploadOptions = {
  storage: diskStorage({
    destination: join(process.cwd(), "uploads", "documents"),

    filename: (_request, file, callback) => {
      const extension = extname(file.originalname).toLowerCase();
      callback(null, `${randomUUID()}${extension}`);
    },
  }),

  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB
    files: 1,
  },

  fileFilter: (
    _request: any,
    file: { originalname: string; mimetype: string },
    callback: (
      error: BadRequestException | null,
      acceptFile: boolean,
    ) => void,
  ) => {
    file.originalname = normalizeUploadName(file.originalname);
    const extension = extname(file.originalname).toLowerCase();

    const isPdf =
      extension === ".pdf" &&
      file.mimetype === "application/pdf";

    const isDocx =
      extension === ".docx" &&
      file.mimetype === DOCX_MIME;

    const isTxt =
      extension === ".txt" &&
      file.mimetype === "text/plain";

    const isMd =
      extension === ".md" &&
      (
        file.mimetype === "text/markdown" ||
        file.mimetype === "text/plain" ||
        file.mimetype === "application/octet-stream"
      );

    if (!isPdf && !isDocx && !isTxt && !isMd) {
      return callback(
        new BadRequestException(
          "Only PDF, DOCX, TXT and MD files are allowed.",
        ),
        false,
      );
    }

    callback(null, true);
  },

};

export const bulkDocumentUploadOptions = {
  ...documentUploadOptions,
  limits: {
    ...documentUploadOptions.limits,
    files: 50,
  },
};
