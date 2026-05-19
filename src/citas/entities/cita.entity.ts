import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity()
export class Cita {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  clienteNombre!: string;

  @Column()
  clienteTelefono!: string;

  @Column()
  barbero!: string;

  @Column()
  servicio!: string;

  @Column({ type: 'timestamp' })
  fechaHora!: Date;

  @Column({ default: 'pendiente' })
  estado!: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  precio!: number | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  ganancia!: number | null;

  @Column({ type: 'varchar', nullable: true, default: null })
metodoPago!: string | null;

  @Column({ type: 'int', nullable: true })
  puntos!: number | null;

  @CreateDateColumn()
  creadoEn!: Date;

  @Column({ type: 'bigint', nullable: true })
telegramChatId!: number | null;

@Column({ default: false })
notificado!: boolean;
}