import { Controller, Post, Body } from '@nestjs/common';
import { UsersService } from './users.service';
import { UserRole } from './user.entity';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * ⚠ Endpoint TEMPORAL
   * Más adelante será protegido con JWT + Roles (solo ADMIN).
   * Por ahora se mantiene abierto para no romper el flujo actual.
   */
  @Post()
  async create(@Body() body: any) {
    return this.usersService.createUser(
      body.name,
      body.email,
      body.password,
      body.role ?? UserRole.GUARDIA,
    );
  }
}
