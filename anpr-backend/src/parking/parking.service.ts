import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { ParkingSpace } from './entities/parking-space.entity';
import { ParkingAssignment } from './entities/parking-assignment.entity';
import { Vehicle } from '../vehicles/vehicle.entity';

@Injectable()
export class ParkingService {
  constructor(
    @InjectRepository(ParkingSpace)
    private readonly spaceRepo: Repository<ParkingSpace>,

    @InjectRepository(ParkingAssignment)
    private readonly assignRepo: Repository<ParkingAssignment>,

    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,
  ) {}

  // ===============================
  // 🔑 NORMALIZAR PLACA
  // ===============================
  private normalizePlate(plate?: string): string {
    return (plate || '')
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .trim();
  }

  // ===============================
  // 📊 ESTADO GENERAL DEL PARQUEADERO
  // ===============================
  async getStatus() {
    const spaces = await this.spaceRepo.find({
      relations: ['assignments', 'assignments.vehicle'],
      order: { id: 'ASC' },
    });

    return spaces.map(space => {
      const active = space.assignments?.find(a => a.active);

      return {
        id: space.id,
        space_code: space.space_code,
        status: active ? 'OCUPADO' : 'LIBRE',
        plate: active?.vehicle?.plate ?? null,
        occupied_since: active?.assigned_at ?? null,
      };
    });
  }

  // ===============================
  // 🅿️ ASIGNAR PUESTO (ENTRADA)
  // ===============================
  async assignSlot(data: { plate: string }) {
    const plate = this.normalizePlate(data?.plate);

    if (!plate) {
      throw new BadRequestException('Placa inválida');
    }

    // 1️⃣ Verificar vehículo
    const vehicle = await this.vehicleRepo.findOne({
      where: { plate },
    });

    if (!vehicle) {
      throw new NotFoundException(
        `Vehículo no registrado (${plate})`,
      );
    }

    // 2️⃣ Verificar autorización
    if (!vehicle.is_authorized) {
      throw new BadRequestException(
        'Vehículo registrado pero NO autorizado',
      );
    }

    // 3️⃣ Evitar doble asignación
    const alreadyAssigned = await this.assignRepo
      .createQueryBuilder('pa')
      .leftJoin('pa.vehicle', 'v')
      .where('v.plate = :plate', { plate })
      .andWhere('pa.active = true')
      .getOne();

    if (alreadyAssigned) {
      throw new BadRequestException(
        'El vehículo ya tiene un parqueadero asignado',
      );
    }

    // 4️⃣ Buscar puesto libre
    const freeSpace = await this.spaceRepo
      .createQueryBuilder('space')
      .leftJoin(
        'parking_assignments',
        'pa',
        'pa.parking_space_id = space.id AND pa.active = true',
      )
      .where('space.is_active = true')
      .andWhere('pa.id IS NULL')
      .orderBy('space.id', 'ASC')
      .getOne();

    if (!freeSpace) {
      throw new BadRequestException(
        'No hay puestos disponibles',
      );
    }

    // 5️⃣ Crear asignación
    const assignment = this.assignRepo.create({
      vehicle,
      parking_space: freeSpace,
      assigned_at: new Date(),
      active: true,
    });

    await this.assignRepo.save(assignment);

    return {
      success: true,
      slot: freeSpace.space_code,
      plate,
    };
  }

  // ===============================
  // 🚗 LIBERAR PUESTO (SALIDA)
  // ===============================
  async releaseSlot(data: { plate: string }) {
    const plate = this.normalizePlate(data?.plate);

    if (!plate) {
      throw new BadRequestException('Placa inválida');
    }

    const assignment = await this.assignRepo
      .createQueryBuilder('pa')
      .leftJoinAndSelect('pa.vehicle', 'v')
      .leftJoinAndSelect('pa.parking_space', 'ps')
      .where('v.plate = :plate', { plate })
      .andWhere('pa.active = true')
      .getOne();

    if (!assignment) {
      throw new NotFoundException(
        'El vehículo no ocupa ningún puesto actualmente',
      );
    }

    // ✔️ AJUSTE CORRECTO (sin released_at)
    assignment.active = false;
    await this.assignRepo.save(assignment);

    return {
      success: true,
      plate,
      slot: assignment.parking_space.space_code,
    };
  }
}
