import { CreateCitaDto } from './create-cita.dto';

export class UpdateCitaDto implements Partial<CreateCitaDto> {
  clienteNombre?: string;
  clienteTelefono?: string;
  barbero?: string;
  servicio?: string;
  fechaHora?: Date;
  estado?: string;
}