import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';

import { PersonsService } from './persons.service';
import { CreatePersonDto } from './dto/create-person.dto';
import { UpdatePersonDto } from './dto/update-person.dto';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard, Roles } from '../auth/roles.guard';

@Controller('persons')
@UseGuards(JwtAuthGuard, RolesGuard)
export class PersonsController {
  constructor(private readonly personsService: PersonsService) {}

  // ===============================
  // CREAR PERSONA
  // ===============================
  @Post()
  @Roles('ADMIN', 'GUARDIA')
  create(@Body() dto: CreatePersonDto) {
    return this.personsService.create(dto);
  }

  // ===============================
  // LISTAR PERSONAS
  // ===============================
  @Get()
  @Roles('ADMIN', 'GUARDIA')
  findAll() {
    return this.personsService.findAll();
  }

  // ===============================
  // EDITAR PERSONA (ADMIN)
  // ===============================
  @Patch(':id')
  @Roles('ADMIN')
  update(
    @Param('id') id: string,
    @Body() dto: UpdatePersonDto,
  ) {
    return this.personsService.update(Number(id), dto);
  }

  // ===============================
  // ELIMINAR PERSONA (ADMIN)
  // ===============================
  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string) {
    return this.personsService.remove(Number(id));
  }
}
