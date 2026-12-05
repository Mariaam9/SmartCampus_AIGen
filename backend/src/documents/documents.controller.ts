
import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
  Delete,
} from "@nestjs/common";

import { DocumentsService } from "./documents.service.js";
import { UpdateDocumentDto } from "./dto/update-document.dto.js";
import {
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";

import { FileInterceptor } from "@nestjs/platform-express";
import { documentUploadOptions } from "./document-upload.config.js";
import { CreateDocumentDto } from "./dto/create-document.dto.js";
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
  findAll() {
    return this.documentsService.findAll();
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.documentsService.findOne(id);
  }

  @Patch(":id")
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDocumentDto,
  ) {
    return this.documentsService.update(id, dto);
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
@Post(":id/versions")
@UseInterceptors(FileInterceptor("file", documentUploadOptions))
createVersion(
  @Param("id", ParseIntPipe) id: number,
  @UploadedFile() file: Express.Multer.File,
) {
  return this.documentsService.createVersion(id, file);
}

@Get(":id/versions")
findVersions(@Param("id", ParseIntPipe) id: number) {
  return this.documentsService.findVersions(id);
}
@Delete(":id")
remove(@Param("id", ParseIntPipe) id: number) {
  return this.documentsService.remove(id);
}
}
