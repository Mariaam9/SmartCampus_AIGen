
import { BadRequestException } from "@nestjs/common";
import { diskStorage } from "multer";
import { extname, join } from "node:path";
import { randomUUID } from "node:crypto";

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

  fileFilter: (_request: any, file: { originalname: string; mimetype: string; }, callback: (arg0: BadRequestException | null, arg1: boolean) => void) => {
    const extension = extname(file.originalname).toLowerCase();

    const isPdf =
      extension === ".pdf" &&
      file.mimetype === "application/pdf";

    const isDocx =
      extension === ".docx" &&
      file.mimetype === DOCX_MIME;

    if (!isPdf && !isDocx) {
      return callback(
        new BadRequestException(
          "Only PDF and DOCX files are allowed.",
        ),
        false,
      );
    }

    callback(null, true);
  },
};
