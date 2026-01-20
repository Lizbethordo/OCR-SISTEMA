import {
  Controller,
  Post,
  Get,
  Patch,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { CamerasService } from './cameras.service';
import { SetPresetDto } from './dto/set-preset.dto';

// 🔐 AUTH
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';

@Controller('cameras')
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles('ADMIN') // 🔒 TODO EL MÓDULO ES ADMIN PURO
export class CamerasController {
  constructor(private readonly service: CamerasService) {}

  // ===============================
  // 📷 REGISTRAR CÁMARA
  // ===============================
  @Post()
  create(@Body() body: any) {
    return this.service.create(body);
  }

  // ===============================
  // 📋 LISTAR CÁMARAS
  // ===============================
  @Get()
  findAll() {
    return this.service.findAll();
  }

  // ===============================
  // 🔌 ACTIVAR / DESACTIVAR CÁMARA
  // ===============================
  @Patch(':id/active')
  toggleActive(
    @Param('id') id: string,
    @Body() body: { active: boolean },
  ) {
    return this.service.toggleActive(Number(id), body.active);
  }

  // ===============================
  // 📌 MARCAR CÁMARA FIJA (OCR)
  // ===============================
  @Patch(':id/fixed')
  setFixed(@Param('id') id: string) {
    return this.service.setFixedCamera(Number(id));
  }

  // ===============================
  // 🎯 MOVER CÁMARA A PRESET (PTZ)
  // ===============================
  @Post(':id/preset')
  movePreset(
    @Param('id') id: string,
    @Body() dto: SetPresetDto,
  ) {
    return this.service.setPreset(Number(id), dto.preset_code);
  }
}
