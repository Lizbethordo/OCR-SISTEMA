import { IsString, IsNotEmpty } from 'class-validator';

export class AssignSlotDto {
  @IsString()
  @IsNotEmpty()
  plate: string;
}
