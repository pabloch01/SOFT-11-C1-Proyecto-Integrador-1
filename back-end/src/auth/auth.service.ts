// Servicio de autenticación (RF-016): revisa las credenciales y crea el token JWT
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { Colaborador, ColaboradorDocument } from '../colaboradores/schemas/colaborador.schema';
import { LoginDto } from './dto/login.dto';
import { LoginMepDto } from './dto/login-mep.dto';
import { UsuarioSesion } from '../common/decorators/usuario.decorator';

@Injectable()
export class AuthService {
  constructor(
    // auth no tiene colección propia: usa la de colaboradores
    @InjectModel(Colaborador.name) private readonly colaboradorModel: Model<Colaborador>,
    private readonly jwtService: JwtService,
  ) {}

  // Técnicos y directores: correo y contraseña (POST /auth/login)
  async login({ correo, contrasena }: LoginDto) {
    // contrasenaHash tiene select: false; aquí se pide porque hay que compararla
    const colaborador = await this.colaboradorModel
      .findOne({ correo: correo.toLowerCase() })
      .select('+contrasenaHash');

    // bcrypt.compare cifra la contraseña recibida y la compara con el hash guardado.
    // El mensaje es el mismo si falla el correo o la contraseña: así no se revela qué correos existen.
    const valido = colaborador?.contrasenaHash && (await bcrypt.compare(contrasena, colaborador.contrasenaHash));
    if (!colaborador || !valido) {
      throw new UnauthorizedException('Correo o contraseña incorrectos.');
    }
    return this.crearSesion(colaborador);
  }

  // Jefatura: correo @mep.go.cr de un administrador general (POST /auth/mep).
  // En el sistema real, aquí se recibiría la respuesta del sistema del MEP; en el proyecto se simula.
  async loginMep({ correo }: LoginMepDto) {
    const colaborador = await this.colaboradorModel.findOne({
      correo: correo.toLowerCase(),
      rol: 'administrador_general',
    });
    if (!colaborador) {
      throw new UnauthorizedException('El correo no pertenece a un administrador general de SICEN.');
    }
    return this.crearSesion(colaborador);
  }

  // Datos del usuario de la sesión (GET /auth/perfil)
  async perfil(usuario: UsuarioSesion) {
    const colaborador = await this.colaboradorModel.findById(usuario.sub);
    if (!colaborador) {
      // El colaborador se eliminó después de iniciar sesión
      throw new UnauthorizedException('La sesión ya no es válida. Inicie sesión de nuevo.');
    }
    return colaborador;      // sin contrasenaHash (select: false)
  }

  // Crea el token con los datos mínimos del usuario (nunca la contraseña)
  private async crearSesion(colaborador: ColaboradorDocument) {
    const datosToken: UsuarioSesion = {
      sub: colaborador._id.toString(),
      nombre: colaborador.nombre,
      rol: colaborador.rol,
    };
    const token = await this.jwtService.signAsync(datosToken);
    return { token, nombre: colaborador.nombre, rol: colaborador.rol };
  }
}
