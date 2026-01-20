import { IsString, IsNumber, IsOptional } from 'class-validator';
import { Type } from 'class-transformer';

export class OcrPlateDto {
  @IsString()
  plate: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  confidence?: number;
}
