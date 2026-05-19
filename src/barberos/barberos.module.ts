import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/user.entity';
import { BarberosService } from './barberos.service';
import { BarberosController } from './barberos.controller';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [BarberosController],
  providers: [BarberosService],
  exports: [BarberosService],
})
export class BarberosModule {}