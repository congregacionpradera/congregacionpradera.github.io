// Pruebas automáticas de la app de territorios.
// Abren la app en un celular simulado, con un registro de Google de mentira, y revisan que todo funcione.
// Uso: sirve la carpeta en http://localhost:8765 y corre:  node pruebas/pruebas.mjs
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
import { readFileSync, existsSync } from "node:fs";

const URL = process.env.URL_APP || "http://localhost:8765/";
let fallas = 0, total = 0;
const ok = (cond, nombre, detalle = "") => {
  total++;
  if (cond) console.log("  ✓ " + nombre);
  else { fallas++; console.log("  ✗ " + nombre + (detalle ? "  →  " + detalle : "")); }
};

// Registro de Google simulado: guarda en memoria lo que la app le manda
function registroFalso() {
  const r = { reportes: [], salidas: {}, asignaciones: {}, ajustes: {}, publicadores: { lista: [], grupos: {} }, llamadas: [] };
  r.manejar = async route => {
    const d = JSON.parse(route.request().postData() || "{}");
    r.llamadas.push(d.accion);
    let o;
    if (r.modo && ((d.accion === "guardar" && r.modo !== "bloqueado") || (d.accion === "leer" && r.modo === "bloqueado"))) o = { ok: false, error: r.modo };
    else if (d.accion === "guardar") { r.reportes.push({ ...d.reporte, estado: "", recibido: Date.now() }); o = { ok: true }; }
    else if (d.accion === "leer") o = d.clave === "buena" ? { ok: true, reportes: r.reportes } : { ok: false, error: "clave" };
    else if (d.accion === "leerSalidas") o = { ok: true, cambios: r.salidas };
    else if (d.accion === "guardarSalidas") {
      if (d.clave !== "buena") o = { ok: false, error: "clave" };
      else { if (Object.keys(d.cambios || {}).length) r.salidas[d.semana] = d.cambios; else delete r.salidas[d.semana]; o = { ok: true }; }
    } else if (d.accion === "leerDatos" && !r.sinDatos) o = { ok: true, datos: { asignaciones: r.asignaciones, ajustes: r.ajustes } };
    else if (d.accion === "guardarDatos" && !r.sinDatos) {
      if (d.clave !== "buena") o = { ok: false, error: "clave" };
      else { const t = r[d.nombre]; for (const [k, v] of Object.entries(d.cambio)) { if (v === null) delete t[k]; else t[k] = v; } o = { ok: true, datos: t }; }
    } else if (d.accion === "leerPrivado" && !r.sinPrivado) o = d.clave === "buena" ? { ok: true, datos: { publicadores: r.publicadores } } : { ok: false, error: "clave" };
    else if (d.accion === "guardarPrivado" && !r.sinPrivado) {
      if (d.clave !== "buena") o = { ok: false, error: "clave" };
      else { r.publicadores = d.publicadores; o = { ok: true, datos: { publicadores: r.publicadores } }; }
    } else o = { ok: false, error: "accion" };
    await route.fulfill({ contentType: "application/json", body: JSON.stringify(o) });
  };
  return r;
}

const TARJ_LETRAS = { 1: "A,B,C,D", 2: "A,B,C,D,E", 3: "F,G,H,I", 6: "A,B,C,D", 7: "A,B,C,D,E", 8: "F,G,H,I" };
const navegador = await chromium.launch();
async function celular(registro, extra = {}) {
  const ctx = await navegador.newContext({ ...devices["iPhone 13"], serviceWorkers: "block", ...extra });
  const p = await ctx.newPage();
  p.errores = [];
  p.on("pageerror", e => p.errores.push(e.message));
  await p.route(/script\.google\.com/, registro.manejar);
  await p.route(/^https?:\/\/(?!localhost|script\.google\.com)/, r => r.abort());
  return p;
}

// ---------------------------------------------------------------
console.log("\nArchivos");
const sw = readFileSync("sw.js", "utf8");
const archivos = [...sw.matchAll(/"((?:tarjetas\/)?[\w.-]+\.(?:html|webmanifest|png|webp|jpg|woff2))"/g)].map(m => m[1]);
ok(archivos.length >= 41, "el modo sin internet guarda la página y las 36 tarjetas", archivos.length + " archivos");
const faltan = archivos.filter(f => !existsSync(f));
ok(!faltan.length, "todos los archivos del modo sin internet existen", faltan.join(", "));
ok(/const VERSION = "pradera-v\d+"/.test(sw), "sw.js tiene número de versión");

// ---------------------------------------------------------------
console.log("\nInicio y tarjetas");
{
  const reg = registroFalso(), p = await celular(reg);
  await p.goto(URL); await p.waitForTimeout(600);
  ok(await p.isVisible("#inicio"), "el inicio se muestra");
  await p.click("#verLista");
  ok(await p.locator("#lista button").count() === 36, "la lista completa tiene 36 tarjetas");
  await p.fill("#buscar", "31");
  ok((await p.textContent("#lista")).includes("Ciudad Jardín"), "buscar «31» encuentra Ciudad Jardín");
  await p.fill("#buscar", "floresta");
  ok(await p.locator("#lista button").count() === 9, "buscar «floresta» (sin mayúscula) da las 8 de La Floresta y la 19 (Floresta II)");
  await p.fill("#buscar", "jardin");
  ok(await p.locator("#lista button").count() === 3, "buscar «jardin» sin tilde encuentra las 3 de Ciudad Jardín");

  await p.goto(URL + "#05"); await p.waitForTimeout(700);
  ok((await p.textContent("#titulo")) === "Territorio 05", "el enlace #05 abre la tarjeta 05");
  ok(await p.evaluate(() => document.getElementById("imagen").naturalWidth > 0), "el mapa de la tarjeta carga");
  ok(await p.locator("#manzanas button").count() === 3, "la tarjeta 05 tiene las manzanas A, B y C");
  ok(await p.isVisible("#btnInstalar") === false, "el enlace de instalar no sale fuera del inicio");
  ok(!p.errores.length, "sin errores en el inicio ni en la tarjeta", p.errores.join(" | "));
}

// ---------------------------------------------------------------
console.log("\nReportes");
{
  const reg = registroFalso(), p = await celular(reg);
  p.on("dialog", d => d.accept());
  await p.goto(URL + "#05"); await p.waitForTimeout(500);
  await p.click('#manzanas button[data-l="A"]'); await p.click('#manzanas button[data-l="C"]');
  ok((await p.textContent("#vista")).includes("manzanas A y C"), "el texto del reporte dice «manzanas A y C»");
  await p.click('#tipoSalida button[data-t="grupo"]');   // si la 05 es la tarjeta de hoy, la app propone «Salida general»
  await p.fill("#capitan", "Hermano de Prueba"); await p.selectOption("#grupo", "Grupo 2");
  await p.click(".guardar"); await p.waitForTimeout(500);
  const r = reg.reportes[0] || {};
  ok(r.tarjeta === 5 && r.manzanas === "A,C" && r.capitan === "Hermano de Prueba" && r.grupo === "Grupo 2",
     "el reporte llega al registro con tarjeta, manzanas, nombre y grupo", JSON.stringify(r));
  ok((await p.textContent("#avisoGuardar")).includes("guardado"), "el capitán ve «Reporte guardado»");
  await p.reload(); await p.waitForTimeout(400);
  ok(await p.inputValue("#capitan") === "Hermano de Prueba", "el celular recuerda el nombre del capitán");

  // Sin internet: queda pendiente y se envía solo al volver la señal
  const reg2 = registroFalso(), q = await celular(reg2);
  q.on("dialog", d => d.accept());
  await q.goto(URL + "#12"); await q.waitForTimeout(500);
  await q.unroute(/script\.google\.com/); await q.route(/script\.google\.com/, rt => rt.abort());
  await q.click('#manzanas button[data-l="B"]'); await q.fill("#capitan", "Sin Señal"); await q.selectOption("#grupo", "Grupo 1");
  await q.click(".guardar"); await q.waitForTimeout(500);
  ok((await q.evaluate(() => JSON.parse(localStorage.getItem("reportesPendientes") || "[]").length)) === 1,
     "sin internet, el reporte queda guardado en el celular");
  await q.unroute(/script\.google\.com/); await q.route(/script\.google\.com/, reg2.manejar);
  await q.evaluate(() => enviarPendientes()); await q.waitForTimeout(500);
  ok(reg2.reportes.length === 1 && reg2.reportes[0].tarjeta === 12, "al volver la señal, el reporte pendiente se envía solo");
  ok(!p.errores.length && !q.errores.length, "sin errores al reportar", [...p.errores, ...q.errores].join(" | "));
}

// ---------------------------------------------------------------
console.log("\nProtección del registro");
{
  const reg = registroFalso(), p = await celular(reg);
  p.on("dialog", d => d.accept());
  await p.goto(URL + "#05"); await p.waitForTimeout(400);
  await p.click('#manzanas button[data-l="A"]'); await p.fill("#capitan", "Prueba"); await p.selectOption("#grupo", "Grupo 3");
  reg.modo = "datos"; await p.click(".guardar"); await p.waitForTimeout(400);
  ok((await p.textContent("#avisoGuardar")).includes("no aceptó"), "si el registro rechaza el reporte, el capitán lo sabe");
  ok((await p.evaluate(() => JSON.parse(localStorage.getItem("reportesPendientes") || "[]").length)) === 0,
     "un reporte rechazado no se queda reintentando en el celular");
  reg.modo = "limite"; await p.click('#manzanas button[data-l="B"]'); await p.click(".guardar"); await p.waitForTimeout(400);
  ok((await p.textContent("#avisoGuardar")).includes("en unos minutos"), "con demasiados reportes, avisa que se enviará en unos minutos");
  reg.modo = ""; await p.evaluate(() => enviarPendientes()); await p.waitForTimeout(400);
  ok(reg.reportes.length === 1, "cuando el registro vuelve a recibir, el pendiente se envía");
  const a = await celular(reg); reg.modo = "bloqueado";
  await a.goto(URL + "#admin"); await a.waitForTimeout(300);
  await a.fill("#clave", "buena"); await a.click("#entrada .guardar"); await a.waitForTimeout(400);
  ok((await a.textContent("#avisoClave")).includes("15 minutos"), "con la clave bloqueada, el administrador ve que debe esperar 15 minutos");
  reg.modo = "";
  ok(!p.errores.length && !a.errores.length, "sin errores en la protección", [...p.errores, ...a.errores].join(" | "));
}

// ---------------------------------------------------------------
console.log("\nSalidas al servicio");
{
  const reg = registroFalso(), p = await celular(reg);
  await p.goto(URL); await p.waitForTimeout(500);
  await p.click(".ver-salidas"); await p.waitForTimeout(500);
  ok(await p.locator("#salProg .prog-dia").count() === 7, "la hoja de la semana tiene los 7 días");
  const calc = await p.evaluate(() => {
    const f = k => deClave(k);
    const res = {
      t1: tarjetaDel(f("2027-01-01")), t31: tarjetaDel(f("2027-01-31")), t32: tarjetaDel(f("2027-02-01")), t37: tarjetaDel(f("2027-02-06")),
      festivos2027: [...festivosDe(2027)].sort().join(" "),
      festivoHora: programa(lunesDe(f("2027-01-11")))[0].hora,
    };
    // Rotación del fin de semana: 60 semanas
    const turnos = [];
    for (let w = 0; w < 60; w++) { const l = conDias(deClave(SEMANA_LISTA_NUEVA), 7 * w); turnos.push(encargadoFinde(l, true), encargadoFinde(l, false)); }
    const n = listaVarones().length;
    res.vueltaCompleta = [0, 1, 2].every(v => new Set(turnos.slice(v * n, v * n + n)).size === n);
    res.nVarones = n; res.sinUwe = !turnos.includes("Uwe Bunk");
    res.diciembre = encargadoFinde(deClave("2026-12-14"), true) === vuelta(0)[0];
    res.sinSeguidos = turnos.every((x, i) => i === 0 || x !== turnos[i - 1]);
    res.textoSemana = textoSemana(f("2026-12-28"));
    return res;
  });
  ok(calc.t1 === 1 && calc.t31 === 31 && calc.t32 === 32 && calc.t37 === 1, "1 de enero → tarjeta 1, 1 de febrero → 32, 6 de febrero → vuelve a la 1", JSON.stringify(calc));
  ok(calc.festivos2027 === "2027-01-01 2027-01-11 2027-03-22 2027-03-25 2027-03-26 2027-05-01 2027-05-10 2027-05-31 2027-06-07 2027-07-05 2027-07-20 2027-08-07 2027-08-16 2027-10-18 2027-11-01 2027-11-15 2027-12-08 2027-12-25",
     "festivos de Colombia 2027 correctos", calc.festivos2027);
  ok(calc.festivoHora === "9:30 a. m.", "un lunes festivo, la salida de la mañana pasa a 9:30 a. m.", calc.festivoHora);
  ok(calc.vueltaCompleta && calc.nVarones === 27, "desde enero, en cada vuelta salen los 27 hermanos sin repetir", calc.nVarones);
  ok(calc.sinUwe, "desde enero ya no sale Uwe Bunk");
  ok(calc.diciembre, "diciembre sigue con la lista de antes");
  ok(calc.sinSeguidos, "nadie saca el grupo dos días seguidos (sábado-domingo ni domingo-sábado)");
  ok(calc.textoSemana === "Semana del 28 de Diciembre de 2026 al 3 de Enero de 2027", "semana que cruza el año bien escrita", calc.textoSemana);
  await p.click("#salProg .pill >> nth=0"); await p.waitForTimeout(400);
  ok(await p.isVisible("#visor"), "tocar «Hoy: tarjeta» abre esa tarjeta");
  ok(!p.errores.length, "sin errores en las salidas", p.errores.join(" | "));
}

// ---------------------------------------------------------------
console.log("\nAdministrador");
{
  const reg = registroFalso(), admin = await celular(reg);
  await admin.goto(URL + "#admin"); await admin.waitForTimeout(400);
  await admin.fill("#clave", "mala"); await admin.click("#entrada .guardar"); await admin.waitForTimeout(400);
  ok((await admin.textContent("#avisoClave")).includes("incorrecta"), "con clave mala dice «Clave incorrecta»");
  ok(!(await admin.isVisible("#tablero")), "con clave mala no se ve el tablero");
  await admin.fill("#clave", "buena"); await admin.click("#entrada .guardar"); await admin.waitForTimeout(700);
  ok(await admin.isVisible("#tablero"), "con la clave buena se ve el tablero");
  ok(await admin.evaluate(() => document.getElementById("salImagen").naturalWidth === 1080), "la imagen de la hoja de salidas se genera");
  ok(!(await admin.locator("text=Copiar como texto").count()) && await admin.isVisible("text=Compartir imagen"), "solo queda el botón «Compartir imagen»");
  ok(!(await admin.isVisible("#salEditor")), "la zona de edición de las salidas empieza cerrada");
  await admin.click("#panelEditar summary");
  ok(await admin.isVisible("#salEditor") && await admin.locator("#salEditor .ed-dia").count() === 7, "con «✏️ Editar» se despliega con los 7 días");

  // Cambio del administrador → lo ve un hermano en otro celular
  await admin.evaluate(() => { semanaAdmin = lunesDe(hoy()); cambiarSalida(1, "lugar", "Salón de Prueba"); }); await admin.waitForTimeout(500);
  ok((await admin.textContent("#avisoSalidas")).includes("Guardado"), "el cambio del administrador se guarda para todos");
  const hermano = await celular(reg);
  await hermano.goto(URL + "#salidas"); await hermano.waitForTimeout(800);
  ok((await hermano.textContent("#salProg")).includes("Salón de Prueba"), "otro celular ve el cambio en «Salidas de esta semana»");
  await admin.evaluate(() => restablecerSemana()); await admin.waitForTimeout(400);
  ok(!Object.keys(reg.salidas).length, "«Quitar mis cambios» los borra también del registro");
  ok(!admin.errores.length && !hermano.errores.length, "sin errores en el administrador", [...admin.errores, ...hermano.errores].join(" | "));
}

// ---------------------------------------------------------------
console.log("\nAsignación de tarjetas");
{
  const reg = registroFalso(), admin = await celular(reg);
  const hace = d => { const f = new Date(); f.setDate(f.getDate() - d); return f.toISOString().slice(0, 10); };
  reg.reportes.push({ id: "v1", fecha: hace(100), tarjeta: 9, manzanas: "A", capitan: "X", grupo: "Grupo 1", estado: "" });
  await admin.goto(URL + "#admin"); await admin.waitForTimeout(300);
  await admin.fill("#clave", "buena"); await admin.click("#entrada .guardar"); await admin.waitForTimeout(800);
  ok(await admin.isVisible("#panelAsig"), "el administrador ve «Asignación de tarjetas por grupo»");
  ok(!(await admin.textContent("#avisosAsig")).includes("sin trabajarse"), "ya no sale la lista de tarjetas sin asignar y sin trabajarse");
  await admin.click("#asGrupos button >> text=Grupo 1"); await admin.selectOption("#asEncSel", "Diego Orozco"); await admin.waitForTimeout(400);
  ok(reg.ajustes.superintendentes && reg.ajustes.superintendentes["1"] === "Diego Orozco", "el superintendente del Grupo 1 queda guardado al elegirlo");
  ok((await admin.textContent("#asGrupos button >> nth=0")).includes("Diego Orozco"), "el botón del Grupo 1 muestra a Diego Orozco");
  await admin.selectOption("#asAuxSel", "__otro"); await admin.fill("#asAux", "Auxiliar Prueba"); await admin.click("#filaAuxOtro button"); await admin.waitForTimeout(400);
  ok(reg.ajustes.auxiliares && reg.ajustes.auxiliares["1"] === "Auxiliar Prueba" && reg.ajustes.superintendentes["1"] === "Diego Orozco", "el auxiliar del Grupo 1 queda guardado aparte del superintendente");
  ok((await admin.textContent("#asGrupos button >> nth=0")).includes("Aux.: Auxiliar Prueba"), "el botón del Grupo 1 muestra también al auxiliar");
  for (const n of ["1", "2", "3", "4", "5"]) await admin.click(`#asTarjetas button[data-n='${n}']`);
  ok((await admin.textContent("#btnAsignar")).includes("Asignar 5 tarjetas al Grupo 1"), "el botón dice «Asignar 5 tarjetas al Grupo 1»");
  await admin.click("#btnAsignar"); await admin.waitForTimeout(500);
  ok([1, 2, 3, 4, 5].every(n => reg.asignaciones[n] && reg.asignaciones[n].grupo === "Grupo 1" && reg.asignaciones[n].enc === "Diego Orozco"), "las 5 tarjetas quedan asignadas al Grupo 1 (Diego Orozco)");
  ok((await admin.textContent("#asignadas")).includes("Grupo 1 · Diego Orozco"), "«Asignadas ahora» las muestra por grupo");
ok(await admin.locator(".grupo-asig.abierto").count() === 0 && !(await admin.locator("#asignadas .asig li").first().isVisible()), "las tarjetas de cada grupo salen guardadas");
await admin.locator("#asignadas .mazo").first().click(); await admin.waitForTimeout(600);
ok(await admin.locator("#asignadas .grupo-asig").first().locator(".asig li").first().isVisible(), "al tocar el grupo se despliegan sus tarjetas");
await admin.locator("#asignadas .mazo").first().click(); await admin.waitForTimeout(600);
ok(!(await admin.locator("#asignadas .asig li").first().isVisible()), "al tocarlo otra vez se guardan");
  const inicio = new Date().toISOString().slice(0, 10) > "2027-01-01" ? new Date().toISOString().slice(0, 10) : "2027-01-01";
  ok(reg.asignaciones[1].desde === inicio, "las asignaciones cuentan desde el 1 de enero de 2027", reg.asignaciones[1].desde);
  ok(!(await admin.locator("#asTarjetas button[data-n='5']").count()), "una tarjeta asignada ya no sale para asignar otra vez");
  ok(!("hasta" in reg.asignaciones[1]) && !(await admin.locator("#asPlazo").count()), "ya no hay plazo de un mes");
  ok(await admin.locator("#asGrupos button").count() === 6, "se ven los 6 grupos como botones");
  await admin.click("#asGrupos button >> text=Grupo 2"); await admin.click("#asGrupos button >> text=Grupo 1");
  ok((await admin.inputValue("#asEncSel")) === "Diego Orozco", "al elegir el grupo propone su encargado");
  ok((await admin.inputValue("#asAuxSel")) === "Auxiliar Prueba", "al elegir el grupo muestra su auxiliar");

  // Grupo más quedado y tarjeta terminada
  reg.asignaciones[7] = { grupo: "Grupo 3", desde: hace(40) };
  reg.asignaciones[6] = { grupo: "Grupo 2", desde: hace(20) };
  reg.reportes.push({ id: "t6", fecha: hace(5), tarjeta: 6, manzanas: "A,B,C,D", capitan: "Ana", grupo: "Grupo 2", estado: "" });
  await admin.evaluate(() => cargarAdmin()); await admin.waitForTimeout(800);
  const avisos = await admin.textContent("#avisosAsig");
  ok(/grupo más quedado: Grupo 3[\s\S]*0 %/.test(avisos) && /Grupo 2: 100 %/.test(avisos), "avisa cuál es el grupo más quedado y cómo va cada uno", avisos);
  ok(/Tarjeta 06[\s\S]*Terminada/.test(avisos), "avisa que la tarjeta 06 ya se terminó");

  // Un hermano del Grupo 1 las ve en su celular
  const cap = await celular(reg);
  await cap.addInitScript(() => localStorage.setItem("grupo", "Grupo 1"));
  await cap.goto(URL); await cap.waitForTimeout(800);
  ok((await cap.locator("#misTarjetas .chips button").count()) === 5, "el hermano del Grupo 1 ve las 5 tarjetas de su grupo en el inicio");
  ok(!(await cap.locator("#misTarjetas .chips").isVisible()), "en el inicio las tarjetas del grupo salen guardadas");
  await cap.click("#misTarjetas .ver-grupo");
  ok(await cap.locator("#misTarjetas .chips").isVisible(), "con el botón se despliegan las tarjetas del grupo");
  await cap.click("#misTarjetas .chips button >> nth=4"); await cap.waitForTimeout(400);
  ok((await cap.textContent("#asignada")).includes("Grupo 1 · Superintendente: Diego Orozco"), "en la tarjeta dice el grupo y su superintendente");
  ok((await cap.textContent("#misTarjetas")).includes("Diego Orozco"), "en el inicio sale el superintendente del grupo");
  // Avisos al abrir la app
  await cap.evaluate(() => { mostrarInicio(); localStorage.setItem("grupo", "Grupo 3"); pintarAvisos(); });
  const avIni = await cap.textContent("#avisos");
  ok(/(Hoy|Mañana): salida a las/.test(avIni), "el inicio avisa la salida de hoy (o de mañana en la noche)", avIni.slice(0, 90));
  ok(!/venció|vence/.test(avIni), "ya no hay avisos de plazos vencidos", avIni);
  const finde = await cap.evaluate(() => {
    for (let i = 0; i < 8; i++) { const f = conDias(hoy(), i), s = programa(lunesDe(f))[(f.getDay() + 6) % 7]; if (i && [0, 6].includes(f.getDay())) return s.enc; }
  });
  await cap.evaluate(n => { localStorage.setItem("capitan", n.toUpperCase().replace(/a/i, "á")); pintarAvisos(); }, finde);
  ok((await cap.textContent("#avisos")).includes("Te toca sacar el grupo"), "avisa al hermano que le toca sacar el grupo (aunque escriba el nombre distinto)", finde);
  await cap.click("#avisos .turno .cerrar-aviso");
  ok(!(await cap.textContent("#avisos")).includes("Te toca sacar"), "un aviso se puede cerrar con la ×");
  await cap.evaluate(() => { localStorage.setItem("capitan", "Jaime Pérez Gil"); localStorage.removeItem("avisosCerrados"); localStorage.setItem("grupo", "Grupo 1"); pintarAvisos(); });
  ok(!(await cap.textContent("#avisos")).includes("Te toca sacar"), "con otro nombre no sale el aviso de turno");
  // Al reportar: salida del grupo o salida general
  await cap.evaluate(() => { localStorage.setItem("grupo", "Grupo 1"); $("grupo").value = "Grupo 1"; abrir(9); });
  await cap.click("#tipoSalida button[data-t='general']"); await cap.click("#manzanas button >> nth=0");
  ok((await cap.evaluate(() => datosReporte().grupo)) === "Salida general" && (await cap.evaluate(() => localStorage.getItem("grupo"))) === "Grupo 1", "«Salida general» se guarda aparte sin cambiar el grupo del hermano");
  await cap.click("#tipoSalida button[data-t='grupo']");
  ok((await cap.evaluate(() => datosReporte().grupo)) === "Grupo 1", "«Salida de mi grupo» se guarda con su grupo");
  await cap.evaluate(() => mostrarInicio());

  // Primera vez: el hermano elige su nombre una sola vez
  const nuevo = await celular(reg);
  await nuevo.goto(URL); await nuevo.waitForTimeout(800);
  ok((await nuevo.textContent("#quienSoy")).includes("¿Quién eres?"), "la primera vez pregunta «¿Quién eres?»");
  ok(await nuevo.locator("#quienNombre option").count() === 28, "trae los 27 varones para elegir");
  await nuevo.selectOption("#quienNombre", finde); await nuevo.selectOption("#quienGrupo", "Grupo 2"); await nuevo.click("#quienSoy .si");
  ok((await nuevo.textContent("#quienSoy")).includes(finde + " · Grupo 2") && (await nuevo.textContent("#avisos")).includes("Te toca sacar el grupo"), "al elegir su nombre ya le avisa su turno", finde);
  await nuevo.reload(); await nuevo.waitForTimeout(600);
  ok(!(await nuevo.textContent("#quienSoy")).includes("¿Quién eres?"), "no lo vuelve a preguntar");
  await nuevo.click("#quienSoy .yo button");
  ok((await nuevo.textContent("#quienSoy")).includes("¿Quién eres?"), "con «Cambiar» puede elegir otro nombre");

  admin.on("dialog", d => d.accept());
  await admin.evaluate(() => { devolver([5]); }); await admin.waitForTimeout(200);
  ok(await admin.isVisible("#pregunta") && (await admin.textContent("#preguntaTexto")).includes("tarjeta 05"), "«Devolver» pregunta dentro de la app (sirve también en el panel)");
  await admin.click("#preguntaSi"); await admin.waitForTimeout(500);
  ok(!reg.asignaciones[5] && reg.asignaciones[4], "«Devolver» quita solo esa tarjeta");
  ok(!(await admin.textContent("#asignadas")).includes("+1 mes"), "ya no está el botón «+1 mes»");

  // Salidas generales: las tarjetas se reparten por turnos entre los grupos
  for (const k of Object.keys(reg.asignaciones)) delete reg.asignaciones[k];
  [1, 2, 3, 4, 5].forEach(n => reg.asignaciones[n] = { grupo: "Grupo 1", desde: hace(30), hasta: hace(-30) });
  [6, 7, 8, 9, 10].forEach(n => reg.asignaciones[n] = { grupo: "Grupo 2", desde: hace(30), hasta: hace(-30) });
  reg.reportes.push({ id: "p1", fecha: hace(4), tarjeta: 1, manzanas: "A,B,C,D", capitan: "X", grupo: "Grupo 1", estado: "" },
                    { id: "p2", fecha: hace(4), tarjeta: 2, manzanas: "A,B,C,D,E", capitan: "X", grupo: "Grupo 1", estado: "" });
  await admin.evaluate(() => cargarAdmin()); await admin.waitForTimeout(800);
  const plan = await admin.evaluate(() => { semanaAdmin = lunesDe(hoy()); return programa(semanaAdmin).map(d => d.tarjeta + "|" + d.grupo); });
  const nums = plan.map(x => Number(x.split("|")[0]));
  ok(new Set(plan.slice(0, 2).map(x => x.split("|")[1])).size === 2, "días seguidos apoyan a grupos distintos", plan.join(" "));
  ok(nums.includes(3) && !nums.includes(1) && !nums.includes(2), "al Grupo 1 le toca la 3 (ya hizo la 1 y la 2)", nums.join(","));
  ok(new Set(nums).size === 7 && nums.every(n => n <= 10), "la semana no repite tarjeta y solo usa las asignadas", nums.join(","));
  await admin.evaluate(() => fijarTarjetas(semanaAdmin)); await admin.waitForTimeout(600);
  const k = await admin.evaluate(() => clave(semanaAdmin));
  const desdeHoy = await admin.evaluate(() => (new Date().getDay() + 6) % 7);
  ok(reg.salidas[k] && nums.every((n, i) => i < desdeHoy || (reg.salidas[k][i] && reg.salidas[k][i].plan == n)), "las tarjetas de los días que faltan quedan guardadas para todos", JSON.stringify(reg.salidas[k]));
  reg.asignaciones[11] = { grupo: "Grupo 3", desde: "2099-01-01", hasta: "2099-02-01" };
  await admin.evaluate(() => cargarAdmin()); await admin.waitForTimeout(800);
  ok(!(await admin.evaluate(() => programa(semanaAdmin).map(d => d.tarjeta))).includes(11), "una tarjeta que todavía no empieza no sale en las salidas");
  delete reg.asignaciones[11]; await admin.evaluate(() => cargarAdmin()); await admin.waitForTimeout(800);
  const herm = await celular(reg);
  await herm.goto(URL + "#salidas"); await herm.waitForTimeout(900);
  const hoyI = await herm.evaluate(() => (new Date().getDay() + 6) % 7);
  ok((await herm.textContent("#salProg")).includes(`tarjeta ${nums[hoyI]} · Grupo`), "el hermano ve en las salidas la tarjeta y el grupo al que se apoya");
  delete reg.salidas[k];

  await admin.evaluate(() => { devolver(numsAsig(), true); }); await admin.waitForTimeout(200);
  await admin.click("#preguntaNo"); await admin.waitForTimeout(300);
  ok(Object.keys(reg.asignaciones).length > 0 && !(await admin.isVisible("#pregunta")), "con «Cancelar» no se quita nada");
  await admin.evaluate(() => { devolver(numsAsig(), true); }); await admin.waitForTimeout(200);
  await admin.click("#preguntaSi"); await admin.waitForTimeout(500);
  ok(!Object.keys(reg.asignaciones).length, "«Quitar todas las asignaciones» deja todas libres");

  // Lugar de salida del grupo y recálculo con reportes nuevos
  await admin.click("#panelCasas summary");
  ok(await admin.locator("#listaCasas li").count() === 14, "la lista de casas trae las 14 casas");
  const casaG2 = async nombre => { await admin.locator("#listaCasas li", { hasText: nombre }).locator(".marcas button >> text=2").click(); await admin.waitForTimeout(350); };
  await casaG2("Familia Enrique Pineda"); await casaG2("Casa de Elsy Marín");
  ok(reg.ajustes.lugares && reg.ajustes.lugares["2"] === "Familia Enrique Pineda|Casa de Elsy Marín", "marcar casas para el Grupo 2 las guarda", JSON.stringify(reg.ajustes.lugares && reg.ajustes.lugares["2"]));
  ok(!reg.ajustes.lugares.dom.split("|").includes("Familia Montoya") && reg.ajustes.lugares.dom.split("|").length === 9, "el domingo trae 9 casas (sin Montoya, Víctor Morales, Hernán Londoño, Espejo ni Jorge Gómez)");
  await admin.fill("#casaNueva", "Casa de Prueba"); await admin.click("#casaNueva + button"); await admin.waitForTimeout(350);
  ok(reg.ajustes.lugares.todas.endsWith("Casa de Prueba"), "se puede agregar una casa nueva");
  for (const n of Object.keys(reg.asignaciones)) delete reg.asignaciones[n];
  [1, 2, 3].forEach(n => reg.asignaciones[n] = { grupo: "Grupo 1", desde: hace(10), hasta: hace(-30) });
  [6, 7, 8].forEach(n => reg.asignaciones[n] = { grupo: "Grupo 2", desde: hace(10), hasta: hace(-30) });
  await admin.evaluate(() => cargarAdmin()); await admin.waitForTimeout(900);
  const sem = await admin.evaluate(() => { semanaAdmin = conDias(lunesDe(hoy()), 7); return programa(semanaAdmin).map(d => [d.tarjeta, d.grupo, d.lugar]); });
  ok(sem[1][1] === "Grupo 2" && ["Familia Enrique Pineda", "Casa de Elsy Marín"].includes(sem[1][2]), "el martes apoya al Grupo 2, en una de sus casas", JSON.stringify(sem[1]));
  ok(sem[0][1] === "Grupo 1", "el lunes apoya al Grupo 1");
  ok(reg.ajustes.lugares.dom.split("|").includes(sem[6][2]), "el domingo es en una casa de la lista del domingo", sem[6][2]);
  const sem2 = await admin.evaluate(() => programa(conDias(semanaAdmin, 7))[1][2]);
  ok(sem2 !== sem[1][2], "las casas del grupo se turnan de una semana a otra", sem[1][2] + " / " + sem2);
  const antes = sem.find(d => d[1] === "Grupo 1")[0];
  reg.reportes.push({ id: "r9", fecha: hace(0), tarjeta: antes, manzanas: TARJ_LETRAS[antes], capitan: "X", grupo: "Grupo 1", estado: "" });
  await admin.evaluate(() => cargarAdmin()); await admin.waitForTimeout(900);
  const despues = await admin.evaluate(() => programa(semanaAdmin).filter(d => d.grupo === "Grupo 1").map(d => d.tarjeta));
  ok(!despues.includes(antes), "si reportan una tarjeta terminada, la lista pasa sola a la siguiente", antes + " → " + despues);

  [11, 12, 13, 14].forEach(n => reg.asignaciones[n] = { grupo: "Grupo 1", desde: hace(10), hasta: hace(-30) });
  [16, 17, 18, 19].forEach(n => reg.asignaciones[n] = { grupo: "Grupo 2", desde: hace(10), hasta: hace(-30) });
  await admin.evaluate(() => cargarAdmin()); await admin.waitForTimeout(900);
  const dom = await admin.evaluate(() => { const d = programa(semanaAdmin)[6]; return [d.grupo, d.lugar]; });
  ok(dom[0] === "Grupo 2" && ["Familia Enrique Pineda", "Casa de Elsy Marín"].includes(dom[1]), "el domingo apoya a uno de los 3 más atrasados que tenga cerca una casa del domingo", JSON.stringify(dom));

  // Con 5 grupos: el sábado sobra y apoya al más atrasado; cada día un grupo distinto
  for (const n of Object.keys(reg.asignaciones)) delete reg.asignaciones[n];
  [[24, 25, 26], [27, 28, 29], [30, 31, 15], [19, 20, 21], [22, 23, 14]].forEach((ns, k) => ns.forEach(n => reg.asignaciones[n] = { grupo: "Grupo " + (k + 1), desde: hace(10) }));
  reg.reportes.push({ id: "s1", fecha: hace(2), tarjeta: 30, manzanas: await admin.evaluate(() => (TARJETAS[29].letras.length ? TARJETAS[29].letras : ["Todo"]).join(",")), capitan: "X", grupo: "Grupo 3", estado: "" });
  await admin.evaluate(() => cargarAdmin()); await admin.waitForTimeout(900);
  const cinco = await admin.evaluate(() => programa(conDias(lunesDe(hoy()), 7)).map(d => [d.tarjeta, d.grupo]));
  ok(cinco.slice(0, 5).every((d, i) => d[1] === "Grupo " + (i + 1)), "de lunes a viernes, Grupo 1 a Grupo 5", JSON.stringify(cinco));
  ok(cinco[2][0] !== 30, "si el grupo ya hizo una tarjeta, se sigue con la siguiente", JSON.stringify(cinco[2]));
  ok(cinco[5][1] && cinco[5][1] !== "Grupo 6" && cinco[6][1] && cinco[5][1] !== cinco[6][1], "el sábado y el domingo que sobran apoyan a grupos atrasados distintos", JSON.stringify(cinco.slice(5)));

  const lunesEnero = await admin.evaluate(() => [programa(deClave("2026-12-28"))[0].enc, programa(deClave("2027-01-04"))[0].enc]);
  ok(lunesEnero[0] === "Javier Marín" && lunesEnero[1] === "Juan Pablo Londoño", "Javier Marín saca el lunes hasta diciembre; desde enero, Juan Pablo Londoño", lunesEnero.join(" / "));
const casasFijas = await admin.evaluate(() => [SALIDAS[0], SALIDAS[1]].flatMap(s => ["2026-12-31", "2027-01-01"].map(k => lugarFijo(s, deClave(k)))));
ok(casasFijas.join("|") === "Casa de Benjamín Mejía|Casa de Graciela Velásquez|Familia Ocampo|Familia Darío Chalarca", "las casas fijas del lunes y del martes cambian el 1 de enero de 2027", casasFijas.join(" / "));

  await admin.click("#panelVarones summary");
  ok(await admin.locator("#listaVarones li").count() === 27, "la lista de varones trae los 27 hermanos");
  await admin.fill("#varonNuevo", "Hermano Prueba"); await admin.click("#varonNuevo + button"); await admin.waitForTimeout(350);
  ok(reg.ajustes.varones && reg.ajustes.varones.lista.split("|").length === 28 && reg.ajustes.varones.lista.endsWith("Hermano Prueba"), "se puede agregar un varón y queda guardado");
  await admin.locator("#listaVarones li", { hasText: "Hermano Prueba" }).locator("button").click(); await admin.click("#preguntaSi"); await admin.waitForTimeout(350);
  ok(!reg.ajustes.varones.lista.includes("Hermano Prueba"), "se puede quitar un varón");

  // Reportes por grupo: lo del grupo aparte de lo de las salidas generales
  for (const n of Object.keys(reg.asignaciones)) delete reg.asignaciones[n];
  [1, 2].forEach(n => reg.asignaciones[n] = { grupo: "Grupo 1", desde: hace(20) });
  [3].forEach(n => reg.asignaciones[n] = { grupo: "Grupo 2", desde: hace(20) });
  reg.reportes.push({ id: "e1", fecha: hace(3), tarjeta: 1, manzanas: "A,B", capitan: "X", grupo: "Grupo 1", estado: "" });
  reg.reportes.push({ id: "e2", fecha: hace(2), tarjeta: 2, manzanas: "A,B,C", capitan: "Y", grupo: "Salida general", estado: "" });
  reg.reportes.push({ id: "e3", fecha: hace(1), tarjeta: 3, manzanas: "F,G", capitan: "Z", grupo: "Salida general", estado: "" });
  await admin.evaluate(() => cargarAdmin()); await admin.waitForTimeout(900);
  await admin.click("#panelEsfuerzo summary"); await admin.waitForTimeout(200);
  const esf = await admin.textContent("#esfuerzo");
  ok(/Grupo 1[^]*El grupo: [1-9]\d* manzanas en \d+ salidas? · Ayuda de la congregación: 3 manzanas/.test(esf), "separa lo que hizo el Grupo 1 de la ayuda de la salida general", JSON.stringify(esf));
  ok(/Grupo 2[\s\S]*El grupo: 0 manzanas[\s\S]*no ha reportado salidas propias/.test(esf), "avisa si un grupo no ha predicado por su cuenta");
  ok(await admin.locator("#seguir").count() === 0 && await admin.locator("#porTarjeta tr.seguir-aqui").count() === 1 && /Seguir aquí/.test(await admin.textContent("#porTarjeta tr.seguir-aqui")), "una sola lista: el registro por tarjeta marca dónde seguir");
  const filasAntes = await admin.locator("#porTarjeta tr").count();
  await admin.click("#btnTodas"); await admin.waitForTimeout(200);
  const filasTodas = await admin.locator("#porTarjeta tr").count();
  ok(filasAntes === 9 && filasTodas === 37 && /Ver menos/.test(await admin.textContent("#btnTodas")), "muestra 8 tarjetas y con «Ver todas» las 36", filasAntes + " / " + filasTodas);
  await admin.click("#btnTodas");
  ok(/Toda la congregación[\s\S]*Territorio cubierto/.test(esf), "también está el total de toda la congregación");

  // Registro de servicio para el superintendente de circuito (informe y PDF)
  ok(!(await admin.locator("text=Abrir hoja de Google").count()) && !(await admin.locator("text=Descargar para Excel").count()), "ya no están los botones de la hoja de Google y del Excel suelto");
  await admin.click("#btnRegistro"); await admin.waitForTimeout(900);
  const doc = await admin.textContent("#informeHoja");
  ok(await admin.isVisible("#informe") && ["Cómo trabajamos el territorio", "Avance por grupo", "Mes a mes", "El territorio, tarjeta por tarjeta", "Reportes de salida"].every(x => doc.includes(x)), "el botón muestra primero el informe con todas sus partes");
  ok(await admin.locator("#informeHoja .tj").count() === 36 && await admin.locator("#informeHoja .mzs i.si").count() > 0, "el informe muestra las 36 tarjetas con las manzanas trabajadas en verde");
  ok(await admin.locator("#informeHoja .grupo").count() === 6 && await admin.locator("#informePestanas button").count() === 5, "trae los 6 grupos y los atajos a cada parte");
  const [descarga] = await Promise.all([admin.waitForEvent("download"), admin.click("#informeDescargar")]);
  const pdf = (await import("node:fs")).readFileSync(await descarga.path()).toString("latin1");
  ok(/\.pdf$/.test(descarga.suggestedFilename()) && pdf.startsWith("%PDF") && /\/Count [2-9]/.test(pdf) && pdf.trimEnd().endsWith("%%EOF"), "el botón descarga el informe en PDF, con varias páginas", descarga.suggestedFilename());
  ok(!(await admin.locator("text=Descargar Excel").count()), "ya no hay botón de Excel: ahora es «Descargar PDF»");
  ok(!(await admin.locator("#tablero button", { hasText: /^Actualizar$/ }).count()), "ya no está el botón «Actualizar»: el panel se actualiza solo");
  await admin.click("#informe .barra button"); ok(!(await admin.isVisible("#informe")), "la vista del informe se cierra con la ✕");

  // Salidas de los grupos (cada superintendente anota sus días)
  await admin.click("#panelSalGrupos summary"); await admin.waitForTimeout(200);
  ok(await admin.locator("#salGrupos .sg-grupo").count() === 6 && await admin.locator("#sgSemana .sg-dia").count() === 7, "la sección de salidas de los grupos muestra los 6 grupos y los 7 días");
  await admin.selectOption("#sgDia1", "0"); await admin.fill("#sgIni1", "09:00"); await admin.fill("#sgFin1", "11:00");
  await admin.click("#salGrupos .sg-grupo:nth-child(1) .sg-nueva button"); await admin.waitForTimeout(400);
  ok(/0@09:00-11:00/.test((reg.ajustes.salidasGrupos || {})["1"] || ""), "se guarda el día y la hora de salida del Grupo 1", JSON.stringify(reg.ajustes.salidasGrupos));
  ok(/misma hora que la congregación/.test(await admin.textContent("#sgSemana .sg-dia:nth-child(1)")), "avisa si un grupo sale el mismo día y hora que la salida de la congregación");
  await admin.selectOption("#sgDia2", "1"); await admin.fill("#sgIni2", "08:00"); await admin.fill("#sgFin2", "10:00");
  await admin.click("#salGrupos .sg-grupo:nth-child(2) .sg-nueva button"); await admin.waitForTimeout(400);
  await admin.selectOption("#sgDia3", "1"); await admin.fill("#sgIni3", "09:00"); await admin.fill("#sgFin3", "11:00");
  await admin.click("#salGrupos .sg-grupo:nth-child(3) .sg-nueva button"); await admin.waitForTimeout(400);
  const martes = await admin.textContent("#sgSemana .sg-dia:nth-child(2)");
  ok(/Grupo 2 y Grupo 3 salen a la misma hora/.test(martes) && !/misma hora que la congregación/.test(martes), "avisa si dos grupos salen a la misma hora, sin confundirlo con la salida de la tarde", martes);
  ok(/Ningún grupo sale este día/.test(await admin.textContent("#sgSemana .sg-dia:nth-child(4)")), "marca los días libres, buenos para apoyar a la congregación");
  await admin.locator("#salGrupos .sg-grupo:nth-child(1) .sg-lista button").click(); await admin.click("#preguntaSi"); await admin.waitForTimeout(400);
  ok(!(reg.ajustes.salidasGrupos || {})["1"], "se puede quitar la salida de un grupo");
  ok(/Del /.test(await admin.textContent("#salSemana")), "la semana del editor de salidas no se mezcla con la sección de los grupos");
  await admin.click("#panelSalGrupos summary");

  // Publicadores por grupo (solo administrador)
  await admin.click("#panelPubs summary");
  ok(!(await admin.locator("#pubsPegar").count()) && !(await admin.locator("text=Agregar todos").count()), "ya no está «Pegar varios nombres» ni «Agregar todos»");
  for (const n of ["Nohora Aguirre", "Yuliana Pinzón Aguirre", "Diego Orozco", "nohora aguirre", "Ana Prueba"]) {
    await admin.fill("#pubNuevo", n); await admin.click("#panelPubs button >> text=/^Agregar$/"); await admin.waitForTimeout(350);
  }
  ok(reg.publicadores.lista.length === 4, "se agregan uno a uno, sin repetir", JSON.stringify(reg.publicadores.lista));
  const cuatro = [...reg.publicadores.lista];
  reg.publicadores.lista.push(...Array.from({ length: 95 }, (_, i) => "Publicador Prueba " + (i + 10)));
  await admin.evaluate(() => traerPubs()); await admin.waitForTimeout(600);
  await admin.evaluate(() => document.querySelector("#listaPubs li:nth-child(40)").scrollIntoView()); await admin.waitForTimeout(1200);
  ok(await admin.evaluate(() => { for (let e = document.querySelector("#listaPubs li:nth-child(40)"); e; e = e.parentElement) if (getComputedStyle(e).opacity === "0") return false; return true; }),
    "en el celular se ven los nombres con los números de grupo (la animación no los deja ocultos)");
  reg.publicadores.lista = cuatro; await admin.evaluate(() => traerPubs()); await admin.waitForTimeout(500);
  await admin.locator("#listaPubs li:not(.cab-pubs)", { hasText: "Nohora Aguirre" }).locator(".marcas button >> text=3").click(); await admin.waitForTimeout(350);
  ok(reg.publicadores.grupos["Nohora Aguirre"] === "3", "tocar el 3 pone al publicador en el Grupo 3");
  ok(await admin.evaluate(() => { const li = [...document.querySelectorAll("#listaPubs li")]; const i = li.findIndex(e => e.textContent.startsWith("Grupo 3 (")); return i > 0 && li[i + 1].textContent.includes("Nohora Aguirre") && li[0].textContent.startsWith("Por asignar"); }),
    "en «Todos» arriba van los que faltan y el nombre pasa a la lista de su grupo");
  ok((await admin.textContent("#pubsResumen")).includes("Grupo 3: 1") && (await admin.textContent("#pubsResumen")).includes("Sin grupo: 3"), "el resumen cuenta por grupo y los que faltan");
  ok((await admin.locator("#listaPubs li:not(.cab-pubs)", { hasText: "Diego Orozco" }).textContent()).includes("Superintendente del Grupo 1"), "el superintendente sale marcado con ⭐");
  const hoja = await admin.evaluate(() => gruposParaPdf().map(d => ({ g: d.g, sup: d.sup, aux: d.aux, h: d.hermanos })));
  ok(hoja.length === 6 && hoja[0].sup === "Diego Orozco" && hoja[0].aux === "Auxiliar Prueba" && !hoja[0].h.includes("Diego Orozco") && hoja[2].h.join() === "Nohora Aguirre", "la hoja de los grupos lleva superintendente, auxiliar y hermanos, sin repetir", JSON.stringify(hoja));
  const [grupos] = await Promise.all([admin.waitForEvent("download"), admin.click("#btnPdfGrupos")]);
  const pdfG = readFileSync(await grupos.path(), "latin1");
  ok(/^Grupos de servicio.*\.pdf$/.test(grupos.suggestedFilename()) && pdfG.startsWith("%PDF") && pdfG.includes("/Count 1 "), "«Compartir PDF» entrega los grupos en una hoja (sin menú de compartir, la descarga)", grupos.suggestedFilename());
  await admin.click("#pubsFiltro button >> text=Grupo 3");
  ok(await admin.locator("#listaPubs li:not(.cab-pubs)").count() === 1, "el filtro por grupo muestra solo ese grupo");
  await admin.click("#pubsFiltro button >> text=Todos"); await admin.click("#panelPubs summary");
  await admin.click("#asGrupos button >> text=Grupo 3"); await admin.waitForTimeout(1200);
  ok(await admin.evaluate(() => { const y = document.getElementById("volverAsig").getBoundingClientRect().top, li = [...document.querySelectorAll("#listaPubs li:not(.cab-pubs)")]; return document.getElementById("panelPubs").open && y >= 0 && y < innerHeight / 2 && li.length === 1 && li[0].textContent.includes("Nohora Aguirre"); }), "tocar un grupo lleva a sus publicadores");
  await admin.click("#volverAsig"); await admin.waitForTimeout(1200);
  ok(await admin.evaluate(() => { const y = document.getElementById("asGrupos").getBoundingClientRect().top; return y >= 0 && y < innerHeight && document.getElementById("asGrupo").value === "Grupo 3" && !document.getElementById("panelPubs").open; }), "«Volver a las tarjetas» regresa con el grupo elegido");
  await admin.click("#panelPubs summary");
  await admin.locator("#listaPubs li:not(.cab-pubs)", { hasText: "Nohora Aguirre" }).locator(".marcas button >> text=3").click(); await admin.waitForTimeout(350);
  ok(!reg.publicadores.grupos["Nohora Aguirre"], "tocar otra vez el mismo número lo deja sin grupo");
  await admin.locator("#listaPubs li:not(.cab-pubs)", { hasText: "Ana Prueba" }).locator(".nom button").click(); await admin.click("#preguntaSi"); await admin.waitForTimeout(350);
  ok(!reg.publicadores.lista.includes("Ana Prueba"), "se puede quitar un publicador");
  ok(!(await admin.evaluate(() => JSON.stringify(localStorage))).includes("Yuliana"), "los nombres no quedan guardados en el celular");
  ok(!reg.llamadas.some((a, i) => a === "leerDatos" && false) && !JSON.stringify(reg.ajustes).includes("Yuliana"), "los publicadores no van en los datos públicos");
  reg.sinPrivado = true; await admin.evaluate(() => traerPubs()); await admin.waitForTimeout(300);
  ok((await admin.textContent("#avisoPubs")).includes("versión 4"), "si Google no tiene la versión 4, lo dice claro");
  reg.sinPrivado = false;

  // Registro todavía sin la versión 3: avisa sin romperse
  reg.sinDatos = true;
  await admin.evaluate(() => { elegirTarjeta(8); asignarTarjetas(); }); await admin.waitForTimeout(500);
  ok((await admin.textContent("#avisoAsig")).includes("versión 3"), "si el registro no está actualizado, lo dice claro");
  ok(!admin.errores.length && !cap.errores.length, "sin errores en las asignaciones", [...admin.errores, ...cap.errores].join(" | "));
}

await navegador.close();
console.log(`\n${total - fallas} de ${total} pruebas bien${fallas ? ` · ${fallas} FALLARON` : " · todo en orden"}\n`);
process.exit(fallas ? 1 : 0);
