import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity('cameras')
export class Camera {
  @PrimaryGeneratedColumn()
  id: number;

  // Nombre lógico de la cámara
  @Column()
  name: string;

  // Dirección IP de la cámara
  @Column()
  ip_address: string;

  // URL RTSP para streaming
  @Column()
  rtsp_url: string;

  // Descripción física (entrada principal, parqueadero, etc.)
  @Column({ nullable: true })
  location_description: string;

  // 🔌 Estado de la cámara (habilitada / deshabilitada)
  @Column({ default: true })
  is_active: boolean;

  /**
   * 📌 Cámara fija principal
   * Se usa para OCR automático
   * (compatibilidad directa con AccessService)
   */
  @Column({ default: false })
  is_fixed: boolean;

  // Fecha de registro
  @CreateDateColumn()
  created_at: Date;
}
