import { Injectable, InternalServerErrorException, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class ContabilidadService {
  constructor(private readonly dataSource: DataSource) {}

  async registrarPago(citaId: number, datos: any) {
    const { precio, porcentajeComision, metodoPago, propina, puntos, barberoId } = datos;

    if (!precio || !porcentajeComision || !metodoPago || !barberoId) {
      throw new BadRequestException('Faltan datos requeridos para procesar el pago.');
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const porcentaje = parseFloat(porcentajeComision) / 100;
      const montoBarbero = precio * porcentaje;
      const montoEmpresa = precio - montoBarbero;

      await queryRunner.manager.query(
        'UPDATE citas SET estado = ? WHERE id = ?',
        ['pagada', citaId]
      );

      await queryRunner.manager.query(
        `INSERT INTO transacciones (cita_id, monto_total, metodo_pago, propina, puntos_ganados) 
         VALUES (?, ?, ?, ?, ?)`,
        [citaId, precio, metodoPago, propina || 0, puntos || 0]
      );

      await queryRunner.manager.query(
        `INSERT INTO comisiones (barbero_id, cita_id, monto_barbero, monto_empresa) 
         VALUES (?, ?, ?, ?)`,
        [barberoId, citaId, montoBarbero, montoEmpresa]
      );

      await queryRunner.commitTransaction();
      return { success: true, message: '¡Pago procesado con éxito y caja cuadrada!' };

    } catch (error) {
      await queryRunner.rollbackTransaction();
      console.error('Error procesando el pago en el servicio:', error);
      throw new InternalServerErrorException('No se pudo procesar el pago en la base de datos.');
    } finally {
      await queryRunner.release();
    }
  }

  async calcularCuadreHoy() {
    try {
      const resBarberos = await this.dataSource.query(`
        SELECT b.nombre, CAST(COUNT(c.id) AS SIGNED) as servicios, COALESCE(SUM(c.monto_barbero), 0) as total_barbero
        FROM comisiones c
        INNER JOIN barberos b ON c.barbero_id = b.id
        WHERE DATE(c.fecha) = CURDATE()
        GROUP BY b.id, b.nombre;
      `);

      const resTotales = await this.dataSource.query(`
        SELECT 
          COALESCE(SUM(monto_barbero), 0) as total_profesionales, 
          COALESCE(SUM(monto_empresa), 0) as total_caja
        FROM comisiones
        WHERE DATE(fecha) = CURDATE();
      `);

      const resMetodos = await this.dataSource.query(`
        SELECT metodo_pago, COALESCE(SUM(monto_total), 0) as total
        FROM transacciones
        WHERE DATE(fecha) = CURDATE()
        GROUP BY metodo_pago;
      `);

      const resPropinas = await this.dataSource.query(`
        SELECT COALESCE(SUM(propina), 0) as total_propinas 
        FROM transacciones 
        WHERE DATE(fecha) = CURDATE();
      `);

      const profesionales = parseFloat(resTotales[0]?.total_profesionales || 0);
      const cajaNegocio = parseFloat(resTotales[0]?.total_caja || 0);
      const propinas = parseFloat(resPropinas[0]?.total_propinas || 0);
      const subtotal = profesionales + cajaNegocio;
      const granTotal = subtotal + propinas;

      return {
        barberos: resBarberos,
        resumen: { totalProfesionales: profesionales, totalCaja: cajaNegocio, propina: propinas, subtotal, totalGeneral: granTotal },
        metodosPago: resMetodos
      };

    } catch (error) {
      console.error('Error generando cuadre diario:', error);
      throw new InternalServerErrorException('Error al calcular el cuadre contable del día.');
    }
  }
}