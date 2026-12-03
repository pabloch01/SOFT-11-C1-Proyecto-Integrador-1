# SICEN — Sistema de Gestión de Censos Escolares

Aplicación web para que la Dirección de Planificación del Ministerio de Educación Pública (MEP) de Costa Rica gestione los censos escolares: la Jefatura crea los formularios censales y configura los censos, los directores completan y remiten los formularios de sus centros educativos, y los técnicos de la DAE los revisan, los aceptan o los devuelven para corrección.

Proyecto individual del curso **SOFT-11 Proyecto Integrador 1** (Universidad Cenfotec, 2026-C2).

---

## Contenido

1. [Funcionalidades por rol](#funcionalidades-por-rol)
2. [Tecnologías](#tecnologías)
3. [Estructura del repositorio](#estructura-del-repositorio)
4. [Requisitos previos](#requisitos-previos)
5. [Instalación y configuración](#instalación-y-configuración)
6. [Ejecución](#ejecución)
7. [Primer ingreso al sistema](#primer-ingreso-al-sistema)
8. [Comandos disponibles](#comandos-disponibles)
9. [API REST](#api-rest)
10. [Pruebas](#pruebas)
11. [Solución de problemas](#solución-de-problemas)
12. [Documentación del proyecto](#documentación-del-proyecto)

---

## Funcionalidades por rol

| Rol | Ingreso | Puede hacer |
|---|---|---|
| **Administrador general** (Jefatura de la DAE) | Correo `@mep.go.cr`, sin contraseña de SICEN (autenticación del MEP, simulada en el proyecto) | Registrar colaboradores y asignar roles, zonas o centros (RF-004, RF-008); crear, modificar y eliminar formularios censales con sus preguntas (RF-001 a RF-003); configurar censos y abrirlos, pausarlos o cerrarlos (RF-005, RF-006); ver las métricas del panel (RF-007) |
| **Técnico de la DAE** | Correo y contraseña | Ver solo los centros de sus provincias (RF-008); revisar los formularios remitidos y aceptarlos o devolverlos con un motivo de corrección (RF-010 a RF-013) |
| **Director de centro educativo** | Correo y contraseña | Ver los censos de sus centros (hasta 3) según la oferta educativa (RF-014); completar los formularios con los datos precargados del centro, guardar el avance y remitirlos (RF-009, RF-015) |

Estados de un formulario asignado (RF-012): **borrador → en registro → en revisión → aceptado**, o **en revisión → en subsane → en revisión** cuando el técnico lo devuelve.

---

## Tecnologías

| Capa | Tecnología | Versión |
|---|---|---|
| Front-end | HTML, CSS y JavaScript (sin framework) | HTML5, CSS3, ES6+ |
| | Bootstrap (desde CDN) | 5.3.6 |
| | SweetAlert2 (desde CDN) | 11 |
| | Font Awesome (desde CDN) | 6.5.1 |
| Back-end | Node.js | 24 (LTS) |
| | NestJS (`@nestjs/core`, `@nestjs/common`, `@nestjs/platform-express`) | 12 |
| | TypeScript | 6 |
| | Mongoose y `@nestjs/mongoose` | 9.13 y 12.0 |
| | `@nestjs/config` (variables de entorno) | 12.1 |
| | `@nestjs/jwt` (sesión con token JWT) | 12.0 |
| | `bcrypt` (contraseñas cifradas) | 6.0 |
| | `class-validator`, `class-transformer`, `@nestjs/mapped-types` (validación de datos) | 0.15, 0.5, 12.0 |
| Base de datos | MongoDB Atlas | Plan gratuito |

Arquitectura: cliente-servidor de tres capas organizada con el patrón **MVC**. La vista es el front-end; el controlador son los controladores, guards y DTO de NestJS; el modelo son los servicios (lógica) y los schemas de Mongoose (datos).

---

## Estructura del repositorio

```
SOFT-11-C1-Proyecto-Integrador-1/
├── front-end/                 Vista: pantallas HTML, estilos y JavaScript
│   ├── index.html             Portada: elegir el perfil de ingreso
│   ├── login.html             Ingreso de técnicos y directores
│   ├── login-admin.html       Ingreso de la Jefatura (correo @mep.go.cr)
│   ├── dashboard-admin.html   Panel de métricas del administrador
│   ├── colaborador-listar.html
│   ├── formulario-registrar.html
│   ├── censo-listar.html
│   ├── dashboard-tecnico.html
│   ├── dashboard-director.html
│   ├── css/
│   └── js/
│       ├── api.js             Dirección de la API, sesión y peticiones compartidas
│       ├── validaciones.js    Validaciones y mensajes compartidos
│       └── ...                Un archivo por pantalla
├── back-end/                  API REST con NestJS
│   ├── src/
│   │   ├── auth/              Inicio de sesión y perfil
│   │   ├── colaboradores/
│   │   ├── centros-educativos/
│   │   ├── formularios/
│   │   ├── censos/
│   │   ├── respuestas-censo/
│   │   ├── common/            Guards (token y rol), decoradores y validadores
│   │   ├── seeders/           Datos iniciales
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── .env.example           Plantilla de las variables de entorno
│   ├── pruebas.http           Peticiones de prueba
│   └── package.json
├── documentacion/             ERS, Especificación de diseño, matriz de trazabilidad y diagramas
└── README.md
```

Cada recurso de `src/` tiene su controlador, servicio, módulo, `dto/` y `schemas/`.

**Ramas:** `main` contiene la versión estable del sistema y de la documentación. `feature` mantiene una copia de esa versión; las correcciones se hacen en `feature` y luego se integran a `main` mediante un merge.

---

## Requisitos previos

- [Node.js 24 LTS](https://nodejs.org/) (incluye npm). Verifique con `node -v` y `npm -v`.
- [Git](https://git-scm.com/).
- Una cuenta de [MongoDB Atlas](https://www.mongodb.com/atlas) con un clúster (el plan gratuito es suficiente).
- [Visual Studio Code](https://code.visualstudio.com/) con la extensión **Live Server** (para abrir el front-end).
- Opcional: la extensión **Thunder Client** para probar la API.
- Opcional: Nest CLI (`npm i -g @nestjs/cli`), solo para generar recursos nuevos. Para instalar y ejecutar el proyecto no es necesario.

---

## Instalación y configuración

### 1. Clonar el repositorio

```bash
git clone https://github.com/pabloch01/SOFT-11-C1-Proyecto-Integrador-1.git
cd SOFT-11-C1-Proyecto-Integrador-1
```

### 2. Instalar las dependencias del back-end

```bash
cd back-end
npm install
```

`npm install` instala todo lo que indica `package.json`. Como referencia, las dependencias propias del proyecto se agregaron con:

```bash
npm install @nestjs/mongoose mongoose @nestjs/config @nestjs/jwt @nestjs/mapped-types class-validator class-transformer bcrypt
npm install -D @types/bcrypt
```

El front-end no se instala: Bootstrap, SweetAlert2 y Font Awesome se cargan desde CDN.

### 3. Preparar MongoDB Atlas

1. Cree un clúster y un usuario de base de datos (**Database Access**).
2. En **Network Access**, agregue su IP o elija **Allow Access from Anywhere**. Esto solo afecta al servidor de SICEN; los usuarios del sistema no necesitan registrar su IP.
3. Copie la cadena de conexión (**Connect → Drivers**).

### 4. Crear el archivo `.env`

Dentro de `back-end/`, copie la plantilla:

```bash
cp .env.example .env          # en Windows (PowerShell): Copy-Item .env.example .env
```

Complete sus datos:

| Variable | Descripción | Ejemplo |
|---|---|---|
| `MONGODB_URI` | Cadena de conexión de Atlas, con el nombre de la base de datos `sicen` | `mongodb+srv://usuario:clave@cluster.mongodb.net/sicen?retryWrites=true&w=majority` |
| `PORT` | Puerto de la API | `3000` |
| `JWT_SECRET` | Clave larga y aleatoria para firmar los tokens | Generar con el comando de abajo |
| `JWT_EXPIRES_IN` | Duración de la sesión | `8h` |

Para generar `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> **Importante:** el archivo `.env` contiene la contraseña de la base de datos y la clave de los tokens. Está en `.gitignore` y **nunca** debe subirse al repositorio.

### 5. Cargar los datos iniciales

Con el servidor detenido, en `back-end/`:

```bash
npm run seed
```

Carga en Atlas:

- los **9 centros educativos** precargados (RF-015). Los centros no se registran desde SICEN: son datos del MEP. Los códigos presupuestarios y algunos datos son ficticios, de ejemplo;
- el **primer administrador general**: `jefatura.dae@mep.go.cr`;
- **2 formularios plantilla**: *Censo Matrícula Inicial* e *Infraestructura Física Escolar*.

Puede ejecutarse varias veces: no duplica datos ni cambia los identificadores existentes.

---

## Ejecución

### Back-end (API)

En `back-end/`:

```bash
npm run start:dev
```

Debe mostrar `Servidor corriendo en http://localhost:3000`. El modo `start:dev` reinicia el servidor cada vez que se guarda un archivo. Para detenerlo: `Ctrl + C`.

### Front-end

1. Abra la carpeta del repositorio en VS Code.
2. Haga clic derecho sobre `front-end/index.html` → **Open with Live Server**.
3. Se abre `http://127.0.0.1:5500/front-end/index.html`.

El front-end se comunica con la API en la dirección definida una sola vez en `front-end/js/api.js`:

```js
const API_URL = "http://localhost:3000";
```

---

## Primer ingreso al sistema

1. En `index.html`, elija **Jefatura de la DAE** e ingrese con `jefatura.dae@mep.go.cr` (la autenticación del MEP está simulada).
2. En **Colaboradores**, registre técnicos (con sus provincias) y directores (con 1 a 3 centros), cada uno con una contraseña temporal (mínimo 8 caracteres, con letras y números).
3. En **Formularios**, revise las plantillas o cree formularios nuevos y publíquelos.
4. En **Censos**, cree un censo con formularios publicados y centros, y cámbielo a **Abierto**.
5. Ingrese como director (`login.html`) para completar y remitir los formularios, y como técnico para revisarlos.

---

## Comandos disponibles

En `back-end/`:

| Comando | Descripción |
|---|---|
| `npm install` | Instala las dependencias |
| `npm run start:dev` | Ejecuta la API en modo desarrollo (se reinicia al guardar) |
| `npm run start` | Ejecuta la API sin reinicio automático |
| `npm run build` | Compila el proyecto en `dist/` |
| `npm run start:prod` | Ejecuta la versión compilada (`dist/main`) |
| `npm run seed` | Carga los datos iniciales (con el servidor detenido) |

---

## API REST

Todas las rutas reciben y responden JSON. Salvo el inicio de sesión, todas exigen el encabezado `Authorization: Bearer <token>` y verifican el rol.

| Recurso | Método y ruta | Rol |
|---|---|---|
| Autenticación | `POST /auth/login` · `POST /auth/mep` | Público |
| | `GET /auth/perfil` | Todos |
| Colaboradores | `POST /colaboradores` · `GET /colaboradores?rol=` · `PATCH /colaboradores/:id` | Administrador |
| Centros educativos | `GET /centros-educativos?provincia=&oferta=` | Administrador |
| | `GET /centros-educativos/asignados` | Técnico, Director |
| | `GET /centros-educativos/:id` | Todos (solo sus centros) |
| Formularios | `GET /formularios?estado=&oferta=` · `GET /formularios/:id` · `POST /formularios` · `PATCH /formularios/:id` · `DELETE /formularios/:id` | Administrador |
| Censos | `GET /censos?estado=` · `GET /censos/metricas` · `GET /censos/:id` · `POST /censos` · `PATCH /censos/:id` · `PATCH /censos/:id/estado` | Administrador |
| Respuestas de censo | `GET /respuestas-censo?censo=&centro=&estado=` | Todos (cada rol ve lo suyo) |
| | `GET /respuestas-censo/:id` | Técnico, Director |
| | `PATCH /respuestas-censo/:id` · `PATCH /respuestas-censo/:id/enviar` | Director |
| | `PATCH /respuestas-censo/:id/devolver` · `PATCH /respuestas-censo/:id/aceptar` | Técnico |

Códigos de respuesta: 200 consulta o actualización correcta · 201 creado · 400 datos con formato incorrecto · 401 sin token o token no válido · 403 rol sin permiso · 404 no existe · 409 conflicto con una regla de negocio (correo repetido, censo cerrado, cambio de estado no permitido, formulario en uso).

---

## Pruebas

- **Thunder Client** (VS Code): inicie sesión con `POST /auth/mep` o `POST /auth/login`, copie el `token` y úselo en **Auth → Bearer** en las demás peticiones.
- **`back-end/pruebas.http`**: peticiones de ejemplo de colaboradores. Agregue el encabezado `Authorization: Bearer <token>`.
- **Navegador**: en DevTools → Network → Fetch/XHR se ve cada petición con su método, código de estado, datos enviados y respuesta.

---

## Solución de problemas

| Problema | Causa y solución |
|---|---|
| `Falta JWT_SECRET en el archivo .env.` al iniciar | Falta la variable en `back-end/.env`: agréguela (ver el paso 4). |
| El servidor no conecta con Atlas | Su IP no está autorizada: agréguela en **Network Access**. Revise también usuario y contraseña en `MONGODB_URI`. |
| `EADDRINUSE: address already in use :::3000` | Otro proceso usa el puerto 3000. En PowerShell: `netstat -ano \| findstr :3000` y `taskkill /PID <número> /F`. |
| `npm error ENOENT ... package.json` | El comando se ejecutó en la raíz del repositorio: entre primero a `back-end/`. |
| "Sin conexión con el servidor" en el navegador | La API no está corriendo: ejecute `npm run start:dev`. |
| La pantalla vuelve a `index.html` | No hay sesión iniciada o el rol no puede usar esa pantalla: ingrese con el perfil correcto. |
| "Sesión vencida" | El token expiró (duración de `JWT_EXPIRES_IN`): inicie sesión otra vez. |

---

## Documentación del proyecto

La carpeta `documentacion/` contiene la documentación del proyecto en formato PDF:

- Especificación de requerimientos de software (ERS).
- Especificación de diseño de software (arquitectura, base de datos, API y tecnologías).
- Matriz de trazabilidad (requerimientos → historias de usuario → endpoints → pantallas).

---

**Autor:** Pablo Andrés Chinchilla Moya · **Curso:** SOFT-11 Proyecto Integrador 1, Universidad Cenfotec · **Docente:** Verónica Mora Lezcano
