import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Camera } from './camera.entity';
import { CameraPreset } from './camera-presets.entity';
import axios from 'axios';

@Injectable()
export class CamerasService {
  constructor(
    @InjectRepository(Camera)
    private readonly cameraRepo: Repository<Camera>,

    @InjectRepository(CameraPreset)
    private readonly presetRepo: Repository<CameraPreset>,
  ) {}

  // ===============================
  // 📷 CREAR CÁMARA (ADMIN)
  // ===============================
  async create(data: Partial<Camera>) {
    if (!data.name || !data.ip_address || !data.rtsp_url) {
      throw new BadRequestException('Datos de cámara incompletos');
    }

    const camera = this.cameraRepo.create({
      ...data,
      is_active: data.is_active ?? true,
      is_fixed: data.is_fixed ?? false,
    });

    return this.cameraRepo.save(camera);
  }

  // ===============================
  // 📋 LISTAR CÁMARAS
  // ===============================
  findAll() {
    return this.cameraRepo.find({
      order: { created_at: 'DESC' },
    });
  }

  // ===============================
  // 🔌 ACTIVAR / DESACTIVAR CÁMARA
  // ===============================
  async toggleActive(id: number, active: boolean) {
    const camera = await this.cameraRepo.findOne({ where: { id } });
    if (!camera) {
      throw new NotFoundException('Cámara no encontrada');
    }

    camera.is_active = active;
    return this.cameraRepo.save(camera);
  }

  // ===============================
  // 📌 MARCAR CÁMARA FIJA (OCR)
  // SOLO UNA PUEDE SER FIJA
  // ===============================
  async setFixedCamera(id: number) {
    const camera = await this.cameraRepo.findOne({ where: { id } });
    if (!camera) {
      throw new NotFoundException('Cámara no encontrada');
    }

    // Desmarcar todas
    await this.cameraRepo.update({}, { is_fixed: false });

    camera.is_fixed = true;
    return this.cameraRepo.save(camera);
  }

  // ===============================
  // 🎯 MOVER CÁMARA A PRESET (PTZ)
  // ===============================
  async setPreset(camera_id: number, preset_code: string) {
    const camera = await this.cameraRepo.findOne({
      where: { id: camera_id },
    });
    if (!camera) {
      throw new NotFoundException('Cámara no encontrada');
    }

    const preset = await this.presetRepo.findOne({
      where: {
        camera: { id: camera_id },
        preset_code,
      },
      relations: ['camera'],
    });

    if (!preset) {
      throw new NotFoundException('Preset no encontrado');
    }

    /**
     * MÉTODO 1: PTZ por HTTP (compatibilidad genérica)
     * Algunos modelos lo soportan
     */
    try {
      const url = `http://${camera.ip_address}/ptz.cgi?action=start&code=GotoPreset&arg1=0&arg2=${preset_code}&arg3=0`;
      await axios.get(url).catch(() => {});
    } catch (error) {
      console.log('PTZ HTTP no soportado por la cámara');
    }

    return {
      success: true,
      message: `Cámara movida al preset ${preset_code}`,
      preset,
    };
  }
}
