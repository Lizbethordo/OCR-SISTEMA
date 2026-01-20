import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

export type PersonType =
  | 'DOCENTE'
  | 'ADMINISTRATIVO'
  | 'VISITA';

@Entity('persons')
export class Person {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  full_name: string;

  @Column({ unique: true })
  ci: string;

  // ===============================
  // 🟦 NUEVO – TIPO DE PERSONA
  // ===============================
  @Column({
    type: 'enum',
    enum: ['DOCENTE', 'ADMINISTRATIVO', 'VISITA'],
    nullable: true, // 👈 IMPORTANTE para no romper registros existentes
  })
  type?: PersonType;

  // ===============================
  // 🟦 NUEVO – CARRERA (solo docentes)
  // ===============================
  @Column({ nullable: true })
  career?: string;

  // ===============================
  // ESTADO ACTUAL (NO SE TOCA)
  // ===============================
  @Column({
    type: 'enum',
    enum: ['activo', 'inactivo'],
    default: 'activo',
  })
  status: 'activo' | 'inactivo';

  @CreateDateColumn()
  created_at: Date;
}
