// Motor de scoring explicable y generador de orientación en español simple
// Compatible con <script defer> (file://) y Node.js (UMD)
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    const data = require("./data.js");
    module.exports = factory(data);
  } else {
    root.RumboEngine = factory(root.RumboData);
  }
})(typeof self !== "undefined" ? self : this, function (RumboData) {
  const GRADE_POINTS = { AD: 4, A: 3, B: 2, C: 1 };
  const GRADE_RANGES = { AD: "18–20", A: "14–17", B: "11–13", C: "0–10" };

  function formatGrade(grade) {
    return GRADE_RANGES[grade] ? `${grade} · ${GRADE_RANGES[grade]}` : String(grade || "");
  }

  const SYNONYMS = {
    videojuegos: ["programar", "crear aplicaciones", "tecnologia", "desarrollo web", "software"],
    programar: ["programar", "crear aplicaciones", "tecnologia", "software", "desarrollo web"],
    tecnologia: ["tecnologia", "programar", "redes", "datos", "seguridad digital"],
    dibujar: ["dibujar", "diseno", "creatividad", "ilustracion"],
    diseno: ["diseno", "dibujar", "creatividad", "diseno digital", "interfaces"],
    "redes sociales": ["redes sociales", "creatividad", "medios", "contar historias", "campanas digitales", "gestion de redes"],
    videos: ["medios", "contar historias", "creatividad", "produccion audiovisual", "redes sociales", "diseno digital"],
    musica: ["creatividad", "medios", "contar historias", "arte"],
    "varias cosas": ["creatividad", "medios", "diseno", "tecnologia", "comunicacion"],
    "comunicacion visual": ["diseno", "dibujar", "creatividad", "diseno digital", "medios"],
    creatividad: ["creatividad", "diseno", "contar historias", "medios", "redes sociales"],
    curiosidad: ["investigar", "medios", "creatividad"],
    "varias cosas": ["creatividad", "medios", "diseno", "comunicacion"],
    idiomas: ["idiomas", "viajar", "atender personas"],
    ingles: ["idiomas", "viajar", "tecnologia"],
    viajar: ["viajar", "idiomas", "atender personas", "trabajo de campo"],
    "atender personas": ["atender personas", "ayudar a personas", "comunidad", "idiomas"],
    sociabilidad: ["atender personas", "ayudar a personas", "comunidad", "liderar"],
    negocios: ["negocios", "emprender", "liderar", "organizar", "mejorar procesos"],
    emprender: ["emprender", "negocios", "liderar", "negocio propio"],
    liderar: ["liderar", "negocios", "organizar", "gestion de empresas"],
    organizacion: ["organizar", "mejorar procesos", "orden", "negocios"],
    iniciativa: ["emprender", "liderar", "negocios", "organizar"],
    maquinas: ["maquinas", "armar cosas", "reparar equipos", "robotica", "autos", "instalaciones"],
    "reparar equipos": ["reparar equipos", "maquinas", "autos", "soporte tecnico", "mantenimiento"],
    autos: ["autos", "maquinas", "reparar equipos", "diagnostico automotriz"],
    "trabajo manual": ["armar cosas", "trabajo manual de precision", "reparar equipos", "instalaciones", "maquinas"],
    "resolver problemas": ["resolver problemas", "programar", "tecnologia", "reparar equipos", "organizar"],
    "medio ambiente": ["medio ambiente", "naturaleza", "investigar", "gestion ambiental"],
    naturaleza: ["naturaleza", "medio ambiente", "trabajo de campo", "investigar"],
    investigar: ["investigar", "datos", "analizar", "medio ambiente"],
    observacion: ["investigar", "analizar", "medio ambiente", "datos"],
    debatir: ["debatir", "justicia", "leer", "contar historias"],
    leer: ["leer", "debatir", "justicia", "contar historias", "investigar"],
    sociedad: ["justicia", "medios", "sociedad", "escuchar"],
    argumentacion: ["debatir", "leer", "justicia", "contar historias"],
    redaccion: ["contar historias", "medios", "leer", "debatir", "comunicacion"],
    numeros: ["numeros", "orden", "analizar", "datos", "calculo"],
    orden: ["orden", "numeros", "organizar", "contabilidad"],
    analizar: ["analizar", "datos", "numeros", "investigar"],
    calculo: ["numeros", "orden", "analizar"],
    responsabilidad: ["orden", "numeros", "ayudar a personas", "organizar"],
    salud: ["salud", "ayudar a personas", "deporte", "alimentacion"],
    "ayudar a personas": ["ayudar a personas", "salud", "comunidad", "escuchar", "ensenar"],
    empatia: ["ayudar a personas", "escuchar", "salud", "comunidad"],
    constancia: ["salud", "investigar", "orden", "ayudar a personas"],
    deporte: ["deporte", "salud", "alimentacion"],
    logica: ["programar", "tecnologia", "resolver problemas", "datos", "numeros"],
    paciencia: ["programar", "reparar equipos", "ensenar"],
  };

  const BRIDGE_SUGGESTIONS = {
    C27: { toId: "C01", reason: "Puedes empezar trabajando a los 3 años en Desarrollo de Software y luego convalidar hacia Ingeniería de Sistemas." },
    C30: { toId: "C26", reason: "Puedes empezar en Diseño y Desarrollo Web (3 años) para generar ingresos rápido y luego ampliar a Diseño Gráfico o Software." },
    C36: { toId: "C16", reason: "Administración de Empresas (técnica) te permite trabajar pronto y después convalidar la carrera universitaria de Administración." },
    C37: { toId: "C17", reason: "Contabilidad técnica (3 años, con opción pública S/ 0) te da salida rápida y base directa para Contabilidad universitaria." },
    C34: { toId: "C12", reason: "Enfermería Técnica te inserta en el sector salud en 3 años y puede ser el primer paso hacia Enfermería universitaria." },
    C31: { toId: "C05", reason: "Electrónica y Automatización Industrial (3 años) conecta de forma natural con Ingeniería Electrónica si luego deseas título universitario." },
  };

  const TECH_WEEK_STEPS = {
    Tecnología: "Prueba un reto corto gratuito de programación o fundamentos cloud (como rutas iniciales tipo AWS re/Start) y mira 2 videos sobre un día real en esta carrera.",
    Ingeniería: "Conversa con un egresado o mira proyectos reales de diseño y campo en Perú para ver cómo se usa la matemática en problemas cotidianos.",
    Salud: "Lee la malla curricular de los primeros 2 años y conversa con un profesional de posta, clínica u hospital sobre su rutina diaria.",
    Negocios: "Analiza un emprendimiento cercano de tu barrio o ciudad: cómo vende, cuánto gasta y qué problema resuelve.",
    "Sociales y comunicación": "Elige un tema actual de tu ciudad y prepara una nota corta o argumento de 1 minuto para probar si disfrutas investigar y comunicar.",
    "Arte y diseño": "Arma 2 piezas simples (un afiche, rediseño o mini sitio en papel/Canva) para un negocio local y pide feedback real.",
    Industria: "Visita un taller, instituto técnico público o mira una demostración de diagnóstico/automatización para ver las herramientas reales de trabajo.",
    Servicios: "Observa cómo funciona la atención al cliente o gestión en un negocio local de turismo o gastronomía y anota qué mejorarías.",
  };

  function norm(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function expandList(items) {
    const terms = new Set();
    (items || []).forEach((item) => {
      const n = norm(item);
      if (!n) return;
      terms.add(n);
      Object.keys(SYNONYMS).forEach((key) => {
        if (n.includes(key) || key.includes(n)) {
          SYNONYMS[key].forEach((syn) => terms.add(norm(syn)));
        }
      });
      n.split(" ").forEach((w) => {
        if (w.length >= 4) terms.add(w);
      });
    });
    return Array.from(terms);
  }

  function expandStudentTerms(profile) {
    return {
      core: expandList(profile.intereses),
      strengths: expandList(profile.fortalezas),
    };
  }

  function scoreInterests(career, studentTerms, profile) {
    const careerInterests = career.intereses_afines.map(norm);
    const careerOutputs = career.salidas_laborales.map(norm);
    const matchedInterests = [];
    let coreHits = 0;
    let strengthOnlyHits = 0;
    const matchedOutputs = [];

    careerInterests.forEach((ci, idx) => {
      const coreHit = studentTerms.core.some((t) => ci.includes(t) || t.includes(ci));
      const strHit = studentTerms.strengths.some((t) => ci.includes(t) || t.includes(ci));
      if (coreHit) {
        coreHits += 1;
        matchedInterests.push(career.intereses_afines[idx]);
      } else if (strHit) {
        strengthOnlyHits += 0.45;
        matchedInterests.push(career.intereses_afines[idx]);
      }
    });

    careerOutputs.forEach((co, idx) => {
      const hit =
        studentTerms.core.some((t) => co.includes(t) || t.includes(co)) ||
        studentTerms.strengths.some((t) => co.includes(t) || t.includes(co));
      if (hit) matchedOutputs.push(career.salidas_laborales[idx]);
    });

    const ratioPrimary = careerInterests.length
      ? Math.min(1, (coreHits + strengthOnlyHits) / careerInterests.length)
      : 0;
    const bonusOutput = Math.min(8, matchedOutputs.length * 4);
    let score = Math.round(ratioPrimary * 27 + bonusOutput);

    // Ajustes finos basados en contexto real del perfil
    const prefNorm = norm(`${profile.preferencia} ${profile.preocupacion}`);
    const interestJoined = norm((profile.intereses || []).join(" "));
    if (prefNorm.includes("creativo") && careerInterests.some((x) => x.includes("creatividad") || x.includes("diseno"))) {
      score += 4;
    }
    if (interestJoined.includes("videojuegos") && ["C27", "C03", "C30"].includes(career.id)) {
      score += 4;
    }
    if (interestJoined.includes("deporte") && career.id === "C15") {
      score += 5;
    }
    if ((interestJoined.includes("musica") || interestJoined.includes("videos")) && ["C22", "C39", "C30"].includes(career.id)) {
      score += 5;
    }

    return {
      score: Math.max(0, Math.min(35, score)),
      matchedInterests,
      matchedOutputs,
    };
  }

  function scoreAcademics(career, notas) {
    const reqCourses = career.cursos_relacionados || [];
    if (!reqCourses.length) return { score: 18, courseDetails: [], lowCourses: [], strongCourses: [] };

    let sum = 0;
    const courseDetails = [];
    const lowCourses = [];
    const strongCourses = [];

    reqCourses.forEach((course) => {
      const grade = (notas && notas[course]) || "B";
      const pts = GRADE_POINTS[grade] || 2;
      sum += pts;
      courseDetails.push({ course, grade, pts });
      if (grade === "C") lowCourses.push(course);
      if (grade === "AD" || grade === "A") strongCourses.push({ course, grade });
    });

    const avg = sum / reqCourses.length;
    let score = Math.round((avg / 4) * 25);

    // Penalización explícita solo cuando tiene C en un curso que la carrera sí pide
    if (lowCourses.length > 0) {
      score -= lowCourses.length * 7;
    } else if (strongCourses.some((s) => s.grade === "AD")) {
      score += 2;
    }

    return {
      score: Math.max(0, Math.min(25, score)),
      courseDetails,
      lowCourses,
      strongCourses,
    };
  }

  function scoreBudget(career, profile) {
    const budget = Number(profile.presupuesto) || 0;
    const context = norm(`${profile.preferencia} ${profile.preocupacion}`);
    const wantsPublicOrCheap =
      context.includes("publica") ||
      context.includes("beca") ||
      context.includes("no poder pagar") ||
      context.includes("muy cara") ||
      context.includes("perder dinero") ||
      context.includes("mudarse") ||
      budget <= 500;

    let score = 0;
    let budgetNote = "";
    let affordable = true;

    if (career.pension_min === 0) {
      if (wantsPublicOrCheap || budget <= 900) {
        score = 20;
        budgetNote = "Tiene oferta pública referencial desde S/ 0 al mes.";
      } else if (budget >= career.pension_max) {
        score = 20;
        budgetNote = "Encaja en tu presupuesto tanto en opción pública (S/ 0) como privada.";
      } else {
        score = 18;
        budgetNote = "Cuenta con opción pública sin pensión (S/ 0) y privadas desde rangos variables.";
      }
    } else if (budget >= career.pension_max) {
      score = 19;
      budgetNote = `Rango referencial (S/ ${career.pension_min}–${career.pension_max}) dentro de tu presupuesto.`;
    } else if (budget >= career.pension_min) {
      score = wantsPublicOrCheap ? 13 : 16;
      budgetNote = `Tu presupuesto (S/ ${budget}) cubre el tramo inicial (desde S/ ${career.pension_min}), pero conviene comparar sedes.`;
    } else {
      affordable = false;
      const gap = career.pension_min - budget;
      score = gap <= 250 ? 5 : 1;
      budgetNote = `Solo muestra oferta privada desde S/ ${career.pension_min}/mes, por encima de tu presupuesto actual (S/ ${budget}). Requeriría beca o financiamiento.`;
    }

    return { score, budgetNote, affordable };
  }

  function scorePreference(career, profile) {
    const context = norm(`${profile.preferencia} ${profile.preocupacion}`);
    const isTech = career.tipo === "Programa técnico";
    const isShortWant =
      context.includes("carrera corta") ||
      context.includes("programa tecnico") ||
      context.includes("trabajar pronto") ||
      context.includes("trabajar y estudiar");
    const isUniWant =
      context.includes("universidad") || context.includes("universidad publica");
    const fearsLong = context.includes("carrera larga") || context.includes("aguantara");
    const pressureMed = context.includes("presion familiar por estudiar medicina");
    const nearHome = context.includes("cerca de casa") || context.includes("mudarse");
    const undecided = context.includes("todavia no sabe");

    let score = 11;
    let guardrailPenalty = 0;

    if (isShortWant) {
      score = isTech ? 15 : career.pension_min === 0 ? 8 : 6;
    } else if (isUniWant) {
      if (!isTech) {
        score = career.duracion_anios >= 7 && fearsLong ? 6 : 15;
      } else {
        score = 8;
      }
    } else if (undecided) {
      score = 13;
    }

    if (fearsLong && career.duracion_anios >= 7) {
      guardrailPenalty += 8;
    }
    if (pressureMed && career.id === "C11") {
      guardrailPenalty += 28;
    }
    if (nearHome && career.pension_min === 0) {
      score = Math.min(15, score + 2);
    }

    return { score, guardrailPenalty };
  }

  function getRequirementAlerts(career, profile, academicInfo, budgetInfo) {
    const alerts = [];
    const reqNorm = norm(career.requisitos);
    const context = norm(`${profile.preferencia} ${profile.preocupacion} ${profile.ciudad}`);

    if (academicInfo.lowCourses.length > 0) {
      alerts.push(
        `Esta opción se apoya en ${academicInfo.lowCourses.join(" y ")}, donde hoy tienes nota C (0–10): conviene reforzarlo desde el inicio.`
      );
    }
    if (!budgetInfo.affordable) {
      alerts.push(budgetInfo.budgetNote);
    }
    if (reqNorm.includes("instrumental")) {
      alerts.push("Considera un costo adicional importante en instrumental además de la pensión.");
    }
    if (reqNorm.includes("insumos")) {
      alerts.push("Considera gastos adicionales de insumos y uniforme durante la formación.");
    }
    if (reqNorm.includes("examen medico")) {
      alerts.push("Pide examen médico para prácticas preprofesionales.");
    }
    if (reqNorm.includes("aptitud")) {
      alerts.push("Requiere prueba de aptitud o portafolio en varias instituciones.");
    }
    if (reqNorm.includes("muy competitivo")) {
      alerts.push("Tiene examen de admisión altamente competitivo y dura 7 años.");
    }
    if (context.includes("en su ciudad") || context.includes("mudarse")) {
      alerts.push(`Verifica qué institutos o universidades ofrecen esta opción directamente en ${profile.ciudad} para evitar gastos de mudanza.`);
    }
    return alerts;
  }

  function scoreCareer(career, profile, studentTerms) {
    const interestsInfo = scoreInterests(career, studentTerms, profile);
    const academicInfo = scoreAcademics(career, profile.notas);
    const budgetInfo = scoreBudget(career, profile);
    const prefInfo = scorePreference(career, profile);

    let total =
      interestsInfo.score +
      academicInfo.score +
      budgetInfo.score +
      prefInfo.score -
      prefInfo.guardrailPenalty;

    // Pequeño ajuste de claridad (0-5) por alineación integral sin alertas críticas
    const harmonyBonus =
      interestsInfo.matchedInterests.length > 0 &&
      academicInfo.lowCourses.length === 0 &&
      budgetInfo.affordable
        ? 5
        : interestsInfo.matchedInterests.length > 0
        ? 2
        : 0;

    total = Math.max(5, Math.min(100, total + harmonyBonus));

    const alerts = getRequirementAlerts(career, profile, academicInfo, budgetInfo);

    return {
      career,
      total,
      breakdown: {
        intereses: interestsInfo.score,
        cursos: academicInfo.score,
        presupuesto: budgetInfo.score,
        modalidad: prefInfo.score,
        armonia: harmonyBonus,
      },
      matchedInterests: interestsInfo.matchedInterests,
      matchedOutputs: interestsInfo.matchedOutputs,
      academicInfo,
      budgetInfo,
      alerts,
    };
  }

  function pickTop3WithDiversity(scoredList, profile) {
    const sorted = [...scoredList].sort((a, b) => b.total - a.total);
    const context = norm(`${profile.preferencia} ${profile.preocupacion}`);
    const wantsVariety =
      context.includes("todavia no sabe") ||
      context.includes("no saber si aguantara");

    const selected = [];
    const usedAreas = new Set();
    const usedTypes = new Set();

    for (const item of sorted) {
      if (selected.length >= 3) break;
      if (wantsVariety && selected.length === 2) {
        const sameAreaBoth = usedAreas.size === 1 && usedAreas.has(item.career.area);
        const sameTypeBoth = usedTypes.size === 1 && usedTypes.has(item.career.tipo);
        if (sameAreaBoth && sameTypeBoth) continue;
      }
      selected.push(item);
      usedAreas.add(item.career.area);
      usedTypes.add(item.career.tipo);
    }

    for (const item of sorted) {
      if (selected.length >= 3) break;
      if (!selected.some((s) => s.career.id === item.career.id)) {
        selected.push(item);
      }
    }
    return selected;
  }

  function buildWhyItFits(item, profile) {
    const parts = [];
    if (item.matchedInterests.length > 0) {
      parts.push(
        `Conecta directo con tu interés en ${item.matchedInterests.join(", ")}`
      );
    } else if (item.matchedOutputs.length > 0) {
      parts.push(
        `Se alinea con salidas que buscan ${item.matchedOutputs.slice(0, 2).join(" y ")}`
      );
    } else {
      parts.push(`Explora el área de ${item.career.area} combinando tus fortalezas en ${(profile.fortalezas || []).join(" y ") || "aprendizaje práctico"}`);
    }

    if (item.academicInfo.strongCourses.length > 0) {
      const strongText = item.academicInfo.strongCourses
        .map((s) => `${s.course} (${formatGrade(s.grade)})`)
        .join(" y ");
      parts.push(`aprovecha tu buen rendimiento en ${strongText}`);
    } else {
      parts.push(
        `los cursos clave que pide (${item.career.cursos_relacionados.join(", ")}) son alcanzables con tu nivel actual`
      );
    }

    if (item.career.pension_min === 0) {
      parts.push("y cuenta con opción pública sin pensión (S/ 0)");
    } else if (item.budgetInfo.affordable) {
      parts.push(`y su pensión referencial parte desde S/ ${item.career.pension_min}/mes`);
    }

    return parts.join(", ") + ".";
  }

  function buildEmpatheticBanner(profile, top3) {
    const preocupacion = profile.preocupacion || "";
    const pref = profile.preferencia || "";
    const pNorm = norm(`${preocupacion} ${pref}`);

    if (pNorm.includes("arte no da trabajo")) {
      return {
        title: "Tu creatividad sí tiene demanda laboral concreta",
        body: "En lugar de forzarte a carreras con matemática pesada (como Arquitectura, donde hoy tienes C), priorizamos caminos creativos con salida digital y comercial clara para mostrar en casa con números reales.",
      };
    }
    if (pNorm.includes("medicina")) {
      return {
        title: "Elegir bien es cuidar tu vocación sin ignorar a tu familia",
        body: "Medicina dura 7 años y se apoya fuerte en Ciencia y Tecnología. Tus mejores notas (AD) están en Comunicación y Ciencias Sociales: aquí tienes 3 caminos donde argumentar, leer y ayudar a personas son tu ventaja real.",
      };
    }
    if (pNorm.includes("todavia no sabe") || pNorm.includes("todos ya decidieron")) {
      return {
        title: "Estar explorando en 4.° de secundaria es totalmente normal",
        body: "No necesitas tener toda tu vida resuelta hoy. Estas 3 opciones mezclan caminos amplios y prácticos en torno a tu creatividad para que pruebes sin presión.",
      };
    }
    if (pNorm.includes("letras no alcance")) {
      return {
        title: "Tus notas en Letras no te cierran las puertas técnicas",
        body: "Estas opciones se apoyan en tu fortaleza práctica (AD en Educación para el Trabajo) y habilidades manuales/técnicas, con oferta pública desde S/ 0.",
      };
    }
    if (pNorm.includes("no poder pagar") || pNorm.includes("muy cara")) {
      return {
        title: "Priorizamos opciones accesibles y rutas públicas (S/ 0)",
        body: `Con tu presupuesto referencial de S/ ${profile.presupuesto}/mes, destacamos carreras y programas técnicos con oferta pública o pensiones dentro de tu alcance.`,
      };
    }
    return {
      title: "3 caminos para comparar con calma",
      body: `Cruzamos tus intereses (${(profile.intereses || []).join(", ")}) con tus notas reales y tu presupuesto de S/ ${profile.presupuesto}/mes. Tú y tu familia tienen la decisión final.`,
    };
  }

  function buildFamilySummary(profile, top3) {
    const worry = profile.preocupacion || "elegir con claridad";
    const worryNorm = norm(worry);
    let reassurance = `Estas 3 opciones fueron seleccionadas cuidando el presupuesto mensual declarado (S/ ${profile.presupuesto}) y las notas reales en los cursos que cada carrera exige.`;

    if (worryNorm.includes("arte no da trabajo")) {
      reassurance =
        "El diseño y la comunicación digital hoy tienen demanda en agencias, empresas y negocios propios. Evitamos carreras que exigen matemática avanzada (donde hoy tiene C) y priorizamos salidas empleables desde los 3 años.";
    } else if (worryNorm.includes("medicina")) {
      reassurance =
        "Medicina exige 7 años, examen muy competitivo y fuerte base en Ciencia y Tecnología. Su mayor talento (AD en Comunicación y Ciencias Sociales) brilla mucho más en Derecho, Comunicación o Psicología.";
    } else if (worryNorm.includes("no poder pagar") || worryNorm.includes("muy cara")) {
      reassurance =
        "Todas las opciones marcadas con 'Oferta pública S/ 0' existen en universidades o institutos públicos del Perú sin pensión mensual, además de programas de becas como Beca 18.";
    } else if (worryNorm.includes("aguantara") || worryNorm.includes("carrera larga")) {
      reassurance =
        "Se comparan carreras universitarias de 5 años (evitando la exigencia de 7 años de Medicina) junto a un programa técnico de 3 años como respaldo rápido en el mismo sector Salud.";
    }

    return {
      headline: `Resumen para conversar en familia — Perfil ${profile.id || "Exploración"} (${profile.edad} años, ${profile.grado})`,
      reassurance,
      rows: top3.map((item) => ({
        id: item.career.id,
        nombre: item.career.nombre,
        tipoDuracion: `${item.career.tipo} (${item.career.duracion_anios} años)`,
        costoTexto:
          item.career.pension_min === 0
            ? `Desde S/ 0 (pública) hasta S/ ${item.career.pension_max}/mes (privada ref.)`
            : `S/ ${item.career.pension_min} a S/ ${item.career.pension_max}/mes (privada ref.)`,
        salidas: item.career.salidas_laborales.join(" · "),
        fortalezaAprovechada:
          item.academicInfo.strongCourses.length > 0
            ? item.academicInfo.strongCourses.map((s) => `${s.course} (${formatGrade(s.grade)})`).join(", ")
            : (profile.fortalezas || []).join(", "),
      })),
    };
  }

  function buildRecommendationReport(profile, options = {}) {
    const allCareers = RumboData.CARRERAS;
    const pool = options.onlyPublic
      ? allCareers.filter((c) => c.pension_min === 0)
      : options.onlyTechnical
      ? allCareers.filter((c) => c.tipo === "Programa técnico")
      : allCareers;

    const studentTerms = expandStudentTerms(profile);
    const scored = pool.map((c) => scoreCareer(c, profile, studentTerms));
    const sortedAll = [...scored].sort((a, b) => b.total - a.total);
    const top3Raw = pickTop3WithDiversity(scored, profile);

    const enrichItem = (item) => ({
      ...item,
      whyItFits: buildWhyItFits(item, profile),
      firstStep:
        TECH_WEEK_STEPS[item.career.area] ||
        "Investiga la malla curricular de una institución pública o privada cercana.",
    });

    const top3 = top3Raw.map(enrichItem);
    const usedIds = new Set(top3.map((t) => t.career.id));
    const extrasForDeck = sortedAll
      .filter((item) => !usedIds.has(item.career.id))
      .slice(0, 3)
      .map(enrichItem);
    const deck = [...top3, ...extrasForDeck];

    // Buscar puente técnico -> universidad si aplica
    let bridgePath = null;
    for (const item of top3) {
      const b = BRIDGE_SUGGESTIONS[item.career.id];
      if (b) {
        const target = allCareers.find((c) => c.id === b.toId);
        if (target) {
          bridgePath = { from: item.career, to: target, reason: b.reason };
          break;
        }
      }
    }

    const showManantialTechBridge = top3.some((item) => item.career.area === "Tecnología");
    const filterLabel = options.onlyPublic
      ? "Solo oferta pública (S/ 0)"
      : options.onlyTechnical
      ? "Solo programas técnicos (3 años)"
      : null;

    return {
      profile,
      banner: buildEmpatheticBanner(profile, top3),
      top3,
      deck,
      filterLabel,
      bridgePath,
      showManantialTechBridge,
      familySummary: buildFamilySummary(profile, top3),
    };
  }

  function answerFollowUp(question, profile, currentReport) {
    const q = norm(question);

    if (q.includes("publica") || q.includes("gratis") || q.includes("sin pension") || q.includes("no pagar")) {
      const publicReport = buildRecommendationReport(profile, { onlyPublic: true });
      const list = publicReport.top3
        .map((r, i) => `${i + 1}. **${r.career.nombre}** (${r.career.id}, ${r.career.duracion_anios} años, pública S/ 0) — ${r.career.salidas_laborales[0]}.`)
        .join("\n");
      return {
        text: `Si filtramos únicamente opciones con oferta pública sin pensión (S/ 0), tus 3 mejores caminos son:\n${list}`,
        updatedReport: publicReport,
      };
    }

    if (q.includes("rapida") || q.includes("pronto") || q.includes("tecnica") || q.includes("3 anos") || q.includes("trabajar")) {
      const techReport = buildRecommendationReport(profile, { onlyTechnical: true });
      const list = techReport.top3
        .map((r, i) => `${i + 1}. **${r.career.nombre}** (${r.career.id}, 3 años, S/ ${r.career.pension_min}–${r.career.pension_max}/mes) — ${r.career.salidas_laborales.slice(0, 2).join(", ")}.`)
        .join("\n");
      return {
        text: `Si buscas salir al mercado laboral en 3 años con un programa técnico:\n${list}`,
        updatedReport: techReport,
      };
    }

    if (q.includes("papa") || q.includes("mama") || q.includes("familia") || q.includes("casa") || q.includes("convers")) {
      const fs = currentReport.familySummary;
      return {
        text: `Para conversar en casa puedes usar estos puntos concretos:\n• ${fs.reassurance}\n• Tus 3 opciones tienen salidas claras: ${currentReport.top3.map((r) => `${r.career.nombre} (${r.career.salidas_laborales[0]})`).join("; ")}.\n• Tip: abre la pestaña **Vista Familia** arriba y usa el botón **Imprimir / Guardar PDF** para leerlo juntos.`,
        updatedReport: null,
      };
    }

    if (q.includes("compara") || q.includes("diferencia") || q.includes("cual me conviene")) {
      const lines = currentReport.top3.map(
        (r) =>
          `• **${r.career.nombre}** (${r.total} pts): dura ${r.career.duracion_anios} años, costo S/ ${r.career.pension_min}–${r.career.pension_max}/mes y destaca por ${r.career.salidas_laborales[0]}.`
      );
      return {
        text: `Comparación rápida de tus 3 caminos:\n${lines.join("\n")}\nRecuerda que la herramienta orienta; tú eliges según qué día a día te entusiasma más.`,
        updatedReport: null,
      };
    }

    // Búsqueda puntual en el catálogo de 40 carreras
    const found = RumboData.CARRERAS.find((c) => q.includes(norm(c.nombre)) || q.includes(norm(c.id)));
    if (found) {
      const scoredOne = scoreCareer(found, profile, expandStudentTerms(profile));
      return {
        text: `Sobre **${found.nombre}** (${found.id}): es un ${found.tipo.toLowerCase()} de ${found.duracion_anios} años (S/ ${found.pension_min}–${found.pension_max}/mes). Pide ${found.cursos_relacionados.join(" y ")}. Contigo obtiene ${scoredOne.total}/100 pts. ${scoredOne.alerts[0] || scoredOne.budgetInfo.budgetNote}`,
        updatedReport: null,
      };
    }

    return {
      text: `Con base en tu perfil (${profile.edad} años, presupuesto S/ ${profile.presupuesto}/mes), tu mejor encaje actual es **${currentReport.top3[0].career.nombre}** (${currentReport.top3[0].total}/100 pts). Puedes preguntarme *"¿y si solo busco pública?"*, *"¿cuál es más rápida para trabajar?"* o *"¿cómo hablo con mis papás?"*.`,
      updatedReport: null,
    };
  }

  async function askGeminiIfConfigured(apiKey, question, profile, currentReport, deterministicReply) {
    if (!apiKey || !apiKey.trim()) {
      return { text: deterministicReply.text, source: "motor-local", updatedReport: deterministicReply.updatedReport };
    }
    try {
      const topSummary = (deterministicReply.updatedReport || currentReport).top3
        .map((r) => `${r.career.id} ${r.career.nombre} (${r.career.tipo}, ${r.career.duracion_anios} años, S/ ${r.career.pension_min}-${r.career.pension_max}, salidas: ${r.career.salidas_laborales.join(", ")})`)
        .join(" | ");
      const systemPrompt =
        `Eres Rumbo, orientador vocacional en español peruano simple para un joven de ${profile.edad} años y su familia. ` +
        `REGLAS: 1) Orienta, nunca decidas por el estudiante. 2) Usa SOLO estos caminos verificados del CSV: ${topSummary}. ` +
        `3) No inventes costos ni carreras. 4) Responde en máximo 90 palabras, cálido y claro.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: `${systemPrompt}\n\nPregunta del usuario: ${question}` }] }],
          }),
        }
      );
      if (!res.ok) throw new Error("HTTP " + res.status);
      const json = await res.json();
      const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!text) throw new Error("Empty Gemini response");
      return { text, source: "gemini-live", updatedReport: deterministicReply.updatedReport };
    } catch (_err) {
      return { text: deterministicReply.text, source: "fallback-local", updatedReport: deterministicReply.updatedReport };
    }
  }

  return {
    GRADE_RANGES,
    formatGrade,
    buildRecommendationReport,
    answerFollowUp,
    askGeminiIfConfigured,
    scoreCareer,
  };
});
