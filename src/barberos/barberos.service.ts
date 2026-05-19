import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { CreateBarberoDto } from './dto/create-barbero.dto';
import { UpdateBarberoDto } from './dto/update-barbero.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class BarberosService {
  constructor(
    @InjectRepository(User)
    private usersRepository: Repository<User>,
  ) {}

  async findAll(): Promise<User[]> {
    return this.usersRepository.find({ where: { role: 'barbero' } });
  }

  async findOne(id: number): Promise<User> {
    const barbero = await this.usersRepository.findOne({
      where: { id, role: 'barbero' },
    });
    if (!barbero) throw new NotFoundException(`Barbero #${id} no encontrado`);
    return barbero;
  }

  async create(dto: CreateBarberoDto): Promise<User> {
    const existe = await this.usersRepository.findOne({ where: { email: dto.email } });
    if (existe) throw new ConflictException('Ya existe un usuario con ese email');

    const hashed = await bcrypt.hash(dto.password, 10);
    const barbero = this.usersRepository.create({
      ...dto,
      password: hashed,
      role: 'barbero',
    });
    return this.usersRepository.save(barbero);
  }

  async update(id: number, dto: UpdateBarberoDto): Promise<User> {
    const barbero = await this.findOne(id);
    Object.assign(barbero, dto);
    return this.usersRepository.save(barbero);
  }

  async remove(id: number): Promise<void> {
    const barbero = await this.findOne(id);
    await this.usersRepository.remove(barbero);
  }
}