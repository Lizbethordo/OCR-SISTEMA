import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';

import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PersonsModule } from './persons/persons.module';
import { VehiclesModule } from './vehicles/vehicles.module';
import { OcrModule } from './ocr/ocr.module';
import { CamerasModule } from './cameras/cameras.module';
import { AccessModule } from './access/access.module';
import { ParkingModule } from './parking/parking.module'; // ✅ NUEVO

@Module({
  imports: [
    // ===============================
    // CONFIGURACIÓN GLOBAL
    // ===============================
    ConfigModule.forRoot({ isGlobal: true }),

    PassportModule.register({ defaultStrategy: 'jwt' }),

    // ===============================
    // BASE DE DATOS
    // ===============================
    TypeOrmModule.forRoot({
      type: 'mysql',
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT ?? '3306'),
      username: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      autoLoadEntities: true,
      synchronize: false,
    }),

    // ===============================
    // MÓDULOS DE DOMINIO (ORDENADOS)
    // ===============================
    UsersModule,
    AuthModule,
    PersonsModule,
    VehiclesModule,
    ParkingModule,   // ✅ REGISTRADO
    OcrModule,
    CamerasModule,
    AccessModule,
  ],
})
export class AppModule {}
