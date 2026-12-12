// Programa de la reunión Vida y Ministerio Cristianos tomado de la Guía de actividades (jw.org).
// Este archivo no contiene nombres de hermanos: es solo el contenido público de cada semana.
// Tipos de parte:
//  tesoros, perlas, lectura, demo (estudiante + ayudante), discurso_est (varón estudiante),
//  auditorio (análisis con el auditorio en Seamos mejores maestros: anciano o siervo),
//  presidente_parte (a cargo del presidente), vida (ancianos), necesidades (ancianos),
//  anciano (cualquier anciano, p. ej. superintendente de servicio), estudio (conductor + lector)
window.PROGRAMA_BASE = [
  {
    id: "2027-01-04", fecha: "2027-01-04", titulo: "4-10 de enero", lecturaSemanal: "Ezequiel 11, 12",
    canciones: [83, 2, 164], tipoSemana: "normal",
    partes: [
      { n: 1, sec: "T", tipo: "tesoros", titulo: "“Tal vez presten atención”", min: 10 },
      { n: 2, sec: "T", tipo: "perlas", titulo: "Busquemos perlas escondidas", min: 10 },
      { n: 3, sec: "T", tipo: "lectura", titulo: "Lectura de la Biblia", min: 4, ref: "Eze 12:17-28" },
      { n: 4, sec: "M", tipo: "demo", titulo: "Hagamos revisitas", min: 3, amb: "De casa en casa" },
      { n: 5, sec: "M", tipo: "demo", titulo: "Hagamos revisitas", min: 4, amb: "Predicación informal" },
      { n: 6, sec: "M", tipo: "auditorio", titulo: "¿Qué dirías?", min: 5, amb: "Análisis con el auditorio" },
      { n: 7, sec: "V", tipo: "necesidades", titulo: "Necesidades de la congregación", min: 15 },
      { n: 8, sec: "V", tipo: "estudio", titulo: "Estudio bíblico de la congregación", min: 30, ref: "gwt Ezequiel párrs. 1-6, recuadro 26-A" }
    ]
  },
  {
    id: "2027-01-11", fecha: "2027-01-11", titulo: "11-17 de enero", lecturaSemanal: "Ezequiel 13, 14",
    canciones: [39, 56, 98], tipoSemana: "normal",
    partes: [
      { n: 1, sec: "T", tipo: "tesoros", titulo: "“Jehová valora tus esfuerzos por hacer lo correcto”", min: 10 },
      { n: 2, sec: "T", tipo: "perlas", titulo: "Busquemos perlas escondidas", min: 10 },
      { n: 3, sec: "T", tipo: "lectura", titulo: "Lectura de la Biblia", min: 4, ref: "Eze 14:12-23" },
      { n: 4, sec: "M", tipo: "demo", titulo: "Empecemos conversaciones", min: 3, amb: "Predicación informal", familia: true },
      { n: 5, sec: "M", tipo: "demo", titulo: "Hagamos revisitas", min: 4, amb: "Predicación informal" },
      { n: 6, sec: "M", tipo: "demo", titulo: "Expliquemos nuestras creencias", min: 5, amb: "Escenificación", familia: true },
      { n: 7, sec: "V", tipo: "vida", titulo: "“Joven, siéntete orgulloso de ser testigo de Jehová”", min: 15 },
      { n: 8, sec: "V", tipo: "estudio", titulo: "Estudio bíblico de la congregación", min: 30, ref: "gwt Ezequiel párrs. 7-11, recuadros 26-B y 26-C" }
    ]
  },
  {
    id: "2027-01-18", fecha: "2027-01-18", titulo: "18-24 de enero", lecturaSemanal: "Ezequiel 15, 16",
    canciones: [130, 58, 159], tipoSemana: "normal",
    partes: [
      { n: 1, sec: "T", tipo: "tesoros", titulo: "“Ya no me sentiré provocado”", min: 10 },
      { n: 2, sec: "T", tipo: "perlas", titulo: "Busquemos perlas escondidas", min: 10 },
      { n: 3, sec: "T", tipo: "lectura", titulo: "Lectura de la Biblia", min: 4, ref: "Eze 16:53-63" },
      { n: 4, sec: "M", tipo: "demo", titulo: "Empecemos conversaciones", min: 3, amb: "Predicación informal", familia: true },
      { n: 5, sec: "M", tipo: "demo", titulo: "Hagamos revisitas", min: 4, amb: "De casa en casa" },
      { n: 6, sec: "M", tipo: "discurso_est", titulo: "Expliquemos nuestras creencias", min: 5, amb: "Discurso: ¿Qué significa el mandato de Jesús “amen a sus enemigos”?" },
      { n: 7, sec: "V", tipo: "vida", titulo: "“No te olvides de volver”", min: 15 },
      { n: 8, sec: "V", tipo: "estudio", titulo: "Estudio bíblico de la congregación", min: 30, ref: "gwt Ezequiel párrs. 12-24, recuadro 26-D" }
    ]
  },
  {
    id: "2027-01-25", fecha: "2027-01-25", titulo: "25-31 de enero", lecturaSemanal: "Ezequiel 17, 18",
    canciones: [30, 3, 94], tipoSemana: "normal",
    partes: [
      { n: 1, sec: "T", tipo: "tesoros", titulo: "“Somos responsables ante Jehová de nuestras acciones”", min: 10 },
      { n: 2, sec: "T", tipo: "perlas", titulo: "Busquemos perlas escondidas", min: 10 },
      { n: 3, sec: "T", tipo: "lectura", titulo: "Lectura de la Biblia", min: 4, ref: "Eze 18:1-13" },
      { n: 4, sec: "M", tipo: "presidente_parte", titulo: "Hagamos discípulos", min: 2, amb: "Discurso a cargo del presidente" },
      { n: 5, sec: "M", tipo: "demo", titulo: "Hagamos discípulos", min: 3, amb: "Demostración" },
      { n: 6, sec: "M", tipo: "demo", titulo: "Hagamos discípulos", min: 3, amb: "Demostración" },
      { n: 7, sec: "M", tipo: "demo", titulo: "Hagamos discípulos", min: 4, amb: "Demostración" },
      { n: 8, sec: "V", tipo: "vida", titulo: "“Confía en Jehová cuando te enfrentes a problemas de salud”", min: 15 },
      { n: 9, sec: "V", tipo: "estudio", titulo: "Estudio bíblico de la congregación", min: 30, ref: "gwt: “Sácale provecho al libro de Ezequiel”" }
    ]
  },
  {
    id: "2027-02-01", fecha: "2027-02-01", titulo: "1-7 de febrero", lecturaSemanal: "Ezequiel 19, 20",
    canciones: [11, 76, 128], tipoSemana: "normal",
    partes: [
      { n: 1, sec: "T", tipo: "tesoros", titulo: "“Actué por causa de mi nombre”", min: 10 },
      { n: 2, sec: "T", tipo: "perlas", titulo: "Busquemos perlas escondidas", min: 10 },
      { n: 3, sec: "T", tipo: "lectura", titulo: "Lectura de la Biblia", min: 4, ref: "Eze 20:1-10" },
      { n: 4, sec: "M", tipo: "auditorio", titulo: "¿Qué dirías?", min: 5, amb: "Análisis con el auditorio" },
      { n: 5, sec: "M", tipo: "demo", titulo: "Hagamos revisitas", min: 2, amb: "De casa en casa" },
      { n: 6, sec: "M", tipo: "discurso_est", titulo: "Discurso", min: 5, amb: "El Reino de Dios es la única solución a los problemas de la humanidad" },
      { n: 7, sec: "V", tipo: "vida", titulo: "“Cómo mantener el entusiasmo en la predicación”", min: 15 },
      { n: 8, sec: "V", tipo: "estudio", titulo: "Estudio bíblico de la congregación", min: 30, ref: "wcg cap. 24" }
    ]
  },
  {
    id: "2027-02-08", fecha: "2027-02-08", titulo: "8-14 de febrero", lecturaSemanal: "Ezequiel 21, 22",
    canciones: [122, 104, 114], tipoSemana: "normal",
    partes: [
      { n: 1, sec: "T", tipo: "tesoros", titulo: "“Mantente moralmente limpio en un mundo moralmente sucio”", min: 10 },
      { n: 2, sec: "T", tipo: "perlas", titulo: "Busquemos perlas escondidas", min: 10 },
      { n: 3, sec: "T", tipo: "lectura", titulo: "Lectura de la Biblia", min: 4, ref: "Eze 22:1-12" },
      { n: 4, sec: "M", tipo: "demo", titulo: "Empecemos conversaciones", min: 3, amb: "Predicación pública", familia: true },
      { n: 5, sec: "M", tipo: "demo", titulo: "Hagamos revisitas", min: 4, amb: "De casa en casa" },
      { n: 6, sec: "M", tipo: "demo", titulo: "Expliquemos nuestras creencias", min: 5, amb: "Escenificación", familia: true },
      { n: 7, sec: "V", tipo: "vida", titulo: "“Que nada te impida servirle a Jehová con una conciencia limpia”", min: 15 },
      { n: 8, sec: "V", tipo: "estudio", titulo: "Estudio bíblico de la congregación", min: 30, ref: "wcg cap. 25" }
    ]
  },
  {
    id: "2027-02-15", fecha: "2027-02-15", titulo: "15-21 de febrero", lecturaSemanal: "Ezequiel 23, 24",
    canciones: [49, 73, 124], tipoSemana: "normal",
    partes: [
      { n: 1, sec: "T", tipo: "tesoros", titulo: "“¿Qué aprendemos de la historia de Oholá y Oholibá?”", min: 10 },
      { n: 2, sec: "T", tipo: "perlas", titulo: "Busquemos perlas escondidas", min: 10 },
      { n: 3, sec: "T", tipo: "lectura", titulo: "Lectura de la Biblia", min: 4, ref: "Eze 23:36-45" },
      { n: 4, sec: "M", tipo: "demo", titulo: "Empecemos conversaciones", min: 3, amb: "De casa en casa", familia: true },
      { n: 5, sec: "M", tipo: "demo", titulo: "Hagamos revisitas", min: 4, amb: "Predicación informal" },
      { n: 6, sec: "M", tipo: "discurso_est", titulo: "Discurso", min: 5, amb: "¿Qué dice la Biblia sobre la veneración de imágenes?" },
      { n: 7, sec: "V", tipo: "vida", titulo: "Informe de servicio anual", min: 15 },
      { n: 8, sec: "V", tipo: "estudio", titulo: "Estudio bíblico de la congregación", min: 30, ref: "wcg cap. 26" }
    ]
  },
  {
    id: "2027-02-22", fecha: "2027-02-22", titulo: "22-28 de febrero", lecturaSemanal: "Ezequiel 25, 26",
    canciones: [107, 64, 35], tipoSemana: "normal",
    partes: [
      { n: 1, sec: "T", tipo: "tesoros", titulo: "“Aprendamos de cómo los israelitas trataron a otras naciones”", min: 10 },
      { n: 2, sec: "T", tipo: "perlas", titulo: "Busquemos perlas escondidas", min: 10 },
      { n: 3, sec: "T", tipo: "lectura", titulo: "Lectura de la Biblia", min: 4, ref: "Eze 25:1-11" },
      { n: 4, sec: "M", tipo: "presidente_parte", titulo: "Hagamos discípulos", min: 2, amb: "Discurso a cargo del presidente" },
      { n: 5, sec: "M", tipo: "demo", titulo: "Hagamos discípulos", min: 3, amb: "Demostración" },
      { n: 6, sec: "M", tipo: "demo", titulo: "Hagamos discípulos", min: 3, amb: "Demostración" },
      { n: 7, sec: "M", tipo: "demo", titulo: "Hagamos discípulos", min: 4, amb: "Demostración" },
      { n: 8, sec: "V", tipo: "necesidades", titulo: "Necesidades de la congregación", min: 10 },
      { n: 9, sec: "V", tipo: "anciano", titulo: "“El sábado 27 de febrero comienza la campaña de la Conmemoración”", min: 5, amb: "Superintendente de servicio" },
      { n: 10, sec: "V", tipo: "estudio", titulo: "Estudio bíblico de la congregación", min: 30, ref: "wcg cap. 27" }
    ]
  }
];
