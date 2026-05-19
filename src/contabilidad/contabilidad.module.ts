import { Module } from '@nestjs/common';
import { ContabilidadController } from './contabilidad.controller';
import { ContabilidadService } from './contabilidad.service';

@Module({
  controllers: [ContabilidadController],
  providers: [ContabilidadService],
  exports: [ContabilidadService], // Por si otro módulo necesita usarlo después
})
export class ContabilidadModule {}