import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ParkingService } from './parking.service';
import { ParkingController } from './parking.controller';

import { ParkingSpace } from './entities/parking-space.entity';
import { ParkingAssignment } from './entities/parking-assignment.entity';
import { Vehicle } from '../vehicles/vehicle.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ParkingSpace,
      ParkingAssignment,
      Vehicle,
    ]),
  ],
  controllers: [ParkingController],
  providers: [ParkingService],

  // 🔑 CLAVE: exportar el servicio
  exports: [ParkingService],
})
export class ParkingModule {}
