import { Controller, Get, Post, Body } from '@nestjs/common';
import { ParkingService } from './parking.service';
import { AssignSlotDto } from './dto/assign-slot.dto';
import { ReleaseSlotDto } from './dto/release-slot.dto';

@Controller('parking')
export class ParkingController {
  constructor(
    private readonly parkingService: ParkingService,
  ) {}

  // ===============================
  // 📊 ESTADO GENERAL
  // ===============================
  @Get('status')
  getStatus() {
    return this.parkingService.getStatus();
  }

  // ===============================
  // 🅿️ ENTRADA (ASIGNAR PUESTO)
  // ===============================
  @Post('assign')
  assign(@Body() dto: AssignSlotDto) {
    return this.parkingService.assignSlot({
      plate: dto.plate,
    });
  }

  // ===============================
  // 🚗 SALIDA (LIBERAR PUESTO)
  // ===============================
  @Post('release')
  release(@Body() dto: ReleaseSlotDto) {
    return this.parkingService.releaseSlot({
      plate: dto.plate,
    });
  }
}
