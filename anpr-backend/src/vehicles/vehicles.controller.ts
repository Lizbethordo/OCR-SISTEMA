import {
  Controller,
  Post,
  Get,
  Patch,
  Delete, // ✅ IMPORT AGREGADO
  Param,
  Body,
  UseGuards,
  Req,
} from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';

// 🔐 AUTH
import { AuthGuard } from '@nestjs/passport';
import { RolesGuard, Roles } from '../auth/roles.guard';

@Controller('vehicles')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  /**
   * 🚗 Registrar vehículo
   * Roles: ADMIN / GUARDIA
   */
  @Post()
  @Roles('ADMIN', 'GUARDIA')
  create(@Body() dto: CreateVehicleDto, @Req() req: any) {
    return this.vehiclesService.create(dto, req.user);
  }

  /**
   * 🕒 Registrar vehículo PENDIENTE (GUARDIA)
   * POST /vehicles/pending
   */
  @Post('pending')
  @Roles('GUARDIA')
  createPending(@Body() dto: CreateVehicleDto, @Req() req: any) {
    return this.vehiclesService.createPending(dto, req.user);
  }

  /**
   * 📋 Listar vehículos
   * Roles: ADMIN / GUARDIA
   */
  @Get()
  @Roles('ADMIN', 'GUARDIA')
  findAll() {
    return this.vehiclesService.findAll();
  }

  /**
   * 🕒 Listar vehículos pendientes de aprobación
   * Rol: SOLO ADMIN
   * GET /vehicles/pending
   */
  @Get('pending')
  @Roles('ADMIN')
  findPending() {
    return this.vehiclesService.findPending();
  }

  /**
   * ✅ Aprobar vehículo
   * Rol: SOLO ADMIN
   * PATCH /vehicles/:id/approve
   */
  @Patch(':id/approve')
  @Roles('ADMIN')
  approve(@Param('id') id: string, @Req() req: any) {
    return this.vehiclesService.approveVehicle(
      Number(id),
      req.user,
    );
  }

  /**
   * ❌ Rechazar vehículo
   * Rol: SOLO ADMIN
   * PATCH /vehicles/:id/reject
   */
  @Patch(':id/reject')
  @Roles('ADMIN')
  reject(@Param('id') id: string, @Req() req: any) {
    return this.vehiclesService.rejectVehicle(
      Number(id),
      req.user,
    );
  }

  /**
   * 🗑️ Eliminar vehículo PERMANENTE
   * Rol: SOLO ADMIN
   * DELETE /vehicles/:id
   */
  @Delete(':id')
  @Roles('ADMIN')
  remove(@Param('id') id: string, @Req() req: any) {
    return this.vehiclesService.deleteVehicle(
      Number(id),
      req.user,
    );
  }
}
