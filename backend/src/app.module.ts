import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { AppController } from "./app.controller.js";
import { AppService } from "./app.service.js";
import { PrismaModule } from "./prisma/prisma.module.js";
import { CatalogueModule } from "./catalogue/catalogue.module.js";
import { AuthModule } from "./auth/auth.module.js";
import { VisitorModule } from "./visitor/visitor.module.js";
import { ConversationsModule } from "./conversations/conversations.module.js";
import { DocumentsModule } from "./documents/documents.module.js";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    CatalogueModule,
    AuthModule,
    VisitorModule,
    ConversationsModule,
    DocumentsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
