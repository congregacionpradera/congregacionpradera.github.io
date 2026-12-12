# Escuela Teocrática · Congregación Pradera

App para asignar las partes de la reunión Vida y Ministerio Cristianos con rotación automática según el nombramiento y las capacidades de cada hermano y hermana.

**Dirección:** https://congregacionpradera.github.io/escuela-teocratica/

## Qué hace
- **Programa:** carga las semanas de la Guía de actividades (enero y febrero de 2027 ya están). El botón *Proponer asignaciones* llena el mes respetando las reglas de las Instrucciones (S-38) y rotando para que no se repitan las mismas personas en las mismas partes. Cada asignación se puede cambiar a mano; con 🔒 queda fija.
- **Para compartir:** genera la hoja del programa en el formato de siempre (auditorio principal y sala auxiliar). Se imprime o se guarda en PDF para enviarla por WhatsApp.
- **Asignaciones:** un mensaje por estudiante con su parte, su ayudante y la sala, listo para copiar o enviar por WhatsApp.
- **Hermanos:** ancianos, siervos ministeriales, varones y hermanas, con lo que cada uno puede hacer y sus ausencias.
- **Historial:** cuántas partes ha tenido cada uno y cuándo.
- Funciona sin internet y se puede instalar en el celular ("Agregar a pantalla de inicio").

## Privacidad
Los nombres no están en texto plano: van cifrados (AES-256) en `data/congregacion.enc.json` y solo se abren con la clave. Los cambios se guardan en el dispositivo; para compartirlos con los demás superintendentes, en *Ajustes → Descargar archivo cifrado* y se sube aquí reemplazando `data/congregacion.enc.json`.

## Agregar meses nuevos
En *Programa → + Semana* se escriben las partes de cada semana tal como aparecen en la Guía de actividades.
