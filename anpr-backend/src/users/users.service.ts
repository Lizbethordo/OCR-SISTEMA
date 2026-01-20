import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from './user.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  /**
   * ⚠ MÉTODO LEGADO (NO SE ELIMINA)
   * Actualmente crea cualquier usuario (ADMIN / GUARDIA).
   * Más adelante será protegido o eliminado.
   */
  async createAdmin(
    name: string,
    email: string,
    password: string,
    role: UserRole,
  ) {
    const exists = await this.userRepo.findOne({ where: { email } });
    if (exists) {
      throw new BadRequestException('El usuario ya existe');
    }

    const password_hash = await bcrypt.hash(password, 10);

    const user = this.userRepo.create({
      name,
      email,
      password_hash,
      role,
    });

    return this.userRepo.save(user);
  }

  /**
   * ✅ MÉTODO OFICIAL (USAR DESDE CONTROLADORES)
   * Encapsula la creación de usuarios sin romper compatibilidad.
   */
  async createUser(
    name: string,
    email: string,
    password: string,
    role: UserRole,
  ) {
    return this.createAdmin(name, email, password, role);
  }

  /**
   * Buscar usuario por email (login)
   */
  async findByEmail(email: string) {
    return this.userRepo.findOne({ where: { email } });
  }

  /**
   * Buscar usuario por ID (JWT payload)
   */
  async findById(id: number) {
    return this.userRepo.findOne({ where: { id } });
  }
}
