// Generado directamente desde data/manantial-carreras.csv y data/manantial-perfiles.csv
// Compatible con <script defer> (file://) y Node.js (UMD)
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.RumboData = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  const CURSOS_CNEB = [
    "Matemática",
    "Comunicación",
    "Ciencia y Tecnología",
    "Ciencias Sociales",
    "Inglés",
    "Arte y Cultura",
    "Educación para el Trabajo"
  ];
  const CARRERAS = [
  {
    "id": "C01",
    "nombre": "Ingeniería de Sistemas",
    "tipo": "Carrera universitaria",
    "area": "Tecnología",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2200,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Matemática",
      "Inglés"
    ],
    "intereses_afines": [
      "tecnología",
      "resolver problemas"
    ],
    "salidas_laborales": [
      "Desarrollo de software",
      "Análisis de sistemas",
      "Gestión de proyectos TI"
    ]
  },
  {
    "id": "C02",
    "nombre": "Ciencia de Datos",
    "tipo": "Carrera universitaria",
    "area": "Tecnología",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2400,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Matemática",
      "Ciencia y Tecnología"
    ],
    "intereses_afines": [
      "datos",
      "investigar",
      "tecnología"
    ],
    "salidas_laborales": [
      "Análisis de datos",
      "Ciencia de datos",
      "Análisis de negocios"
    ]
  },
  {
    "id": "C03",
    "nombre": "Ingeniería de Software",
    "tipo": "Carrera universitaria",
    "area": "Tecnología",
    "duracion_anios": 5,
    "pension_min": 900,
    "pension_max": 2500,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Matemática",
      "Inglés"
    ],
    "intereses_afines": [
      "programar",
      "crear aplicaciones"
    ],
    "salidas_laborales": [
      "Desarrollo web o móvil",
      "Control de calidad",
      "Arquitectura de software"
    ]
  },
  {
    "id": "C04",
    "nombre": "Ciberseguridad",
    "tipo": "Carrera universitaria",
    "area": "Tecnología",
    "duracion_anios": 5,
    "pension_min": 900,
    "pension_max": 2400,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Matemática",
      "Inglés"
    ],
    "intereses_afines": [
      "seguridad digital",
      "investigar",
      "tecnología"
    ],
    "salidas_laborales": [
      "Análisis de seguridad",
      "Auditoría de sistemas",
      "Respuesta a incidentes"
    ]
  },
  {
    "id": "C05",
    "nombre": "Ingeniería Electrónica",
    "tipo": "Carrera universitaria",
    "area": "Ingeniería",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2200,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Matemática",
      "Ciencia y Tecnología"
    ],
    "intereses_afines": [
      "circuitos",
      "robótica",
      "armar cosas"
    ],
    "salidas_laborales": [
      "Diseño electrónico",
      "Automatización",
      "Telecomunicaciones"
    ]
  },
  {
    "id": "C06",
    "nombre": "Ingeniería Industrial",
    "tipo": "Carrera universitaria",
    "area": "Ingeniería",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2300,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Matemática",
      "Ciencia y Tecnología"
    ],
    "intereses_afines": [
      "organizar",
      "mejorar procesos",
      "negocios"
    ],
    "salidas_laborales": [
      "Mejora de procesos",
      "Logística",
      "Producción"
    ]
  },
  {
    "id": "C07",
    "nombre": "Ingeniería Civil",
    "tipo": "Carrera universitaria",
    "area": "Ingeniería",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2400,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Matemática",
      "Ciencia y Tecnología"
    ],
    "intereses_afines": [
      "construcción",
      "diseño",
      "trabajo de campo"
    ],
    "salidas_laborales": [
      "Obras",
      "Proyectos",
      "Supervisión"
    ]
  },
  {
    "id": "C08",
    "nombre": "Ingeniería Mecánica",
    "tipo": "Carrera universitaria",
    "area": "Ingeniería",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2200,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Matemática",
      "Ciencia y Tecnología"
    ],
    "intereses_afines": [
      "máquinas",
      "armar cosas"
    ],
    "salidas_laborales": [
      "Mantenimiento",
      "Diseño mecánico",
      "Energía"
    ]
  },
  {
    "id": "C09",
    "nombre": "Ingeniería Ambiental",
    "tipo": "Carrera universitaria",
    "area": "Ingeniería",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 1900,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Ciencia y Tecnología",
      "Matemática"
    ],
    "intereses_afines": [
      "medio ambiente",
      "naturaleza",
      "investigar"
    ],
    "salidas_laborales": [
      "Gestión ambiental",
      "Consultoría",
      "Fiscalización"
    ]
  },
  {
    "id": "C10",
    "nombre": "Ingeniería de Minas",
    "tipo": "Carrera universitaria",
    "area": "Ingeniería",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2300,
    "requisitos": "Secundaria completa; examen de admisión; examen médico para prácticas",
    "cursos_relacionados": [
      "Matemática",
      "Ciencia y Tecnología"
    ],
    "intereses_afines": [
      "trabajo de campo",
      "naturaleza",
      "máquinas"
    ],
    "salidas_laborales": [
      "Operaciones mineras",
      "Seguridad",
      "Planeamiento de mina"
    ]
  },
  {
    "id": "C11",
    "nombre": "Medicina Humana",
    "tipo": "Carrera universitaria",
    "area": "Salud",
    "duracion_anios": 7,
    "pension_min": 0,
    "pension_max": 4500,
    "requisitos": "Secundaria completa; examen de admisión muy competitivo",
    "cursos_relacionados": [
      "Ciencia y Tecnología",
      "Comunicación"
    ],
    "intereses_afines": [
      "salud",
      "ayudar a personas",
      "investigar"
    ],
    "salidas_laborales": [
      "Medicina general",
      "Especialidades",
      "Salud pública"
    ]
  },
  {
    "id": "C12",
    "nombre": "Enfermería",
    "tipo": "Carrera universitaria",
    "area": "Salud",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 1800,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Ciencia y Tecnología",
      "Comunicación"
    ],
    "intereses_afines": [
      "salud",
      "ayudar a personas"
    ],
    "salidas_laborales": [
      "Hospitales y clínicas",
      "Salud comunitaria",
      "Salud ocupacional"
    ]
  },
  {
    "id": "C13",
    "nombre": "Psicología",
    "tipo": "Carrera universitaria",
    "area": "Salud",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2000,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Comunicación",
      "Ciencias Sociales"
    ],
    "intereses_afines": [
      "escuchar",
      "ayudar a personas",
      "investigar"
    ],
    "salidas_laborales": [
      "Psicología clínica",
      "Psicología educativa",
      "Recursos humanos"
    ]
  },
  {
    "id": "C14",
    "nombre": "Odontología",
    "tipo": "Carrera universitaria",
    "area": "Salud",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 3000,
    "requisitos": "Secundaria completa; examen de admisión; costo de instrumental",
    "cursos_relacionados": [
      "Ciencia y Tecnología"
    ],
    "intereses_afines": [
      "salud",
      "trabajo manual de precisión"
    ],
    "salidas_laborales": [
      "Consultorio",
      "Clínicas",
      "Salud pública"
    ]
  },
  {
    "id": "C15",
    "nombre": "Nutrición y Dietética",
    "tipo": "Carrera universitaria",
    "area": "Salud",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 1900,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Ciencia y Tecnología"
    ],
    "intereses_afines": [
      "salud",
      "deporte",
      "alimentación"
    ],
    "salidas_laborales": [
      "Nutrición clínica",
      "Nutrición deportiva",
      "Industria alimentaria"
    ]
  },
  {
    "id": "C16",
    "nombre": "Administración",
    "tipo": "Carrera universitaria",
    "area": "Negocios",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2100,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Matemática",
      "Comunicación"
    ],
    "intereses_afines": [
      "liderar",
      "negocios",
      "organizar"
    ],
    "salidas_laborales": [
      "Gestión de empresas",
      "Emprendimiento",
      "Operaciones"
    ]
  },
  {
    "id": "C17",
    "nombre": "Contabilidad",
    "tipo": "Carrera universitaria",
    "area": "Negocios",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 1800,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Matemática"
    ],
    "intereses_afines": [
      "orden",
      "números"
    ],
    "salidas_laborales": [
      "Contabilidad",
      "Auditoría",
      "Tributación"
    ]
  },
  {
    "id": "C18",
    "nombre": "Economía",
    "tipo": "Carrera universitaria",
    "area": "Negocios",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2500,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Matemática",
      "Ciencias Sociales"
    ],
    "intereses_afines": [
      "analizar",
      "datos",
      "sociedad"
    ],
    "salidas_laborales": [
      "Análisis económico",
      "Banca",
      "Sector público"
    ]
  },
  {
    "id": "C19",
    "nombre": "Marketing",
    "tipo": "Carrera universitaria",
    "area": "Negocios",
    "duracion_anios": 5,
    "pension_min": 700,
    "pension_max": 2400,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Comunicación",
      "Arte y Cultura"
    ],
    "intereses_afines": [
      "creatividad",
      "negocios",
      "redes sociales"
    ],
    "salidas_laborales": [
      "Marketing digital",
      "Investigación de mercados",
      "Gestión de marca"
    ]
  },
  {
    "id": "C20",
    "nombre": "Negocios Internacionales",
    "tipo": "Carrera universitaria",
    "area": "Negocios",
    "duracion_anios": 5,
    "pension_min": 700,
    "pension_max": 2500,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Inglés",
      "Matemática"
    ],
    "intereses_afines": [
      "idiomas",
      "negocios",
      "viajar"
    ],
    "salidas_laborales": [
      "Comercio exterior",
      "Aduanas",
      "Ventas internacionales"
    ]
  },
  {
    "id": "C21",
    "nombre": "Derecho",
    "tipo": "Carrera universitaria",
    "area": "Sociales y comunicación",
    "duracion_anios": 6,
    "pension_min": 0,
    "pension_max": 2200,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Comunicación",
      "Ciencias Sociales"
    ],
    "intereses_afines": [
      "debatir",
      "leer",
      "justicia"
    ],
    "salidas_laborales": [
      "Abogacía",
      "Asesoría legal",
      "Sector público"
    ]
  },
  {
    "id": "C22",
    "nombre": "Ciencias de la Comunicación",
    "tipo": "Carrera universitaria",
    "area": "Sociales y comunicación",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2200,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Comunicación",
      "Arte y Cultura"
    ],
    "intereses_afines": [
      "contar historias",
      "medios",
      "creatividad"
    ],
    "salidas_laborales": [
      "Periodismo",
      "Comunicación corporativa",
      "Producción audiovisual"
    ]
  },
  {
    "id": "C23",
    "nombre": "Educación",
    "tipo": "Carrera universitaria",
    "area": "Sociales y comunicación",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 1200,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Comunicación",
      "Ciencias Sociales"
    ],
    "intereses_afines": [
      "enseñar",
      "ayudar a personas"
    ],
    "salidas_laborales": [
      "Docencia",
      "Tutoría",
      "Diseño de materiales"
    ]
  },
  {
    "id": "C24",
    "nombre": "Trabajo Social",
    "tipo": "Carrera universitaria",
    "area": "Sociales y comunicación",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 1300,
    "requisitos": "Secundaria completa; examen de admisión",
    "cursos_relacionados": [
      "Ciencias Sociales",
      "Comunicación"
    ],
    "intereses_afines": [
      "ayudar a personas",
      "comunidad"
    ],
    "salidas_laborales": [
      "Programas sociales",
      "Salud",
      "Recursos humanos"
    ]
  },
  {
    "id": "C25",
    "nombre": "Arquitectura",
    "tipo": "Carrera universitaria",
    "area": "Arte y diseño",
    "duracion_anios": 5,
    "pension_min": 0,
    "pension_max": 2700,
    "requisitos": "Secundaria completa; examen de admisión y de aptitud",
    "cursos_relacionados": [
      "Arte y Cultura",
      "Matemática"
    ],
    "intereses_afines": [
      "dibujar",
      "diseño",
      "construcción"
    ],
    "salidas_laborales": [
      "Diseño arquitectónico",
      "Urbanismo",
      "Supervisión"
    ]
  },
  {
    "id": "C26",
    "nombre": "Diseño Gráfico",
    "tipo": "Carrera universitaria",
    "area": "Arte y diseño",
    "duracion_anios": 5,
    "pension_min": 600,
    "pension_max": 2300,
    "requisitos": "Secundaria completa; algunas instituciones piden prueba de aptitud",
    "cursos_relacionados": [
      "Arte y Cultura",
      "Comunicación"
    ],
    "intereses_afines": [
      "dibujar",
      "creatividad",
      "diseño"
    ],
    "salidas_laborales": [
      "Diseño de marca",
      "Diseño digital",
      "Ilustración"
    ]
  },
  {
    "id": "C27",
    "nombre": "Desarrollo de Software",
    "tipo": "Programa técnico",
    "area": "Tecnología",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 900,
    "requisitos": "Secundaria completa; evaluación de ingreso",
    "cursos_relacionados": [
      "Matemática",
      "Inglés"
    ],
    "intereses_afines": [
      "programar",
      "crear aplicaciones"
    ],
    "salidas_laborales": [
      "Programación",
      "Soporte de aplicaciones",
      "Pruebas de software"
    ]
  },
  {
    "id": "C28",
    "nombre": "Redes y Computación en la Nube",
    "tipo": "Programa técnico",
    "area": "Tecnología",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 900,
    "requisitos": "Secundaria completa; evaluación de ingreso",
    "cursos_relacionados": [
      "Matemática",
      "Inglés"
    ],
    "intereses_afines": [
      "tecnología",
      "redes",
      "armar cosas"
    ],
    "salidas_laborales": [
      "Administración de redes",
      "Soporte en la nube",
      "Infraestructura"
    ]
  },
  {
    "id": "C29",
    "nombre": "Soporte de Tecnologías de la Información",
    "tipo": "Programa técnico",
    "area": "Tecnología",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 700,
    "requisitos": "Secundaria completa",
    "cursos_relacionados": [
      "Matemática",
      "Educación para el Trabajo"
    ],
    "intereses_afines": [
      "reparar equipos",
      "ayudar a personas"
    ],
    "salidas_laborales": [
      "Mesa de ayuda",
      "Soporte técnico",
      "Mantenimiento"
    ]
  },
  {
    "id": "C30",
    "nombre": "Diseño y Desarrollo Web",
    "tipo": "Programa técnico",
    "area": "Tecnología",
    "duracion_anios": 3,
    "pension_min": 350,
    "pension_max": 900,
    "requisitos": "Secundaria completa",
    "cursos_relacionados": [
      "Arte y Cultura",
      "Inglés"
    ],
    "intereses_afines": [
      "diseño",
      "programar"
    ],
    "salidas_laborales": [
      "Desarrollo web",
      "Maquetación",
      "Diseño de interfaces"
    ]
  },
  {
    "id": "C31",
    "nombre": "Electrónica y Automatización Industrial",
    "tipo": "Programa técnico",
    "area": "Industria",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 1000,
    "requisitos": "Secundaria completa; evaluación de ingreso",
    "cursos_relacionados": [
      "Matemática",
      "Ciencia y Tecnología"
    ],
    "intereses_afines": [
      "robótica",
      "armar cosas",
      "máquinas"
    ],
    "salidas_laborales": [
      "Automatización",
      "Instrumentación",
      "Mantenimiento"
    ]
  },
  {
    "id": "C32",
    "nombre": "Mecatrónica Automotriz",
    "tipo": "Programa técnico",
    "area": "Industria",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 1100,
    "requisitos": "Secundaria completa; evaluación de ingreso",
    "cursos_relacionados": [
      "Ciencia y Tecnología",
      "Educación para el Trabajo"
    ],
    "intereses_afines": [
      "autos",
      "reparar equipos",
      "máquinas"
    ],
    "salidas_laborales": [
      "Diagnóstico automotriz",
      "Talleres",
      "Concesionarios"
    ]
  },
  {
    "id": "C33",
    "nombre": "Electricidad Industrial",
    "tipo": "Programa técnico",
    "area": "Industria",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 900,
    "requisitos": "Secundaria completa",
    "cursos_relacionados": [
      "Matemática",
      "Ciencia y Tecnología"
    ],
    "intereses_afines": [
      "instalaciones",
      "trabajo manual de precisión"
    ],
    "salidas_laborales": [
      "Instalaciones eléctricas",
      "Mantenimiento",
      "Energía"
    ]
  },
  {
    "id": "C34",
    "nombre": "Enfermería Técnica",
    "tipo": "Programa técnico",
    "area": "Salud",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 700,
    "requisitos": "Secundaria completa; examen médico para prácticas",
    "cursos_relacionados": [
      "Ciencia y Tecnología"
    ],
    "intereses_afines": [
      "salud",
      "ayudar a personas"
    ],
    "salidas_laborales": [
      "Clínicas y postas",
      "Cuidado de pacientes",
      "Campañas de salud"
    ]
  },
  {
    "id": "C35",
    "nombre": "Gastronomía",
    "tipo": "Programa técnico",
    "area": "Servicios",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 1500,
    "requisitos": "Secundaria completa; costo de insumos y uniforme",
    "cursos_relacionados": [
      "Educación para el Trabajo",
      "Arte y Cultura"
    ],
    "intereses_afines": [
      "cocinar",
      "creatividad",
      "emprender"
    ],
    "salidas_laborales": [
      "Cocina",
      "Pastelería",
      "Negocio propio"
    ]
  },
  {
    "id": "C36",
    "nombre": "Administración de Empresas (técnica)",
    "tipo": "Programa técnico",
    "area": "Negocios",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 800,
    "requisitos": "Secundaria completa",
    "cursos_relacionados": [
      "Matemática",
      "Comunicación"
    ],
    "intereses_afines": [
      "organizar",
      "negocios",
      "emprender"
    ],
    "salidas_laborales": [
      "Asistencia administrativa",
      "Ventas",
      "Negocio propio"
    ]
  },
  {
    "id": "C37",
    "nombre": "Contabilidad (técnica)",
    "tipo": "Programa técnico",
    "area": "Negocios",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 700,
    "requisitos": "Secundaria completa",
    "cursos_relacionados": [
      "Matemática"
    ],
    "intereses_afines": [
      "orden",
      "números"
    ],
    "salidas_laborales": [
      "Asistencia contable",
      "Caja",
      "Planillas"
    ]
  },
  {
    "id": "C38",
    "nombre": "Logística y Operaciones",
    "tipo": "Programa técnico",
    "area": "Negocios",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 900,
    "requisitos": "Secundaria completa",
    "cursos_relacionados": [
      "Matemática",
      "Educación para el Trabajo"
    ],
    "intereses_afines": [
      "organizar",
      "resolver problemas"
    ],
    "salidas_laborales": [
      "Almacén",
      "Despacho",
      "Compras"
    ]
  },
  {
    "id": "C39",
    "nombre": "Marketing Digital y Publicidad",
    "tipo": "Programa técnico",
    "area": "Arte y diseño",
    "duracion_anios": 3,
    "pension_min": 350,
    "pension_max": 1100,
    "requisitos": "Secundaria completa",
    "cursos_relacionados": [
      "Comunicación",
      "Arte y Cultura"
    ],
    "intereses_afines": [
      "redes sociales",
      "creatividad"
    ],
    "salidas_laborales": [
      "Gestión de redes",
      "Creación de contenido",
      "Campañas digitales"
    ]
  },
  {
    "id": "C40",
    "nombre": "Turismo y Hotelería",
    "tipo": "Programa técnico",
    "area": "Servicios",
    "duracion_anios": 3,
    "pension_min": 0,
    "pension_max": 900,
    "requisitos": "Secundaria completa",
    "cursos_relacionados": [
      "Inglés",
      "Ciencias Sociales"
    ],
    "intereses_afines": [
      "idiomas",
      "atender personas",
      "viajar"
    ],
    "salidas_laborales": [
      "Guiado turístico",
      "Hoteles",
      "Agencias de viaje"
    ]
  }
];
  const PERFILES = [
  {
    "id": "P01",
    "edad": 16,
    "grado": "5.° de secundaria",
    "ciudad": "Lima",
    "intereses": [
      "tecnología",
      "programar",
      "videojuegos"
    ],
    "fortalezas": [
      "lógica",
      "paciencia"
    ],
    "notas": {
      "Matemática": "AD",
      "Comunicación": "A",
      "Ciencia y Tecnología": "A",
      "Ciencias Sociales": "B",
      "Inglés": "A",
      "Arte y Cultura": "B",
      "Educación para el Trabajo": "B"
    },
    "presupuesto": 800,
    "preferencia": "carrera corta para trabajar pronto",
    "preocupacion": "que la universidad sea muy cara"
  },
  {
    "id": "P02",
    "edad": 15,
    "grado": "4.° de secundaria",
    "ciudad": "Arequipa",
    "intereses": [
      "salud",
      "ayudar a personas",
      "deporte"
    ],
    "fortalezas": [
      "empatía",
      "constancia"
    ],
    "notas": {
      "Matemática": "B",
      "Comunicación": "A",
      "Ciencia y Tecnología": "AD",
      "Ciencias Sociales": "A",
      "Inglés": "B",
      "Arte y Cultura": "B",
      "Educación para el Trabajo": "A"
    },
    "presupuesto": 1500,
    "preferencia": "universidad",
    "preocupacion": "no saber si aguantará una carrera larga"
  },
  {
    "id": "P03",
    "edad": 17,
    "grado": "5.° de secundaria",
    "ciudad": "Trujillo",
    "intereses": [
      "dibujar",
      "diseño",
      "redes sociales"
    ],
    "fortalezas": [
      "creatividad",
      "comunicación visual"
    ],
    "notas": {
      "Matemática": "C",
      "Comunicación": "A",
      "Ciencia y Tecnología": "B",
      "Ciencias Sociales": "A",
      "Inglés": "B",
      "Arte y Cultura": "AD",
      "Educación para el Trabajo": "A"
    },
    "presupuesto": 600,
    "preferencia": "algo creativo con salida laboral",
    "preocupacion": "que en casa piensen que el arte no da trabajo"
  },
  {
    "id": "P04",
    "edad": 16,
    "grado": "5.° de secundaria",
    "ciudad": "Cusco",
    "intereses": [
      "idiomas",
      "viajar",
      "atender personas"
    ],
    "fortalezas": [
      "sociabilidad",
      "inglés"
    ],
    "notas": {
      "Matemática": "B",
      "Comunicación": "A",
      "Ciencia y Tecnología": "B",
      "Ciencias Sociales": "AD",
      "Inglés": "AD",
      "Arte y Cultura": "A",
      "Educación para el Trabajo": "B"
    },
    "presupuesto": 500,
    "preferencia": "estudiar cerca de casa",
    "preocupacion": "el costo de mudarse"
  },
  {
    "id": "P05",
    "edad": 16,
    "grado": "5.° de secundaria",
    "ciudad": "Piura",
    "intereses": [
      "negocios",
      "emprender",
      "liderar"
    ],
    "fortalezas": [
      "organización",
      "iniciativa"
    ],
    "notas": {
      "Matemática": "A",
      "Comunicación": "A",
      "Ciencia y Tecnología": "B",
      "Ciencias Sociales": "A",
      "Inglés": "B",
      "Arte y Cultura": "B",
      "Educación para el Trabajo": "AD"
    },
    "presupuesto": 1200,
    "preferencia": "trabajar y estudiar a la vez",
    "preocupacion": "elegir mal y perder dinero"
  },
  {
    "id": "P06",
    "edad": 15,
    "grado": "4.° de secundaria",
    "ciudad": "Huancayo",
    "intereses": [
      "máquinas",
      "reparar equipos",
      "autos"
    ],
    "fortalezas": [
      "trabajo manual",
      "resolver problemas"
    ],
    "notas": {
      "Matemática": "B",
      "Comunicación": "C",
      "Ciencia y Tecnología": "B",
      "Ciencias Sociales": "B",
      "Inglés": "C",
      "Arte y Cultura": "B",
      "Educación para el Trabajo": "AD"
    },
    "presupuesto": 400,
    "preferencia": "programa técnico",
    "preocupacion": "que su rendimiento en letras no alcance"
  },
  {
    "id": "P07",
    "edad": 17,
    "grado": "5.° de secundaria",
    "ciudad": "Iquitos",
    "intereses": [
      "medio ambiente",
      "naturaleza",
      "investigar"
    ],
    "fortalezas": [
      "curiosidad",
      "observación"
    ],
    "notas": {
      "Matemática": "A",
      "Comunicación": "A",
      "Ciencia y Tecnología": "AD",
      "Ciencias Sociales": "A",
      "Inglés": "B",
      "Arte y Cultura": "B",
      "Educación para el Trabajo": "B"
    },
    "presupuesto": 900,
    "preferencia": "universidad pública",
    "preocupacion": "que no haya la carrera en su ciudad"
  },
  {
    "id": "P08",
    "edad": 16,
    "grado": "5.° de secundaria",
    "ciudad": "Chiclayo",
    "intereses": [
      "debatir",
      "leer",
      "sociedad"
    ],
    "fortalezas": [
      "argumentación",
      "redacción"
    ],
    "notas": {
      "Matemática": "B",
      "Comunicación": "AD",
      "Ciencia y Tecnología": "B",
      "Ciencias Sociales": "AD",
      "Inglés": "A",
      "Arte y Cultura": "B",
      "Educación para el Trabajo": "B"
    },
    "presupuesto": 1800,
    "preferencia": "universidad",
    "preocupacion": "la presión familiar por estudiar medicina"
  },
  {
    "id": "P09",
    "edad": 17,
    "grado": "5.° de secundaria",
    "ciudad": "Puno",
    "intereses": [
      "números",
      "orden",
      "analizar"
    ],
    "fortalezas": [
      "cálculo",
      "responsabilidad"
    ],
    "notas": {
      "Matemática": "AD",
      "Comunicación": "B",
      "Ciencia y Tecnología": "A",
      "Ciencias Sociales": "A",
      "Inglés": "C",
      "Arte y Cultura": "C",
      "Educación para el Trabajo": "A"
    },
    "presupuesto": 300,
    "preferencia": "opción pública o con beca",
    "preocupacion": "no poder pagar pensión"
  },
  {
    "id": "P10",
    "edad": 15,
    "grado": "4.° de secundaria",
    "ciudad": "Lima",
    "intereses": [
      "música",
      "videos",
      "varias cosas"
    ],
    "fortalezas": [
      "creatividad",
      "curiosidad"
    ],
    "notas": {
      "Matemática": "B",
      "Comunicación": "B",
      "Ciencia y Tecnología": "B",
      "Ciencias Sociales": "B",
      "Inglés": "B",
      "Arte y Cultura": "A",
      "Educación para el Trabajo": "B"
    },
    "presupuesto": 1000,
    "preferencia": "todavía no sabe",
    "preocupacion": "sentir que todos ya decidieron menos él o ella"
  }
];
  return { CURSOS_CNEB, CARRERAS, PERFILES };
});
