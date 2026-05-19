import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() body: { name: string; email: string; password: string; role: string }) {
    return this.authService.register(body.name, body.email, body.password, body.role);
  }

  @Post('login')
  async login(@Body() body: { email: string; password: string }) {
    return this.authService.login(body.email, body.password);
  }

  @Post('registro-cliente')
  async registerCliente(@Body() body: { name: string; telefono: string }) {
    return this.authService.registerCliente(body.name, body.telefono);
  }

  @Post('login-cliente')
  async loginCliente(@Body() body: { telefono: string }) {
    return this.authService.loginCliente(body.telefono);
  }
}