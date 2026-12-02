/* ==========================================================================
   Rumbo — capa de interfaz. Sin dependencias, sin claves, sin HTML dinámico.
   Todo el texto se inserta con textContent (previene XSS por datos del usuario
   o del modelo). Las cifras se toman SOLO de la API.
   ========================================================================== */
"use strict";

const CLAVES = {
  sesion: "rumbo.sesion",
  perfil: "rumbo.perfil",
  historial: "rumbo.historial",
  tema: "rumbo.tema",
  codigo: "rumbo.codigo",
  exploradas: "rumbo.exploradas",
};

const estado = {
  sesionId: null,
  perfilId: null,
  tarjetas: [],
  perfil: {},
  pregunta: null,
  catalogo: [],
  exploradas: [],
  ultimoTurno: null,
  notasTecnicas: [],
  salud: null,
  enviando: false,
  comparacion: null,
  presupuestoTipo: null,
};

const $ = (id) => document.getElementById(id);

function icono(nombre) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "icono");
  svg.setAttribute("aria-hidden", "true");
  const uso = document.createElementNS("http://www.w3.org/2000/svg", "use");
  uso.setAttribute("href", "#" + nombre);
  svg.appendChild(uso);
  return svg;
}

/** Crea un nodo. `texto` siempre va por textContent: nunca se interpreta HTML. */
function el(etiqueta, props = {}, hijos = []) {
  const nodo = document.createElement(etiqueta);
  for (const [clave, valor] of Object.entries(props)) {
    if (valor === null || valor === undefined || valor === false) continue;
    if (clave === "clase") nodo.className = valor;
    else if (clave === "texto") nodo.textContent = String(valor);
    else if (clave === "onClick") nodo.addEventListener("click", valor);
    else if (clave === "onChange") nodo.addEventListener("change", valor);
    else if (clave === "onInput") nodo.addEventListener("input", valor);
    else if (clave === "onKeydown") nodo.addEventListener("keydown", valor);
    else if (valor === true) nodo.setAttribute(clave, "");
    else nodo.setAttribute(clave, String(valor));
  }
  for (const hijo of [].concat(hijos)) {
    if (hijo === null || hijo === undefined || hijo === false) continue;
    nodo.appendChild(typeof hijo === "string" ? document.createTextNode(hijo) : hijo);
  }
  return nodo;
}

function limpiar(nodo) {
  while (nodo.firstChild) nodo.removeChild(nodo.firstChild);
}

function mostrar(nodo, visible) {
  if (!nodo) return;
  if (visible) nodo.removeAttribute("hidden");
  else nodo.setAttribute("hidden", "");
}

function nuevoIdSesion() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID().replace(/-/g, "").slice(0, 32);
  }
  let salida = "";
  const alfabeto = "abcdefghijklmnopqrstuvwxyz0123456789";
  const azar = new Uint32Array(32);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(azar);
  for (let i = 0; i < 32; i += 1) {
    const valor = azar[i] || Math.floor(Math.random() * 4294967296);
    salida += alfabeto[valor % alfabeto.length];
  }
  return salida;
}

function leer(clave, alterno = null) {
  try {
    const valor = window.localStorage.getItem(clave);
    return valor === null ? alterno : valor;
  } catch (error) {
    return alterno;
  }
}

function guardar(clave, valor) {
  try {
    if (valor === null || valor === undefined) window.localStorage.removeItem(clave);
    else window.localStorage.setItem(clave, valor);
  } catch (error) {
    /* modo privado: la sesión sigue en memoria */
  }
}

function leerSesion(clave, alterno) {
  try {
    const valor = window.sessionStorage.getItem(clave);
    return valor === null ? alterno : JSON.parse(valor);
  } catch (error) {
    return alterno;
  }
}

function guardarSesion(clave, valor) {
  try {
    window.sessionStorage.setItem(clave, JSON.stringify(valor));
  } catch (error) {
    /* sin almacenamiento: la conversación sigue en memoria */
  }
}

/* ------------------------------ API ------------------------------------- */

class ErrorApi extends Error {
  constructor(mensaje, status) {
    super(mensaje);
    this.status = status;
  }
}

async function api(ruta, opciones = {}) {
  const cabeceras = { "Content-Type": "application/json" };
  const codigo = leerSesion(CLAVES.codigo, "");
  if (codigo) cabeceras["X-Rumbo-Token"] = codigo;
  let respuesta;
  try {
    respuesta = await fetch(ruta, { ...opciones, headers: cabeceras });
  } catch (error) {
    throw new ErrorApi("sin_conexion", 0);
  }
  let datos = null;
  try {
    datos = await respuesta.json();
  } catch (error) {
    datos = null;
  }
  if (!respuesta.ok) {
    const detalle = datos && datos.detail ? String(datos.detail) : "";
    throw new ErrorApi(detalle || "error_http", respuesta.status);
  }
  return datos;
}

/* --------------------------- formato y textos --------------------------- */

function numero(valor, decimales = 1) {
  if (valor === null || valor === undefined || Number.isNaN(Number(valor))) return "—";
  return Number(valor).toLocaleString("es-PE", {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });
}

function soles(valor) {
  if (valor === null || valor === undefined) return "sin dato";
  return "S/ " + numero(valor, 0);
}

function rangoPension(minimo, maximo) {
  if (minimo === null && maximo === null) return "sin dato";
  const base = `${soles(minimo)} – ${soles(maximo)}`;
  if (Number(minimo) === 0) return `${base} al mes (0 referencial, no es gratuidad)`;
  return `${base} al mes`;
}

function textoDuracion(anios) {
  if (!anios) return "sin dato";
  const valor = Number(anios);
  const texto = Number.isInteger(valor) ? String(valor) : numero(valor, 1);
  return valor === 1 ? "1 año" : `${texto} años`;
}

function claseViabilidad(categoria) {
  const texto = String(categoria || "").toLowerCase();
  if (texto.includes("debajo") || texto.includes("inferior")) return "alerta";
  if (texto.includes("parcial")) return "alerta";
  if (texto.includes("cubierto")) return "ok";
  return "";
}

/**
 * Traduce la categoría técnica de viabilidad a lenguaje para el estudiante.
 *
 * El estudiante no debe leer «información insuficiente»: se le dice qué falta
 * (un presupuesto, un costo de referencia) o cuánto no alcanza. Las categorías
 * se conservan tal cual en el modo jurado y en la API.
 */
function viabilidadTexto(valor, contexto = {}) {
  const datos = valor && typeof valor === "object" ? valor : { categoria: valor };
  const categoria = String(datos.categoria || "").toLowerCase();
  const minimo = datos.pension_minima_ref !== undefined
    ? datos.pension_minima_ref : contexto.minimo;
  const maximo = datos.pension_maxima_ref !== undefined
    ? datos.pension_maxima_ref : contexto.maximo;
  const presupuesto = datos.presupuesto_mensual_soles !== undefined
    ? datos.presupuesto_mensual_soles : contexto.presupuesto;
  if (!categoria) return "Sin dato de costos para evaluar";
  if (categoria.includes("insuficiente")) {
    if (presupuesto === null || presupuesto === undefined) {
      return "Falta saber cuánto puedes pagar al mes";
    }
    return "El catálogo no registra un monto referencial para comparar";
  }
  if (categoria.includes("debajo") || categoria.includes("inferior")) {
    return `No llega al mínimo referencial (${soles(minimo)} al mes)`;
  }
  if (categoria.includes("parcial")) {
    return `Alcanza para el mínimo (${soles(minimo)}), quizá no para el máximo (${soles(maximo)})`;
  }
  if (categoria.includes("cubierto")) return "Entra en tu presupuesto mensual referencial";
  return String(datos.categoria);
}

/** Nivel de evidencia en palabras del estudiante, sin jerga estadística. */
function evidenciaTexto(nivel) {
  const texto = String(nivel || "").toLowerCase();
  if (texto === "fuerte") return "Coincide con varios de tus intereses";
  if (texto === "moderada") return "Coincide con tus intereses, con alguna variante de palabra";
  if (texto === "debil" || texto === "débil") {
    return "Coincide por un tema general: conviene confirmarlo";
  }
  return "Todavía no hay intereses suficientes registrados";
}

/**
 * Tipo de programa a partir del catálogo o del `tipo_normalizado` del motor.
 *
 * Nunca se asume «Universitario»: si el catálogo no distingue el tipo, se dice
 * que no está registrado (el fallo reportado etiquetaba un programa técnico de
 * tres años como universitario).
 */
function tipoPrograma(tipo, normalizado) {
  const clave = String(normalizado || tipo || "").toLowerCase();
  if (clave.includes("tecnic") || clave.includes("técnic")) {
    return { etiqueta: "Técnico", clase: "tecnico" };
  }
  if (clave.includes("universit")) {
    return { etiqueta: "Universitario", clase: "universitario" };
  }
  return { etiqueta: "Tipo no registrado", clase: "" };
}

function etiquetaModo(modo) {
  const mapa = {
    llm: "LLM (modelo real)",
    determinista_por_fallo: "Respaldo del motor (el proveedor falló)",
    determinista_por_cuota: "Respaldo del motor (cuota del proveedor)",
    determinista_sin_herramientas: "Respaldo del motor (sin herramientas)",
    determinista_sin_texto: "Respaldo del motor (sin texto útil)",
    determinista_por_idioma: "Respaldo del motor (respuesta en otro idioma)",
    determinista_por_verificacion: "Respaldo del motor (texto contradecía las tarjetas)",
    determinista_por_calidad: "Respaldo del motor (texto incompleto)",
    rechazo_por_seguridad: "Bloqueo de seguridad",
  };
  return mapa[modo] || modo || "—";
}

function etiquetaFlujo(flujo) {
  const mapa = {
    rapido: "Rápido (determinista + 1 llamada)",
    bucle: "Agentivo (varias llamadas)",
    respaldo: "Respaldo (motor)",
    seguridad: "Seguridad",
  };
  return mapa[flujo] || flujo || "—";
}

function mensajeDeError(error) {
  if (!error || error.status === 0) {
    return "No pude conectar con Rumbo. Revisa que el servidor esté encendido e inténtalo otra vez.";
  }
  if (error.status === 401) return "codigo";
  if (error.status === 404) {
    return "Perdí el hilo de la conversación. Empecemos de nuevo sin perder lo que te interesa.";
  }
  if (error.status === 422) {
    return "No pude interpretar ese mensaje. Prueba con una frase más corta.";
  }
  if (error.status === 429) {
    return "Hay muchas consultas en este momento. Espera unos segundos y vuelve a escribirme.";
  }
  return "Algo falló al preparar la respuesta. Inténtalo de nuevo en un momento.";
}

/* ------------------------------- tema ----------------------------------- */

function aplicarTema(tema) {
  const oscuro = tema === "oscuro";
  document.documentElement.dataset.tema = oscuro ? "oscuro" : "claro";
  const boton = $("btn-tema");
  const uso = boton.querySelector("use");
  if (uso) uso.setAttribute("href", oscuro ? "#i-sol" : "#i-luna");
  boton.setAttribute("aria-pressed", oscuro ? "true" : "false");
  boton.setAttribute("aria-label", oscuro ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
  guardar(CLAVES.tema, oscuro ? "oscuro" : "claro");
}

function alternarTema() {
  aplicarTema(document.documentElement.dataset.tema === "oscuro" ? "claro" : "oscuro");
}

/* --------------------------- chat: burbujas ------------------------------ */

function partesDelTexto(texto) {
  return String(texto || "")
    .split(/\n{2,}/)
    .map((bloque) => bloque.trim())
    .filter(Boolean);
}

/**
 * Separa el texto del agente en dos partes:
 * - `visible`: lo que ve el estudiante;
 * - `notas`: las notas del sistema («Nota del sistema: …»), que son trazas
 *   técnicas y solo se muestran en el modo jurado.
 */
const MARCA_NOTA = /^\s*nota del sistema\s*:/i;

function separarNotas(texto) {
  const visible = [];
  const notas = [];
  for (const bloque of partesDelTexto(texto)) {
    if (MARCA_NOTA.test(bloque)) notas.push(bloque.replace(MARCA_NOTA, "").trim());
    else visible.push(bloque);
  }
  return { visible: visible.join("\n\n"), notas };
}

/**
 * Limpia el texto del agente antes de mostrarlo:
 * - quita los códigos internos del catálogo («(C28)»), que son identificadores técnicos;
 * - quita las notas del sistema (van al modo jurado);
 * - si la respuesta es estructurada, no repite el bloque de cifras porque las
 *   tarjetas ya muestran exactamente esos datos.
 */
function textoParaEstudiante(texto, opciones = {}) {
  let limpio = String(texto || "");
  if (opciones.ocultarDatosOficiales) {
    limpio = limpio
      .split(/\n{2,}/)
      .filter((bloque) => !bloque.trim().toLowerCase().startsWith("datos oficiales del catálogo"))
      .join("\n\n");
  }
  let visible = separarNotas(limpio).visible;
  // La pregunta pendiente tiene su propio bloque con opciones: no se repite.
  const pendiente = opciones.preguntaPendiente;
  if (pendiente) {
    const bloques = visible.split(/\n{2,}/).map((bloque) => bloque.trim()).filter(Boolean);
    while (bloques.length && mismaFrase(bloques[bloques.length - 1], pendiente)) bloques.pop();
    visible = bloques.join("\n\n");
  }
  return visible.replace(/\s*\(\s*C\d{2}\s*\)/gi, "").trim();
}

/** Compara dos frases ignorando mayúsculas, tildes de puntuación y espacios. */
function mismaFrase(a, b) {
  const normal = (texto) => String(texto || "")
    .toLowerCase()
    .replace(/[¿?¡!.,;:…"'«»]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return normal(a) === normal(b);
}

/**
 * Aviso en lenguaje natural para el estudiante, construido SOLO con datos
 * estructurados de la API (nunca copiando el texto técnico). Mantiene las
 * advertencias relevantes para decidir, pero sin ids, tokens ni jerga interna.
 */
function avisoParaEstudiante(datos) {
  if (!datos) return null;
  const exploratorias = (datos.recomendaciones || [])
    .filter((tarjeta) => tarjeta.es_alternativa_exploratoria)
    .map((tarjeta) => tarjeta.nombre)
    .filter(Boolean);
  const partes = [];
  if (exploratorias.length) {
    const lista = exploratorias.slice(0, 3).join(", ");
    const plural = exploratorias.length === 1 ? "" : "n";
    partes.push(`Tómalo con calma: ${lista} aparece${plural} como alternativa para explorar, `
      + "no como recomendación firme. Todavía no tengo evidencia suficiente de que encaje contigo; "
      + "si quieres, confirmamos ese interés conversando.");
  }
  // `nota_verificacion` y `verificacion` son trazas técnicas: la respuesta ya
  // llega corregida desde el backend y el detalle vive en el modo jurado.
  return partes.length ? partes.join(" ") : null;
}

function agregarMensaje(rol, texto, opciones = {}) {
  const chat = $("chat");
  const esRumbo = rol === "rumbo";
  const contenido = esRumbo ? textoParaEstudiante(texto, opciones) : String(texto || "");
  const burbuja = el("div", { clase: "burbuja" });
  for (const bloque of partesDelTexto(contenido)) {
    burbuja.appendChild(el("p", { texto: bloque }));
  }
  if (!burbuja.firstChild) burbuja.appendChild(el("p", { texto: " " }));
  if (esRumbo && opciones.avisoEstudiante) {
    burbuja.appendChild(el("div", { clase: "aviso-estudiante", role: "note" }, [
      icono("i-chispa"),
      el("span", { texto: opciones.avisoEstudiante }),
    ]));
  }
  const nodo = el("div", { clase: `mensaje ${esRumbo ? "rumbo" : "estudiante"}` }, [
    el("div", { clase: "mensaje-avatar", "aria-hidden": "true" }, [
      icono(esRumbo ? "i-rumbo" : "i-perfil"),
    ]),
    burbuja,
  ]);
  nodo.dataset.rol = rol;
  chat.appendChild(nodo);
  chat.scrollTop = chat.scrollHeight;
  if (!opciones.sinGuardar) recordarMensaje(rol, contenido);
  return nodo;
}

function recordarMensaje(rol, texto) {
  const historial = leerSesion(CLAVES.historial, []);
  historial.push({ rol, texto });
  guardarSesion(CLAVES.historial, historial.slice(-40));
}

function pintarHistorial() {
  const historial = leerSesion(CLAVES.historial, []);
  const chat = $("chat");
  limpiar(chat);
  for (const mensaje of historial) agregarMensaje(mensaje.rol, mensaje.texto, { sinGuardar: true });
  if (!historial.length) {
    chat.appendChild(el("p", { clase: "intro-chat", texto: "Conversación nueva. Escribe abajo para empezar." }));
  }
  chat.scrollTop = chat.scrollHeight;
}

function mostrarEscribiendo() {
  const chat = $("chat");
  const nodo = el("div", { clase: "mensaje rumbo", "aria-label": "Rumbo está preparando su respuesta" }, [
    el("div", { clase: "mensaje-avatar", "aria-hidden": "true" }, [icono("i-rumbo")]),
    el("div", { clase: "burbuja" }, [
      el("span", { clase: "escribiendo" }, [
        el("span", {}), el("span", {}), el("span", {}),
        el("em", { texto: "Rumbo está pensando…" }),
      ]),
    ]),
  ]);
  chat.appendChild(nodo);
  chat.scrollTop = chat.scrollHeight;
  return nodo;
}

function mostrarAviso(texto, tipo = "info") {
  const aviso = $("aviso-turno");
  if (!texto) {
    mostrar(aviso, false);
    limpiar(aviso);
    return;
  }
  aviso.className = `aviso-turno ${tipo}`;
  limpiar(aviso);
  aviso.appendChild(el("span", { texto }));
  mostrar(aviso, true);
}

/* --------------------------- sesión y turnos ---------------------------- */

function aplicarEstado(nuevo) {
  if (!nuevo) return;
  estado.perfil = nuevo.perfil || estado.perfil || {};
  if (Array.isArray(nuevo.recomendaciones)) estado.tarjetas = nuevo.recomendaciones;
  estado.pregunta = nuevo.pregunta_pendiente || null;
  if (nuevo.presupuesto_tipo_limite !== undefined) {
    estado.presupuestoTipo = nuevo.presupuesto_tipo_limite;
  }
  const activo = $("perfil-activo");
  if (activo) {
    activo.textContent = estado.perfilId
      ? `Perfil de demostración ${estado.perfilId}`
      : "Orientador vocacional";
  }
}

function saludo(conPerfil) {
  if (conPerfil) {
    return ("¡Hola! Cargué el perfil de demostración " + conPerfil + " con sus intereses.\n\n"
      + "Ya puedes ver sus tarjetas al costado. ¿Quieres que te explique por qué aparecen esas "
      + "carreras, revisar cuánto cuestan o comparar dos opciones?");
  }
  return ("¡Hola, soy Rumbo! Me alegra que estés aquí.\n\n"
    + "Para empezar, cuéntame algo sencillo: ¿qué actividades disfrutas hacer, dentro o fuera "
    + "del colegio? También puedes preguntarme por una carrera concreta cuando quieras.");
}

async function iniciarSesion(perfilId = null, opciones = {}) {
  const datos = await api("/session", {
    method: "POST",
    body: JSON.stringify({ session_id: nuevoIdSesion(), profile_id: perfilId || null }),
  });
  estado.sesionId = datos.session_id;
  estado.perfilId = perfilId || null;
  guardar(CLAVES.sesion, estado.sesionId);
  guardar(CLAVES.perfil, estado.perfilId || "");
  aplicarEstado(datos.estado);
  if (!opciones.silencioso) {
    guardarSesion(CLAVES.historial, []);
    guardarSesion(CLAVES.exploradas, []);
    estado.exploradas = [];
    limpiar($("chat"));
    agregarMensaje("rumbo", saludo(perfilId));
  }
  renderizarTarjetas();
  renderizarPerfil();
  renderizarComparar();
  renderizarPregunta();
  renderizarJurado();
  entrarEnExperiencia();
  return datos;
}

function entrarEnExperiencia() {
  mostrar($("bienvenida"), false);
  mostrar($("experiencia"), true);
  mostrar($("btn-reiniciar-bienvenida"), false);
  const botonTarjetas = $("btn-tarjetas-movil");
  mostrar(botonTarjetas, estado.tarjetas.length > 0);
  $("estado-conexion").classList.remove("offline");
  const entrada = $("entrada");
  if (entrada) setTimeout(() => entrada.focus({ preventScroll: true }), 60);
}

function volverABienvenida() {
  mostrar($("experiencia"), false);
  mostrar($("jurado"), false);
  mostrar($("btn-jurado"), true);
  mostrar($("bienvenida"), true);
  mostrar($("btn-reiniciar-bienvenida"), Boolean(estado.sesionId));
}

async function enviar(texto, opciones = {}) {
  const mensaje = String(texto || "").trim();
  if (!mensaje || estado.enviando) return;
  if (mensaje.length > 2000) {
    mostrarAviso("Tu mensaje es muy largo (máximo 2000 caracteres). ¿Lo resumimos?", "error");
    return;
  }
  if (!estado.sesionId) {
    try {
      await iniciarSesion(estado.perfilId);
    } catch (error) {
      mostrarAviso(mensajeDeError(error), "error");
      return;
    }
  }
  estado.enviando = true;
  sincronizarCompositor();
  mostrarAviso(null);
  if (!opciones.reintento) agregarMensaje("estudiante", mensaje);
  const indicador = mostrarEscribiendo();
  try {
    const datos = await api("/chat", {
      method: "POST",
      body: JSON.stringify({ session_id: estado.sesionId, message: mensaje }),
    });
    indicador.remove();
    agregarMensaje("rumbo", datos.respuesta, {
      ocultarDatosOficiales: Boolean(datos.respuesta_estructurada),
      avisoEstudiante: avisoParaEstudiante(datos),
      preguntaPendiente: datos.pregunta_pendiente ? datos.pregunta_pendiente.pregunta : null,
    });
    aplicarTurno(datos);
  } catch (error) {
    indicador.remove();
    if (error.status === 401) {
      abrirAcceso();
      mostrarAviso("Necesito el código de acceso de la demostración para continuar.", "error");
    } else if (error.status === 404 && !opciones.reintento) {
      try {
        await iniciarSesion(estado.perfilId, { silencioso: true });
        estado.enviando = false;
        sincronizarCompositor();
        return enviar(mensaje, { reintento: true });
      } catch (errorNuevo) {
        mostrarAviso(mensajeDeError(errorNuevo), "error");
      }
    } else {
      mostrarAviso(mensajeDeError(error), "error");
    }
  } finally {
    estado.enviando = false;
    sincronizarCompositor();
  }
}

function aplicarTurno(datos) {
  if (datos.session_id) {
    estado.sesionId = datos.session_id;
    guardar(CLAVES.sesion, estado.sesionId);
  }
  estado.ultimoTurno = datos;
  // Las notas técnicas del backend viven solo en el modo jurado.
  estado.notasTecnicas = separarNotas(datos.respuesta || "").notas;
  aplicarEstado(datos.estado);
  if (Array.isArray(datos.recomendaciones)) estado.tarjetas = datos.recomendaciones;
  estado.pregunta = datos.pregunta_pendiente || null;
  renderizarTarjetas();
  renderizarPerfil();
  renderizarComparar();
  renderizarPregunta();
  renderizarJurado();
  mostrar($("btn-tarjetas-movil"), estado.tarjetas.length > 0);
  if (datos.aviso_cuota) {
    mostrarAviso(datos.aviso_cuota, "info");
  } else {
    // El modo del turno (motor de respaldo, cuota, etc.) es información de
    // auditoría: se consulta en el modo jurado, no se avisa al estudiante.
    mostrarAviso(null);
  }
  // La pregunta pendiente reduce el alto del chat: se vuelve a bajar el scroll
  // para que el mensaje recién recibido no quede cortado.
  const chat = $("chat");
  if (chat) chat.scrollTop = chat.scrollHeight;
}

function sincronizarCompositor() {
  const entrada = $("entrada");
  const boton = $("btn-enviar");
  entrada.disabled = estado.enviando;
  boton.disabled = estado.enviando;
  for (const opcion of document.querySelectorAll("#pregunta-opciones .opcion")) {
    opcion.disabled = estado.enviando;
  }
}

/* ----------------------------- tarjetas --------------------------------- */

function insignia(texto, clase = "") {
  return el("span", { clase: `insignia ${clase}`.trim(), texto });
}

function dato(etiqueta, valor) {
  return el("div", { clase: "dato" }, [
    el("strong", { texto: etiqueta }),
    el("span", { texto: valor }),
  ]);
}

function tarjetaNodo(tarjeta, indice) {
  const afinidad = Number(tarjeta.puntaje_afinidad);
  const porcentaje = Number.isFinite(afinidad) ? Math.max(0, Math.min(100, afinidad)) : 0;
  const exploratoria = Boolean(tarjeta.es_alternativa_exploratoria);
  const tipo = tipoPrograma(tarjeta.tipo);
  const viabilidad = viabilidadTexto(tarjeta.viabilidad, {
    minimo: tarjeta.pension_minima_ref,
    maximo: tarjeta.pension_maxima_ref,
    presupuesto: estado.perfil.presupuesto_mensual_soles,
  });

  const insignias = [insignia(tipo.etiqueta, tipo.clase)];
  if (exploratoria) insignias.push(insignia("Alternativa para explorar", "exploratoria"));

  const coincidencias = (tarjeta.intereses_coincidentes || []).map((interes) =>
    el("span", { clase: "chip-interes", texto: interes }));

  const pie = el("div", { clase: "tarjeta-pie" }, [
    el("button", {
      clase: "boton-mini",
      type: "button",
      texto: "Explorar más",
      onClick: () => abrirFicha(tarjeta.id),
    }),
    el("button", {
      clase: "boton-mini",
      type: "button",
      texto: "Comparar",
      onClick: () => prepararComparacion(tarjeta.id),
    }),
    el("button", {
      clase: "boton-mini",
      type: "button",
      texto: "Preguntar a Rumbo",
      onClick: () => preguntarPorCarrera(tarjeta),
    }),
  ]);

  const articulo = el("article", { clase: "tarjeta", "aria-label": `Tarjeta ${indice + 1}: ${tarjeta.nombre || ""}` }, [
    el("div", { clase: "tarjeta-cabecera" }, [
      el("span", { clase: "tarjeta-rango", texto: String(indice + 1), "aria-hidden": "true" }),
      el("div", {}, [
        el("h3", { clase: "tarjeta-titulo", texto: tarjeta.nombre || "Carrera" }),
        el("p", { clase: "tarjeta-meta", texto: tarjeta.area || "" }),
      ]),
    ]),
    el("div", { clase: "insignias" }, insignias),
    el("div", { clase: "afinidad" }, [
      el("div", { clase: "afinidad-fila" }, [
        el("span", { clase: "afinidad-etiqueta", texto: "Afinidad relativa (0–100)" }),
        el("span", { clase: "afinidad-valor", texto: numero(afinidad, 1) }),
      ]),
      el("div", {
        clase: "barra-afinidad",
        role: "img",
        "aria-label": `Afinidad ${numero(afinidad, 1)} de 100`,
      }, [el("span", { style: `width:${porcentaje}%` })]),
    ]),
    el("div", { clase: "datos" }, [
      dato("Duración", textoDuracion(tarjeta.duracion_anios)),
      dato("Pensión referencial", rangoPension(tarjeta.pension_minima_ref, tarjeta.pension_maxima_ref)),
      dato("Viabilidad económica", viabilidad),
      dato("Tus intereses", evidenciaTexto(tarjeta.nivel_evidencia_intereses)),
    ]),
    coincidencias.length
      ? el("div", { clase: "intereses-coincidentes", "aria-label": "Intereses coincidentes" }, coincidencias)
      : null,
    pie,
    el("p", {
      clase: "nota-tarjeta",
      texto: "La afinidad no es probabilidad de éxito ni una nota. La viabilidad económica se evalúa aparte.",
    }),
    exploratoria
      ? el("p", {
        clase: "nota-tarjeta",
        texto: "Alternativa exploratoria: coincide por grupo semántico, no de forma literal. "
          + "Sirve para conversar, no como recomendación firme.",
      })
      : null,
  ]);
  return articulo;
}

function renderizarTarjetas() {
  const contenedor = $("tarjetas");
  limpiar(contenedor);
  const total = estado.tarjetas.length;
  const contador = $("contador-tarjetas");
  mostrar(contador, total > 0);
  if (contador) contador.textContent = String(total);
  mostrar($("vacio-tarjetas"), total === 0);
  estado.tarjetas.forEach((tarjeta, indice) => contenedor.appendChild(tarjetaNodo(tarjeta, indice)));
  const textoBoton = $("btn-tarjetas-texto");
  if (textoBoton) textoBoton.textContent = total ? `Tarjetas (${total})` : "Tarjetas";
  mostrar($("btn-tarjetas-movil"), total > 0);
}

/* ------------------------------ perfil ---------------------------------- */

function chipsDe(lista, textoVacio) {
  if (!lista || !lista.length) {
    return el("div", { clase: "chips" }, [el("span", { clase: "chip vacio-chip", texto: textoVacio })]);
  }
  return el("div", { clase: "chips" }, lista.map((valor) => el("span", { clase: "chip", texto: valor })));
}

function bloquePerfil(titulo, contenido) {
  return el("section", { clase: "bloque-perfil" }, [
    el("h3", { clase: "bloque-titulo" }, [el("span", { texto: titulo })]),
    contenido,
  ]);
}

function renderizarPerfil() {
  const contenedor = $("perfil-contenido");
  limpiar(contenedor);
  const perfil = estado.perfil || {};
  const intereses = perfil.intereses || [];
  const fortalezas = perfil.fortalezas || [];
  const preferencias = [];
  if (perfil.preferencia) preferencias.push(perfil.preferencia);
  for (const tipo of perfil.preferencias_tipo || []) {
    preferencias.push(tipoPrograma(tipo).etiqueta);
  }

  const presupuesto = perfil.presupuesto_mensual_soles;
  const esTecho = estado.presupuestoTipo === "superior";
  const bloquePresupuesto = presupuesto === null || presupuesto === undefined
    ? el("p", { clase: "perfil-linea", texto: "Todavía no registramos un presupuesto. Puedes indicarlo en el chat o en el simulador." })
    : el("div", { clase: "perfil-dato-destacado" }, [
      icono("i-tarjetas"),
      el("div", {}, [
        el("strong", { texto: `${esTecho ? "Hasta " : ""}${soles(presupuesto)} al mes` }),
        el("small", {
          texto: esTecho
            ? "Techo declarado: es el máximo que pagarías. Cambia la viabilidad económica, nunca la afinidad."
            : "Referencial. Cambia la viabilidad económica, nunca la afinidad.",
        }),
      ]),
    ]);

  const exploradas = estado.exploradas.length
    ? el("ul", { clase: "lista-exploradas" }, estado.exploradas.map((carrera) =>
      el("li", {}, [
        el("span", { texto: carrera.nombre }),
        el("button", { type: "button", texto: "Ver ficha", onClick: () => abrirFicha(carrera.id) }),
      ])))
    : el("p", { clase: "perfil-linea", texto: "Aún no has abierto ninguna ficha de carrera en esta sesión." });

  const respondidas = (perfil.preguntas_realizadas || []).length;

  contenedor.appendChild(bloquePerfil("Intereses descubiertos", chipsDe(intereses, "Sin intereses registrados todavía")));
  const dudosos = perfil.intereses_inferidos_pendientes || [];
  if (dudosos.length) {
    contenedor.appendChild(bloquePerfil("Por confirmar", el("div", {}, [
      chipsDe(dudosos, ""),
      el("p", {
        clase: "perfil-linea",
        texto: "Los mencionaste sin decidirte, así que todavía no cuentan para la afinidad. "
          + "Si me confirmas que te interesan, los sumo al perfil.",
      }),
    ])));
  }
  contenedor.appendChild(bloquePerfil("Fortalezas", chipsDe(fortalezas, "Sin fortalezas declaradas todavía")));
  contenedor.appendChild(bloquePerfil("Preferencias", chipsDe(preferencias, "Sin preferencias declaradas")));
  contenedor.appendChild(bloquePerfil("Presupuesto referencial", bloquePresupuesto));
  if (perfil.restriccion_economica && perfil.presupuesto_mensual_soles == null) {
    // Límite económico dicho sin cifra: se muestra como contexto, nunca como monto.
    const frase = (perfil.restriccion_economica_texto || "").trim();
    contenedor.appendChild(bloquePerfil("Límite económico",
      el("p", {
        clase: "perfil-linea",
        texto: (frase ? `Me dijiste: «${frase}». ` : "Me dijiste que el dinero es un límite importante. ")
          + "No registré ningún monto: dime cuánto podrías pagar al mes (un rango también sirve).",
      })));
  }
  if (perfil.preocupacion) {
    contenedor.appendChild(bloquePerfil("Lo que te preocupa",
      el("p", { clase: "perfil-linea", texto: `${perfil.preocupacion} (contexto para la conversación; no cambia la afinidad)` })));
  }
  contenedor.appendChild(bloquePerfil("Carreras exploradas", exploradas));
  contenedor.appendChild(bloquePerfil("Preguntas respondidas", el("p", {
    clase: "perfil-linea",
    texto: respondidas
      ? `${respondidas} pregunta${respondidas === 1 ? "" : "s"} adaptativa${respondidas === 1 ? "" : "s"} registrada${respondidas === 1 ? "" : "s"} por el motor.`
      : "Todavía no has respondido preguntas adaptativas.",
  })));
  if ((perfil.intereses_descartados || []).length) {
    contenedor.appendChild(bloquePerfil("Descartado por ti",
      chipsDe(perfil.intereses_descartados, "")));
  }
}

function registrarExplorada(id, nombre) {
  if (!id || estado.exploradas.some((carrera) => carrera.id === id)) return;
  estado.exploradas.push({ id, nombre });
  guardarSesion(CLAVES.exploradas, estado.exploradas);
  renderizarPerfil();
}

/* ---------------------------- comparación -------------------------------- */

function carreraPorId(id) {
  return estado.catalogo.find((carrera) => carrera.id === id) || null;
}

function opcionesCatalogo(nombre) {
  const select = el("select", { "aria-label": nombre, onChange: () => actualizarComparacion() }, [
    el("option", { value: "", texto: "— Elige una carrera —" }),
  ]);
  for (const carrera of estado.catalogo) {
    const tipo = tipoPrograma(carrera.tipo);
    select.appendChild(el("option", {
      value: carrera.id,
      texto: `${carrera.nombre} (${tipo.etiqueta.toLowerCase()})`,
    }));
  }
  return select;
}

function renderizarComparar() {
  const contenedor = $("comparar-contenido");
  if (!contenedor) return;
  if (!estado.catalogo.length) {
    limpiar(contenedor);
    contenedor.appendChild(el("p", { clase: "perfil-linea", texto: "No pude cargar el catálogo de carreras." }));
    return;
  }
  const previos = Array.from(contenedor.querySelectorAll("select")).map((select) => select.value);
  limpiar(contenedor);

  const selectores = [0, 1, 2].map((indice) => {
    const select = opcionesCatalogo(`Carrera ${indice + 1}`);
    const sugerida = previos[indice] || (estado.tarjetas[indice] && estado.tarjetas[indice].id) || "";
    if (sugerida) select.value = sugerida;
    return select;
  });

  const botonComparar = el("button", {
    clase: "boton-principal",
    type: "button",
    texto: "Comparar selección",
    onClick: () => compararSeleccion(selectores.map((select) => select.value)),
  });

  contenedor.appendChild(el("div", { clase: "comparar-selector" }, [
    el("label", { clase: "ayuda", texto: "Elige 2 o 3 carreras. Las afinidades son las del motor para tu perfil actual." }),
    ...selectores,
    el("div", { clase: "comparar-acciones" }, [botonComparar]),
  ]));

  const resultado = el("div", { id: "comparacion-resultado" });
  contenedor.appendChild(resultado);
  if (estado.comparacion) pintarComparacion(resultado, estado.comparacion);
  actualizarComparacion();
}

function actualizarComparacion() {
  const contenedor = $("comparar-contenido");
  if (!contenedor) return;
  const boton = contenedor.querySelector(".comparar-acciones .boton-principal");
  if (!boton) return;
  const valores = new Set(Array.from(contenedor.querySelectorAll("select"))
    .map((select) => select.value)
    .filter(Boolean));
  boton.disabled = valores.size < 2;
}

function prepararComparacion(id) {
  const contenedor = $("comparar-contenido");
  if (!contenedor) return;
  cambiarPestana("panel-comparar");
  const selects = Array.from(contenedor.querySelectorAll("select"));
  if (!selects.length) return;
  if (!selects.some((select) => select.value === id)) {
    const libre = selects.find((select) => !select.value) || selects[selects.length - 1];
    libre.value = id;
  }
  actualizarComparacion();
  contenedor.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function preguntarPorCarrera(tarjeta) {
  const nombre = tarjeta.nombre || "esa carrera";
  enviar(`Cuéntame sobre ${nombre}: ¿en qué consiste, cuánto cuesta y qué salidas tiene?`);
}

async function compararSeleccion(idsCrudos) {
  const ids = [...new Set((idsCrudos || []).filter(Boolean))].slice(0, 3);
  const destino = $("comparacion-resultado");
  if (!destino) return;
  if (ids.length < 2) {
    destino.textContent = "Elige al menos dos carreras distintas para comparar.";
    return;
  }
  if (!estado.sesionId) {
    try {
      await iniciarSesion(estado.perfilId, { silencioso: true });
    } catch (error) {
      destino.textContent = mensajeDeError(error);
      return;
    }
  }
  limpiar(destino);
  destino.appendChild(el("p", { clase: "perfil-linea", texto: "Comparando con el motor…" }));
  try {
    const datos = await api("/compare", {
      method: "POST",
      body: JSON.stringify({ session_id: estado.sesionId, career_ids: ids }),
    });
    estado.comparacion = { ...datos, ids };
    pintarComparacion(destino, estado.comparacion);
  } catch (error) {
    limpiar(destino);
    destino.appendChild(el("p", { clase: "error-mini", texto: mensajeDeError(error) }));
  }
}

function filaTabla(etiqueta, valores) {
  return el("tr", {}, [
    el("th", { scope: "row", texto: etiqueta }),
    ...valores.map((valor) => el("td", { texto: valor })),
  ]);
}

/**
 * Filas de comparación con respaldo en el catálogo verificado.
 *
 * El contrato de `/compare` puede no traer `requisitos` o `salidas_laborales`
 * (versiones antiguas del motor). Si faltan, se leen de `GET /careers`, que es
 * la misma fuente verificada; nunca se inventan datos.
 */
function filasComparacion(datos) {
  return (datos.carreras || []).map((carrera) => {
    const base = carreraPorId(carrera.id) || {};
    const requisitos = (carrera.requisitos && carrera.requisitos.length)
      ? carrera.requisitos : (base.requisitos || []);
    const salidas = (carrera.salidas_laborales && carrera.salidas_laborales.length)
      ? carrera.salidas_laborales : (base.salidas_laborales || []);
    return {
      ...base,
      ...carrera,
      tipo: carrera.tipo || base.tipo,
      duracion_anios: carrera.duracion_anios === undefined
        ? base.duracion_anios : carrera.duracion_anios,
      pension_minima_ref: carrera.pension_minima_ref === undefined
        ? base.pension_minima_ref : carrera.pension_minima_ref,
      pension_maxima_ref: carrera.pension_maxima_ref === undefined
        ? base.pension_maxima_ref : carrera.pension_maxima_ref,
      requisitos,
      salidas_laborales: salidas,
    };
  });
}

function listaDeDatos(valores, vacio) {
  if (!valores || !valores.length) return el("p", { clase: "comparacion-vacio", texto: vacio });
  return el("ul", { clase: "comparacion-lista" },
    valores.map((valor) => el("li", { texto: valor })));
}

/** Tarjeta comparativa: se usa en el panel lateral y en móvil. */
function cartaComparacion(fila) {
  const tipo = tipoPrograma(fila.tipo, fila.tipo_normalizado);
  const afinidad = fila.puntaje_afinidad === null || fila.puntaje_afinidad === undefined
    ? "Sin evidencia suficiente de intereses"
    : `${numero(fila.puntaje_afinidad, 1)} / 100`;
  const viabilidad = viabilidadTexto(fila.viabilidad, {
    minimo: fila.pension_minima_ref,
    maximo: fila.pension_maxima_ref,
    presupuesto: estado.perfil.presupuesto_mensual_soles,
  });
  return el("article", { clase: "comparacion-carta", "aria-label": `Comparación de ${fila.nombre || "carrera"}` }, [
    el("div", { clase: "comparacion-carta-cabecera" }, [
      el("h3", { texto: fila.nombre || "Carrera" }),
      insignia(tipo.etiqueta, tipo.clase),
    ]),
    el("div", { clase: "datos" }, [
      dato("Afinidad relativa", afinidad),
      dato("Duración", textoDuracion(fila.duracion_anios)),
      dato("Pensión referencial", rangoPension(fila.pension_minima_ref, fila.pension_maxima_ref)),
      dato("Viabilidad económica", viabilidad),
      dato("Tus intereses", evidenciaTexto(fila.nivel_evidencia_intereses)),
    ]),
    el("div", { clase: "comparacion-bloque" }, [
      el("h4", { texto: "Requisitos" }),
      listaDeDatos(fila.requisitos, "El catálogo no registra requisitos para este programa."),
    ]),
    el("div", { clase: "comparacion-bloque" }, [
      el("h4", { texto: "Salidas laborales" }),
      listaDeDatos(fila.salidas_laborales, "El catálogo no registra salidas laborales para este programa."),
    ]),
  ]);
}

function tablaComparacion(filas) {
  const encabezado = el("tr", {}, [
    el("th", { scope: "col", texto: "Criterio" }),
    ...filas.map((fila) => el("th", { scope: "col", texto: fila.nombre || "—" })),
  ]);
  const afinidades = filas.map((fila) => (fila.puntaje_afinidad === null
    || fila.puntaje_afinidad === undefined
    ? "sin evidencia suficiente"
    : numero(fila.puntaje_afinidad, 1)));
  const viabilidad = (fila) => viabilidadTexto(fila.viabilidad, {
    minimo: fila.pension_minima_ref,
    maximo: fila.pension_maxima_ref,
    presupuesto: estado.perfil.presupuesto_mensual_soles,
  });
  const cuerpo = el("tbody", {}, [
    filaTabla("Afinidad relativa", afinidades),
    filaTabla("Tipo", filas.map((fila) => tipoPrograma(fila.tipo, fila.tipo_normalizado).etiqueta)),
    filaTabla("Duración", filas.map((fila) => textoDuracion(fila.duracion_anios))),
    filaTabla("Pensión mínima", filas.map((fila) => soles(fila.pension_minima_ref))),
    filaTabla("Pensión máxima", filas.map((fila) => soles(fila.pension_maxima_ref))),
    filaTabla("Requisitos", filas.map((fila) => (fila.requisitos || []).join(" · ")
      || "El catálogo no lo registra")),
    filaTabla("Salidas laborales", filas.map((fila) => (fila.salidas_laborales || []).join(" · ")
      || "El catálogo no lo registra")),
    filaTabla("Viabilidad económica", filas.map(viabilidad)),
    filaTabla("Tus intereses", filas.map((fila) => evidenciaTexto(fila.nivel_evidencia_intereses))),
  ]);
  return el("div", { clase: "tabla-scroll" }, [
    el("table", { clase: "comparacion" }, [el("thead", {}, [encabezado]), cuerpo]),
  ]);
}

/** Vista amplia: tabla en pantalla grande, tarjetas en móvil. */
function vistaComparacion(filas) {
  const angosto = window.matchMedia
    && window.matchMedia("(max-width: 720px)").matches;
  if (angosto) {
    return el("div", { clase: "comparacion-cartas amplia" }, filas.map(cartaComparacion));
  }
  return tablaComparacion(filas);
}

function abrirComparacion(filas) {
  const dialogo = $("dialogo-comparar");
  const cuerpo = $("dialogo-comparar-cuerpo");
  if (!dialogo || !cuerpo) return;
  limpiar(cuerpo);
  cuerpo.appendChild(vistaComparacion(filas));
  cuerpo.appendChild(el("p", {
    clase: "simulador-nota",
    texto: "Afinidad relativa 0–100: no es una probabilidad de éxito ni una nota. "
      + "La viabilidad económica se calcula aparte y no cambia la afinidad.",
  }));
  if (typeof dialogo.showModal === "function") {
    if (!dialogo.open) dialogo.showModal();
  } else dialogo.setAttribute("open", "");
}

function cerrarComparacion() {
  const dialogo = $("dialogo-comparar");
  if (!dialogo) return;
  if (typeof dialogo.close === "function") dialogo.close();
  else dialogo.removeAttribute("open");
}

function pintarComparacion(destino, datos, resumenSimulacion = null) {
  limpiar(destino);
  const filas = filasComparacion(datos);
  if (!filas.length) {
    destino.appendChild(el("p", { clase: "perfil-linea", texto: "El motor no devolvió filas para esa comparación." }));
    return;
  }
  // El panel derecho es estrecho: tarjetas legibles en lugar de una tabla que se
  // corta. La tabla completa se abre en un diálogo de pantalla grande.
  destino.appendChild(el("div", { clase: "comparacion-cartas" }, filas.map(cartaComparacion)));
  destino.appendChild(el("div", { clase: "comparar-acciones" }, [
    el("button", {
      clase: "boton-principal",
      type: "button",
      texto: "Ver comparación amplia",
      onClick: () => abrirComparacion(filas),
    }),
  ]));
  destino.appendChild(el("p", { clase: "simulador-nota", texto: "Las afinidades son relativas (0–100) y no son probabilidades de éxito." }));

  if (resumenSimulacion) {
    destino.appendChild(el("div", { clase: "simulador-resultado" }, [
      el("p", { texto: resumenSimulacion.texto }),
      el("p", { clase: "simulador-nota", texto: resumenSimulacion.detalle }),
    ]));
  }

  const valorInicial = estado.perfil.presupuesto_mensual_soles;
  const entrada = el("input", {
    type: "number",
    id: "presupuesto-simulado",
    min: "0",
    max: "100000",
    step: "50",
    value: valorInicial === null || valorInicial === undefined ? "800" : String(valorInicial),
    inputmode: "numeric",
  });
  const boton = el("button", {
    clase: "boton-secundario",
    type: "button",
    texto: "Simular presupuesto",
    onClick: () => simularPresupuesto(Number(entrada.value), destino),
  });
  destino.appendChild(el("div", { clase: "campo-numero" }, [
    el("label", { for: "presupuesto-simulado", texto: "Presupuesto mensual referencial (soles)" }),
    el("div", { clase: "comparar-acciones" }, [entrada, boton]),
    el("p", { clase: "simulador-nota", texto: "Cambiar el presupuesto actualiza solo la viabilidad económica; la afinidad no se modifica." }),
  ]));

  // Si la vista amplia está abierta, se mantiene sincronizada con la simulación.
  const dialogo = $("dialogo-comparar");
  const cuerpoDialogo = $("dialogo-comparar-cuerpo");
  if (dialogo && dialogo.open && cuerpoDialogo) {
    limpiar(cuerpoDialogo);
    cuerpoDialogo.appendChild(vistaComparacion(filas));
  }
}

async function simularPresupuesto(valor, destino) {
  if (!Number.isFinite(valor) || valor < 0 || valor > 100000) {
    destino.appendChild(el("p", { clase: "error-mini", texto: "Escribe un monto entre 0 y 100 000 soles." }));
    return;
  }
  if (!estado.comparacion || !estado.comparacion.ids) return;
  const ids = estado.comparacion.ids;
  const antes = (estado.comparacion.carreras || []).map((carrera) => carrera.puntaje_afinidad);
  try {
    const datos = await api("/simulate-budget", {
      method: "POST",
      body: JSON.stringify({ session_id: estado.sesionId, presupuesto_mensual_soles: valor }),
    });
    estado.perfil = { ...estado.perfil, presupuesto_mensual_soles: datos.presupuesto_mensual_soles };
    estado.presupuestoTipo = "exacto";
    renderizarPerfil();
    // La afinidad no depende del presupuesto: se vuelve a comparar para leer la
    // viabilidad actualizada del motor y comprobar que las cifras no cambiaron.
    const despues = await api("/compare", {
      method: "POST",
      body: JSON.stringify({ session_id: estado.sesionId, career_ids: ids }),
    });
    const afinidadesDespues = (despues.carreras || []).map((carrera) => carrera.puntaje_afinidad);
    const iguales = JSON.stringify(antes) === JSON.stringify(afinidadesDespues);
    const cubiertas = (datos.carreras_en_rango || []).length;
    estado.comparacion = { ...despues, ids };
    pintarComparacion(destino, estado.comparacion, {
      texto: iguales
        ? `Con ${soles(datos.presupuesto_mensual_soles)} al mes la afinidad se mantiene igual `
          + `(${datos.afinidad_modificada === false ? "confirmado por la API" : "sin cambios en las cifras"}).`
        : "Atención: las afinidades cambiaron, lo que no debería ocurrir al mover el presupuesto.",
      detalle: `${cubiertas} de las 40 carreras del catálogo quedan en rango referencial cubierto con ese monto. `
        + "La viabilidad es un criterio aparte: no es una garantía de vacante ni de gratuidad.",
    });
  } catch (error) {
    destino.appendChild(el("p", { clase: "error-mini", texto: mensajeDeError(error) }));
  }
}

/* ------------------------------- ficha ----------------------------------- */

async function abrirFicha(id) {
  const dialogo = $("dialogo-carrera");
  const cuerpo = $("dialogo-cuerpo");
  limpiar(cuerpo);
  cuerpo.appendChild(el("p", { clase: "perfil-linea", texto: "Cargando ficha del catálogo…" }));
  $("dialogo-titulo").textContent = "Carrera";
  $("dialogo-etiqueta").textContent = "";
  if (typeof dialogo.showModal === "function") dialogo.showModal();
  else dialogo.setAttribute("open", "");
  try {
    const ficha = await api(`/careers/${encodeURIComponent(id)}`);
    $("dialogo-titulo").textContent = ficha.nombre || "Carrera";
    const tipoFicha = tipoPrograma(ficha.tipo);
    $("dialogo-etiqueta").textContent = `${tipoFicha.etiqueta === "Técnico" ? "Programa técnico" : tipoFicha.etiqueta} · ${ficha.area || ""}`;
    limpiar(cuerpo);
    cuerpo.appendChild(el("div", { clase: "datos" }, [
      dato("Duración", textoDuracion(ficha.duracion_anios)),
      dato("Pensión mínima referencial", soles(ficha.pension_minima_ref)),
      dato("Pensión máxima referencial", soles(ficha.pension_maxima_ref)),
      dato("Viabilidad sin presupuesto", viabilidadTexto(ficha.viabilidad_sin_presupuesto)),
    ]));
    const seccion = (titulo, valores) => {
      if (!valores || !valores.length) return null;
      return el("div", { clase: "ficha-seccion" }, [
        el("h3", { texto: titulo }),
        el("ul", {}, valores.map((valor) => el("li", { texto: valor }))),
      ]);
    };
    cuerpo.appendChild(seccion("Requisitos", ficha.requisitos));
    cuerpo.appendChild(seccion("Salidas laborales", ficha.salidas_laborales));
    cuerpo.appendChild(seccion("Intereses afines", ficha.intereses_afines));
    cuerpo.appendChild(seccion("Cursos relacionados", ficha.cursos_relacionados));
    if (Number(ficha.pension_minima_ref) === 0) {
      cuerpo.appendChild(el("p", {
        clase: "ficha-aviso",
        texto: "El costo mínimo referencial es 0: puede significar información no registrada "
          + "(por ejemplo, una universidad pública) y no garantiza gratuidad ni vacante.",
      }));
    }
    registrarExplorada(ficha.id, ficha.nombre);
  } catch (error) {
    limpiar(cuerpo);
    cuerpo.appendChild(el("p", { clase: "error-mini", texto: mensajeDeError(error) }));
  }
}

function cerrarDialogo() {
  const dialogo = $("dialogo-carrera");
  if (typeof dialogo.close === "function") dialogo.close();
  else dialogo.removeAttribute("open");
}

/* ----------------------------- modo jurado ------------------------------- */

function juradoDato(etiqueta, valor) {
  return el("div", { clase: "jurado-dato" }, [
    el("span", { texto: etiqueta }),
    el("span", { texto: valor === null || valor === undefined || valor === "" ? "—" : String(valor) }),
  ]);
}

function juradoBloque(titulo, hijos) {
  return el("section", { clase: "jurado-bloque" }, [
    el("h3", { texto: titulo }),
    ...[].concat(hijos),
  ]);
}

function ms(valor) {
  if (valor === null || valor === undefined) return "—";
  return `${numero(valor, 0)} ms`;
}

function renderizarJurado() {
  const contenedor = $("jurado-contenido");
  if (!contenedor) return;
  limpiar(contenedor);
  const salud = estado.salud || {};
  const llm = salud.proveedor_llm || {};
  const turno = estado.ultimoTurno;

  contenedor.appendChild(juradoBloque("Proveedor LLM", [
    juradoDato("Proveedor", llm.proveedor_etiqueta || llm.provider || "—"),
    juradoDato("Modelo", llm.model || "—"),
    juradoDato("Endpoint", llm.base_url || "—"),
    juradoDato("Clave configurada", llm.api_key_configurada ? "sí (no se expone en el navegador)" : "no"),
    juradoDato("SSL", salud.ssl && salud.ssl.verificacion ? salud.ssl.verificacion : "—"),
    juradoDato("Catálogo", salud.carreras_en_catalogo ? `${salud.carreras_en_catalogo} carreras` : "—"),
  ]));

  if (!turno) {
    contenedor.appendChild(juradoBloque("Último turno", [
      el("p", { clase: "jurado-vacio", texto: "Aún no hay turnos en esta sesión. Envía un mensaje para ver la traza real." }),
    ]));
    return;
  }

  const tiempos = turno.tiempos_ms || {};
  const tokens = turno.tokens || {};
  const calidad = turno.calidad_respuesta || {};
  const pregunta = turno.pregunta_pendiente;

  contenedor.appendChild(juradoBloque("Turno y origen", [
    juradoDato("Modo", etiquetaModo(turno.modo)),
    juradoDato("Flujo", etiquetaFlujo(turno.flujo)),
    juradoDato("Respuesta estructurada", turno.respuesta_estructurada ? "sí" : "no"),
    juradoDato("Calidad del mensaje", calidad.mensaje || "—"),
    juradoDato("Nota de verificación", turno.nota_verificacion || "ninguna"),
    juradoDato("Proveedor del turno", turno.proveedor || "—"),
    juradoDato("Modelo del turno", turno.modelo || "—"),
  ]));

  const verificacion = turno.verificacion;
  const ajustes = Array.isArray(turno.ajustes) ? turno.ajustes : [];
  contenedor.appendChild(juradoBloque("Verificación y ajustes del turno", verificacion
    ? [
      juradoDato("Respuesta reemplazada", verificacion.respuesta_reemplazada ? "sí" : "no"),
      juradoDato("Corrección aplicada", verificacion.correccion || "—"),
      juradoDato("Llamadas extra al LLM", verificacion.llamadas_extra_al_llm || 0),
      el("ul", { clase: "jurado-lista" }, (verificacion.detectado || []).map((texto) =>
        el("li", { texto }))),
      ...ajustes.map((ajuste) => juradoDato(
        `Ajuste: ${ajuste.campo || "perfil"}`,
        `${ajuste.valor ?? "—"} (${ajuste.origen || "determinista"}${ajuste.tipo_limite ? `, ${ajuste.tipo_limite}` : ""})`)),
    ]
    : [
      el("p", { clase: "jurado-vacio", texto: "Sin inconsistencias detectadas en este turno." }),
      ...ajustes.map((ajuste) => juradoDato(
        `Ajuste: ${ajuste.campo || "perfil"}`,
        `${ajuste.valor ?? "—"} (${ajuste.origen || "determinista"}${ajuste.tipo_limite ? `, ${ajuste.tipo_limite}` : ""})`)),
    ]));

  const notas = Array.isArray(estado.notasTecnicas) ? estado.notasTecnicas : [];
  contenedor.appendChild(juradoBloque("Notas del sistema (ocultas al estudiante)", notas.length
    ? notas.map((nota) => el("p", { clase: "nota-tecnica", texto: nota }))
    : [el("p", {
      clase: "jurado-vacio",
      texto: "Este turno no añadió notas técnicas al texto visible.",
    })]));

  contenedor.appendChild(juradoBloque("Latencia real", [
    juradoDato("Total del turno", ms(tiempos.total_ms)),
    juradoDato("Llamadas al modelo", ms(tiempos.llm_ms)),
    juradoDato("Herramientas", ms(tiempos.herramientas_ms)),
    juradoDato("Verificación", ms(tiempos.verificacion_ms)),
    juradoDato("Nº de llamadas", tiempos.llamadas_llm || 0),
    juradoDato("Espera por cuota", ms(tiempos.espera_cuota_ms)),
  ]));

  const porLlamada = Array.isArray(turno.tokens_por_llamada) ? turno.tokens_por_llamada : [];
  contenedor.appendChild(juradoBloque("Tokens reales", [
    juradoDato("Prompt", tokens.prompt_tokens || 0),
    juradoDato("Completado", tokens.completion_tokens || 0),
    juradoDato("Razonamiento", tokens.reasoning_tokens || 0),
    juradoDato("Total", tokens.total_tokens || 0),
    juradoDato("Por llamada", porLlamada.length ? porLlamada.join(" · ") : "—"),
  ]));

  const llamadas = Array.isArray(turno.herramienta_llamadas) ? turno.herramienta_llamadas : [];
  const peticiones = Array.isArray(turno.peticiones_llm) ? turno.peticiones_llm : [];
  const enviadas = peticiones.length && peticiones[0].herramientas_enviadas
    ? peticiones[0].herramientas_enviadas.join(", ")
    : "—";
  contenedor.appendChild(juradoBloque("Herramientas ejecutadas", llamadas.length
    ? [
      el("ul", { clase: "jurado-lista" }, llamadas.map((llamada) =>
        el("li", {
          texto: `${llamada.herramienta || llamada.name || "herramienta"} · ${llamada.ok === false ? "error" : "ok"}`,
        }))),
      juradoDato("Peticiones al modelo", peticiones.length),
      juradoDato("Herramientas ofrecidas", enviadas),
    ]
    : [
      el("p", {
        clase: "jurado-vacio",
        texto: "El turno no ejecutó herramientas: las tarjetas las calculó directamente el motor.",
      }),
      juradoDato("Peticiones al modelo", peticiones.length),
    ]));

  contenedor.appendChild(juradoBloque("Pregunta adaptativa", pregunta
    ? [
      juradoDato("Identificador", pregunta.id || "—"),
      juradoDato("Ganancia heurística", pregunta.ganancia_informacion_bits === undefined
        ? "—"
        : `${numero(pregunta.ganancia_informacion_bits, 4)} bits`),
      juradoDato("Opciones", (pregunta.opciones || []).length),
      juradoDato("Origen", "motor determinista (no la redacta el LLM)"),
      el("p", { clase: "jurado-vacio", texto: pregunta.motivo || "" }),
    ]
    : [el("p", { clase: "jurado-vacio", texto: "Sin pregunta pendiente en este turno." })]));

  contenedor.appendChild(juradoBloque("Respaldo y transparencia", [
    juradoDato("Error del proveedor", turno.error_llm || "ninguno"),
    juradoDato("Aviso por cuota", turno.aviso_cuota ? "sí" : "no"),
    juradoDato("Cifras", "calculadas por el motor determinista"),
    juradoDato("Probabilidades", turno.estado && turno.estado.es_probabilidad === false
      ? "no se presentan como tales"
      : "—"),
  ]));
}

/* ------------------------------- pestañas -------------------------------- */

function cambiarPestana(panelId) {
  const pestanas = [
    { boton: "tab-tarjetas", panel: "panel-tarjetas" },
    { boton: "tab-perfil", panel: "panel-perfil" },
    { boton: "tab-comparar", panel: "panel-comparar" },
  ];
  for (const item of pestanas) {
    const boton = $(item.boton);
    const panel = $(item.panel);
    const activo = item.panel === panelId;
    boton.classList.toggle("activa", activo);
    boton.setAttribute("aria-selected", activo ? "true" : "false");
    if (activo) panel.removeAttribute("hidden");
    else panel.setAttribute("hidden", "");
  }
  if (panelId === "panel-comparar") renderizarComparar();
}

function abrirAcceso() {
  const dialogo = $("dialogo-acceso");
  if (!dialogo || dialogo.open) return;
  if (typeof dialogo.showModal === "function") dialogo.showModal();
  else dialogo.setAttribute("open", "");
  setTimeout(() => $("codigo-acceso").focus(), 60);
}

function cerrarAcceso() {
  const dialogo = $("dialogo-acceso");
  if (!dialogo) return;
  if (typeof dialogo.close === "function") dialogo.close();
  else dialogo.removeAttribute("open");
}

/* ------------------------------ arranque --------------------------------- */

async function cargarPerfiles() {
  const contenedor = $("lista-perfiles");
  try {
    const perfiles = await api("/profiles");
    limpiar(contenedor);
    for (const perfil of perfiles) {
      const intereses = (perfil.intereses || []).slice(0, 3).join(", ");
      contenedor.appendChild(el("button", {
        clase: "perfil-chip",
        type: "button",
        role: "listitem",
        onClick: () => iniciarConPerfil(perfil.id),
      }, [
        el("span", { clase: "perfil-id", texto: perfil.id }),
        el("span", { clase: "perfil-detalle" }, [
          el("strong", { texto: intereses || "Sin intereses cargados" }),
          el("span", {
            texto: `${(perfil.intereses || []).length} intereses · ${(perfil.fortalezas || []).length} fortalezas`,
          }),
        ]),
      ]));
    }
  } catch (error) {
    const aviso = $("error-perfiles");
    aviso.hidden = false;
    aviso.textContent = "No pude cargar los perfiles de demostración. "
      + "Puedes comenzar igual y contarme tus intereses.";
  }
}

async function cargarCatalogo() {
  try {
    estado.catalogo = await api("/careers");
  } catch (error) {
    estado.catalogo = [];
  }
}

async function iniciarConPerfil(perfilId) {
  try {
    await iniciarSesion(perfilId);
  } catch (error) {
    if (error.status === 401) {
      abrirAcceso();
      return;
    }
    if ($("experiencia").hasAttribute("hidden")) {
      const aviso = $("error-perfiles");
      aviso.hidden = false;
      aviso.textContent = mensajeDeError(error);
    } else {
      mostrarAviso(mensajeDeError(error), "error");
    }
  }
}

function limpiarSesionLocal() {
  estado.sesionId = null;
  estado.perfilId = null;
  estado.tarjetas = [];
  estado.perfil = {};
  estado.pregunta = null;
  estado.ultimoTurno = null;
  estado.comparacion = null;
  estado.exploradas = [];
  estado.presupuestoTipo = null;
  guardar(CLAVES.sesion, null);
  guardar(CLAVES.perfil, null);
  guardarSesion(CLAVES.historial, []);
  guardarSesion(CLAVES.exploradas, []);
}

async function reiniciarExperiencia() {
  const id = estado.sesionId;
  if (id) {
    try {
      await api(`/session/${encodeURIComponent(id)}/reset`, { method: "POST" });
    } catch (error) {
      /* la sesión pudo expirar: igual se limpia el cliente */
    }
  }
  limpiarSesionLocal();
  limpiar($("chat"));
  renderizarTarjetas();
  renderizarPerfil();
  renderizarComparar();
  renderizarPregunta();
  renderizarJurado();
  mostrarAviso(null);
  volverABienvenida();
}

async function restaurarSesion() {
  const id = leer(CLAVES.sesion);
  if (!id) return;
  try {
    const datos = await api(`/session/${encodeURIComponent(id)}`);
    estado.sesionId = id;
    estado.perfilId = leer(CLAVES.perfil, "") || null;
    estado.exploradas = leerSesion(CLAVES.exploradas, []);
    aplicarEstado(datos);
    pintarHistorial();
    renderizarTarjetas();
    renderizarPerfil();
    renderizarComparar();
    renderizarPregunta();
    renderizarJurado();
    entrarEnExperiencia();
  } catch (error) {
    if (error.status === 401) abrirAcceso();
    else if (error.status === 404) limpiarSesionLocal();
  }
}

function ajustarAlturaEntrada() {
  const entrada = $("entrada");
  entrada.style.height = "auto";
  entrada.style.height = `${Math.min(entrada.scrollHeight, 140)}px`;
}

function conectarEventos() {
  $("btn-tema").addEventListener("click", alternarTema);
  $("btn-comenzar").addEventListener("click", () => iniciarConPerfil(null));
  $("btn-reiniciar-bienvenida").addEventListener("click", reiniciarExperiencia);
  $("btn-reiniciar").addEventListener("click", reiniciarExperiencia);

  $("tab-tarjetas").addEventListener("click", () => cambiarPestana("panel-tarjetas"));
  $("tab-perfil").addEventListener("click", () => cambiarPestana("panel-perfil"));
  $("tab-comparar").addEventListener("click", () => cambiarPestana("panel-comparar"));

  $("btn-tarjetas-movil").addEventListener("click", () => {
    cambiarPestana("panel-tarjetas");
    $("columna-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  $("formulario-chat").addEventListener("submit", (evento) => {
    evento.preventDefault();
    const entrada = $("entrada");
    const texto = entrada.value;
    entrada.value = "";
    ajustarAlturaEntrada();
    enviar(texto);
  });

  $("entrada").addEventListener("keydown", (evento) => {
    if (evento.key === "Enter" && !evento.shiftKey && !evento.isComposing) {
      evento.preventDefault();
      $("formulario-chat").requestSubmit();
    }
  });
  $("entrada").addEventListener("input", ajustarAlturaEntrada);

  // Al rotar el móvil o redimensionar, el chat debe seguir mostrando el final.
  window.addEventListener("resize", () => {
    const chat = $("chat");
    if (chat) chat.scrollTop = chat.scrollHeight;
  });

  const alternarJurado = () => {
    const visible = $("jurado").hasAttribute("hidden");
    mostrar($("jurado"), visible);
    $("btn-jurado").setAttribute("aria-expanded", visible ? "true" : "false");
    if (visible) {
      renderizarJurado();
      $("jurado").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };
  $("btn-jurado").addEventListener("click", alternarJurado);
  $("btn-cerrar-jurado").addEventListener("click", alternarJurado);

  $("btn-cerrar-dialogo").addEventListener("click", cerrarDialogo);
  $("dialogo-carrera").addEventListener("click", (evento) => {
    if (evento.target === $("dialogo-carrera")) cerrarDialogo();
  });

  $("btn-cerrar-comparacion").addEventListener("click", cerrarComparacion);
  $("dialogo-comparar").addEventListener("click", (evento) => {
    if (evento.target === $("dialogo-comparar")) cerrarComparacion();
  });

  $("formulario-acceso").addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const codigo = $("codigo-acceso").value.trim();
    if (!codigo) return;
    guardarSesion(CLAVES.codigo, codigo);
    // `/health` es público: se comprueba el código contra una ruta protegida.
    // Un 404 significa «el código pasó el filtro y la sesión no existe».
    let valido = false;
    try {
      await api("/session/verificacion-de-codigo");
      valido = true;
    } catch (error) {
      valido = error.status === 404;
    }
    if (valido) {
      $("error-acceso").hidden = true;
      cerrarAcceso();
      await restaurarSesion();
    } else {
      guardarSesion(CLAVES.codigo, "");
      $("error-acceso").hidden = false;
      $("error-acceso").textContent = "El código no es válido o el servicio no responde.";
    }
  });
}

async function iniciar() {
  const prefiereOscuro = window.matchMedia
    && window.matchMedia("(prefers-color-scheme: dark)").matches;
  aplicarTema(leer(CLAVES.tema, prefiereOscuro ? "oscuro" : "claro"));
  conectarEventos();
  ajustarAlturaEntrada();
  try {
    estado.salud = await api("/health");
    if (estado.salud && estado.salud.acceso_protegido
      && !leerSesion(CLAVES.codigo, "")) {
      abrirAcceso();
    }
  } catch (error) {
    $("estado-conexion").classList.add("offline");
    const aviso = $("error-perfiles");
    aviso.hidden = false;
    aviso.textContent = "No pude contactar al servidor de Rumbo. Inicia el backend con: "
      + "python -m uvicorn backend.api:app --host 127.0.0.1 --port 8000";
  }
  await Promise.all([cargarPerfiles(), cargarCatalogo()]);
  await restaurarSesion();
}

iniciar();









function renderizarPregunta() {
  const bloque = $("pregunta-pendiente");
  const texto = $("pregunta-texto");
  const opciones = $("pregunta-opciones");
  limpiar(opciones);
  if (!estado.pregunta) {
    mostrar(bloque, false);
    return;
  }
  texto.textContent = estado.pregunta.pregunta || "¿Quieres contarme algo más?";
  const lista = estado.pregunta.opciones || [];
  for (const opcion of lista) {
    opciones.appendChild(el("button", {
      clase: "opcion",
      type: "button",
      texto: opcion,
      onClick: () => enviar(opcion),
    }));
  }
  mostrar(bloque, true);
  sincronizarCompositor();
}




