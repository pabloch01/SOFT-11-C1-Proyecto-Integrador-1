// Servicio: contiene la LÓGICA y las consultas a la base de datos.
// El controlador solo recibe la solicitud y llama a estos métodos.
import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { Colaborador, ColaboradorDocument, MAXIMO_CENTROS_DIRECTOR } from './schemas/colaborador.schema';
import { CrearColaboradorDto } from './dto/crear-colaborador.dto';
import { ActualizarColaboradorDto } from './dto/actualizar-colaborador.dto';
import { ListarColaboradoresDto } from './dto/listar-colaboradores.dto';
import { CentrosEducativosService } from '../centros-educativos/centros-educativos.service';

@Injectable()
export class ColaboradoresService {
  constructor(
    @InjectModel(Colaborador.name) private readonly colaboradorModel: Model<Colaborador>,
    // Servicio de la otra colección: revisa que los centros asignados existan
    private readonly centrosEducativosService: CentrosEducativosService,
  ) {}

  // RF-004: registrar un colaborador con su rol (POST /colaboradores)
  async crear(datos: CrearColaboradorDto) {
    this.validarCorreoSegunRol(datos.rol, datos.correo);
    if (datos.rol === 'director') {
      await this.centrosEducativosService.verificarExisten(datos.centrosAsignados ?? []);
    }

    // Cada rol guarda solo lo que le corresponde
    const colaborador = new this.colaboradorModel({
      nombre: datos.nombre,
      correo: datos.correo,
      rol: datos.rol,
      zonas: datos.rol === 'tecnico' ? datos.zonas : [],
      centrosAsignados: datos.rol === 'director' ? datos.centrosAsignados : [],
    });

    // La contraseña temporal se guarda cifrada (hash), nunca en texto plano.
    // El administrador general no tiene contraseña: entra con el sistema del MEP (RF-016).
    if (datos.rol !== 'administrador_general' && datos.contrasena) {
      colaborador.contrasenaHash = await bcrypt.hash(datos.contrasena, 10);
    }

    await this.guardar(colaborador);
    return this.sinContrasena(colaborador);
  }

  // RF-004: listar los colaboradores, con filtro opcional por rol (GET /colaboradores?rol=)
  listar({ rol }: ListarColaboradoresDto) {
    const filtro = rol ? { rol } : {};
    // contrasenaHash tiene select: false, así que nunca se incluye en la lista
    return this.colaboradorModel.find(filtro).sort({ nombre: 1 });
  }

  // RF-004 y RF-008: actualizar los datos, el rol, las zonas o los centros (PATCH /colaboradores/:id)
  async actualizar(id: string, datos: ActualizarColaboradorDto) {
    this.validarId(id);

    if (Object.keys(datos).length === 0) {
      throw new BadRequestException('Envíe al menos un campo para actualizar.');
    }

    // Se pide también el hash para saber si el colaborador ya tiene contraseña
    const colaborador = await this.colaboradorModel.findById(id).select('+contrasenaHash');
    if (!colaborador) {
      throw new NotFoundException('Colaborador no encontrado.');
    }

    // Se aplican solo los campos que llegaron
    const { contrasena, ...cambios } = datos;
    colaborador.set(cambios);

    // Con el documento completo se revisan las reglas que dependen del rol
    this.validarCorreoSegunRol(colaborador.rol, colaborador.correo);
    this.validarAsignacionSegunRol(colaborador);
    if (colaborador.rol === 'director') {
      await this.centrosEducativosService.verificarExisten(colaborador.centrosAsignados.map((centro) => String(centro)));
    }

    if (colaborador.rol === 'administrador_general') {
      colaborador.contrasenaHash = undefined;
    } else if (contrasena) {
      colaborador.contrasenaHash = await bcrypt.hash(contrasena, 10);
    } else if (!colaborador.contrasenaHash) {
      // Un administrador que pasa a técnico o director no tenía contraseña
      throw new BadRequestException('Escriba una contraseña temporal para el colaborador.');
    }

    await this.guardar(colaborador);
    return this.sinContrasena(colaborador);
  }

  // El administrador general debe usar un correo institucional (RF-016)
  private validarCorreoSegunRol(rol: string, correo: string) {
    if (rol === 'administrador_general' && !correo.toLowerCase().endsWith('@mep.go.cr')) {
      throw new BadRequestException('El administrador general debe usar un correo @mep.go.cr.');
    }
  }

  // Técnico: al menos una zona. Director: de 1 a 3 centros. Lo que no le corresponde al rol se vacía.
  private validarAsignacionSegunRol(colaborador: ColaboradorDocument) {
    if (colaborador.rol === 'tecnico') {
      colaborador.centrosAsignados = [];
      if (colaborador.zonas.length === 0) {
        throw new BadRequestException('Marque al menos una provincia para el técnico.');
      }
      if (new Set(colaborador.zonas).size < colaborador.zonas.length) {
        throw new BadRequestException('Hay provincias repetidas.');
      }
    } else if (colaborador.rol === 'director') {
      colaborador.zonas = [];
      const centros = colaborador.centrosAsignados.map((centro) => String(centro));
      if (centros.length === 0 || centros.length > MAXIMO_CENTROS_DIRECTOR) {
        throw new BadRequestException(`Un director debe tener de 1 a ${MAXIMO_CENTROS_DIRECTOR} centros educativos.`);
      }
      if (new Set(centros).size < centros.length) {
        throw new BadRequestException('Hay centros repetidos.');
      }
    } else {
      colaborador.zonas = [];
      colaborador.centrosAsignados = [];
    }
  }

  // Guarda el documento y traduce los errores de MongoDB a respuestas claras
  private async guardar(colaborador: ColaboradorDocument) {
    try {
      await colaborador.save();
    } catch (error: any) {
      // 11000 = valor duplicado en un campo unique (el correo)
      if (error.code === 11000) {
        throw new ConflictException('Ya existe un colaborador con ese correo.');
      }
      // Reglas del esquema (enum, match, tipos): 400 en lugar de 500
      if (error.name === 'ValidationError' || error.name === 'CastError') {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  // Devuelve el colaborador SIN el hash de la contraseña
  private sinContrasena(colaborador: ColaboradorDocument) {
    const { contrasenaHash: _omitida, ...colaboradorSinClave } = colaborador.toObject();
    return colaboradorSinClave;
  }

  // Un _id de MongoDB tiene 24 caracteres hexadecimales.
  // Sin esta validación, un id como "123" provoca un error 500.
  private validarId(id: string) {
    if (!isValidObjectId(id)) {
      throw new BadRequestException('El identificador no es válido.');
    }
  }
}
