import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { Camera } from './camera.entity';

@Entity('camera_presets')
export class CameraPreset {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Camera)
  @JoinColumn({ name: 'camera_id' })   // ← esta línea es CLAVE
  camera: Camera;

  @Column()
  preset_code: string;

  @Column()
  preset_name: string;

  @Column({ nullable: true })
  description: string;
}
