import {
  Injectable,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { AccessLog, AccessResult } from './access-log.entity';
import { Vehicle } from '../vehicles/vehicle.entity';
import { Camera } from '../cameras/camera.entity';
import { ParkingService } from '../parking/parking.service';

@Injectable()
export class AccessService {
  constructor(
    @InjectRepository(AccessLog)
    private readonly accessRepo: Repository<AccessLog>,

    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,

    @InjectRepository(Camera)
    private readonly cameraRepo: Repository<Camera>,

    private readonly parkingService: ParkingService,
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
  // 📷 CÁMARA FIJA ACTIVA
  // ===============================
  private async getFixedCamera(): Promise<Camera> {
    const camera = await this.cameraRepo.findOne({
      where: { is_fixed: true, is_active: true },
    });

    if (!camera) {
      throw new InternalServerErrorException(
        'No existe una cámara fija activa',
      );
    }

    return camera;
  }

  // ===============================
  // 🚦 REGISTRO AUTOMÁTICO (OCR)
  // ===============================
  async registerAccess(
    rawPlate: string,
    confidence?: number,
    eventType: 'entrada' | 'salida' | 'desconocido' = 'desconocido',
  ) {
    const plate = this.normalizePlate(rawPlate);
    const camera = await this.getFixedCamera();

    // ❌ Placa inválida
    if (!plate) {
      await this.accessRepo.save(
        this.accessRepo.create({
          plate_detected: '',
          confidence,
          event_type: eventType,
          access_result: AccessResult.RECHAZADO,
          camera,
        }),
      );
      return { status: 'RECHAZADO', reason: 'PLACA_INVALIDA' };
    }

    const vehicle = await this.vehicleRepo.findOne({
      where: { plate },
    });

    // 🚫 No registrado
    if (!vehicle) {
      await this.accessRepo.save(
        this.accessRepo.create({
          plate_detected: plate,
          confidence,
          event_type: eventType,
          access_result: AccessResult.RECHAZADO,
          camera,
        }),
      );
      return { status: 'NO_REGISTRADO', plate };
    }

    // 🚫 No aprobado
    if (vehicle.status !== 'APROBADO') {
      await this.accessRepo.save(
        this.accessRepo.create({
          plate_detected: plate,
          confidence,
          event_type: eventType,
          access_result: AccessResult.RECHAZADO,
          camera,
          vehicle,
        }),
      );
      return {
        status: 'PENDIENTE',
        plate,
        reason: 'NO_APROBADO',
      };
    }

    // ===============================
    // 🅿️ PARQUEADERO (ARQUITECTURA LIMPIA)
    // ===============================
    let parkingSpace: string | undefined;
    let entryTime: Date | undefined;
    let exitTime: Date | undefined;
    let durationMinutes: number | undefined;

    if (eventType === 'entrada') {
      await this.parkingService.assignSlot({ plate });
      parkingSpace = 'ASIGNADO';
      entryTime = new Date();
    }

    if (eventType === 'salida') {
      await this.parkingService.releaseSlot({ plate });
      parkingSpace = 'LIBERADO';
      exitTime = new Date();
    }

    if (entryTime && exitTime) {
      durationMinutes = Math.floor(
        (exitTime.getTime() - entryTime.getTime()) / 60000,
      );
    }

    await this.accessRepo.save(
      this.accessRepo.create({
        plate_detected: plate,
        confidence,
        event_type: eventType,
        access_result: AccessResult.APROBADO,
        camera,
        vehicle,
        parking_space: parkingSpace,
        entry_time: entryTime,
        exit_time: exitTime,
        duration_minutes: durationMinutes,
      }),
    );

    return {
      status: 'APROBADO',
      plate,
      parking_space: parkingSpace,
      camera: camera.name,
    };
  }

  // ===============================
  // 🚦 CHECK PLACA
  // ===============================
  async checkPlateAccess(plate: string) {
    const normalizedPlate = this.normalizePlate(plate);

    if (!normalizedPlate) {
      return { status: 'RECHAZADO', reason: 'PLACA_INVALIDA' };
    }

    const vehicle = await this.vehicleRepo.findOne({
      where: { plate: normalizedPlate },
      relations: ['person'],
    });

    if (!vehicle) {
      return { status: 'NO_REGISTRADO', plate: normalizedPlate };
    }

    if (vehicle.status !== 'APROBADO') {
      return {
        status: 'PENDIENTE',
        plate: normalizedPlate,
        reason: 'NO_APROBADO',
      };
    }

    return {
      status: 'APROBADO',
      plate: normalizedPlate,
      owner: vehicle.owner_name,
      person_type: vehicle.person?.type ?? null,
    };
  }

  // ===============================
  // 📄 HISTORIAL SIMPLE
  // ===============================
  async findAll() {
    return this.accessRepo.find({
      relations: ['vehicle', 'camera'],
      order: { timestamp: 'DESC' },
      take: 200,
    });
  }

  // ===============================
  // 📊 HISTORIAL CON FILTROS (ADMIN)
  // ===============================
  async findWithFilters(options: {
    plate?: string;
    result?: AccessResult;
    from?: Date;
    to?: Date;
    page?: number;
    limit?: number;
  }) {
    const {
      plate,
      result,
      from,
      to,
      page = 1,
      limit = 20,
    } = options;

    const qb = this.accessRepo
      .createQueryBuilder('log')
      .leftJoinAndSelect('log.vehicle', 'vehicle')
      .leftJoinAndSelect('log.camera', 'camera')
      .orderBy('log.timestamp', 'DESC');

    if (plate) {
      qb.andWhere('log.plate_detected LIKE :plate', {
        plate: `%${this.normalizePlate(plate)}%`,
      });
    }

    if (result) {
      qb.andWhere('log.access_result = :result', { result });
    }

    if (from) {
      qb.andWhere('log.timestamp >= :from', { from });
    }

    if (to) {
      qb.andWhere('log.timestamp <= :to', { to });
    }

    qb.skip((page - 1) * limit).take(limit);

    const [data, total] = await qb.getManyAndCount();

    return { page, limit, total, data };
  }

  // ===============================
  // 🛂 ACCESO MANUAL (GUARDIA)
  // ===============================
  async manualAccess(data: {
    plate: string;
    decision: 'ALLOW' | 'DENY';
    reason?: string;
    event_type?: 'entrada' | 'salida';
  }) {
    const plate = this.normalizePlate(data.plate);
    if (!plate) {
      throw new BadRequestException('Placa inválida');
    }

    const camera = await this.getFixedCamera();
    const vehicle = await this.vehicleRepo.findOne({
      where: { plate },
    });

    let parkingSpace: string | undefined;
    let entryTime: Date | undefined;
    let exitTime: Date | undefined;
    let durationMinutes: number | undefined;

    if (data.decision === 'ALLOW' && vehicle?.status === 'APROBADO') {
      if (data.event_type === 'entrada') {
        await this.parkingService.assignSlot({ plate });
        parkingSpace = 'ASIGNADO';
        entryTime = new Date();
      }

      if (data.event_type === 'salida') {
        await this.parkingService.releaseSlot({ plate });
        parkingSpace = 'LIBERADO';
        exitTime = new Date();
      }
    }

    if (entryTime && exitTime) {
      durationMinutes = Math.floor(
        (exitTime.getTime() - entryTime.getTime()) / 60000,
      );
    }

    await this.accessRepo.save(
      this.accessRepo.create({
        plate_detected: plate,
        access_result:
          data.decision === 'ALLOW'
            ? AccessResult.APROBADO
            : AccessResult.RECHAZADO,
        event_type: data.event_type ?? 'entrada',
        camera,
        is_manual: true,
        manual_reason: data.reason,
        parking_space: parkingSpace,
        entry_time: entryTime,
        exit_time: exitTime,
        duration_minutes: durationMinutes,
        ...(vehicle ? { vehicle } : {}),
      }),
    );

    return {
      plate,
      status:
        data.decision === 'ALLOW'
          ? AccessResult.APROBADO
          : AccessResult.RECHAZADO,
      manual: true,
      parking_space: parkingSpace,
    };
  }
}
