import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

export enum UserRole {
  ADMIN = 'ADMIN',
  GUARDIA = 'GUARDIA',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  // Nombre visible en el sistema (se usa en "Registrado por")
  @Column({ length: 120 })
  name: string;

  @Column({ unique: true, length: 150 })
  email: string;

  // Hash bcrypt
  @Column({ name: 'password_hash', length: 255 })
  password_hash: string;

  @Column({
    type: 'enum',
    enum: UserRole,
    default: UserRole.GUARDIA,
  })
  role: UserRole;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;
}
