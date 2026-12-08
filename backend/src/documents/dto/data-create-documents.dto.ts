import { Type } from "class-transformer";
import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";

export class DataCreateDocumentsDto {
  @IsString()
  @MaxLength(100)
  type!: string;

@IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  etablissementId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  formationId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  description?: string;
}