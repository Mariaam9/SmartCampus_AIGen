
import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
  Delete,
  Post,
  UploadedFile,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";

import { FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";

import { DocumentsService } from "./documents.service.js";
import { UpdateDocumentDto } from "./dto/update-document.dto.js";
import { CreateDocumentDto } from "./dto/create-document.dto.js";
import { DataCreateDocumentsDto } from "./dto/data-create-documents.dto.js";

import {
  documentUploadOptions,
  bulkDocumentUploadOptions,
} from "./document-upload.config.js";

import { CurrentUser } from "../auth/decorators/current-user.decorator.js";
import * as authUserInterface from "../auth/auth-user.interface.js";

import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";

@Controller("documents")
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("RESPONSABLE")
export class DocumentsController {
  constructor(
    private readonly documentsService: DocumentsService,
  ) {}

  @Get()
  findAll(@CurrentUser() user: authUserInterface.AuthenticatedUser) {
    return this.documentsService.findAll(user.id);
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number, @CurrentUser() user: authUserInterface.AuthenticatedUser) {
    return this.documentsService.findOne(id, user.id);
  }

  @Patch(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDocumentDto,
    @CurrentUser() user: authUserInterface.AuthenticatedUser,
  ) {
    return this.documentsService.update(id, dto, user.id);
  }

  @Post()
  @UseInterceptors(
    FileInterceptor("file", documentUploadOptions),
  )
  create(
    @Body() dto: CreateDocumentDto,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: authUserInterface.AuthenticatedUser,
  ) {
    return this.documentsService.create(dto, file, user.id);
  }

  // ==========================================
  // BULK UPLOAD DOCUMENTS
  // ==========================================

  @Post("upload_files")
  @UseInterceptors(
    FilesInterceptor("files", 50, bulkDocumentUploadOptions),
  )
  uploadFiles(
    @Body() dto: DataCreateDocumentsDto,
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser() user: authUserInterface.AuthenticatedUser,
  ) {
    return this.documentsService.uploadFiles(
      dto,
      files,
      user.id,
    );
  }

  @Post(":id/versions")
  @UseInterceptors(
    FileInterceptor("file", documentUploadOptions),
  )
  createVersion(
    @Param("id", ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: authUserInterface.AuthenticatedUser,
  ) {
    return this.documentsService.createVersion(id, file, user.id);
  }

  @Get(":id/versions")
  findVersions(@Param("id", ParseIntPipe) id: number, @CurrentUser() user: authUserInterface.AuthenticatedUser) {
    return this.documentsService.findVersions(id, user.id);
  }

  @Post(":id/retry")
  retry(@Param("id", ParseIntPipe) id: number, @CurrentUser() user: authUserInterface.AuthenticatedUser) {
    return this.documentsService.retry(id, user.id);
  }

  @Delete(":id")
  remove(@Param("id", ParseIntPipe) id: number, @CurrentUser() user: authUserInterface.AuthenticatedUser) {
    return this.documentsService.remove(id, user.id);
  }
}
