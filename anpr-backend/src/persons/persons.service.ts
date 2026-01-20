import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Person } from './person.entity';
import {
  CreatePersonDto,
  PersonTypeEnum,
} from './dto/create-person.dto';
import { UpdatePersonDto } from './dto/update-person.dto';

@Injectable()
export class PersonsService {
  constructor(
    @InjectRepository(Person)
    private readonly personRepo: Repository<Person>,
  ) {}

  // ===============================
  // REGISTRAR PERSONA
  // ===============================
  async create(dto: CreatePersonDto) {
    const exists = await this.personRepo.findOne({
      where: { ci: dto.ci },
    });

    if (exists) {
      throw new BadRequestException(
        'La persona ya está registrada',
      );
    }

    if (dto.type === PersonTypeEnum.DOCENTE) {
      if (!dto.career || dto.career.trim() === '') {
        throw new BadRequestException(
          'La carrera es obligatoria para docentes',
        );
      }
    } else if (dto.career) {
      throw new BadRequestException(
        'La carrera solo aplica para docentes',
      );
    }

    const person = this.personRepo.create({
      full_name: dto.full_name,
      ci: dto.ci,
      type: dto.type,
      career:
        dto.type === PersonTypeEnum.DOCENTE
          ? dto.career
          : undefined,
    });

    return this.personRepo.save(person);
  }

  // ===============================
  // LISTAR PERSONAS ACTIVAS
  // ===============================
  async findAll() {
    return this.personRepo.find({
      where: { status: 'activo' },
      order: { full_name: 'ASC' },
    });
  }

  // ===============================
  // EDITAR PERSONA (ADMIN)
  // ===============================
  async update(id: number, dto: UpdatePersonDto) {
    const person = await this.personRepo.findOne({
      where: { id },
    });

    if (!person) {
      throw new NotFoundException(
        'Persona no encontrada',
      );
    }

    if (dto.type === PersonTypeEnum.DOCENTE) {
      if (!dto.career || dto.career.trim() === '') {
        throw new BadRequestException(
          'La carrera es obligatoria para docentes',
        );
      }
    }

    Object.assign(person, {
      ...dto,
      career:
        dto.type === PersonTypeEnum.DOCENTE
          ? dto.career
          : undefined,
    });

    return this.personRepo.save(person);
  }

  // ===============================
  // ELIMINAR PERSONA (SOFT DELETE)
  // ===============================
  async remove(id: number) {
    const person = await this.personRepo.findOne({
      where: { id },
    });

    if (!person) {
      throw new NotFoundException(
        'Persona no encontrada',
      );
    }

    person.status = 'inactivo';
    return this.personRepo.save(person);
  }
}
