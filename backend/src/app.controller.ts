import { Controller, Get, UseGuards } from "@nestjs/common";
import { AppService } from "./app.service.js";
import { JwtAuthGuard } from "./auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "./auth/guards/roles.guard.js";
import { Roles } from "./auth/decorators/roles.decorator.js";

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get("test/database")
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles("ADMIN")
  async testDatabase() {
    return this.appService.getData();
  }
}
