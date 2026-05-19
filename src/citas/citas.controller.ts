import { Controller, Get, Post, Patch, Delete, Param, Body, Query, BadRequestException } from '@nestjs/common';
import { CitasService } from './citas.service';
import { Cita } from './entities/cita.entity';

@Controller('citas')
export class CitasController {
  constructor(private readonly citasService: CitasService) {}

  @Post()
  create(@Body() body: Partial<Cita>) {
    // --- SEGURIDAD: Validación de fecha ---
    if (body.fechaHora) {
      const fechaCita = new Date(body.fechaHora);
      const ahora = new Date();

      // Si la fecha enviada es menor al momento actual, bloqueamos la creación
      if (fechaCita < ahora) {
        throw new BadRequestException('No puedes agendar citas en una fecha u hora pasada.');
      }
    }
    // --------------------------------------
    
    return this.citasService.create(body);
  }

  @Get()
  findAll() {
    return this.citasService.findAll();
  }

  @Get('resumen-dia')
  resumenDia(@Query('fecha') fecha: string) {
    return this.citasService.resumenDia(fecha || new Date().toISOString().split('T')[0]);
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.citasService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() body: Partial<Cita>) {
    return this.citasService.update(+id, body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.citasService.remove(+id);
  }
}