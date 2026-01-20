import {
  IsNotEmpty,
  IsString,
  Length,
  IsEnum,
  IsOptional,
} from 'class-validator';

export enum PersonTypeEnum {
  DOCENTE = 'DOCENTE',
  ADMINISTRATIVO = 'ADMINISTRATIVO',
  VISITA = 'VISITA',
}

export class CreatePersonDto {
  @IsString()
  @IsNotEmpty()
  full_name: string;

  @IsString()
  @Length(10, 20)
  ci: string;

  // 🟦 Tipo de persona
  @IsEnum(PersonTypeEnum)
  type: PersonTypeEnum;

  // 🟦 Carrera (solo docentes)
  @IsOptional()
  @IsString()
  career?: string;
}
