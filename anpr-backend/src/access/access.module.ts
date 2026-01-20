import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

// ===============================
// 📦 ENTIDADES
// ===============================
import { AccessLog } from './access-log.entity';
import { Vehicle } from '../vehicles/vehicle.entity';
import { Camera } from '../cameras/camera.entity';

// ===============================
// 🧠 LÓGICA DE NEGOCIO
// ===============================
import { AccessService } from './access.service';
import { AccessController } from './access.controller';

// ===============================
// 🚗 PARKING MODULE (IMPORTANTE)
// ===============================
import { ParkingModule } from '../parking/parking.module';

@Module({
  imports: [
    /**
     * Repositorios requeridos por AccessService
     */
    TypeOrmModule.forFeature([
      AccessLog,
      Vehicle,
      Camera,
    ]),

    /**
     * 🔑 Necesario para inyectar ParkingService
     */
    ParkingModule,
  ],

  controllers: [
    AccessController,
  ],

  providers: [
    AccessService,
  ],

  /**
   * Exportamos el servicio para:
   * - WebSockets
   * - Flujos administrativos
   */
  exports: [
    AccessService,
  ],
})
export class AccessModule {}
