import { Injectable, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
  ) {}

  async register(name: string, email: string, password: string, role: string = 'recepcion') {
    const userExists = await this.usersService.findByEmail(email);
    if (userExists) throw new BadRequestException('User already exists');
    const hashedPassword = await bcrypt.hash(password, 10);
    await this.usersService.create({ name, email, password: hashedPassword, role });
    return { message: 'User created successfully' };
  }

async registerCliente(name: string, telefono: string) {
    const email = `${telefono}@cliente.barber`;
    const userExists = await this.usersService.findByEmail(email);
    if (userExists) throw new BadRequestException('Este número ya está registrado');
    const hashedPassword = await bcrypt.hash(telefono, 10);
    await this.usersService.create({ name, email, password: hashedPassword, role: 'cliente', telefono });
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new BadRequestException('Error al crear usuario');
    const payload = { sub: user.id, email: user.email, name: user.name, role: user.role };
    return { access_token: this.jwtService.sign(payload) };
  }

  async loginCliente(telefono: string) {
  const email = `${telefono}@cliente.barber`;
  const user = await this.usersService.findByEmail(email);
  if (!user) throw new UnauthorizedException('Número no registrado');
  console.log('USUARIO ENCONTRADO:', user.name); // 👈 agrega esto
  const payload = { sub: user.id, email: user.email, name: user.name, role: user.role };
  return { 
    access_token: this.jwtService.sign(payload),
    name: user.name
  };
}
  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) throw new UnauthorizedException('Invalid credentials');
    const payload = { sub: user.id, email: user.email, name: user.name, role: user.role };
    return { access_token: this.jwtService.sign(payload) };
  }
}