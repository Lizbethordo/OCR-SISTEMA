import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { ParkingAssignment } from './parking-assignment.entity';

@Entity('parking_spaces')
export class ParkingSpace {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 10, unique: true })
  space_code: string;

  @Column({ default: true })
  is_active: boolean;

  @OneToMany(() => ParkingAssignment, a => a.parking_space)
  assignments: ParkingAssignment[];
}
