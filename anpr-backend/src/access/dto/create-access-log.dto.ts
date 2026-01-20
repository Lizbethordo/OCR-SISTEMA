import { IsString, IsOptional, IsNumber } from 'class-validator';

export class CreateAccessLogDto {
  @IsString()
  plate_detected: string;

  @IsOptional()
  @IsNumber()
  confidence?: number;

  // 'entrada' | 'salida'
  @IsString()
  event_type: 'entrada' | 'salida';

  @IsOptional()
  camera_id?: number;
}
