import {
  Injectable,
  InternalServerErrorException,
  ConflictException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Vehicle } from './vehicle.entity';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { Person } from '../persons/person.entity';
import { User } from '../users/user.entity';

type VehicleStatus = 'APROBADO' | 'PENDIENTE' | 'RECHAZADO';

@Injectable()
export class VehiclesService {
  constructor(
    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,

    @InjectRepository(Person)
    private readonly personRepo: Repository<Person>,

    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
  ) {}

  // ===============================
  // 🔑 NORMALIZAR PLACA (OBLIGATORIO)
  // ===============================
  private normalizePlate(plate: string): string {
    return (plate || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .trim();
  }

  // ===============================
  // REGISTRAR VEHÍCULO (ADMIN / GUARDIA)
  // ===============================
  async create(
    dto: CreateVehicleDto,
    user: { userId: number; role: string },
  ) {
    const normalizedPlate = this.normalizePlate(dto.plate);

    if (!normalizedPlate) {
      throw new ConflictException('Placa inválida');
    }

    const exists = await this.vehicleRepo.findOne({
      where: { plate: normalizedPlate },
    });

    if (exists) {
      throw new ConflictException('La placa ya está registrada');
    }

    const person = await this.personRepo.findOne({
      where: { id: dto.person_id },
    });

    if (!person) {
      throw new NotFoundException('Persona no encontrada');
    }

    const creator = await this.userRepo.findOne({
      where: { id: user.userId },
    });

    if (!creator) {
      throw new NotFoundException('Usuario no válido');
    }

    const vehicle = this.vehicleRepo.create({
      plate: normalizedPlate,
      owner_name: dto.owner_name,
      plate_image: dto.plate_image ?? undefined,
      person,
      created_by: creator,

      status: 'PENDIENTE' as VehicleStatus,
      is_authorized: false, // ✅ coherente
    });

    try {
      return await this.vehicleRepo.save(vehicle);
    } catch (error) {
      console.error('ERROR VEHICLES CREATE:', error);
      throw new InternalServerErrorException(
        'Error al registrar el vehículo',
      );
    }
  }

  // ===============================
  // LISTAR VEHÍCULOS
  // ===============================
  async findAll() {
    return this.vehicleRepo.find({
      relations: ['person', 'created_by', 'approved_by'],
      order: { created_at: 'DESC' },
    });
  }

  // ===============================
  // BUSCAR POR PLACA (NORMALIZADA)
  // ===============================
  async findByPlate(plate: string) {
    const normalizedPlate = this.normalizePlate(plate);

    return this.vehicleRepo.findOne({
      where: { plate: normalizedPlate },
      relations: ['person', 'created_by', 'approved_by'],
    });
  }

  // ===============================
  // ✅ APROBAR VEHÍCULO (SOLO ADMIN)
  // ===============================
  async approveVehicle(
    vehicleId: number,
    adminUser: { userId: number; role: string },
  ) {
    if (adminUser.role !== 'ADMIN') {
      throw new ForbiddenException(
        'Solo un ADMIN puede aprobar vehículos',
      );
    }

    const vehicle = await this.vehicleRepo.findOne({
      where: { id: vehicleId },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehículo no encontrado');
    }

    // Evitar reprocesar
    if (vehicle.status === 'APROBADO' && vehicle.is_authorized === true) {
      return vehicle;
    }

    const admin = await this.userRepo.findOne({
      where: { id: adminUser.userId },
    });

    if (!admin) {
      throw new NotFoundException('Administrador no válido');
    }

    // ===============================
    // 🔑 REGLA DE NEGOCIO CENTRAL
    // ===============================
    vehicle.status = 'APROBADO';
    vehicle.is_authorized = true; // ✅ OBLIGATORIO
    vehicle.approved_at = new Date();
    vehicle.approved_by = admin;

    await this.vehicleRepo.save(vehicle);

    return this.vehicleRepo.findOne({
      where: { id: vehicle.id },
      relations: ['person', 'created_by', 'approved_by'],
    });
  }

  // ===============================
  // 🕒 REGISTRAR VEHÍCULO PENDIENTE (GUARDIA)
  // ===============================
  async createPending(
    dto: CreateVehicleDto,
    user: { userId: number; role: string },
  ) {
    if (user.role !== 'GUARDIA') {
      throw new ForbiddenException(
        'Solo un guardia puede registrar vehículos pendientes',
      );
    }

    const normalizedPlate = this.normalizePlate(dto.plate);

    if (!normalizedPlate) {
      throw new ConflictException('Placa inválida');
    }

    const exists = await this.vehicleRepo.findOne({
      where: { plate: normalizedPlate },
    });

    if (exists) {
      throw new ConflictException(
        'La placa ya está registrada en el sistema',
      );
    }

    const person = await this.personRepo.findOne({
      where: { id: dto.person_id },
    });

    if (!person) {
      throw new NotFoundException('Persona no encontrada');
    }

    const guardia = await this.userRepo.findOne({
      where: { id: user.userId },
    });

    if (!guardia) {
      throw new NotFoundException('Guardia no válido');
    }

    const vehicle = this.vehicleRepo.create({
      plate: normalizedPlate,
      owner_name: dto.owner_name,
      plate_image: dto.plate_image ?? undefined,
      person,
      created_by: guardia,

      status: 'PENDIENTE' as VehicleStatus,
      is_authorized: false, // ✅ coherente
    });

    try {
      return await this.vehicleRepo.save(vehicle);
    } catch (error) {
      console.error('ERROR CREATE PENDING VEHICLE:', error);
      throw new InternalServerErrorException(
        'Error al registrar vehículo pendiente',
      );
    }
  }

  // ===============================
  // 🕒 LISTAR VEHÍCULOS PENDIENTES
  // ===============================
  async findPending() {
    return this.vehicleRepo.find({
      where: { status: 'PENDIENTE' as VehicleStatus },
      relations: ['person', 'created_by'],
      order: { created_at: 'ASC' },
    });
  }

  // ===============================
  // ❌ RECHAZAR VEHÍCULO (SOLO ADMIN)
  // ===============================
  async rejectVehicle(
    vehicleId: number,
    adminUser: { userId: number; role: string },
  ) {
    if (adminUser.role !== 'ADMIN') {
      throw new ForbiddenException(
        'Solo un ADMIN puede rechazar vehículos',
      );
    }

    const vehicle = await this.vehicleRepo.findOne({
      where: { id: vehicleId },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehículo no encontrado');
    }

    const admin = await this.userRepo.findOne({
      where: { id: adminUser.userId },
    });

    if (!admin) {
      throw new NotFoundException('Administrador no válido');
    }

    vehicle.status = 'RECHAZADO';
    vehicle.is_authorized = false; // ✅ bloqueo real
    vehicle.approved_at = new Date();
    vehicle.approved_by = admin;

    await this.vehicleRepo.save(vehicle);

    return this.vehicleRepo.findOne({
      where: { id: vehicle.id },
      relations: ['person', 'created_by', 'approved_by'],
    });
  }

  // ===============================
  // 🗑️ ELIMINAR VEHÍCULO (SOLO ADMIN)
  // ===============================
  async deleteVehicle(
    vehicleId: number,
    adminUser: { userId: number; role: string },
  ) {
    if (adminUser.role !== 'ADMIN') {
      throw new ForbiddenException(
        'Solo un ADMIN puede eliminar vehículos',
      );
    }

    const vehicle = await this.vehicleRepo.findOne({
      where: { id: vehicleId },
    });

    if (!vehicle) {
      throw new NotFoundException('Vehículo no encontrado');
    }

    await this.vehicleRepo.remove(vehicle);

    return {
      message: 'Vehículo eliminado permanentemente',
      vehicleId,
    };
  }
}
