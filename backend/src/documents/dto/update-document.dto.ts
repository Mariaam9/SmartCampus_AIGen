
import { Type } from "class-transformer";
import {
  IsInt,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateIf,
} from "class-validator";
import { PublicationStatus } from "../../generated/prisma/client.js";

export class UpdateDocumentDto {
  @ValidateIf((_document, value) => value !== undefined)
  @IsEnum(PublicationStatus)
  statutPublication?: PublicationStatus;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  nom?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  type?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  etablissementId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  formationId?: number | null;
}
