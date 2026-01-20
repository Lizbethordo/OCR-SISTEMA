import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  JoinColumn,
} from 'typeorm';

import { Vehicle } from '../vehicles/vehicle.entity';
import { Camera } from '../cameras/camera.entity';

/**
 * Resultados válidos de acceso
 * ❌ NO incluir NO_REGISTRADO
 */
export enum AccessResult {
  APROBADO = 'APROBADO',
  RECHAZADO = 'RECHAZADO',
  PENDIENTE = 'PENDIENTE',
}

/**
 * Tipos de evento detectado
 */
export type AccessEventType = 'entrada' | 'salida' | 'desconocido';

@Entity('access_logs')
export class AccessLog {
  @PrimaryGeneratedColumn()
  id: number;

  // 🔤 Placa detectada por OCR (exista o no en el sistema)
  @Column({ length: 10 })
  plate_detected: string;

  // 🎯 Nivel de confianza OCR (ej: 87.45)
  @Column('decimal', { precision: 5, scale: 2, nullable: true })
  confidence?: number;

  // ✅ Resultado final del acceso (ENUM CONSISTENTE)
  @Column({
    type: 'enum',
    enum: AccessResult,
    default: AccessResult.PENDIENTE,
  })
  access_result: AccessResult;

  // 🔁 Tipo de evento detectado
  @Column({ length: 20 })
  event_type: AccessEventType;

  // ⏱ Fecha y hora del evento
  @CreateDateColumn()
  timestamp: Date;

  // 🚗 Vehículo asociado (si existe en el sistema)
  @ManyToOne(() => Vehicle, { nullable: true })
  @JoinColumn({ name: 'vehicle_id' })
  vehicle?: Vehicle;

  // 📷 Cámara que generó el evento
  @ManyToOne(() => Camera, { nullable: true })
  @JoinColumn({ name: 'camera_id' })
  camera?: Camera;

  // ===============================
  // 🧠 EXTENSIÓN PARA TRAZABILIDAD
  // ===============================

  // Acción manual del guardia
  @Column({ default: false })
  is_manual: boolean;

  // Motivo de acción manual
  @Column({ type: 'varchar', length: 255, nullable: true })
  manual_reason?: string;

  // ===============================
  // 🅿️ EXTENSIÓN PARA PARQUEO
  // ===============================

  // Puesto de parqueo asignado
  @Column({ length: 20, nullable: true })
  parking_space?: string;

  // Hora de entrada
  @Column({ type: 'timestamp', nullable: true })
  entry_time?: Date;

  // Hora de salida
  @Column({ type: 'timestamp', nullable: true })
  exit_time?: Date;

  // Duración total en minutos
  @Column({ type: 'int', nullable: true })
  duration_minutes?: number;
}
