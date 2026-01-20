import { IsString, IsNumber } from 'class-validator';

export class CreateVehicleDto {
  @IsString()
  plate: string;

  @IsString()
  owner_name: string;

  @IsString()
  plate_image?: string;

  @IsNumber()
  person_id: number; // 👈 OBLIGATORIO
}
