import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { Vehicle } from '../vehicles/vehicle.entity';
import { AccessLog, AccessResult } from '../access/access-log.entity';
import { OcrPlateDto } from './dto/ocr-plate.dto';

@Injectable()
export class OcrService {
  constructor(
    @InjectRepository(Vehicle)
    private readonly vehicleRepo: Repository<Vehicle>,

    @InjectRepository(AccessLog)
    private readonly accessRepo: Repository<AccessLog>,
  ) {}

  /**
   * 📷 Procesar placa OCR
   * - SIN JWT
   * - Acceso automático
   * - Guarda fecha/hora
   */
  async processPlate(dto: OcrPlateDto) {
    const plate = dto.plate.trim().toUpperCase();

    const vehicle = await this.vehicleRepo.findOne({
      where: { plate },
      relations: ['person'],
    });

    // ✅ USO CORRECTO DEL ENUM
    const accessResult: AccessResult =
      vehicle && vehicle.is_authorized
        ? AccessResult.APROBADO
        : AccessResult.RECHAZADO;

    const log = this.accessRepo.create({
      plate_detected: plate,
      confidence: dto.confidence,
      event_type: 'entrada',
      access_result: accessResult, // ✅ NUNCA STRING
      vehicle: vehicle ?? undefined,
      camera: { id: 1 } as any, // cámara fija existente
    });

    await this.accessRepo.save(log);

    return {
      plate,
      access: accessResult, // enum hacia frontend
      message:
        accessResult === AccessResult.APROBADO
          ? 'Docente registrado – acceso permitido'
          : 'Vehículo no autorizado',
    };
  }
}
