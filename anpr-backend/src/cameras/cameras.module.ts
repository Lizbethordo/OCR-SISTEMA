import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Camera } from './camera.entity';
import { CameraPreset } from './camera-presets.entity';
import { CamerasService } from './cameras.service';
import { CamerasController } from './cameras.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Camera, CameraPreset])],
  controllers: [CamerasController],
  providers: [CamerasService],
})
export class CamerasModule {}
