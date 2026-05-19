import { Controller, Post, Param, Body, Get } from '@nestjs/common';
import { ContabilidadService } from './contabilidad.service';

@Controller('contabilidad')
export class ContabilidadController {
  constructor(private readonly contabilidadService: ContabilidadService) {}

  @Post('pagar-cita/:citaId')
  async registrarPago(
    @Param('citaId') citaId: string,
    @Body() datosPago: any
  ) {
    return await this.contabilidadService.registrarPago(Number(citaId), datosPago);
  }

  @Get('cuadre')
  async obtenerCuadre() {
    return await this.contabilidadService.calcularCuadreHoy();
  }
}