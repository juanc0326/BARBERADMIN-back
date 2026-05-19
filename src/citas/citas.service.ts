import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { Cita } from './entities/cita.entity';

const DURACIONES: Record<string, number> = {
  CORTE: 30, BARBA: 30, 'CORTE + BARBA': 60, CEJAS: 15, OTRO: 30,
};

@Injectable()
export class CitasService {
  constructor(
    @InjectRepository(Cita)
    private citasRepository: Repository<Cita>,
  ) {}

  async create(data: Partial<Cita>) {
    // ── Validar conflicto de horario ──────────────────────────
    if (data.barbero && data.fechaHora && data.estado !== 'bloqueado') {
      const fechaNueva = new Date(data.fechaHora);
      const duracionNueva = DURACIONES[data.servicio || ''] || 30;
      const finNueva = new Date(fechaNueva.getTime() + duracionNueva * 60000);

      // Buscar citas del mismo barbero en el mismo día
      const inicioDia = new Date(fechaNueva);
      inicioDia.setHours(0, 0, 0, 0);
      const finDia = new Date(fechaNueva);
      finDia.setHours(23, 59, 59, 999);

      const citasDelDia = await this.citasRepository.find({
        where: {
          barbero: data.barbero,
          fechaHora: Between(inicioDia, finDia),
        },
      });

      for (const cita of citasDelDia) {
        if (cita.estado === 'cancelada') continue;

        const inicioCita = new Date(cita.fechaHora);
        const duracionCita = DURACIONES[cita.servicio] || 30;
        const finCita = new Date(inicioCita.getTime() + duracionCita * 60000);

        // Hay conflicto si los rangos se solapan
        const hayConflicto = fechaNueva < finCita && finNueva > inicioCita;

        if (hayConflicto) {
          throw new BadRequestException(
            `El barbero ${data.barbero} ya tiene una cita a las ${inicioCita.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}. Por favor elige otro horario.`
          );
        }
      }
    }

    const cita = this.citasRepository.create(data);
    return this.citasRepository.save(cita);
  }

  findAll() {
    return this.citasRepository.find();
  }

  findOne(id: number) {
    return this.citasRepository.findOneBy({ id });
  }

  async update(id: number, data: Partial<Cita>) {
    if (data.precio) data.precio = Number(data.precio);
    if (data.ganancia) data.ganancia = Number(data.ganancia);
    await this.citasRepository.update(id, data);
    return this.findOne(id);
  }

  async remove(id: number) {
    await this.citasRepository.delete(id);
    return { mensaje: 'Cita eliminada' };
  }

  async resumenDia(fecha: string) {
    const inicio = new Date(fecha + 'T00:00:00');
    const fin = new Date(fecha + 'T23:59:59');

    const citas = await this.citasRepository.find({
      where: {
        estado: 'completada',
        fechaHora: Between(inicio, fin),
      },
    });

    const porMetodo: Record<string, number> = {
      efectivo: 0,
      transferencia: 0,
      datafono: 0,
    };

    const porBarbero: Record<string, { ventas: number; ganancia: number; servicios: number }> = {};
    let totalGeneral = 0;

    for (const c of citas) {
      const precio = Number(c.precio) || 0;
      const ganancia = Number(c.ganancia) || 0;
      const metodo = c.metodoPago || 'efectivo';

      porMetodo[metodo] = (porMetodo[metodo] || 0) + precio;
      totalGeneral += precio;

      if (!porBarbero[c.barbero]) {
        porBarbero[c.barbero] = { ventas: 0, ganancia: 0, servicios: 0 };
      }
      porBarbero[c.barbero].ventas += precio;
      porBarbero[c.barbero].ganancia += ganancia;
      porBarbero[c.barbero].servicios += 1;
    }

    return {
      fecha,
      totalGeneral,
      porMetodo,
      porBarbero,
      totalCitas: citas.length,
    };
  }
}