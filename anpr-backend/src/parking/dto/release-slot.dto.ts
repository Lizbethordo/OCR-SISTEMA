import { IsString, IsNotEmpty } from 'class-validator';

export class ReleaseSlotDto {
  @IsString()
  @IsNotEmpty()
  plate: string;
}
