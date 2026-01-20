import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AccessService } from './access.service';
import { AccessResult } from './access-log.entity';

// 🔐 AUTH
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';

@Controller('access')
export class AccessController {
  constructor(private readonly service: AccessService) {}

  /**
   * 🚦 ENDPOINT OCR (FLASK / PYTHON)
   * ✔ Sin JWT
   * ✔ Decide APROBADO / RECHAZADO
   * ⚠️ NO TOCAR
   */
  @Post('ocr')
  registerFromOcr(
    @Body()
    body: {
      plate: string;
      confidence?: number;
      event_type?: 'entrada' | 'salida' | 'desconocido';
    },
  ) {
    return this.service.registerAccess(
      body.plate,
      body.confidence,
      body.event_type ?? 'desconocido',
    );
  }

  /**
   * 🚦 VERIFICACIÓN AUTOMÁTICA DE PLACA
   * ✔ Sin JWT
   * ✔ No registra accesos
   * ✔ Solo consulta
   */
  @Post('check')
  checkPlate(
    @Body() body: { plate: string },
  ) {
    return this.service.checkPlateAccess(body.plate);
  }

  /**
   * 📄 HISTORIAL SIMPLE
   * 🔐 ADMIN | GUARDIA
   */
  @Get()
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN', 'GUARDIA')
  findAll() {
    return this.service.findAll();
  }

  /**
   * 📊 HISTORIAL AVANZADO (ADMIN)
   * 🔐 Solo ADMIN
   */
  @Get('admin')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('ADMIN')
  findWithFilters(
    @Query('plate') plate?: string,
    @Query('result') result?: AccessResult,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.service.findWithFilters({
      plate,
      result,
      from: from ? new Date(from) : undefined,
      to: to ? new Date(to) : undefined,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  /**
   * 🛂 AUTORIZACIÓN MANUAL DEL GUARDIA
   * 🔐 Solo GUARDIA
   * ✔ Registra en access_logs
   * ✔ No modifica vehículos
   */
  @Post('manual')
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Roles('GUARDIA')
  manualAccess(
    @Body()
    body: {
      plate: string;
      decision: 'ALLOW' | 'DENY';
      reason?: string;
      event_type?: 'entrada' | 'salida';
    },
  ) {
    return this.service.manualAccess(body);
  }
}
