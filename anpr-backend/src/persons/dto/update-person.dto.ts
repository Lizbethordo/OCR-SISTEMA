import {
  IsOptional,
  IsString,
  IsEnum,
  Length,
} from 'class-validator';
import { PersonTypeEnum } from './create-person.dto';

export class UpdatePersonDto {
  @IsOptional()
  @IsString()
  full_name?: string;

  @IsOptional()
  @IsString()
  @Length(10, 20)
  ci?: string;

  @IsOptional()
  @IsEnum(PersonTypeEnum)
  type?: PersonTypeEnum;

  @IsOptional()
  @IsString()
  career?: string;
}
