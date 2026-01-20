import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';

import { Person } from '../persons/person.entity';
import { User } from '../users/user.entity';

@Entity('vehicles')
export class Vehicle {
  @PrimaryGeneratedColumn()
  id: number;

  // =========================
  // Datos del vehículo
  // =========================

  @Column({ unique: true, length: 20 })
  plate: string;

  @Column({ length: 120 })
  owner_name: string;

  @Column({ nullable: true })
  plate_image?: string;

  // =========================
  // Estado de autorización (LEGACY / compatibilidad)
  // =========================

  @Column({ type: 'boolean', default: false })
  is_authorized: boolean;

  // =========================
  // 🟡 ESTADO PERSISTENTE REAL
  // =========================
  // PENDIENTE   → registrado por guardia
  // APROBADO    → aprobado por admin
  // RECHAZADO   → rechazado por admin
  // =========================

  @Column({
    type: 'enum',
    enum: ['PENDIENTE', 'APROBADO', 'RECHAZADO'],
    default: 'PENDIENTE',
  })
  status: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';

  // =========================
  // Fechas
  // =========================

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @Column({ type: 'timestamp', nullable: true })
  approved_at?: Date;

  // =========================
  // Relaciones
  // =========================

  // Persona dueña del vehículo
  @ManyToOne(() => Person, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'person_id' })
  person: Person;

  // Usuario que REGISTRÓ el vehículo (GUARDIA o ADMIN)
  @ManyToOne(() => User, {
    nullable: true,
    onDelete: 'SET NULL',
    eager: false,
  })
  @JoinColumn({ name: 'created_by' })
  created_by?: User;

  // Usuario ADMIN que APROBÓ o RECHAZÓ el vehículo
  @ManyToOne(() => User, {
    nullable: true,
    onDelete: 'SET NULL',
    eager: false,
  })
  @JoinColumn({ name: 'approved_by' })
  approved_by?: User;
}
