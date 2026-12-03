// Gestión de censos (RF-005 y RF-006)
// Lista los censos, permite buscarlos, crear uno nuevo, duplicarlo y configurar sus
// fechas, estado, formularios asociados y centros educativos asignados.
// Los datos se leen y se guardan en el servidor (API_URL y la sesión vienen de api.js).
// Solo el administrador general puede usar esta pantalla.


// 1. Selección de elementos del DOM

// Lista de censos
const inputBuscarCenso = document.getElementById("buscarCenso");
const btnNuevoCenso = document.getElementById("btnNuevoCenso");
const cuerpoTablaCensos = document.getElementById("cuerpoTablaCensos");
const textoResumenCensos = document.getElementById("resumenCensos");

// Configuración del censo
const formCenso = document.getElementById("formCenso");
const tituloConfiguracion = document.getElementById("tituloConfiguracion");
const inputNombreCenso = document.getElementById("nombreCenso");
const inputFechaApertura = document.getElementById("fechaApertura");
const inputFechaCierre = document.getElementById("fechaCierre");
const selectEstadoCenso = document.getElementById("estadoCenso");
const contenedorBadges = document.getElementById("contenedorBadges");
const selectFormulario = document.getElementById("selectFormulario");
const btnVincular = document.getElementById("btnVincular");
const grupoCentros = document.getElementById("grupoCentros");
const btnMarcarTodos = document.getElementById("btnMarcarTodos");
const btnCancelar = document.getElementById("btnCancelar");
const btnGuardarCenso = document.getElementById("btnGuardarCenso");


// 2. Datos (todos vienen del servidor)
const MAXIMO_FORMULARIOS = 14;

// Cambios de estado permitidos (tabla 5.7 del diseño, igual que en el servidor):
// nuevo estado → estados desde los que se puede llegar
const transicionesCenso = {
    abierto: ["borrador", "pausado"],
    pausado: ["abierto"],
    cerrado: ["abierto", "pausado"]
};

// Estados en los que se puede modificar la configuración
const estadosEditables = ["borrador", "pausado"];

let formulariosDisponibles = [];   // formularios publicados (GET /formularios?estado=publicado)
let centrosDisponibles = [];       // GET /centros-educativos
let censos = [];                   // GET /censos

let censoCargado = null;           // censo como lo devolvió el servidor (null = censo nuevo)
let idEnEdicion = null;            // su _id (null = censo nuevo)
let formulariosVinculados = [];    // _id de los formularios del censo que se está configurando


// 3. Utilidades

// Busca un elemento por su _id en una lista. Devuelve null si no existe.
function buscarEnLista(lista, id) {
    for (const elemento of lista) {
        if (elemento._id === id) {
            return elemento;
        }
    }
    return null;
}

// El servidor guarda las fechas como "2026-12-10T00:00:00.000Z"; los input date usan "2026-12-10"
function fechaParaInput(fechaIso) {
    return fechaIso.slice(0, 10);
}


// 4. Tabla de censos (elementos creados con JS)
function crearFilaCenso(censo) {
    const fila = document.createElement("tr");
    if (censo._id === idEnEdicion) {
        fila.classList.add("fila-seleccionada");
    }

    const celdaNombre = document.createElement("th");
    celdaNombre.scope = "row";
    celdaNombre.textContent = censo.nombre;

    const celdaEstado = document.createElement("td");
    celdaEstado.appendChild(crearBadgeEstado(censo.estado));

    const celdaFormularios = document.createElement("td");
    celdaFormularios.textContent = censo.formularios.length + " asociado(s)";

    const celdaApertura = document.createElement("td");
    celdaApertura.textContent = formatearFecha(fechaParaInput(censo.fechaApertura));

    const celdaCierre = document.createElement("td");
    celdaCierre.textContent = formatearFecha(fechaParaInput(censo.fechaCierre));

    const celdaAcciones = document.createElement("td");
    celdaAcciones.className = "text-end text-nowrap";

    const btnConfigurar = document.createElement("button");
    btnConfigurar.type = "button";
    btnConfigurar.className = "btn-enlace";
    btnConfigurar.textContent = "Configurar";
    btnConfigurar.setAttribute("aria-label", "Configurar " + censo.nombre);
    btnConfigurar.addEventListener("click", function () {
        cargarCenso(censo._id);
    });

    const btnDuplicar = document.createElement("button");
    btnDuplicar.type = "button";
    btnDuplicar.className = "btn-enlace ms-2";
    btnDuplicar.textContent = "Duplicar";
    btnDuplicar.setAttribute("aria-label", "Duplicar " + censo.nombre);
    btnDuplicar.addEventListener("click", function () {
        duplicarCenso(censo._id);
    });

    celdaAcciones.append(btnConfigurar, btnDuplicar);
    fila.append(celdaNombre, celdaEstado, celdaFormularios, celdaApertura, celdaCierre, celdaAcciones);
    return fila;
}

// Muestra un mensaje en la tabla (cargando o error)
function mostrarMensajeTabla(texto) {
    cuerpoTablaCensos.innerHTML = "";
    const fila = document.createElement("tr");
    const celda = document.createElement("td");
    celda.colSpan = 6;
    celda.className = "text-center texto-secundario";
    celda.textContent = texto;
    fila.appendChild(celda);
    cuerpoTablaCensos.appendChild(fila);
    textoResumenCensos.textContent = "";
}

// Muestra los censos cuyo nombre contiene el texto buscado
function mostrarCensos() {
    const textoBuscado = inputBuscarCenso.value.trim().toLowerCase();
    let cantidadMostrada = 0;

    cuerpoTablaCensos.innerHTML = "";

    for (const censo of censos) {
        if (censo.nombre.toLowerCase().includes(textoBuscado)) {
            cuerpoTablaCensos.appendChild(crearFilaCenso(censo));
            cantidadMostrada++;
        }
    }

    if (censos.length === 0) {
        mostrarMensajeTabla("Todavía no hay censos. Use \"Nuevo censo\" para crear el primero.");
    } else if (cantidadMostrada === 0) {
        mostrarMensajeTabla("No se encontraron censos con ese nombre.");
    }

    textoResumenCensos.textContent = cantidadMostrada + " de " + censos.length + " censos en este listado";
}


// 5. Peticiones al servidor

// GET genérico con el token. Devuelve los datos, o null si hubo un error (ya mostrado al usuario).
async function pedirAlServidor(ruta) {
    try {
        const respuesta = await fetch(API_URL + ruta, { headers: crearEncabezados(false) });
        const resultado = await respuesta.json();

        if (respuesta.ok === false) {
            mostrarErrorServidor(resultado);
            return null;
        }
        return resultado;

    } catch (error) {
        mostrarErrorConexion();
        return null;
    }
}

// POST o PATCH con el token. Devuelve los datos, o null si hubo un error (ya mostrado al usuario).
async function enviarAlServidor(metodo, ruta, datos) {
    try {
        const respuesta = await fetch(API_URL + ruta, {
            method: metodo,
            headers: crearEncabezados(true),
            body: JSON.stringify(datos)
        });
        const resultado = await respuesta.json();

        if (respuesta.ok === false) {
            mostrarErrorServidor(resultado);
            return null;
        }
        return resultado;

    } catch (error) {
        mostrarErrorConexion();
        return null;
    }
}

// Pide la lista de censos y la muestra
async function cargarCensos() {
    mostrarMensajeTabla("Cargando censos...");
    const resultado = await pedirAlServidor("/censos");
    if (resultado === null) {
        mostrarMensajeTabla("No se pudo cargar la lista de censos.");
        return false;
    }
    censos = resultado;
    mostrarCensos();
    return true;
}


// 6. Formularios asociados: insignias creadas con JS
function mostrarFormulariosVinculados() {
    contenedorBadges.innerHTML = "";

    if (formulariosVinculados.length === 0) {
        const mensaje = document.createElement("span");
        mensaje.className = "texto-secundario small";
        mensaje.textContent = "Ningún formulario vinculado.";
        contenedorBadges.appendChild(mensaje);
    }

    for (const idFormulario of formulariosVinculados) {
        const formulario = buscarEnLista(formulariosDisponibles, idFormulario);
        const nombre = formulario !== null ? formulario.nombre : "Formulario no disponible";

        const badge = document.createElement("span");
        badge.className = "badge-formulario aparecer";
        badge.textContent = nombre;

        // Botón para desvincular el formulario
        const btnQuitar = document.createElement("button");
        btnQuitar.type = "button";
        btnQuitar.setAttribute("aria-label", "Desvincular " + nombre);
        btnQuitar.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
        btnQuitar.addEventListener("click", function () {
            desvincularFormulario(idFormulario);
        });

        badge.appendChild(btnQuitar);
        contenedorBadges.appendChild(badge);
    }

    actualizarSelectFormularios();
}

// El select solo ofrece los formularios publicados que todavía no están vinculados
function actualizarSelectFormularios() {
    selectFormulario.innerHTML = "";

    const opcionInicial = document.createElement("option");
    opcionInicial.value = "";
    opcionInicial.textContent = "Seleccione un formulario para vincular";
    selectFormulario.appendChild(opcionInicial);

    for (const formulario of formulariosDisponibles) {
        if (formulariosVinculados.includes(formulario._id) === false) {
            const opcion = document.createElement("option");
            opcion.value = formulario._id;
            opcion.textContent = formulario.nombre;
            selectFormulario.appendChild(opcion);
        }
    }

    btnVincular.disabled = formulariosVinculados.length >= MAXIMO_FORMULARIOS;
}

function vincularFormulario() {
    if (selectFormulario.value === "") {
        selectFormulario.focus();
        return;
    }

    formulariosVinculados.push(selectFormulario.value);
    mostrarFormulariosVinculados();
    revalidar();
    selectFormulario.focus();
}

function desvincularFormulario(idFormulario) {
    formulariosVinculados = formulariosVinculados.filter(function (id) {
        return id !== idFormulario;
    });
    mostrarFormulariosVinculados();
    revalidar();
    selectFormulario.focus();
}


// 7. Centros educativos: un checkbox por centro (creados con JS)
function mostrarCentros(centrosMarcados) {
    grupoCentros.innerHTML = "";

    for (const centro of centrosDisponibles) {
        const contenedor = document.createElement("div");
        contenedor.className = "form-check";

        const casilla = document.createElement("input");
        casilla.type = "checkbox";
        casilla.className = "form-check-input";
        casilla.id = "centro-" + centro._id;
        casilla.name = "centros";
        casilla.value = centro._id;
        casilla.checked = centrosMarcados.includes(centro._id);

        const etiqueta = document.createElement("label");
        etiqueta.className = "form-check-label";
        etiqueta.htmlFor = casilla.id;
        etiqueta.textContent = centro.nombre;

        // La oferta ayuda a elegir los centros que corresponden a los formularios
        const oferta = document.createElement("span");
        oferta.className = "d-block small texto-secundario";
        oferta.textContent = centro.ofertaEducativa.join(", ");
        etiqueta.appendChild(oferta);

        contenedor.append(casilla, etiqueta);
        grupoCentros.appendChild(contenedor);
    }
}

function marcarTodosLosCentros() {
    const casillas = grupoCentros.querySelectorAll('input[type="checkbox"]');
    for (const casilla of casillas) {
        casilla.checked = true;
    }
    revalidar();
}

function obtenerCentrosMarcados() {
    const marcados = grupoCentros.querySelectorAll('input[type="checkbox"]:checked');
    const ids = [];
    for (const casilla of marcados) {
        ids.push(casilla.value);
    }
    return ids;
}


// 8. Cargar, crear y duplicar censos
// enfocar = false se usa al abrir la página, para no mover el foco sin que la persona lo pida
async function cargarCenso(id, enfocar = true) {
    const censo = await pedirAlServidor("/censos/" + id);
    if (censo === null) {
        return;
    }

    censoCargado = censo;
    idEnEdicion = censo._id;
    inputNombreCenso.value = censo.nombre;
    inputFechaApertura.value = fechaParaInput(censo.fechaApertura);
    inputFechaCierre.value = fechaParaInput(censo.fechaCierre);
    selectEstadoCenso.value = censo.estado;
    formulariosVinculados = censo.formularios.slice();      // slice() copia el arreglo

    tituloConfiguracion.textContent = "Configuración: " + censo.nombre;
    prepararFormulario(censo.centros, enfocar);
}

function nuevoCenso() {
    censoCargado = null;
    idEnEdicion = null;
    formCenso.reset();
    selectEstadoCenso.value = "borrador";
    formulariosVinculados = [];

    tituloConfiguracion.textContent = "Nuevo censo";
    prepararFormulario([], true);
}

// La copia es un censo nuevo: empieza en borrador y sin fechas, porque corresponde a otro período.
// Se guarda con POST /censos como cualquier censo nuevo.
async function duplicarCenso(id) {
    const original = await pedirAlServidor("/censos/" + id);
    if (original === null) {
        return;
    }

    censoCargado = null;
    idEnEdicion = null;
    inputNombreCenso.value = original.nombre + " (copia)";
    inputFechaApertura.value = "";
    inputFechaCierre.value = "";
    selectEstadoCenso.value = "borrador";
    formulariosVinculados = original.formularios.slice();

    tituloConfiguracion.textContent = "Nuevo censo (duplicado de " + original.nombre + ")";
    prepararFormulario(original.centros, true);
}

// Pasos comunes después de cargar datos en el formulario
function prepararFormulario(centrosMarcados, enfocar) {
    seIntentoEnviar = false;
    limpiarValidacion(formCenso);
    mostrarCentros(centrosMarcados);
    mostrarFormulariosVinculados();
    actualizarFechaMinima();
    mostrarCensos();

    if (enfocar) {
        inputNombreCenso.focus();
    }
}


// 9. Validación (las mismas reglas que revisa el servidor)
// Un censo nuevo no puede abrir en una fecha pasada; uno existente conserva su fecha
function validarFechas() {
    const apertura = inputFechaApertura.value;     // formato "AAAA-MM-DD": se compara como texto
    const cierre = inputFechaCierre.value;

    if (apertura === "") {
        marcarError(inputFechaApertura, "Fecha de apertura", "Seleccione la fecha de apertura.");
    } else if (idEnEdicion === null && apertura < obtenerFechaHoy()) {
        marcarError(inputFechaApertura, "Fecha de apertura", "La fecha de apertura de un censo nuevo no puede ser anterior a hoy.");
    } else {
        marcarCorrecto(inputFechaApertura);
    }

    if (cierre === "") {
        marcarError(inputFechaCierre, "Fecha de cierre", "Seleccione la fecha de cierre.");
    } else if (apertura !== "" && cierre <= apertura) {
        marcarError(inputFechaCierre, "Fecha de cierre", "La fecha de cierre debe ser posterior a la de apertura.");
    } else {
        marcarCorrecto(inputFechaCierre);
    }
}

// El estado solo puede cambiar según la tabla de transiciones
function validarEstado() {
    const estadoActual = censoCargado !== null ? censoCargado.estado : "borrador";
    const estadoNuevo = selectEstadoCenso.value;

    if (estadoNuevo === "") {
        marcarError(selectEstadoCenso, "Estado", "Seleccione el estado del censo.");
    } else if (estadoNuevo !== estadoActual && transicionesCenso[estadoNuevo] === undefined) {
        marcarError(selectEstadoCenso, "Estado", "Un censo no puede volver a borrador.");
    } else if (estadoNuevo !== estadoActual && transicionesCenso[estadoNuevo].includes(estadoActual) === false) {
        marcarError(selectEstadoCenso, "Estado",
            "Un censo " + nombresEstados[estadoActual].toLowerCase() + " no puede pasar a " +
            nombresEstados[estadoNuevo].toLowerCase() + ".");
    } else if (estadoNuevo === "abierto" && estadoNuevo !== estadoActual &&
        inputFechaCierre.value !== "" && inputFechaCierre.value < obtenerFechaHoy()) {
        marcarError(selectEstadoCenso, "Estado", "La fecha de cierre ya pasó. Cámbiela antes de abrir el censo.");
    } else if (configuracionCambio() && estadosEditables.includes(estadoActual) === false &&
        estadosEditables.includes(estadoNuevo) === false) {
        marcarError(selectEstadoCenso, "Estado",
            "Para cambiar la configuración de un censo " + nombresEstados[estadoActual].toLowerCase() +
            ", páselo a pausado.");
    } else {
        marcarCorrecto(selectEstadoCenso);
    }
}

function validarFormulariosVinculados() {
    if (formulariosVinculados.length === 0) {
        marcarError(selectFormulario, "Formularios asociados", "Vincule al menos un formulario al censo.");
    } else if (formulariosVinculados.length > MAXIMO_FORMULARIOS) {
        marcarError(selectFormulario, "Formularios asociados", "Un censo admite como máximo " + MAXIMO_FORMULARIOS + " formularios.");
    } else {
        quitarMarca(selectFormulario);
    }
}

// A cada centro marcado le debe aplicar al menos uno de los formularios vinculados (por su oferta)
function validarOfertasCentros() {
    if (grupoCentros.classList.contains("is-invalid") || formulariosVinculados.length === 0) {
        return;          // ya hay otro error en el grupo, o todavía no hay formularios
    }

    const ofertasVinculadas = [];
    for (const idFormulario of formulariosVinculados) {
        const formulario = buscarEnLista(formulariosDisponibles, idFormulario);
        if (formulario !== null) {
            ofertasVinculadas.push(...formulario.ofertasAplicables);
        }
    }

    for (const idCentro of obtenerCentrosMarcados()) {
        const centro = buscarEnLista(centrosDisponibles, idCentro);
        const leAplica = centro.ofertaEducativa.some(function (oferta) {
            return ofertasVinculadas.includes(oferta);
        });

        if (leAplica === false) {
            const mensaje = "Ningún formulario vinculado aplica a la oferta de " + centro.nombre + ".";
            const divError = document.getElementById("error-grupoCentros");
            divError.textContent = mensaje;
            divError.classList.add("d-block");
            listaErrores.push({ campo: document.getElementById("centro-" + idCentro), etiqueta: "Centros educativos", mensaje: mensaje });
            return;
        }
    }
}

function validarFormulario() {
    listaErrores = [];

    validarLargo(inputNombreCenso, "Nombre del censo", 5, "Escriba el nombre del censo.");
    validarFechas();
    validarEstado();
    validarFormulariosVinculados();
    validarGrupo(grupoCentros, "Centros educativos", 1, centrosDisponibles.length,
        "Marque al menos un centro educativo para asignarle el censo.", "");
    validarOfertasCentros();

    return listaErrores.length === 0;
}


// 10. Guardar y cancelar

// Datos de la configuración con los mismos nombres del DTO (CrearCensoDto)
function armarDatosCenso() {
    return {
        nombre: inputNombreCenso.value.trim(),
        fechaApertura: inputFechaApertura.value,
        fechaCierre: inputFechaCierre.value,
        formularios: formulariosVinculados.slice(),
        centros: obtenerCentrosMarcados()
    };
}

// Compara dos listas de _id sin importar el orden
function mismasListas(listaA, listaB) {
    return listaA.length === listaB.length && listaA.every(function (id) {
        return listaB.includes(id);
    });
}

// true si la configuración en pantalla es distinta de la guardada (o si el censo es nuevo)
function configuracionCambio() {
    if (censoCargado === null) {
        return true;
    }
    const datos = armarDatosCenso();
    return datos.nombre !== censoCargado.nombre ||
        datos.fechaApertura !== fechaParaInput(censoCargado.fechaApertura) ||
        datos.fechaCierre !== fechaParaInput(censoCargado.fechaCierre) ||
        mismasListas(datos.formularios, censoCargado.formularios) === false ||
        mismasListas(datos.centros, censoCargado.centros) === false;
}

// La configuración y el estado se guardan con endpoints distintos:
//   censo nuevo:  POST /censos y, si se eligió otro estado, PATCH /censos/:id/estado
//   censo existente: PATCH /censos/:id (si cambió algo) y PATCH /censos/:id/estado (si cambió)
// Si el censo está abierto y se pausa en el mismo paso, primero se pausa y después se guarda la configuración.
async function guardarCenso(evento) {
    evento.preventDefault();
    seIntentoEnviar = true;

    if (validarFormulario() === false) {
        mostrarErrores();
        return;
    }

    const datos = armarDatosCenso();
    const estadoActual = censoCargado !== null ? censoCargado.estado : "borrador";
    const estadoNuevo = selectEstadoCenso.value;
    const cambiaEstado = estadoNuevo !== estadoActual;
    const cambiaConfiguracion = configuracionCambio();

    if (cambiaEstado === false && cambiaConfiguracion === false) {
        mostrarExito("Sin cambios", "No hay cambios por guardar en este censo.");
        return;
    }

    btnGuardarCenso.disabled = true;        // evita enviar dos veces el mismo formulario
    let ultimoGuardado = null;              // último censo que el servidor aceptó en este guardado
    let huboError = false;
    let id = idEnEdicion;

    // Primero el estado si la configuración solo se puede guardar después del cambio (abierto → pausado)
    const estadoPrimero = cambiaEstado && estadosEditables.includes(estadoActual) === false;

    if (estadoPrimero) {
        ultimoGuardado = await enviarAlServidor("PATCH", "/censos/" + id + "/estado", { estado: estadoNuevo });
        huboError = ultimoGuardado === null;
    }

    if (huboError === false && cambiaConfiguracion) {
        let guardado;
        if (id === null) {
            guardado = await enviarAlServidor("POST", "/censos", datos);
        } else {
            guardado = await enviarAlServidor("PATCH", "/censos/" + id, datos);
        }
        if (guardado === null) {
            huboError = true;
        } else {
            ultimoGuardado = guardado;
            id = guardado._id;
        }
    }

    if (huboError === false && cambiaEstado && estadoPrimero === false) {
        const guardado = await enviarAlServidor("PATCH", "/censos/" + id + "/estado", { estado: estadoNuevo });
        if (guardado === null) {
            huboError = true;
        } else {
            ultimoGuardado = guardado;
        }
    }

    btnGuardarCenso.disabled = false;

    // Se recarga la lista aunque algo haya fallado: un paso pudo guardarse antes del error
    await cargarCensos();

    if (huboError) {
        // Si un paso sí se guardó (por ejemplo, el censo nuevo), se carga para no crearlo dos veces
        if (ultimoGuardado !== null) {
            cargarCenso(ultimoGuardado._id, false);
        }
        return;                             // el error ya se mostró
    }

    // El mensaje usa lo que devolvió el servidor
    await mostrarExito("Censo guardado", "\"" + ultimoGuardado.nombre + "\" quedó en estado " +
        nombresEstados[ultimoGuardado.estado].toLowerCase() + " con " + ultimoGuardado.formularios.length +
        " formulario(s) y " + ultimoGuardado.centros.length + " centro(s) asignado(s).");
    cargarCenso(ultimoGuardado._id, false);
}

function cancelarEdicion() {
    if (idEnEdicion === null) {
        nuevoCenso();
    } else {
        cargarCenso(idEnEdicion);       // vuelve a los datos guardados
    }
}


// 11. Elementos que cambian con JS
// La fecha de cierre no puede ser anterior a la de apertura
function actualizarFechaMinima() {
    inputFechaCierre.min = inputFechaApertura.value;
}

function revalidar() {
    if (seIntentoEnviar === true) {
        validarFormulario();
    }
}


// 12. Eventos
inputBuscarCenso.addEventListener("input", mostrarCensos);
btnNuevoCenso.addEventListener("click", nuevoCenso);
btnVincular.addEventListener("click", vincularFormulario);
btnMarcarTodos.addEventListener("click", marcarTodosLosCentros);
btnCancelar.addEventListener("click", cancelarEdicion);
inputFechaApertura.addEventListener("change", actualizarFechaMinima);

formCenso.addEventListener("submit", guardarCenso);
formCenso.addEventListener("input", revalidar);
formCenso.addEventListener("change", revalidar);


// 13. Estado inicial
// Si se llega desde el panel ("Ver"), la dirección trae el _id: censo-listar.html?censo=6650a1...
// Si no hay parámetro o el censo no está en la lista, se abre el primer censo (o uno nuevo si no hay).
async function iniciar() {
    if (verificarSesion(["administrador_general"]) === false) {
        return;
    }

    // Primero los formularios publicados y los centros: la configuración los necesita
    const formularios = await pedirAlServidor("/formularios?estado=publicado");
    if (formularios === null) {
        mostrarMensajeTabla("No se pudo cargar la información del servidor.");
        return;
    }
    formulariosDisponibles = formularios;

    const centros = await pedirAlServidor("/centros-educativos");
    if (centros === null) {
        mostrarMensajeTabla("No se pudo cargar la información del servidor.");
        return;
    }
    centrosDisponibles = centros;

    if (await cargarCensos() === false) {
        return;
    }

    const parametros = new URLSearchParams(window.location.search);
    const idRecibido = parametros.get("censo");

    if (idRecibido !== null && buscarEnLista(censos, idRecibido) !== null) {
        await cargarCenso(idRecibido, false);
        // Se lleva el foco al título de la configuración para que la persona vea el censo que eligió
        tituloConfiguracion.focus();
    } else if (censos.length > 0) {
        cargarCenso(censos[0]._id, false);
    } else {
        nuevoCenso();
    }
}

iniciar();
