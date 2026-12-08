
import { Module } from "@nestjs/common";

import { PrismaModule } from "../prisma/prisma.module.js";
import { AuthModule } from "../auth/auth.module.js";

import { DocumentsController } from "./documents.controller.js";
import { DocumentsService } from "./documents.service.js";
import { AiModule } from "../ai/ai.module.js";
@Module({
  imports: [
    PrismaModule,
    AuthModule,
    AiModule,
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService],
})
export class DocumentsModule {}
