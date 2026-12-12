/* Escuela Teocrática · Congregación Pradera
   Asignaciones de la reunión Vida y Ministerio Cristianos con rotación automática.
   Los nombres viajan cifrados en data/congregacion.enc.json (AES-GCM); los cambios se guardan en este dispositivo. */
(() => {
"use strict";
const LS = "etp_estado_v1", LS_REC = "etp_recordar";
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let S = null;          // estado
// Guardado seguro: si el navegador no deja usar localStorage, se guarda en memoria.
const localStorage = (() => { try { const t = window.localStorage; t.setItem("_t", "1"); t.removeItem("_t"); return t; }
  catch { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; } })();
let vista = "programa";
let mesSel = null;

/* ---------- Capacidades y reglas ---------- */
const CAPS = [
  ["presidente", "Presidir la reunión"], ["oracion", "Oración"], ["tesoros", "Discurso de Tesoros"],
  ["perlas", "Perlas escondidas"], ["auditorio", "Análisis con el auditorio (Maestros)"], ["vida", "Partes de Vida cristiana"],
  ["necesidades", "Necesidades de la congregación"], ["conductor", "Conductor del estudio"], ["lector", "Lector del estudio"],
  ["consejero", "Consejero de la sala auxiliar"], ["lectura", "Lectura de la Biblia"], ["discurso", "Discurso de estudiante"],
  ["demo", "Estudiante en demostraciones"], ["ayudante", "Ayudante"]
];
const CAP_CORTO = { presidente: "Presidir", oracion: "Oración", tesoros: "Tesoros", perlas: "Perlas", auditorio: "Auditorio", vida: "Vida crist.", necesidades: "Necesidades", conductor: "Conductor", lector: "Lector", consejero: "Consejero", lectura: "Lectura", discurso: "Discurso", demo: "Demostr.", ayudante: "Ayudante" };
const NOMB = { anciano: "Anciano", siervo: "Siervo ministerial", publicador: "Publicador" };
const TIPOS = {
  tesoros: "Discurso de Tesoros", perlas: "Perlas escondidas", lectura: "Lectura de la Biblia", demo: "Demostración (estudiante + ayudante)",
  discurso_est: "Discurso de estudiante (varón)", auditorio: "Análisis con el auditorio", presidente_parte: "A cargo del presidente",
  vida: "Vida cristiana (anciano)", necesidades: "Necesidades de la congregación", anciano: "Cualquier anciano", estudio: "Estudio bíblico (conductor + lector)"
};
const TIPO_SEMANA = { normal: "Normal", visita: "Visita del superintendente de circuito", asamblea: "Semana de asamblea (sin reunión)", conmemoracion: "Conmemoración (sin reunión)" };
const DIAS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

const AJUSTES_BASE = { hora: "18:30", presOracion: true, salaAux: true, preferir: { perlas: "siervo", consejero: "siervo" }, diaReunion: "jueves" };

/* ---------- Utilidades ---------- */
const toast = t => { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); };
const guardar = () => localStorage.setItem(LS, JSON.stringify(S));
const fechaD = f => new Date(f + "T12:00:00");
const semanasEntre = (a, b) => Math.round((fechaD(b) - fechaD(a)) / 6048e5);
const per = id => S.hermanos.find(h => h.id === id);
const nom = id => (per(id) || {}).nombre || "";
const corto = id => { const p = per(id); if (!p) return ""; const w = p.nombre.split(" "); return w.length > 2 ? w[0] + " " + w[w.length - (w.length > 3 ? 2 : 1)] : p.nombre; };
const b64 = { de: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), a: u => btoa(String.fromCharCode(...new Uint8Array(u))) };
function b64big(u) { let s = ""; const a = new Uint8Array(u); for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000)); return btoa(s); }

/* ---------- Cifrado ---------- */
async function derivar(clave, salt, iter) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(clave), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: iter, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}
async function descifrar(f, clave) {
  const k = await derivar(clave, b64.de(f.salt), f.iter);
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: b64.de(f.iv) }, k, b64.de(f.ct));
  return JSON.parse(new TextDecoder().decode(pt));
}
async function cifrar(obj, clave) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), iter = 250000;
  const k = await derivar(clave, salt, iter);
  const ct = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(obj)));
  return { v: 1, kdf: "PBKDF2-SHA256", iter, salt: b64.a(salt), iv: b64.a(iv), ct: b64big(ct) };
}

/* ---------- Semanas ---------- */
function semanas() {
  const m = new Map();
  (window.PROGRAMA_BASE || []).forEach(w => m.set(w.id, JSON.parse(JSON.stringify(w))));
  Object.entries(S.semanas || {}).forEach(([id, w]) => m.set(id, Object.assign(m.get(id) || {}, w)));
  return [...m.values()].sort((a, b) => a.fecha.localeCompare(b.fecha));
}
const mesDe = w => w.fecha.slice(0, 7);
const nombreMes = k => { const [y, mo] = k.split("-"); return MESES[+mo - 1].replace(/^./, c => c.toUpperCase()) + " " + y; };
const hayReunion = w => !["asamblea", "conmemoracion"].includes(w.tipoSemana);
const conAux = w => S.ajustes.salaAux && w.tipoSemana !== "visita";

/* Lista de casillas a llenar en una semana */
function casillas(w) {
  if (!hayReunion(w)) return [];
  const L = [];
  L.push({ k: "presidente", cap: "presidente", lbl: "Presidente", sec: "G" });
  if (conAux(w)) L.push({ k: "consejero", cap: "consejero", lbl: "Consejero de la sala auxiliar", sec: "G" });
  L.push({ k: "oracion_ini", cap: S.ajustes.presOracion ? "=presidente" : "oracion", lbl: "Oración inicial", sec: "G" });
  for (const p of w.partes) {
    const b = { parte: p, sec: p.sec, lbl: `${p.n}. ${p.titulo}`, sub: [p.min + " min.", p.amb, p.ref].filter(Boolean).join(" · ") };
    const salas = conAux(w) ? ["", "B"] : [""];
    switch (p.tipo) {
      case "tesoros": case "perlas": case "auditorio": case "vida": case "necesidades": L.push({ ...b, k: "p" + p.n, cap: p.tipo }); break;
      case "anciano": L.push({ ...b, k: "p" + p.n, cap: "=anciano" }); break;
      case "presidente_parte": L.push({ ...b, k: "p" + p.n, cap: "=presidente" }); break;
      case "lectura": salas.forEach(s => L.push({ ...b, k: "p" + p.n + s, cap: "lectura", sala: s })); break;
      case "discurso_est": salas.forEach(s => L.push({ ...b, k: "p" + p.n + s, cap: "discurso", sala: s })); break;
      case "demo": salas.forEach(s => L.push({ ...b, k: "p" + p.n + s, cap: "demo", sala: s, ayud: true, familia: !!p.familia })); break;
      case "estudio":
        if (w.tipoSemana === "visita") break;
        L.push({ ...b, k: "p" + p.n, cap: "conductor", lbl: b.lbl + " · Conductor" });
        L.push({ ...b, k: "p" + p.n + "L", cap: "lector", lbl: b.lbl + " · Lector" });
        break;
    }
  }
  L.push({ k: "oracion_fin", cap: "oracion", lbl: "Oración final", sec: "V" });
  return L;
}

/* ---------- Elegibilidad y rotación ---------- */
const ausente = (p, fecha) => (p.ausencias || []).some(a => a.desde <= fecha && fecha <= (a.hasta || a.desde)) ||
  (p.ausencias || []).some(a => { const fin = new Date(fechaD(fecha).getTime() + 6 * 864e5).toISOString().slice(0, 10); return a.desde <= fin && (a.hasta || a.desde) >= fecha; });
function puede(p, cap, w) {
  if (!p.activo || ausente(p, w.fecha)) return false;
  if (cap === "=anciano") return p.nom === "anciano";
  return !!(p.caps || {})[cap];
}

/* Historial de asignaciones anteriores a una fecha */
function historial(antesDe) {
  const H = {}; const pares = new Set();
  const reg = (id, tipo, fecha) => {
    if (!id) return; const h = H[id] || (H[id] = { ult: null, porTipo: {}, total: 0, rec: 0 });
    if (!h.ult || fecha > h.ult) h.ult = fecha;
    if (!h.porTipo[tipo] || fecha > h.porTipo[tipo]) h.porTipo[tipo] = fecha;
    h.total++; if (semanasEntre(fecha, antesDe) <= 26) h.rec++;
  };
  for (const w of semanas()) {
    if (w.fecha >= antesDe) continue;
    const A = (S.asignaciones || {})[w.id]; if (!A) continue;
    for (const c of casillas(w)) {
      const a = A[c.k]; if (!a) continue;
      const tipo = c.cap.replace("=", "");
      reg(a.p, tipo, w.fecha);
      if (a.a) { reg(a.a, "ayudante", w.fecha); pares.add([a.p, a.a].sort().join("|")); }
    }
  }
  return { H, pares };
}
function puntaje(p, tipo, fecha, hist, pref) {
  const h = hist.H[p.id];
  const gapAll = h && h.ult ? Math.min(12, semanasEntre(h.ult, fecha)) : 12;
  const gapTipo = h && h.porTipo[tipo] ? Math.min(16, semanasEntre(h.porTipo[tipo], fecha)) : 16;
  let s = gapAll + gapTipo * 1.5 - (h ? h.rec : 0) * 0.6 + Math.random() * 2;
  if (pref && p.nom === pref) s += 6;
  if (tipo === "demo" && p.sexo === "H") s -= 7;           // los varones se reservan para lectura y discursos
  return s;
}

function generarSemana(w, soloVacias = true) {
  const A = (S.asignaciones[w.id] = S.asignaciones[w.id] || {});
  const L = casillas(w);
  const usados = new Map();
  const usar = id => usados.set(id, (usados.get(id) || 0) + 1);
  // Respetar lo bloqueado / ya puesto
  for (const c of L) {
    const a = A[c.k]; if (!a) continue;
    if (a.lock || (soloVacias && a.p)) { if (a.p) usar(a.p); if (a.a) usar(a.a); }
    else delete A[c.k];
  }
  const hist = historial(w.fecha);
  // Orden: las casillas con menos candidatos primero
  const orden = L.filter(c => !A[c.k]).map(c => ({ c, n: c.cap.startsWith("=") ? 0 : S.hermanos.filter(p => puede(p, c.cap, w)).length }))
    .sort((x, y) => x.n - y.n).map(x => x.c);
  const pres = () => (A.presidente || {}).p;
  const avisos = [];
  // El presidente siempre primero
  orden.sort((x, y) => (y.k === "presidente") - (x.k === "presidente"));
  for (const c of orden) {
    if (c.cap === "=presidente") continue;
    const tipo = c.cap.replace("=", "");
    let cand = S.hermanos.filter(p => puede(p, c.cap, w));
    let libres = cand.filter(p => !usados.has(p.id));
    if (!libres.length) { libres = cand; if (cand.length) avisos.push(`${w.titulo}: se repitió a alguien en “${c.lbl}”.`); }
    if (!libres.length) { avisos.push(`${w.titulo}: nadie disponible para “${c.lbl}”.`); continue; }
    const pref = S.ajustes.preferir[tipo];
    libres.sort((a, b) => puntaje(b, tipo, w.fecha, hist, pref) - puntaje(a, tipo, w.fecha, hist, pref));
    const elegido = libres[0];
    const reg = { p: elegido.id };
    usar(elegido.id);
    if (c.ayud) {
      let ay = S.hermanos.filter(p => p.id !== elegido.id && puede(p, "ayudante", w) &&
        (p.sexo === elegido.sexo || (c.familia && p.familia && p.familia === elegido.familia)));
      let ayl = ay.filter(p => !usados.has(p.id)); if (!ayl.length) ayl = ay;
      ayl.sort((a, b) => {
        const pa = hist.pares.has([elegido.id, a.id].sort().join("|")) ? 8 : 0, pb = hist.pares.has([elegido.id, b.id].sort().join("|")) ? 8 : 0;
        return (puntaje(b, "ayudante", w.fecha, hist) - pb) - (puntaje(a, "ayudante", w.fecha, hist) - pa);
      });
      if (ayl[0]) { reg.a = ayl[0].id; usar(ayl[0].id); }
    }
    A[c.k] = reg;
  }
  // Casillas que hace el presidente
  for (const c of L) if (c.cap === "=presidente" && !(A[c.k] || {}).lock) A[c.k] = { p: pres() };
  return avisos;
}
function generarMes(mes, todo) {
  const av = [];
  semanas().filter(w => mesDe(w) === mes).forEach(w => av.push(...generarSemana(w, !todo)));
  guardar(); return av;
}

function fechaReunion(w) {
  const i = DIAS.indexOf((S.ajustes.diaReunion || "").toLowerCase().trim());
  if (i < 0) return "Semana del " + w.titulo;
  const d = new Date(fechaD(w.fecha).getTime() + i * 864e5);
  return `${DIAS[i]} ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}, ${(() => { const [h, m] = S.ajustes.hora.split(":").map(Number); return `${h > 12 ? h - 12 : h}:${String(m).padStart(2, "0")} ${h >= 12 ? "p. m." : "a. m."}`; })()}`;
}
/* ---------- Horario ---------- */
function horario(w) {
  let [h, m] = S.ajustes.hora.split(":").map(Number); let t = h * 60 + m;
  const f = () => { const hh = Math.floor(t / 60), mm = t % 60; return `${hh > 12 ? hh - 12 : hh}:${String(mm).padStart(2, "0")}`; };
  const out = { cancion1: f() }; t += 4; out.intro = f(); t += 2;
  let cancion2Hecha = false;
  for (const p of w.partes) {
    if (p.sec === "V" && !cancion2Hecha) { out.cancion2 = f(); t += 5; cancion2Hecha = true; }
    out[p.n] = f();
    if (p.tipo === "estudio" && w.tipoSemana === "visita") { t += 30; continue; }
    t += p.min + ((p.tipo === "demo" || p.tipo === "discurso_est") ? 1 : 0);
  }
  out.concl = f(); t += 3; out.cancion3 = f();
  return out;
}

/* ---------- Vistas ---------- */
const V = {};
function render() {
  document.querySelectorAll("#tabs button").forEach(b => b.classList.toggle("on", b.dataset.v === vista));
  $("#nombreCong").textContent = S.congregacion || "Congregación Pradera";
  $("#view").innerHTML = ""; V[vista]();
  window.scrollTo(0, 0);
}
function meses() { return [...new Set(semanas().map(mesDe))]; }
function selectorMes() {
  const ms = meses(); if (!mesSel || !ms.includes(mesSel)) mesSel = ms.find(m => m >= new Date().toISOString().slice(0, 7)) || ms[0];
  return `<select id="mes">${ms.map(m => `<option value="${m}" ${m === mesSel ? "selected" : ""}>${nombreMes(m)}</option>`).join("")}</select>`;
}
function enlazarMes() { const s = $("#mes"); if (s) s.onchange = () => { mesSel = s.value; render(); }; }

/* Programa */
V.programa = () => {
  const ws = semanas().filter(w => mesDe(w) === mesSel || !mesSel);
  $("#view").innerHTML = `
  <div class="titulo-vista"><div><h2>Programa y asignaciones</h2><p>Propón el mes con un toque y ajusta lo que quieras. 🔒 fija una asignación para que no cambie.</p></div>
    <div class="spacer"></div>${selectorMes()}
    <button class="btn oro" id="gen">✨ Proponer asignaciones</button>
    <button class="btn" id="regen" title="Vuelve a calcular todo lo que no esté fijado">↻ Rehacer el mes</button>
    <button class="btn" id="nuevaSem">+ Semana</button></div>
  <div id="avisos"></div><div id="sems"></div>`;
  enlazarMes();
  const cont = $("#sems");
  semanas().filter(w => mesDe(w) === mesSel).forEach(w => cont.append(tarjetaSemana(w)));
  $("#gen").onclick = () => { mostrarAvisos(generarMes(mesSel, false)); refrescar(); toast("Asignaciones propuestas"); };
  $("#regen").onclick = () => { if (confirm("¿Rehacer todo el mes? Se conservan solo las asignaciones fijadas con 🔒.")) { mostrarAvisos(generarMes(mesSel, true)); refrescar(); } };
  $("#nuevaSem").onclick = () => editarSemana(null);
  function refrescar() { cont.innerHTML = ""; semanas().filter(w => mesDe(w) === mesSel).forEach(w => cont.append(tarjetaSemana(w))); }
};
function mostrarAvisos(av) { const d = $("#avisos"); if (d) d.innerHTML = av.length ? `<div class="aviso" style="margin-bottom:14px">${av.map(esc).join("<br>")}</div>` : ""; }

function tarjetaSemana(w) {
  const el = document.createElement("section"); el.className = "card semana";
  const A = S.asignaciones[w.id] || {};
  const L = casillas(w);
  const hist = historial(w.fecha);
  let html = `<div class="semana-cab"><h3>${esc(w.titulo)}</h3><span class="lect">${esc(w.lecturaSemanal || "")}</span><div class="spacer"></div>
    <select class="tsem">${Object.entries(TIPO_SEMANA).map(([k, v]) => `<option value="${k}" ${w.tipoSemana === k ? "selected" : ""}>${v}</option>`).join("")}</select>
    <button class="btn peq edsem">Editar partes</button></div><div class="semana-cuerpo">`;
  if (!hayReunion(w)) html += `<div class="sin-reunion">No hay reunión de entre semana esta semana.</div>`;
  let secAct = "";
  const grupos = []; // agrupar por parte para mostrar sala principal y auxiliar en la misma fila
  for (const c of L) {
    const key = c.parte ? "p" + c.parte.n + (c.cap === "lector" ? "L" : "") : c.k;
    let g = grupos.find(x => x.key === key); if (!g) grupos.push(g = { key, c, items: [] }); g.items.push(c);
  }
  const NOMSEC = { G: "Generales de la semana", T: "Tesoros de la Biblia", M: "Seamos mejores maestros", V: "Nuestra vida cristiana" };
  for (const g of grupos) {
    if (g.c.sec !== secAct) { secAct = g.c.sec; html += `<div class="sec ${secAct}">${NOMSEC[secAct]}</div>`; }
    html += `<div class="slot"><div class="lbl">${esc(g.c.lbl)}${g.c.sub ? `<small>${esc(g.c.sub)}</small>` : ""}</div>`;
    const cols = g.items.length === 1 ? [g.items[0], null] : g.items;
    for (const c of cols) {
      if (!c) { html += `<div></div>`; continue; }
      html += `<div class="par">${selAsig(w, c, A[c.k], hist, false)}${c.ayud ? selAsig(w, c, A[c.k], hist, true) : ""}</div>`;
    }
    html += `</div>`;
  }
  if (w.tipoSemana === "visita") html += `<div class="sin-reunion">Visita del superintendente de circuito: el estudio bíblico se reemplaza por su discurso de servicio y no hay sala auxiliar.</div>`;
  el.innerHTML = html + "</div>";
  el.querySelector(".tsem").onchange = e => { S.semanas[w.id] = Object.assign(S.semanas[w.id] || {}, { tipoSemana: e.target.value }); guardar(); el.replaceWith(tarjetaSemana(semanas().find(x => x.id === w.id))); };
  el.querySelector(".edsem").onclick = () => editarSemana(w);
  el.querySelectorAll("select[data-k]").forEach(s => s.onchange = () => {
    const k = s.dataset.k, ay = s.dataset.ay === "1";
    const AA = (S.asignaciones[w.id] = S.asignaciones[w.id] || {});
    const a = AA[k] || (AA[k] = {});
    if (ay) a.a = s.value || undefined; else a.p = s.value || undefined;
    a.lock = true;
    if (k === "presidente") casillas(w).filter(c => c.cap === "=presidente").forEach(c => AA[c.k] = { p: a.p, lock: true });
    guardar(); el.replaceWith(tarjetaSemana(semanas().find(x => x.id === w.id)));
  });
  el.querySelectorAll("button.lk").forEach(b => b.onclick = () => {
    const a = (S.asignaciones[w.id] || {})[b.dataset.k]; if (!a) return; a.lock = !a.lock; guardar(); b.classList.toggle("on", a.lock);
  });
  return el;
}
function selAsig(w, c, a, hist, esAy) {
  a = a || {};
  const val = esAy ? a.a : a.p;
  let cand;
  if (c.cap === "=presidente") cand = S.hermanos.filter(p => puede(p, "presidente", w));
  else if (esAy) { const t = per(a.p); cand = S.hermanos.filter(p => puede(p, "ayudante", w) && p.id !== a.p && (!t || p.sexo === t.sexo || (c.familia && p.familia && p.familia === t.familia))); }
  else cand = S.hermanos.filter(p => puede(p, c.cap, w));
  const tipo = esAy ? "ayudante" : c.cap.replace("=", "");
  const hace = id => { const h = hist.H[id]; const f = h && h.porTipo[tipo]; return f ? ` · hace ${semanasEntre(f, w.fecha)} sem` : " · nunca"; };
  cand.sort((x, y) => x.nombre.localeCompare(y.nombre, "es"));
  if (val && !cand.some(p => p.id === val) && per(val)) cand.unshift(per(val));
  const opts = `<option value="">${esAy ? "— Ayudante —" : "— Sin asignar —"}</option>` + cand.map(p => `<option value="${p.id}" ${p.id === val ? "selected" : ""}>${esc(p.nombre)}${hace(p.id)}</option>`).join("");
  const sala = c.sala === "B" ? "B" : (c.sala === "" ? "A" : "");
  const dis = c.cap === "=presidente" ? "disabled" : "";
  return `<div class="asig">${sala ? `<span class="sala" title="${sala === "A" ? "Auditorio principal" : "Sala auxiliar"}">${sala}</span>` : ""}<select data-k="${c.k}" data-ay="${esAy ? 1 : 0}" class="${val ? "" : "vacio"}" ${dis}>${opts}</select>${esAy ? "" : `<button class="lk ${a.lock ? "on" : ""}" data-k="${c.k}" title="Fijar">🔒</button>`}</div>`;
}

/* Editor de semana */
function editarSemana(w) {
  const nueva = !w;
  w = w ? JSON.parse(JSON.stringify(w)) : { id: "", fecha: "", titulo: "", lecturaSemanal: "", canciones: [0, 0, 0], tipoSemana: "normal", partes: [
    { n: 1, sec: "T", tipo: "tesoros", titulo: "", min: 10 }, { n: 2, sec: "T", tipo: "perlas", titulo: "Busquemos perlas escondidas", min: 10 },
    { n: 3, sec: "T", tipo: "lectura", titulo: "Lectura de la Biblia", min: 4 }, { n: 4, sec: "M", tipo: "demo", titulo: "Empecemos conversaciones", min: 3 },
    { n: 5, sec: "M", tipo: "demo", titulo: "Hagamos revisitas", min: 4 }, { n: 6, sec: "M", tipo: "discurso_est", titulo: "Discurso", min: 5 },
    { n: 7, sec: "V", tipo: "vida", titulo: "", min: 15 }, { n: 8, sec: "V", tipo: "estudio", titulo: "Estudio bíblico de la congregación", min: 30 }] };
  const d = $("#dlg");
  const fila = p => `<div class="ed-parte"><input type="number" value="${p.n}" data-f="n"><select data-f="sec">${["T", "M", "V"].map(s => `<option ${p.sec === s ? "selected" : ""}>${s}</option>`).join("")}</select>
    <select data-f="tipo">${Object.entries(TIPOS).map(([k, v]) => `<option value="${k}" ${p.tipo === k ? "selected" : ""}>${v}</option>`).join("")}</select>
    <input class="tt" type="text" value="${esc(p.titulo)}" data-f="titulo" placeholder="Título · ambientación"><input type="number" value="${p.min}" data-f="min"><button type="button" class="btn peq quitar">✕</button>
    <input type="hidden" data-f="amb" value="${esc(p.amb || "")}"><input type="hidden" data-f="ref" value="${esc(p.ref || "")}"><input type="hidden" data-f="familia" value="${p.familia ? 1 : ""}"></div>`;
  d.innerHTML = `<header><h3>${nueva ? "Nueva semana" : "Editar " + esc(w.titulo)}</h3></header><div class="cuerpo">
    <div class="row"><div class="campo" style="flex:1"><label>Lunes de la semana</label><input type="date" id="ef" value="${w.fecha}"></div>
    <div class="campo" style="flex:1"><label>Título (ej. 1-7 de marzo)</label><input type="text" id="et" value="${esc(w.titulo)}"></div></div>
    <div class="row"><div class="campo" style="flex:2"><label>Lectura semanal</label><input type="text" id="el" value="${esc(w.lecturaSemanal)}"></div>
    <div class="campo" style="flex:1"><label>Canciones (3)</label><input type="text" id="ec" value="${w.canciones.join(", ")}"></div></div>
    <div class="muted" style="font-size:12px;margin-bottom:6px">Secciones: T = Tesoros, M = Seamos mejores maestros, V = Vida cristiana. Copia los títulos de la Guía de actividades.</div>
    <div class="ed-partes" id="ep">${w.partes.map(fila).join("")}</div>
    <button type="button" class="btn peq" id="addp" style="margin-top:8px">+ Parte</button></div>
    <footer>${nueva ? "" : `<button class="btn" id="borrar" style="margin-right:auto">Quitar cambios</button>`}<button class="btn" id="cancel">Cancelar</button><button class="btn prim" id="ok">Guardar</button></footer>`;
  d.showModal();
  const conQuitar = () => d.querySelectorAll(".quitar").forEach(b => b.onclick = () => b.parentElement.remove());
  conQuitar();
  $("#addp", d).onclick = () => { $("#ep", d).insertAdjacentHTML("beforeend", fila({ n: d.querySelectorAll(".ed-parte").length + 1, sec: "V", tipo: "vida", titulo: "", min: 15 })); conQuitar(); };
  $("#cancel", d).onclick = () => d.close();
  if (!nueva) $("#borrar", d).onclick = () => { if (confirm("¿Volver al programa original de esta semana?")) { delete S.semanas[w.id]; guardar(); d.close(); render(); } };
  $("#ok", d).onclick = () => {
    const f = $("#ef", d).value; if (!f) return alert("Escribe la fecha del lunes de la semana.");
    const partes = [...d.querySelectorAll(".ed-parte")].map(r => { const o = {}; r.querySelectorAll("[data-f]").forEach(i => o[i.dataset.f] = i.value); return { n: +o.n, sec: o.sec, tipo: o.tipo, titulo: o.titulo, min: +o.min, amb: o.amb || undefined, ref: o.ref || undefined, familia: !!o.familia }; });
    const id = w.id || f;
    S.semanas[id] = { id, fecha: f, titulo: $("#et", d).value || f, lecturaSemanal: $("#el", d).value, canciones: $("#ec", d).value.split(/[ ,;]+/).filter(Boolean).map(Number), tipoSemana: w.tipoSemana, partes };
    guardar(); d.close(); mesSel = f.slice(0, 7); render();
  };
}

/* Hoja para compartir */
V.compartir = () => {
  $("#view").innerHTML = `<div class="titulo-vista"><div><h2>Programa para compartir</h2><p>El mismo formato que envían a los hermanos. Imprime o guarda en PDF para enviarlo por WhatsApp.</p></div>
    <div class="spacer"></div>${selectorMes()}<button class="btn prim" onclick="print()">🖨️ Imprimir / PDF</button><button class="btn" id="copiarTxt">Copiar en texto</button></div><div class="hojas" id="hojas"></div>`;
  enlazarMes();
  const ws = semanas().filter(w => mesDe(w) === mesSel && hayReunion(w));
  $("#hojas").innerHTML = ws.map(hoja).join("") || `<p class="muted">No hay semanas con reunión en este mes.</p>`;
  $("#copiarTxt").onclick = () => { navigator.clipboard.writeText(ws.map(textoSemana).join("\n\n")); toast("Programa copiado"); };
};
function hoja(w) {
  const A = S.asignaciones[w.id] || {}; const t = horario(w); const g = k => esc(nom((A[k] || {}).p));
  const par = k => { const a = A[k] || {}; return a.p ? esc(nom(a.p)) + (a.a ? " – " + esc(nom(a.a)) : "") : ""; };
  const aux = conAux(w);
  let h = `<article class="hoja"><div class="hoja-cab"><div class="cong">${esc(S.congregacion || "Congregación Pradera")}</div><div class="tit">Programa para la reunión de entre semana</div></div>
  <div class="h-top"><div class="h-sem">${esc(w.titulo)} | ${esc(w.lecturaSemanal || "")}</div><div class="lab">Presidente:</div><div class="nm">${g("presidente")}</div>
  ${aux ? `<div></div><div class="lab">Consejero de la sala auxiliar:</div><div class="nm">${g("consejero")}</div>` : ""}</div>
  <div class="h-row"><div class="t">${t.cancion1}</div><div class="dot">Canción ${w.canciones[0] || ""}</div><div class="lab">Oración:</div><div class="nm wide">${g("oracion_ini")}</div></div>
  <div class="h-row"><div class="t">${t.intro}</div><div class="dot">Palabras de introducción (1 min.)</div></div>`;
  let sec = "";
  const BAR = { T: "Tesoros de la Biblia", M: "Seamos mejores maestros", V: "Nuestra vida cristiana" };
  for (const p of w.partes) {
    if (p.sec !== sec) {
      sec = p.sec;
      const dosCol = aux && (sec === "M" || sec === "T");
      h += `<div class="h-bar ${sec}"><div><b>${BAR[sec]}</b></div><div></div><div class="col">${sec !== "V" ? "Auditorio principal" : ""}</div><div class="col">${dosCol && sec === "M" ? "Sala auxiliar" : ""}</div></div>`;
      if (sec === "V") h += `<div class="h-row"><div class="t">${t.cancion2}</div><div class="dot">Canción ${w.canciones[1] || ""}</div></div>`;
    }
    const tit = `${p.n}. ${esc(p.titulo)} (${p.min} min.)${p.amb && p.tipo !== "presidente_parte" ? `<br><small style="color:#666">${esc(p.amb)}</small>` : ""}`;
    const k = "p" + p.n;
    if (p.tipo === "lectura" || p.tipo === "discurso_est") h += `<div class="h-row"><div class="t">${t[p.n]}</div><div>${tit}</div><div class="lab">Estudiante:</div><div class="nm">${g(k)}</div><div class="nm">${aux ? g(k + "B") : ""}</div></div>`;
    else if (p.tipo === "demo") h += `<div class="h-row"><div class="t">${t[p.n]}</div><div>${tit}</div><div class="lab">Estudiante/Ayudante:</div><div class="nm">${par(k)}</div><div class="nm">${aux ? par(k + "B") : ""}</div></div>`;
    else if (p.tipo === "estudio") h += w.tipoSemana === "visita"
      ? `<div class="h-row"><div class="t">${t[p.n]}</div><div>Discurso del superintendente de circuito (30 min.)</div></div>`
      : `<div class="h-row"><div class="t">${t[p.n]}</div><div>${tit}</div><div class="lab">Conductor/Lector:</div><div class="nm wide">${g(k)}${A[k + "L"] ? " – " + g(k + "L") : ""}</div></div>`;
    else h += `<div class="h-row"><div class="t">${t[p.n]}</div><div>${tit}</div><div></div><div class="nm wide">${g(k)}</div></div>`;
  }
  h += `<div class="h-row"><div class="t">${t.concl}</div><div class="dot">Palabras de conclusión (3 min.)</div></div>
  <div class="h-row"><div class="t">${t.cancion3}</div><div class="dot">Canción ${w.canciones[2] || ""}</div><div class="lab">Oración:</div><div class="nm wide">${g("oracion_fin")}</div></div></article>`;
  return h;
}
function textoSemana(w) {
  const A = S.asignaciones[w.id] || {}; const n = k => nom((A[k] || {}).p) || "—"; const pr = k => { const a = A[k] || {}; return a.p ? nom(a.p) + (a.a ? " y " + nom(a.a) : "") : "—"; };
  const aux = conAux(w);
  const L = [`*${w.titulo.toUpperCase()} | ${w.lecturaSemanal || ""}*`, `Presidente: ${n("presidente")}`];
  if (aux) L.push(`Consejero sala auxiliar: ${n("consejero")}`);
  L.push(`Oración: ${n("oracion_ini")}`, "", "*TESOROS DE LA BIBLIA*");
  let sec = "T";
  for (const p of w.partes) {
    if (p.sec !== sec) { sec = p.sec; L.push("", sec === "M" ? "*SEAMOS MEJORES MAESTROS*" : "*NUESTRA VIDA CRISTIANA*"); }
    const k = "p" + p.n;
    if (p.tipo === "lectura" || p.tipo === "discurso_est") L.push(`${p.n}. ${p.titulo}: ${n(k)}${aux ? " | Sala B: " + n(k + "B") : ""}`);
    else if (p.tipo === "demo") L.push(`${p.n}. ${p.titulo}: ${pr(k)}${aux ? " | Sala B: " + pr(k + "B") : ""}`);
    else if (p.tipo === "estudio") L.push(w.tipoSemana === "visita" ? "Discurso del superintendente de circuito" : `${p.n}. ${p.titulo}: ${n(k)} (lector: ${n(k + "L")})`);
    else L.push(`${p.n}. ${p.titulo}: ${n(k)}`);
  }
  L.push(`Oración final: ${n("oracion_fin")}`);
  return L.join("\n");
}

/* Asignaciones individuales (estilo S-89) */
V.mensajes = () => {
  $("#view").innerHTML = `<div class="titulo-vista"><div><h2>Asignaciones individuales</h2><p>Un mensaje por hermano o hermana con todos sus datos, listo para copiar o enviar por WhatsApp.</p></div>
  <div class="spacer"></div>${selectorMes()}<input type="text" id="buscaM" placeholder="Buscar nombre"></div><div class="msgs" id="msgs"></div>`;
  enlazarMes();
  const porPersona = new Map();
  for (const w of semanas().filter(x => mesDe(x) === mesSel)) {
    const A = S.asignaciones[w.id] || {};
    for (const c of casillas(w)) {
      const a = A[c.k]; if (!a || !a.p || !c.parte) continue;
      if (!["lectura", "demo", "discurso"].includes(c.cap)) continue;
      const sala = c.sala === "B" ? "Sala auxiliar" : "Auditorio principal";
      const add = (id, rol, otro) => { if (!porPersona.has(id)) porPersona.set(id, []); porPersona.get(id).push({ w, c, sala, rol, otro }); };
      add(a.p, "Estudiante", a.a); if (a.a) add(a.a, "Ayudante", a.p);
    }
  }
  const html = [...porPersona.entries()].sort((x, y) => nom(x[0]).localeCompare(nom(y[0]), "es")).map(([id, L]) => {
    const txt = L.map(x => `ASIGNACIÓN PARA LA REUNIÓN VIDA Y MINISTERIO CRISTIANOS
Nombre: ${nom(id)}${x.rol === "Ayudante" ? " (ayudante)" : ""}
${x.otro ? (x.rol === "Ayudante" ? "Estudiante" : "Ayudante") + ": " + nom(x.otro) + "\n" : ""}Fecha: ${fechaReunion(x.w)}
Intervención: ${x.c.parte.n}. ${x.c.parte.titulo}${x.c.parte.amb ? " · " + x.c.parte.amb : ""}${x.c.parte.ref ? " · " + x.c.parte.ref : ""}
Se presentará en: ${x.sala}`).join("\n\n") + `\n\nPrepare su intervención con la Guía de actividades y las Instrucciones para la reunión Vida y Ministerio Cristianos (S-38).`;
    return `<div class="card msg" data-n="${esc(nom(id).toLowerCase())}"><b>${esc(nom(id))}</b> <span class="badge">${L.length}</span><pre>${esc(txt)}</pre>
      <div class="row"><button class="btn peq cp">Copiar</button><a class="btn peq" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">WhatsApp</a></div></div>`;
  }).join("");
  $("#msgs").innerHTML = html || `<p class="muted">Aún no hay asignaciones de estudiantes en este mes. Ve a Programa y pulsa “Proponer asignaciones”.</p>`;
  $("#msgs").querySelectorAll(".cp").forEach(b => b.onclick = () => { navigator.clipboard.writeText(b.closest(".msg").querySelector("pre").textContent); toast("Copiado"); });
  $("#buscaM").oninput = e => { const q = e.target.value.toLowerCase(); document.querySelectorAll(".msg").forEach(m => m.style.display = m.dataset.n.includes(q) ? "" : "none"); };
};

/* Hermanos */
V.hermanos = () => {
  $("#view").innerHTML = `<div class="titulo-vista"><div><h2>Hermanos y hermanas</h2><p>Toca un nombre para cambiar su nombramiento, lo que puede hacer o sus ausencias.</p></div>
  <div class="spacer"></div><input type="text" id="busca" placeholder="Buscar"><button class="btn prim" id="addH">+ Agregar</button></div><div class="grupos" id="grupos"></div>`;
  const G = [["anciano", "Ancianos", p => p.nom === "anciano"], ["siervo", "Siervos ministeriales", p => p.nom === "siervo"],
    ["varon", "Varones", p => p.nom === "publicador" && p.sexo === "H"], ["hermana", "Hermanas", p => p.sexo === "M"]];
  const dibujar = q => {
    $("#grupos").innerHTML = G.map(([cls, tit, f]) => {
      const L = S.hermanos.filter(f).filter(p => !q || p.nombre.toLowerCase().includes(q)).sort((a, b) => (b.activo - a.activo) || a.nombre.localeCompare(b.nombre, "es"));
      return `<div class="grupo g-${cls}"><h3>${tit}<span>${S.hermanos.filter(f).filter(p => p.activo).length}</span></h3>${L.map(p => `<button class="persona ${p.activo ? "" : "inactivo"}" data-id="${p.id}"><b>${esc(p.nombre)}</b>
        <div class="tags">${CAPS.filter(([k]) => p.caps[k]).map(([k]) => `<span class="tag">${CAP_CORTO[k]}</span>`).join("")}${(p.ausencias || []).length ? `<span class="tag no">Ausencias</span>` : ""}</div></button>`).join("")}</div>`;
    }).join("");
    document.querySelectorAll(".persona").forEach(b => b.onclick = () => editarPersona(per(b.dataset.id)));
  };
  dibujar("");
  $("#busca").oninput = e => dibujar(e.target.value.toLowerCase());
  $("#addH").onclick = () => editarPersona(null);
};
function editarPersona(p) {
  const nuevo = !p;
  p = p ? JSON.parse(JSON.stringify(p)) : { id: "", nombre: "", sexo: "M", nom: "publicador", familia: "", activo: true, caps: { demo: true, ayudante: true }, notas: "", ausencias: [] };
  const d = $("#dlg");
  d.innerHTML = `<header><h3>${nuevo ? "Agregar hermano o hermana" : esc(p.nombre)}</h3></header><div class="cuerpo">
    <div class="campo"><label>Nombre completo</label><input type="text" id="hn" value="${esc(p.nombre)}"></div>
    <div class="row"><div class="campo" style="flex:1"><label>Sexo</label><select id="hs"><option value="H" ${p.sexo === "H" ? "selected" : ""}>Hombre</option><option value="M" ${p.sexo === "M" ? "selected" : ""}>Mujer</option></select></div>
    <div class="campo" style="flex:1.4"><label>Nombramiento</label><select id="hm">${Object.entries(NOMB).map(([k, v]) => `<option value="${k}" ${p.nom === k ? "selected" : ""}>${v}</option>`).join("")}</select></div></div>
    <div class="row"><div class="campo" style="flex:1"><label>Grupo familiar (para parejas de la misma familia)</label><input type="text" id="hf" value="${esc(p.familia)}" list="familias"></div>
    <label style="display:flex;gap:6px;align-items:center;margin-top:10px"><input type="checkbox" id="ha" ${p.activo ? "checked" : ""}> Activo</label></div>
    <datalist id="familias">${[...new Set(S.hermanos.map(x => x.familia).filter(Boolean))].map(f => `<option value="${esc(f)}">`).join("")}</datalist>
    <div class="campo"><label>Puede hacer</label><div class="caps">${CAPS.map(([k, v]) => `<label><input type="checkbox" data-cap="${k}" ${p.caps[k] ? "checked" : ""}> ${v}</label>`).join("")}</div></div>
    <div class="campo"><label>Ausencias (no se le asigna en esas fechas)</label><div id="aus">${(p.ausencias || []).map(a => filaAus(a)).join("")}</div><button type="button" class="btn peq" id="addAus">+ Ausencia</button></div>
    <div class="campo"><label>Notas</label><textarea id="hno" rows="2">${esc(p.notas)}</textarea></div></div>
    <footer>${nuevo ? "" : `<button class="btn" id="del" style="margin-right:auto;color:var(--vida)">Eliminar</button>`}<button class="btn" id="cancel">Cancelar</button><button class="btn prim" id="ok">Guardar</button></footer>`;
  d.showModal();
  const conQ = () => d.querySelectorAll(".qa").forEach(b => b.onclick = () => b.parentElement.remove()); conQ();
  $("#addAus", d).onclick = () => { $("#aus", d).insertAdjacentHTML("beforeend", filaAus({ desde: "", hasta: "" })); conQ(); };
  $("#cancel", d).onclick = () => d.close();
  if (!nuevo) $("#del", d).onclick = () => { if (confirm(`¿Eliminar a ${p.nombre}? Si solo dejó de asistir, mejor desmarca “Activo”.`)) { S.hermanos = S.hermanos.filter(x => x.id !== p.id); guardar(); d.close(); render(); } };
  $("#ok", d).onclick = () => {
    const n = $("#hn", d).value.trim(); if (!n) return alert("Escribe el nombre.");
    const o = { ...p, nombre: n, sexo: $("#hs", d).value, nom: $("#hm", d).value, familia: $("#hf", d).value.trim(), activo: $("#ha", d).checked, notas: $("#hno", d).value, caps: {} };
    d.querySelectorAll("[data-cap]").forEach(c => { if (c.checked) o.caps[c.dataset.cap] = true; });
    o.ausencias = [...d.querySelectorAll(".fa")].map(r => ({ desde: r.querySelector(".d").value, hasta: r.querySelector(".h").value })).filter(a => a.desde);
    if (o.sexo === "M") ["presidente", "oracion", "tesoros", "perlas", "auditorio", "vida", "necesidades", "conductor", "lector", "consejero", "lectura", "discurso"].forEach(k => delete o.caps[k]);
    if (nuevo) { o.id = n.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + Date.now().toString(36); S.hermanos.push(o); }
    else S.hermanos[S.hermanos.findIndex(x => x.id === p.id)] = o;
    guardar(); d.close(); render(); toast("Guardado");
  };
}
const filaAus = a => `<div class="row fa" style="margin-bottom:6px"><input type="date" class="d" value="${a.desde}"> a <input type="date" class="h" value="${a.hasta || ""}"><button type="button" class="btn peq qa">✕</button></div>`;

/* Historial */
V.historial = () => {
  $("#view").innerHTML = `<div class="titulo-vista"><div><h2>Historial</h2><p>Cuántas partes ha tenido cada uno y cuándo fue la última. Sirve para revisar que la rotación sea pareja.</p></div>
  <div class="spacer"></div><select id="fg"><option value="">Todos</option><option value="anciano">Ancianos</option><option value="siervo">Siervos ministeriales</option><option value="varon">Varones</option><option value="hermana">Hermanas</option></select></div><div id="tab"></div>`;
  const dibujar = fg => {
    const reg = {};
    for (const w of semanas()) { const A = S.asignaciones[w.id]; if (!A) continue;
      for (const c of casillas(w)) { const a = A[c.k]; if (!a) continue;
        const add = (id, que) => { if (!id) return; const r = reg[id] || (reg[id] = { n: 0, ult: "", que: "" }); r.n++; if (w.fecha >= r.ult) { r.ult = w.fecha; r.que = que; } };
        add(a.p, c.lbl.replace(/^\d+\.\s*/, "")); add(a.a, "Ayudante: " + (c.parte ? c.parte.titulo : "")); } }
    const L = S.hermanos.filter(p => p.activo).filter(p => !fg || (fg === "varon" ? p.nom === "publicador" && p.sexo === "H" : fg === "hermana" ? p.sexo === "M" : p.nom === fg))
      .sort((a, b) => ((reg[a.id] || {}).n || 0) - ((reg[b.id] || {}).n || 0) || a.nombre.localeCompare(b.nombre, "es"));
    $("#tab").innerHTML = `<table class="tabla"><tr><th>Nombre</th><th>Nombramiento</th><th class="num">Partes</th><th>Última</th><th>Qué hizo</th></tr>${L.map(p => { const r = reg[p.id] || {}; return `<tr><td>${esc(p.nombre)}</td><td>${p.nom === "publicador" ? (p.sexo === "H" ? "Varón" : "Hermana") : NOMB[p.nom]}</td><td class="num">${r.n || 0}</td><td>${r.ult ? fechaD(r.ult).toLocaleDateString("es-CO", { day: "numeric", month: "short" }) : "—"}</td><td class="muted">${esc(r.que || "")}</td></tr>`; }).join("")}</table>`;
  };
  dibujar(""); $("#fg").onchange = e => dibujar(e.target.value);
};

/* Ajustes */
V.ajustes = () => {
  const a = S.ajustes;
  $("#view").innerHTML = `<div class="titulo-vista"><div><h2>Ajustes</h2><p>Datos de la congregación, respaldo y archivo cifrado para GitHub.</p></div></div>
  <div class="card" style="max-width:720px;display:grid;gap:4px">
    <div class="row"><div class="campo" style="flex:2"><label>Nombre de la congregación</label><input type="text" id="aj-c" value="${esc(S.congregacion)}"></div>
    <div class="campo" style="flex:1"><label>Hora de inicio</label><input type="time" id="aj-h" value="${a.hora}"></div>
    <div class="campo" style="flex:1"><label>Día de la reunión</label><input type="text" id="aj-d" value="${esc(a.diaReunion)}" placeholder="ej. jueves"></div></div>
    <label style="display:flex;gap:8px;margin:4px 0"><input type="checkbox" id="aj-po" ${a.presOracion ? "checked" : ""}> El presidente hace la oración inicial</label>
    <label style="display:flex;gap:8px;margin:4px 0"><input type="checkbox" id="aj-sa" ${a.salaAux ? "checked" : ""}> Tenemos sala auxiliar</label>
    <label style="display:flex;gap:8px;margin:4px 0"><input type="checkbox" id="aj-pp" ${a.preferir.perlas === "siervo" ? "checked" : ""}> Preferir siervos ministeriales en “Busquemos perlas escondidas”</label>
    <label style="display:flex;gap:8px;margin:4px 0 12px"><input type="checkbox" id="aj-pc" ${a.preferir.consejero === "siervo" ? "checked" : ""}> Preferir siervos ministeriales como consejero de la sala auxiliar</label>
    <div><button class="btn prim" id="aj-ok">Guardar ajustes</button></div>
  </div>
  <h3 style="margin:26px 0 10px">Compartir los cambios con los demás superintendentes</h3>
  <div class="card" style="max-width:720px">
    <p style="margin-top:0">Lo que cambias se guarda <b>solo en este dispositivo</b>. Para que todos vean lo mismo, descarga el archivo cifrado y súbelo a GitHub reemplazando <code>data/congregacion.enc.json</code>. Los nombres van protegidos con la clave.</p>
    <div class="row"><button class="btn prim" id="aj-enc">⬇ Descargar archivo cifrado</button><button class="btn" id="aj-json">⬇ Respaldo sin cifrar</button>
    <label class="btn">⬆ Cargar respaldo<input type="file" id="aj-imp" accept=".json" hidden></label><button class="btn" id="aj-rel">↻ Traer la versión de GitHub</button></div>
  </div>
  <h3 style="margin:26px 0 10px">Sesión</h3>
  <div class="card" style="max-width:720px"><div class="row"><button class="btn" id="aj-salir">Cerrar sesión en este dispositivo</button></div></div>`;
  $("#aj-ok").onclick = () => {
    S.congregacion = $("#aj-c").value.trim() || "Congregación Pradera";
    Object.assign(a, { hora: $("#aj-h").value || "18:30", diaReunion: $("#aj-d").value.trim(), presOracion: $("#aj-po").checked, salaAux: $("#aj-sa").checked });
    a.preferir = { perlas: $("#aj-pp").checked ? "siervo" : "", consejero: $("#aj-pc").checked ? "siervo" : "" };
    guardar(); render(); toast("Ajustes guardados");
  };
  const bajar = (obj, nombre) => { const u = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 1)], { type: "application/json" })); const l = document.createElement("a"); l.href = u; l.download = nombre; l.click(); setTimeout(() => URL.revokeObjectURL(u), 1e3); };
  $("#aj-enc").onclick = async () => {
    const c = prompt("Clave con la que se protegerá el archivo (la misma que usan para entrar, o una nueva):"); if (!c) return;
    S.actualizado = new Date().toISOString(); guardar();
    bajar(await cifrar(S, c), "congregacion.enc.json"); toast("Archivo cifrado descargado");
  };
  $("#aj-json").onclick = () => { if (confirm("Este archivo tiene los nombres sin protección. Guárdalo en un lugar privado.")) bajar(S, "respaldo-escuela-pradera.json"); };
  $("#aj-imp").onchange = async e => { try { const o = JSON.parse(await e.target.files[0].text()); if (!o.hermanos) throw 0; S = normalizar(o); guardar(); render(); toast("Respaldo cargado"); } catch { alert("Ese archivo no es un respaldo válido."); } };
  $("#aj-rel").onclick = async () => {
    if (!confirm("Se reemplazará lo que hay en este dispositivo por la versión publicada en GitHub. ¿Continuar?")) return;
    const c = prompt("Clave:"); if (!c) return;
    try { const f = await (await fetch("data/congregacion.enc.json?t=" + Date.now())).json(); S = normalizar(await descifrar(f, c)); guardar(); render(); toast("Versión de GitHub cargada"); } catch { alert("No se pudo: revisa la clave o la conexión."); }
  };
  $("#aj-salir").onclick = () => { if (confirm("Se borrarán los datos guardados en este dispositivo (descarga antes el archivo cifrado si hiciste cambios). ¿Cerrar sesión?")) { localStorage.removeItem(LS); localStorage.removeItem(LS_REC); location.reload(); } };
};

/* ---------- Arranque ---------- */
function normalizar(o) {
  o.ajustes = Object.assign({}, AJUSTES_BASE, o.ajustes || {}); o.ajustes.preferir = Object.assign({}, AJUSTES_BASE.preferir, (o.ajustes || {}).preferir || {});
  o.asignaciones = o.asignaciones || {}; o.semanas = o.semanas || {}; o.congregacion = o.congregacion || "Congregación Pradera";
  o.hermanos.forEach(h => { h.caps = h.caps || {}; h.ausencias = h.ausencias || []; });
  return o;
}
function iniciar() {
  $("#lock").classList.add("hidden");
  document.querySelectorAll("#tabs button").forEach(b => b.onclick = () => { vista = b.dataset.v; render(); });
  render();
}
async function entrar(e) {
  e.preventDefault();
  const c = $("#clave").value; $("#lockErr").textContent = "Verificando…";
  try {
    const f = await (await fetch("data/congregacion.enc.json", { cache: "no-cache" })).json();
    const remoto = normalizar(await descifrar(f, c));
    const local = localStorage.getItem(LS);
    S = local ? normalizar(JSON.parse(local)) : remoto;
    if (local && remoto.actualizado && (!S.actualizado || remoto.actualizado > S.actualizado) && confirm("Hay una versión más reciente en GitHub. ¿Cargarla en este dispositivo?")) S = remoto;
    guardar();
    if ($("#recordar").checked) localStorage.setItem(LS_REC, "1");
    iniciar();
  } catch (err) { $("#lockErr").textContent = "Clave incorrecta o sin conexión."; }
}
$("#lockForm").onsubmit = entrar;
if (localStorage.getItem(LS_REC) && localStorage.getItem(LS)) { S = normalizar(JSON.parse(localStorage.getItem(LS))); iniciar(); }
if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
})();
