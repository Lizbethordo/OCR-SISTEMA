import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { OcrService } from './ocr.service';
import { OcrController } from './ocr.controller';
import { Vehicle } from '../vehicles/vehicle.entity';
import { AccessLog } from '../access/access-log.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Vehicle, AccessLog]),
  ],
  providers: [OcrService],
  controllers: [OcrController],
})
export class OcrModule {}
