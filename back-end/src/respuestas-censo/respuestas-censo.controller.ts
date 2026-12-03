// Controlador de respuestas de censo.
// Sus endpoints (RF-008 a RF-013: listar, ver, guardar avance, enviar, devolver y aceptar)
// se agregan en el siguiente ciclo. Por ahora los documentos los crea el módulo de censos.
import { Controller } from '@nestjs/common';
import { RespuestasCensoService } from './respuestas-censo.service';

@Controller('respuestas-censo')
export class RespuestasCensoController {
  constructor(private readonly respuestasCensoService: RespuestasCensoService) {}
}
