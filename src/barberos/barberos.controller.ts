import { Controller, Get, Post, Patch, Delete, Param, Body } from '@nestjs/common';
import { BarberosService } from './barberos.service';
import { CreateBarberoDto } from './dto/create-barbero.dto';
import { UpdateBarberoDto } from './dto/update-barbero.dto';

@Controller('barberos')
export class BarberosController {
  constructor(private readonly barberosService: BarberosService) {}

  @Get()
  findAll() {
    return this.barberosService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.barberosService.findOne(+id);
  }

  @Post()
  create(@Body() dto: CreateBarberoDto) {
    return this.barberosService.create(dto);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateBarberoDto) {
    return this.barberosService.update(+id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.barberosService.remove(+id);
  }
}