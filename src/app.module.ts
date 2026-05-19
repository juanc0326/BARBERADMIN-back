import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { AuthModule } from './auth/auth.module';
import { BarberosModule } from './barberos/barberos.module';
import { CitasModule } from './citas/citas.module';
import { ServiciosModule } from './servicios/servicios.module';
import { UsersModule } from './users/users.module';
import { ContabilidadModule } from './contabilidad/contabilidad.module';
import { TelegramModule } from './telegram/telegram.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: 'localhost',
      port: 5432,
      username: 'postgres',
      password: '333',        
      database: 'barber_admin',
      autoLoadEntities: true,
      synchronize: true,
    }),
    AuthModule,
    BarberosModule,
    CitasModule,
    ServiciosModule,
    UsersModule,
    ContabilidadModule,
    TelegramModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}