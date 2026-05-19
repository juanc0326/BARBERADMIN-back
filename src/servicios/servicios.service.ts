import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Servicios } from './servicios.entity';
import { CreateServicioDto } from './dto/create-servicios.dto';
import { UpdateServicioDto } from './dto/update-servicios.dto';

@Injectable()
export class ServiciosService {
  constructor(
    @InjectRepository(Servicios)
    private serviciosRepository: Repository<Servicios>,
  ) {}

  findAll() {
    return this.serviciosRepository.find({ where: { activo: true } });
  }

  findOne(id: number) {
    return this.serviciosRepository.findOneBy({ id });
  }

  create(dto: CreateServicioDto) {
    const servicio = this.serviciosRepository.create(dto);
    return this.serviciosRepository.save(servicio);
  }

  async update(id: number, dto: UpdateServicioDto) {
    const servicio = await this.findOne(id);
    if (!servicio) throw new NotFoundException(`Servicio #${id} no encontrado`);
    Object.assign(servicio, dto);
    return this.serviciosRepository.save(servicio);
  }

  async remove(id: number) {
    await this.serviciosRepository.update(id, { activo: false });
    return { mensaje: 'Servicio eliminado' };
  }
}