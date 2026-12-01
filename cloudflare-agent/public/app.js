(function () {
  const { CURSOS_CNEB, PERFILES } = window.RumboData;
  const { buildRecommendationReport, answerFollowUp, formatGrade } = window.RumboEngine;
  const Storage = window.RumboStorage || {
    loadState: () => null,
    saveState: () => false,
    clearState: () => false,
  };

  const INTEREST_CHIPS = [
    "tecnología",
    "programar",
    "videojuegos",
    "dibujar",
    "diseño",
    "redes sociales",
    "salud",
    "ayudar a personas",
    "negocios",
    "emprender",
    "máquinas",
    "autos",
    "medio ambiente",
    "debatir",
    "números",
    "idiomas",
    "viajar",
  ];

  const PROVIDER_LABELS = {
    anthropic: "Claude (Anthropic)",
    gemini: "Gemini Free",
    groq: "Groq Free",
    "workers-ai": "Workers AI (Gratis)",
    "local-fallback": "Motor Local",
  };

  const state = {
    view: "explore", // explore | compare | family
    activeProfile: PERFILES.find((p) => p.id === "P08") || PERFILES[0],
    customProfile: null,
    report: null,
    deckIndex: 0,
    likedIds: [],
    selectedChips: new Set(["diseño", "redes sociales"]),
    chatHistory: [],
    chatByProfile: {},
    activeFilterOptions: {},
  };

  const els = {
    profilePills: document.getElementById("profilePills"),
    profileInfoLine: document.getElementById("profileInfoLine"),
    filterBanner: document.getElementById("filterBanner"),
    filterBannerText: document.getElementById("filterBannerText"),
    btnClearFilter: document.getElementById("btnClearFilter"),
    guidanceBanner: document.getElementById("guidanceBanner"),
    deckCounter: document.getElementById("deckCounter"),
    likedCounter: document.getElementById("likedCounter"),
    btnResetDeck: document.getElementById("btnResetDeck"),
    deckShell: document.getElementById("deckShell"),
    tinderActions: document.getElementById("tinderActions"),
    swipeHint: document.getElementById("swipeHint"),
    btnPass: document.getElementById("btnPass"),
    btnAskCard: document.getElementById("btnAskCard"),
    btnLike: document.getElementById("btnLike"),
    exploreView: document.getElementById("exploreView"),
    compareView: document.getElementById("compareView"),
    compareGrid: document.getElementById("compareGrid"),
    extraCards: document.getElementById("extraCards"),
    familyView: document.getElementById("familyView"),
    btnViewExplore: document.getElementById("btnViewExplore"),
    btnViewCompare: document.getElementById("btnViewCompare"),
    btnViewFamily: document.getElementById("btnViewFamily"),
    btnOpenProfileModal: document.getElementById("btnOpenProfileModal"),
    btnCloseProfileModal: document.getElementById("btnCloseProfileModal"),
    profileModal: document.getElementById("profileModal"),
    interestChips: document.getElementById("interestChips"),
    customInterest: document.getElementById("customInterest"),
    gradesGrid: document.getElementById("gradesGrid"),
    inputBudget: document.getElementById("inputBudget"),
    inputPref: document.getElementById("inputPref"),
    inputWorry: document.getElementById("inputWorry"),
    guidedForm: document.getElementById("guidedForm"),
    btnOpenChatModal: document.getElementById("btnOpenChatModal"),
    btnCloseChatModal: document.getElementById("btnCloseChatModal"),
    chatModal: document.getElementById("chatModal"),
    chatStream: document.getElementById("chatStream"),
    chatForm: document.getElementById("chatForm"),
    chatInput: document.getElementById("chatInput"),
    chatQuickChips: document.getElementById("chatQuickChips"),
    btnOpenJuryModal: document.getElementById("btnOpenJuryModal"),
    btnCloseJuryModal: document.getElementById("btnCloseJuryModal"),
    btnClearLocalState: document.getElementById("btnClearLocalState"),
    juryModal: document.getElementById("juryModal"),
    btnInstallApp: document.getElementById("btnInstallApp"),
    installModal: document.getElementById("installModal"),
    btnCloseInstallModal: document.getElementById("btnCloseInstallModal"),
    btnCopyAppUrl: document.getElementById("btnCopyAppUrl"),
    copyUrlFeedback: document.getElementById("copyUrlFeedback"),
    agentStatusDesc: document.getElementById("agentStatusDesc"),
  };

  let deferredInstallPrompt = null;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
  });

  function profileKey(p) {
    return (p && p.id) || "custom";
  }

  function persistState() {
    state.chatByProfile[profileKey(state.activeProfile)] = state.chatHistory;
    Storage.saveState({
      activeProfile: state.activeProfile,
      customProfile: state.customProfile,
      view: state.view,
      deckIndex: state.deckIndex,
      likedIds: state.likedIds,
      activeFilterOptions: state.activeFilterOptions,
      chatByProfile: state.chatByProfile,
    });
  }

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderSafeMarkdown(text) {
    if (window.RumboMarkdown && typeof window.RumboMarkdown.renderMarkdown === "function") {
      return window.RumboMarkdown.renderMarkdown(text);
    }
    return esc(text);
  }

  async function refreshAgentHealth() {
    try {
      const res = await fetch("/api/health");
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const label = PROVIDER_LABELS[data.activeProvider] || data.activeProvider;
      els.agentStatusDesc.textContent = `Motor conversacional activo: ${label}. Catálogo oficial: ${data.catalogCount} opciones. Guardrails + ciberseguridad verificados.`;
    } catch (_err) {
      els.agentStatusDesc.textContent =
        "Ejecutando en modo determinista local. Al correr con Wrangler o desplegar en Cloudflare, se conecta automáticamente a Groq / Anthropic / Gemini / Workers AI.";
    }
  }

  function buildInitialChat(p, rep) {
    return [
      {
        role: "bot",
        text: `¡Hola! Soy Rumbo. Analicé ${p.id ? `el perfil ${p.id}` : "tu perfil"} (${p.edad} años, presupuesto S/ ${Number(p.presupuesto).toLocaleString("es-PE")}/mes).\n\nTu camino #1 actual es ${rep.top3[0].career.nombre} (${rep.top3[0].total}/100). Pregúntame sobre pensiones, opciones públicas (S/ 0) o cómo conversarlo en casa.`,
      },
    ];
  }

  function renderProfileStrip() {
    const pills = PERFILES.map((p) => {
      const active = state.activeProfile.id === p.id ? "active" : "";
      return `<button type="button" class="profile-pill ${active}" data-pid="${esc(p.id)}">${esc(p.id)}</button>`;
    });
    if (state.customProfile) {
      const activeCustom = !state.activeProfile.id ? "active" : "";
      pills.push(
        `<button type="button" class="profile-pill ${activeCustom}" data-pid="custom">Mi perfil</button>`
      );
    }
    els.profilePills.innerHTML = pills.join("");

    const p = state.activeProfile;
    els.profileInfoLine.innerHTML = `
      <strong>${p.id ? `Perfil ${esc(p.id)}` : "Tu perfil"} · ${p.edad} años · ${esc(p.ciudad)}</strong>
      <span>· S/ ${Number(p.presupuesto).toLocaleString("es-PE")}/mes</span>
      <span>· Preocupación: ${esc(p.preocupacion)}</span>
    `;

    if (state.report.filterLabel) {
      els.filterBanner.classList.remove("hidden");
      els.filterBannerText.textContent = `Filtro activo: ${state.report.filterLabel}`;
    } else {
      els.filterBanner.classList.add("hidden");
    }
  }

  function renderGuidedInputs() {
    els.interestChips.innerHTML = INTEREST_CHIPS.map((label) => {
      const selected = state.selectedChips.has(label) ? "selected" : "";
      return `<button type="button" class="chip ${selected}" data-chip="${esc(label)}">${esc(label)}</button>`;
    }).join("");

    els.gradesGrid.innerHTML = CURSOS_CNEB.map(
      (curso) => `
      <div class="grade-row">
        <label for="grade_${esc(curso)}">${esc(curso)}</label>
        <select id="grade_${esc(curso)}" data-course="${esc(curso)}">
          <option value="AD">AD · 18–20 (Destacado)</option>
          <option value="A" selected>A · 14–17 (Esperado)</option>
          <option value="B">B · 11–13 (En proceso)</option>
          <option value="C">C · 0–10 (En inicio)</option>
        </select>
      </div>
    `
    ).join("");
  }

  function renderScoreDetailsHtml(item) {
    const c = item.career;
    const evalCourses = item.academicInfo.courseDetails
      .map((d) => `${d.course} (${formatGrade(d.grade)})`)
      .join(", ");
    return `
      <details class="calc-details">
        <summary>¿Cómo se calculó este puntaje?</summary>
        <ul class="calc-list">
          <li><strong>Intereses (${item.breakdown.intereses}/35):</strong> ${
            item.matchedInterests.length
              ? `conecta con ${esc(item.matchedInterests.join(", "))}`
              : `afinidad exploratoria en ${esc(c.area)}`
          }.</li>
          <li><strong>Notas (${item.breakdown.cursos}/25):</strong> evaluado solo en ${esc(evalCourses)}.</li>
          <li><strong>Presupuesto (${item.breakdown.presupuesto}/20):</strong> ${esc(item.budgetInfo.budgetNote)}</li>
          <li><strong>Preferencia (${item.breakdown.modalidad}/15):</strong> ajuste a "${esc(state.activeProfile.preferencia)}".</li>
        </ul>
      </details>
    `;
  }

  function renderTinderDeck() {
    const rep = state.report;
    const deck = rep.deck || rep.top3;

    els.guidanceBanner.innerHTML = `
      <h2>${esc(rep.banner.title)}</h2>
      <p>${esc(rep.banner.body)}</p>
    `;

    els.likedCounter.textContent = `♥ Guardadas: ${state.likedIds.length}`;

    if (state.deckIndex >= deck.length) {
      els.deckCounter.textContent = `Completado (${deck.length} de ${deck.length})`;
      els.tinderActions.classList.add("hidden");
      els.swipeHint.classList.add("hidden");

      const likedNames = state.likedIds
        .map((id) => deck.find((d) => d.career.id === id))
        .filter(Boolean)
        .map((d) => `${d.career.nombre} (${d.total}/100)`);

      els.deckShell.innerHTML = `
        <div class="tinder-card" style="text-align:center;gap:14px">
          <div class="career-eyebrow">¡Exploración lista!</div>
          <h3 class="career-title" style="margin:0">Ya revisaste tus ${deck.length} caminos recomendados</h3>
          <p class="why-prose">
            ${
              likedNames.length
                ? `Guardaste como favoritas: <strong>${likedNames.map(esc).join(" · ")}</strong>.`
                : "No guardaste favoritas todavía, pero puedes comparar automáticamente tus 3 mejores opciones."
            }
          </p>
          <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px">
            <button id="btnDoneCompare" type="button" class="btn-primary">Comparar mis caminos (Top 3)</button>
            <button id="btnDoneFamily" type="button" class="btn-outline">Ver ficha para mi familia</button>
          </div>
        </div>
      `;

      document.getElementById("btnDoneCompare")?.addEventListener("click", () => switchView("compare"));
      document.getElementById("btnDoneFamily")?.addEventListener("click", () => switchView("family"));
      return;
    }

    els.tinderActions.classList.remove("hidden");
    els.swipeHint.classList.remove("hidden");
    els.deckCounter.textContent = `Opción ${state.deckIndex + 1} de ${deck.length}`;

    const item = deck[state.deckIndex];
    const c = item.career;
    const isUni = c.tipo === "Carrera universitaria";
    const pct = (val, max) => Math.round((val / max) * 100);
    const costLabel =
      c.pension_min === 0
        ? `S/ 0 (pública) a S/ ${c.pension_max.toLocaleString("es-PE")}/mes`
        : `S/ ${c.pension_min.toLocaleString("es-PE")} a S/ ${c.pension_max.toLocaleString("es-PE")}/mes`;

    els.deckShell.innerHTML = `
      <article id="activeTinderCard" class="tinder-card">
        <div class="card-head">
          <div>
            <div class="career-eyebrow">${esc(c.tipo)} · ${esc(c.id)}</div>
            <h3 class="career-title">${esc(c.nombre)}</h3>
            <div class="badges-row">
              <span class="badge ${isUni ? "uni" : "tech"}">${esc(c.area)} · ${c.duracion_anios} años</span>
              ${
                c.pension_min === 0
                  ? `<span class="badge public">Oferta pública S/ 0</span>`
                  : `<span class="badge warn">Solo privada ref.</span>`
              }
            </div>
          </div>
          <div class="score-pill">
            <span class="score-big">${item.total}</span>
            <span class="score-suffix">/100 de afinidad</span>
          </div>
        </div>

        <p class="why-prose">${esc(item.whyItFits)}</p>

        <div class="bars-compact">
          <div class="bar-row">
            <span>Intereses</span>
            <div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.intereses, 35)}%"></div></div>
            <span class="mono">${item.breakdown.intereses}/35</span>
          </div>
          <div class="bar-row">
            <span>Notas</span>
            <div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.cursos, 25)}%"></div></div>
            <span class="mono">${item.breakdown.cursos}/25</span>
          </div>
          <div class="bar-row">
            <span>Presupuesto</span>
            <div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.presupuesto, 20)}%"></div></div>
            <span class="mono">${item.breakdown.presupuesto}/20</span>
          </div>
          <div class="bar-row">
            <span>Preferencia</span>
            <div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.modalidad, 15)}%"></div></div>
            <span class="mono">${item.breakdown.modalidad}/15</span>
          </div>
        </div>

        ${renderScoreDetailsHtml(item)}

        <div class="facts-grid">
          <div class="fact-box">
            <strong>Pensión referencial</strong>
            <span>${esc(costLabel)}</span>
          </div>
          <div class="fact-box">
            <strong>Requisitos</strong>
            <span>${esc(c.requisitos)}</span>
          </div>
          <div class="fact-box" style="grid-column: 1 / -1">
            <strong>Salidas laborales</strong>
            <span>${esc(c.salidas_laborales.join(" · "))}</span>
          </div>
        </div>

        ${
          item.alerts.length
            ? `<div class="alerts-mini"><strong>Ten en cuenta:</strong> ${esc(item.alerts[0])}</div>`
            : ""
        }

        <div class="step-mini">
          <strong>Primer paso esta semana:</strong> ${esc(item.firstStep)}
        </div>
      </article>
    `;

    attachCardDrag();
  }

  function attachCardDrag() {
    const card = document.getElementById("activeTinderCard");
    if (!card) return;
    let startX = 0;
    let dragging = false;

    card.addEventListener("pointerdown", (e) => {
      if (e.target.closest("summary, details, button")) return;
      startX = e.clientX;
      dragging = true;
      card.style.transition = "none";
    });

    card.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      card.style.transform = `translateX(${dx}px) rotate(${dx * 0.04}deg)`;
    });

    const endDrag = (e) => {
      if (!dragging) return;
      dragging = false;
      const dx = e.clientX - startX;
      card.style.transition = "";
      if (dx > 90) {
        triggerSwipe(true);
      } else if (dx < -90) {
        triggerSwipe(false);
      } else {
        card.style.transform = "";
      }
    };

    card.addEventListener("pointerup", endDrag);
    card.addEventListener("pointercancel", endDrag);
  }

  function triggerSwipe(liked) {
    const deck = state.report.deck || state.report.top3;
    if (state.deckIndex >= deck.length) return;

    const current = deck[state.deckIndex];
    const card = document.getElementById("activeTinderCard");

    if (liked && !state.likedIds.includes(current.career.id)) {
      state.likedIds.push(current.career.id);
    }

    if (card) {
      card.classList.add(liked ? "swipe-right" : "swipe-left");
      setTimeout(() => {
        state.deckIndex += 1;
        renderTinderDeck();
        renderCompareView();
        persistState();
      }, 210);
    } else {
      state.deckIndex += 1;
      renderTinderDeck();
      renderCompareView();
      persistState();
    }
  }

  function getSelectedCompareList() {
    const deck = state.report.deck || state.report.top3;
    if (state.likedIds.length >= 3) {
      return state.likedIds
        .slice(0, 3)
        .map((id) => deck.find((d) => d.career.id === id))
        .filter(Boolean);
    }
    if (state.likedIds.length > 0) {
      const chosen = state.likedIds
        .map((id) => deck.find((d) => d.career.id === id))
        .filter(Boolean);
      const rest = state.report.top3.filter((t) => !state.likedIds.includes(t.career.id));
      return [...chosen, ...rest].slice(0, 3);
    }
    return state.report.top3;
  }

  function renderCompareView() {
    const rep = state.report;
    const list = getSelectedCompareList();
    const pct = (val, max) => Math.round((val / max) * 100);

    els.compareGrid.innerHTML = list
      .map((item) => {
        const c = item.career;
        const isUni = c.tipo === "Carrera universitaria";
        const isLiked = state.likedIds.includes(c.id);
        const costLabel =
          c.pension_min === 0
            ? `S/ 0 a S/ ${c.pension_max.toLocaleString("es-PE")}/mes`
            : `S/ ${c.pension_min.toLocaleString("es-PE")} a S/ ${c.pension_max.toLocaleString("es-PE")}/mes`;

        return `
          <article class="panel compare-card">
            <div>
              <div class="career-eyebrow">${esc(c.tipo)} · ${esc(c.id)} ${isLiked ? "· ♥ Guardada" : ""}</div>
              <h3 class="career-title" style="font-size:19px">${esc(c.nombre)}</h3>
              <div class="badges-row">
                <span class="badge ${isUni ? "uni" : "tech"}">${esc(c.area)} · ${c.duracion_anios} años</span>
                ${
                  c.pension_min === 0
                    ? `<span class="badge public">Oferta pública S/ 0</span>`
                    : `<span class="badge warn">Solo privada ref.</span>`
                }
              </div>
              <div class="score-pill" style="text-align:left;margin-top:6px">
                <span class="score-big" style="font-size:30px">${item.total}</span>
                <span class="score-suffix" style="display:inline">/100 de afinidad</span>
              </div>
            </div>

            <p class="why-prose" style="font-size:13px">${esc(item.whyItFits)}</p>

            <div class="bars-compact" style="grid-template-columns:1fr">
              <div class="bar-row"><span>Intereses</span><div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.intereses, 35)}%"></div></div><span class="mono">${item.breakdown.intereses}/35</span></div>
              <div class="bar-row"><span>Notas</span><div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.cursos, 25)}%"></div></div><span class="mono">${item.breakdown.cursos}/25</span></div>
              <div class="bar-row"><span>Presupuesto</span><div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.presupuesto, 20)}%"></div></div><span class="mono">${item.breakdown.presupuesto}/20</span></div>
              <div class="bar-row"><span>Preferencia</span><div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.modalidad, 15)}%"></div></div><span class="mono">${item.breakdown.modalidad}/15</span></div>
            </div>

            ${renderScoreDetailsHtml(item)}

            <div class="facts-grid" style="grid-template-columns:1fr">
              <div class="fact-box"><strong>Pensión referencial</strong><span>${esc(costLabel)}</span></div>
              <div class="fact-box"><strong>Requisitos</strong><span>${esc(c.requisitos)}</span></div>
              <div class="fact-box"><strong>Salidas laborales</strong><span>${esc(c.salidas_laborales.join(" · "))}</span></div>
            </div>

            <div class="step-mini"><strong>Primer paso esta semana:</strong> ${esc(item.firstStep)}</div>
          </article>
        `;
      })
      .join("");

    const extras = [];
    if (rep.bridgePath) {
      extras.push(`
        <article class="panel">
          <div class="career-eyebrow">Camino puente (técnico → universidad)</div>
          <h3 style="margin:4px 0 6px;font-size:16px">${esc(rep.bridgePath.from.nombre)} → ${esc(rep.bridgePath.to.nombre)}</h3>
          <p style="margin:0;font-size:13px;color:var(--ink-muted)">${esc(rep.bridgePath.reason)}</p>
        </article>
      `);
    }
    if (rep.showManantialTechBridge) {
      extras.push(`
        <article class="panel manantial-card">
          <div class="career-eyebrow">Referencia real del mercado TI (Manantial)</div>
          <h3 style="margin:4px 0 6px;font-size:16px">Habilidades valoradas hoy en tecnología</h3>
          <p style="margin:0;font-size:13px;color:var(--ink-muted)">
            Empresas tech peruanas como <strong>Manantial</strong> valoran Linux, bases de datos, fundamentos cloud (AWS/GCP), inglés técnico intermedio y comunicación clara. Existen rutas gratuitas de entrada joven como <em>AWS re/Start</em> y programas <em>Trainee</em>.
          </p>
        </article>
      `);
    }
    els.extraCards.innerHTML = extras.join("");
  }

  function renderFamilyView() {
    const fs = state.report.familySummary;
    els.familyView.innerHTML = `
      <article class="panel">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px">
          <div>
            <div class="career-eyebrow">Ficha para conversar en casa</div>
            <h2 style="margin:2px 0 0;font-size:20px">${esc(fs.headline)}</h2>
          </div>
          <button id="btnPrintFamily" type="button" class="btn-primary no-print">Imprimir / Guardar PDF</button>
        </div>

        <div class="alerts-mini" style="margin-bottom:14px;background:var(--crimson-soft);border-color:#fecaca;color:var(--ink)">
          <strong>Respuesta directa a la preocupación familiar:</strong> ${esc(fs.reassurance)}
        </div>

        <div style="overflow-x:auto">
          <table class="family-table">
            <thead>
              <tr>
                <th>Camino recomendado</th>
                <th>Tipo y duración</th>
                <th>Costo mensual referencial</th>
                <th>En qué puede trabajar</th>
                <th>Fortalezas que aprovecha</th>
              </tr>
            </thead>
            <tbody>
              ${fs.rows
                .map(
                  (r) => `
                <tr>
                  <td data-label="Camino recomendado"><strong>${esc(r.nombre)}</strong> <span class="mono" style="color:var(--ink-muted)">(${esc(r.id)})</span></td>
                  <td data-label="Tipo y duración">${esc(r.tipoDuracion)}</td>
                  <td data-label="Costo mensual ref.">${esc(r.costoTexto)}</td>
                  <td data-label="En qué puede trabajar">${esc(r.salidas)}</td>
                  <td data-label="Fortalezas">${esc(r.fortalezaAprovechada)}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <p style="margin:14px 0 0;font-size:12.5px;color:var(--ink-muted)">
          Escala de referencia MINEDU: AD = 18–20 · A = 14–17 · B = 11–13 · C = 0–10. Los montos son aproximados para orientar la conversación; "S/ 0" indica oferta pública sin pensión mensual. <strong>Rumbo orienta, no decide por el estudiante.</strong>
        </p>
      </article>
    `;

    document.getElementById("btnPrintFamily")?.addEventListener("click", () => window.print());
  }

  function renderChatStream() {
    els.chatStream.innerHTML = state.chatHistory
      .map((m) => {
        const body = m.role === "user" ? esc(m.text) : renderSafeMarkdown(m.text);
        return `<div class="msg ${m.role}">${body}</div>`;
      })
      .join("");
    els.chatStream.scrollTop = els.chatStream.scrollHeight;
  }

  function recompute(resetChat = true, filterOpts = {}, preserveDeckProgress = false) {
    state.activeFilterOptions = filterOpts;
    state.report = buildRecommendationReport(state.activeProfile, filterOpts);
    if (!preserveDeckProgress) {
      state.deckIndex = 0;
      state.likedIds = [];
    }
    const key = profileKey(state.activeProfile);
    if (resetChat) {
      state.chatHistory = buildInitialChat(state.activeProfile, state.report);
      state.chatByProfile[key] = state.chatHistory;
    } else if (Array.isArray(state.chatByProfile[key]) && state.chatByProfile[key].length) {
      state.chatHistory = state.chatByProfile[key];
    } else {
      state.chatHistory = buildInitialChat(state.activeProfile, state.report);
      state.chatByProfile[key] = state.chatHistory;
    }
    renderProfileStrip();
    renderTinderDeck();
    renderCompareView();
    renderFamilyView();
    renderChatStream();
    persistState();
  }

  function switchView(view, skipPersist = false) {
    state.view = view;
    els.exploreView.classList.toggle("hidden", view !== "explore");
    els.compareView.classList.toggle("hidden", view !== "compare");
    els.familyView.classList.toggle("hidden", view !== "family");
    els.btnViewExplore.setAttribute("aria-pressed", String(view === "explore"));
    els.btnViewCompare.setAttribute("aria-pressed", String(view === "compare"));
    els.btnViewFamily.setAttribute("aria-pressed", String(view === "family"));
    if (!skipPersist) persistState();
  }

  async function handleQuestion(question) {
    if (!question.trim()) return;
    state.chatHistory.push({ role: "user", text: question });
    renderChatStream();

    const det = answerFollowUp(question, state.activeProfile, state.report);
    const activeReport = det.updatedReport || state.report;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          profile: state.activeProfile,
          report: { top3: activeReport.top3 },
          deterministicReply: det.text,
        }),
      });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();

      if (data.blocked) {
        state.chatHistory.push({ role: "guardrail", text: data.reply });
        renderChatStream();
        persistState();
        return;
      }

      if (det.updatedReport) {
        state.report = det.updatedReport;
        state.deckIndex = 0;
        renderProfileStrip();
        renderTinderDeck();
        renderCompareView();
        renderFamilyView();
      }
      state.chatHistory.push({ role: "bot", text: data.reply || det.text });
      renderChatStream();
      persistState();
    } catch (_err) {
      if (det.updatedReport) {
        state.report = det.updatedReport;
        state.deckIndex = 0;
        renderProfileStrip();
        renderTinderDeck();
        renderCompareView();
        renderFamilyView();
      }
      state.chatHistory.push({ role: "bot", text: det.text });
      renderChatStream();
      persistState();
    }
  }

  // Event bindings
  els.profilePills.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pid]");
    if (!btn) return;
    if (btn.dataset.pid === "custom" && state.customProfile) {
      state.activeProfile = state.customProfile;
      recompute(false, {});
      return;
    }
    const found = PERFILES.find((p) => p.id === btn.dataset.pid);
    if (found) {
      state.activeProfile = found;
      recompute(false, {});
    }
  });

  els.btnClearFilter.addEventListener("click", () => recompute(false, {}));
  els.btnResetDeck.addEventListener("click", () => {
    state.deckIndex = 0;
    state.likedIds = [];
    renderTinderDeck();
    renderCompareView();
    persistState();
  });

  els.btnPass.addEventListener("click", () => triggerSwipe(false));
  els.btnLike.addEventListener("click", () => triggerSwipe(true));
  els.btnAskCard.addEventListener("click", () => {
    const deck = state.report.deck || state.report.top3;
    const current = deck[state.deckIndex];
    els.chatModal.showModal();
    if (current) {
      handleQuestion(`Cuéntame más sobre ${current.career.nombre} (${current.career.id}) y sus salidas laborales`);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (state.view !== "explore") return;
    if (els.chatModal.open || els.profileModal.open || els.juryModal.open) return;
    if (e.key === "ArrowLeft") triggerSwipe(false);
    if (e.key === "ArrowRight") triggerSwipe(true);
  });

  els.btnViewExplore.addEventListener("click", () => switchView("explore"));
  els.btnViewCompare.addEventListener("click", () => switchView("compare"));
  els.btnViewFamily.addEventListener("click", () => switchView("family"));

  els.btnOpenProfileModal.addEventListener("click", () => els.profileModal.showModal());
  els.btnCloseProfileModal.addEventListener("click", () => els.profileModal.close());
  els.btnOpenChatModal.addEventListener("click", () => {
    els.chatModal.showModal();
    els.chatInput.focus();
  });
  els.btnCloseChatModal.addEventListener("click", () => els.chatModal.close());
  els.btnOpenJuryModal.addEventListener("click", () => els.juryModal.showModal());
  els.btnCloseJuryModal.addEventListener("click", () => els.juryModal.close());
  els.btnInstallApp?.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try {
        await deferredInstallPrompt.userChoice;
      } catch (_err) {}
      deferredInstallPrompt = null;
      return;
    }
    if (els.copyUrlFeedback) els.copyUrlFeedback.textContent = "";
    els.installModal?.showModal();
  });
  els.btnCloseInstallModal?.addEventListener("click", () => els.installModal?.close());
  els.btnCopyAppUrl?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      if (els.copyUrlFeedback) els.copyUrlFeedback.textContent = "¡Enlace copiado!";
    } catch (_err) {
      if (els.copyUrlFeedback) els.copyUrlFeedback.textContent = window.location.href;
    }
  });
  els.btnClearLocalState?.addEventListener("click", () => {
    Storage.clearState();
    state.customProfile = null;
    state.chatByProfile = {};
    state.activeProfile = PERFILES.find((p) => p.id === "P08") || PERFILES[0];
    recompute(true, {});
    switchView("explore", true);
    persistState();
  });

  els.interestChips.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-chip]");
    if (!chip) return;
    const val = chip.dataset.chip;
    if (state.selectedChips.has(val)) state.selectedChips.delete(val);
    else state.selectedChips.add(val);
    chip.classList.toggle("selected");
  });

  els.guidedForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const extra = els.customInterest.value
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const intereses = Array.from(new Set([...state.selectedChips, ...extra]));
    const notas = {};
    els.gradesGrid.querySelectorAll("select[data-course]").forEach((sel) => {
      notas[sel.dataset.course] = sel.value;
    });

    state.customProfile = {
      id: "",
      edad: 16,
      grado: "5.° de secundaria",
      ciudad: "Perú (sesión anónima)",
      intereses: intereses.length ? intereses : ["varias cosas"],
      fortalezas: intereses.slice(0, 2),
      notas,
      presupuesto: Number(els.inputBudget.value) || 0,
      preferencia: els.inputPref.value,
      preocupacion: els.inputWorry.value.trim() || "elegir un camino claro y realista",
    };
    state.activeProfile = state.customProfile;
    els.profileModal.close();
    recompute(true, {});
    switchView("explore");
  });

  els.chatQuickChips.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-q]");
    if (btn) handleQuestion(btn.dataset.q);
  });

  els.chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = els.chatInput.value;
    els.chatInput.value = "";
    handleQuestion(q);
  });

  function syncGuidedFormWithProfile(prof) {
    if (!prof) return;
    state.selectedChips = new Set(
      (prof.intereses || []).filter((i) => INTEREST_CHIPS.includes(i))
    );
    const extras = (prof.intereses || []).filter((i) => !INTEREST_CHIPS.includes(i));
    els.customInterest.value = extras.join(", ");
    els.inputBudget.value = String(prof.presupuesto ?? 600);
    if (prof.preferencia) els.inputPref.value = prof.preferencia;
    els.inputWorry.value = prof.preocupacion || "";
    renderGuidedInputs();
    if (prof.notas) {
      els.gradesGrid.querySelectorAll("select[data-course]").forEach((sel) => {
        if (prof.notas[sel.dataset.course]) sel.value = prof.notas[sel.dataset.course];
      });
    }
  }

  function hydrateFromStorage() {
    const saved = Storage.loadState();
    if (!saved) {
      renderGuidedInputs();
      recompute(true, {});
      return;
    }
    if (saved.customProfile && typeof saved.customProfile === "object") {
      state.customProfile = saved.customProfile;
      syncGuidedFormWithProfile(saved.customProfile);
    } else {
      renderGuidedInputs();
    }
    if (saved.activeProfile && typeof saved.activeProfile === "object") {
      state.activeProfile = saved.activeProfile;
    }
    if (saved.chatByProfile && typeof saved.chatByProfile === "object") {
      state.chatByProfile = saved.chatByProfile;
    }
    state.deckIndex = Number.isFinite(saved.deckIndex) ? saved.deckIndex : 0;
    state.likedIds = Array.isArray(saved.likedIds) ? saved.likedIds : [];
    const filterOpts = saved.activeFilterOptions || {};
    recompute(false, filterOpts, true);
    if (saved.view && ["explore", "compare", "family"].includes(saved.view)) {
      switchView(saved.view, true);
    }
  }

  hydrateFromStorage();
  refreshAgentHealth();
})();
