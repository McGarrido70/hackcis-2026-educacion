(function () {
  const { CURSOS_CNEB, PERFILES } = window.RumboData;
  const { buildRecommendationReport, answerFollowUp, askGeminiIfConfigured } = window.RumboEngine;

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

  const state = {
    mode: "demo", // demo | guided
    view: "youth", // youth | family
    activeProfile: PERFILES.find((p) => p.id === "P03") || PERFILES[0],
    report: null,
    selectedChips: new Set(["diseño", "redes sociales"]),
    geminiKey: "",
    chatHistory: [],
  };

  const els = {
    profileList: document.getElementById("profileList"),
    profileSummary: document.getElementById("profileSummary"),
    guidanceBanner: document.getElementById("guidanceBanner"),
    cardsGrid: document.getElementById("cardsGrid"),
    extraCards: document.getElementById("extraCards"),
    youthView: document.getElementById("youthView"),
    familyView: document.getElementById("familyView"),
    btnViewYouth: document.getElementById("btnViewYouth"),
    btnViewFamily: document.getElementById("btnViewFamily"),
    tabDemo: document.getElementById("tabDemo"),
    tabGuided: document.getElementById("tabGuided"),
    demoPane: document.getElementById("demoPane"),
    guidedPane: document.getElementById("guidedPane"),
    interestChips: document.getElementById("interestChips"),
    customInterest: document.getElementById("customInterest"),
    gradesGrid: document.getElementById("gradesGrid"),
    inputBudget: document.getElementById("inputBudget"),
    inputPref: document.getElementById("inputPref"),
    inputWorry: document.getElementById("inputWorry"),
    guidedForm: document.getElementById("guidedForm"),
    chatLog: document.getElementById("chatLog"),
    chatForm: document.getElementById("chatForm"),
    chatInput: document.getElementById("chatInput"),
    chatQuickChips: document.getElementById("chatQuickChips"),
    btnOpenAiModal: document.getElementById("btnOpenAiModal"),
    aiModal: document.getElementById("aiModal"),
    geminiKeyInput: document.getElementById("geminiKeyInput"),
    btnSaveKey: document.getElementById("btnSaveKey"),
    btnClearKey: document.getElementById("btnClearKey"),
  };

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderProfileList() {
    els.profileList.innerHTML = PERFILES.map((p) => {
      const active = state.mode === "demo" && state.activeProfile.id === p.id ? "active" : "";
      return `
        <button type="button" class="profile-item ${active}" data-pid="${esc(p.id)}">
          <div class="profile-item-head">
            <span>${esc(p.id)} · ${esc(p.ciudad)} (${p.edad} años)</span>
            <span class="mono">S/ ${p.presupuesto}/mes</span>
          </div>
          <div class="profile-item-meta">${esc(p.intereses.join(" · "))}</div>
          <div class="profile-item-worry">Preocupación: ${esc(p.preocupacion)}</div>
        </button>
      `;
    }).join("");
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
          <option value="AD">AD (Logro destacado)</option>
          <option value="A" selected>A (Logro esperado)</option>
          <option value="B">B (En proceso)</option>
          <option value="C">C (En inicio)</option>
        </select>
      </div>
    `
    ).join("");
  }

  function renderProfileSummary() {
    const p = state.activeProfile;
    const topGrades = Object.entries(p.notas || {})
      .filter(([, g]) => g === "AD")
      .map(([c]) => `${c}: AD`);
    const lowGrades = Object.entries(p.notas || {})
      .filter(([, g]) => g === "C")
      .map(([c]) => `${c}: C`);

    els.profileSummary.innerHTML = `
      <div>
        <div class="career-rank">${p.id ? `Perfil ficticio ${esc(p.id)}` : "Exploración anónima"}</div>
        <h2 style="margin: 2px 0 4px; font-size: 18px">
          ${p.edad} años · ${esc(p.grado)} · ${esc(p.ciudad)}
        </h2>
        <div class="badges-row">
          <span class="badge">Presupuesto: S/ ${p.presupuesto}/mes</span>
          <span class="badge">Preferencia: ${esc(p.preferencia)}</span>
          ${topGrades.map((t) => `<span class="badge public">${esc(t)}</span>`).join("")}
          ${lowGrades.map((l) => `<span class="badge warn">${esc(l)}</span>`).join("")}
        </div>
      </div>
      <div style="max-width: 340px; font-size: 13px; color: var(--ink-muted)">
        <strong>Preocupación principal:</strong> ${esc(p.preocupacion)}
      </div>
    `;
  }

  function renderYouthView() {
    const rep = state.report;
    els.guidanceBanner.innerHTML = `
      <h2>${esc(rep.banner.title)}</h2>
      <p>${esc(rep.banner.body)}</p>
    `;

    els.cardsGrid.innerHTML = rep.top3
      .map((item, idx) => {
        const c = item.career;
        const isUni = c.tipo === "Carrera universitaria";
        const pct = (val, max) => Math.round((val / max) * 100);
        const costLabel =
          c.pension_min === 0
            ? `S/ 0 (pública) – S/ ${c.pension_max}/mes`
            : `S/ ${c.pension_min} – S/ ${c.pension_max}/mes`;

        return `
          <article class="panel career-card">
            <div class="career-head">
              <div>
                <div class="career-rank">Camino recomendado #${idx + 1} · ${esc(c.id)} · ${esc(c.area)}</div>
                <h3 class="career-title">${esc(c.nombre)}</h3>
                <div class="badges-row">
                  <span class="badge ${isUni ? "uni" : "tech"}">${esc(c.tipo)} · ${c.duracion_anios} años</span>
                  ${
                    c.pension_min === 0
                      ? `<span class="badge public">Oferta pública S/ 0 disponible</span>`
                      : `<span class="badge warn">Solo oferta privada referencial</span>`
                  }
                </div>
              </div>
              <div class="score-box">
                <div class="score-value mono">${item.total}<span style="font-size:14px;color:var(--ink-muted)">/100</span></div>
                <div class="score-caption">Afinidad explicable</div>
              </div>
            </div>

            <div class="bars-grid">
              <div class="bar-item">
                <label><span>Intereses</span><span class="mono">${item.breakdown.intereses}/35</span></label>
                <div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.intereses, 35)}%"></div></div>
              </div>
              <div class="bar-item">
                <label><span>Cursos</span><span class="mono">${item.breakdown.cursos}/25</span></label>
                <div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.cursos, 25)}%"></div></div>
              </div>
              <div class="bar-item">
                <label><span>Presupuesto</span><span class="mono">${item.breakdown.presupuesto}/20</span></label>
                <div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.presupuesto, 20)}%"></div></div>
              </div>
              <div class="bar-item">
                <label><span>Modalidad</span><span class="mono">${item.breakdown.modalidad}/15</span></label>
                <div class="bar-track"><div class="bar-fill" style="width:${pct(item.breakdown.modalidad, 15)}%"></div></div>
              </div>
            </div>

            <div class="career-facts">
              <div class="fact-box">
                <strong>Costo mensual ref.</strong>
                <span>${esc(costLabel)}</span>
              </div>
              <div class="fact-box">
                <strong>Requisitos</strong>
                <span>${esc(c.requisitos)} · Pide: ${esc(c.cursos_relacionados.join(", "))}</span>
              </div>
              <div class="fact-box">
                <strong>Salidas laborales</strong>
                <span>${esc(c.salidas_laborales.join(" · "))}</span>
              </div>
            </div>

            <div class="why-box">
              <strong>¿Por qué encaja contigo?</strong> ${esc(item.whyItFits)}
            </div>

            ${
              item.alerts.length
                ? `<div class="alerts-box"><strong>Qué debes tener en cuenta:</strong><ul>${item.alerts
                    .map((a) => `<li>${esc(a)}</li>`)
                    .join("")}</ul></div>`
                : ""
            }

            <div class="step-box">
              <strong>Primer paso esta semana:</strong> ${esc(item.firstStep)}
            </div>
          </article>
        `;
      })
      .join("");

    const extras = [];
    if (rep.bridgePath) {
      extras.push(`
        <article class="panel">
          <div class="career-rank">Camino puente (técnico → universidad)</div>
          <h3 style="margin:4px 0 6px;font-size:17px">${esc(rep.bridgePath.from.nombre)} → ${esc(rep.bridgePath.to.nombre)}</h3>
          <p style="margin:0;font-size:13.5px;color:var(--ink-muted)">${esc(rep.bridgePath.reason)}</p>
        </article>
      `);
    }
    if (rep.showManantialTechBridge) {
      extras.push(`
        <article class="panel manantial-card">
          <div class="career-rank">Referencia real del mercado TI (Manantial)</div>
          <h3 style="margin:4px 0 6px;font-size:17px">Habilidades valoradas hoy en tecnología</h3>
          <p style="margin:0;font-size:13.5px;color:var(--ink-muted)">
            Empresas tech peruanas como <strong>Manantial</strong> buscan base en Linux, bases de datos, fundamentos cloud (AWS/GCP), inglés técnico intermedio y comunicación clara. Existen rutas gratuitas de entrada joven como <em>AWS re/Start</em> y programas <em>Trainee</em>.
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
            <div class="career-rank">Ficha para conversar en casa</div>
            <h2 style="margin:2px 0 0;font-size:20px">${esc(fs.headline)}</h2>
          </div>
          <button id="btnPrintFamily" type="button" class="btn-primary no-print">Imprimir / Guardar PDF</button>
        </div>

        <div class="why-box" style="margin-bottom:14px">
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
                  <td><strong>${esc(r.nombre)}</strong> <span class="mono" style="color:var(--ink-muted)">(${esc(r.id)})</span></td>
                  <td>${esc(r.tipoDuracion)}</td>
                  <td>${esc(r.costoTexto)}</td>
                  <td>${esc(r.salidas)}</td>
                  <td>${esc(r.fortalezaAprovechada)}</td>
                </tr>
              `
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <p style="margin:14px 0 0;font-size:12.5px;color:var(--ink-muted)">
          Nota importante: Los montos son aproximados para orientar la conversación; "S/ 0" indica que existe oferta pública sin pensión mensual en universidades o institutos del Estado. <strong>Rumbo orienta, no decide por el estudiante.</strong>
        </p>
      </article>
    `;

    const printBtn = document.getElementById("btnPrintFamily");
    if (printBtn) {
      printBtn.addEventListener("click", () => window.print());
    }
  }

  function renderChatLog() {
    els.chatLog.innerHTML = state.chatHistory
      .map((m) => `<div class="msg ${m.role}">${esc(m.text)}</div>`)
      .join("");
    els.chatLog.scrollTop = els.chatLog.scrollHeight;
  }

  function recompute(resetChat = true) {
    state.report = buildRecommendationReport(state.activeProfile);
    if (resetChat) {
      state.chatHistory = [
        {
          role: "bot",
          text: `Listo: analicé el perfil (${state.activeProfile.edad} años, presupuesto S/ ${state.activeProfile.presupuesto}/mes). Tu camino #1 actual es ${state.report.top3[0].career.nombre} (${state.report.top3[0].total}/100 pts). ¿Qué escenario quieres probar?`,
        },
      ];
    }
    renderProfileList();
    renderProfileSummary();
    renderYouthView();
    renderFamilyView();
    renderChatLog();
  }

  function switchView(view) {
    state.view = view;
    const isYouth = view === "youth";
    els.youthView.classList.toggle("hidden", !isYouth);
    els.familyView.classList.toggle("hidden", isYouth);
    els.btnViewYouth.setAttribute("aria-pressed", String(isYouth));
    els.btnViewFamily.setAttribute("aria-pressed", String(!isYouth));
  }

  function switchMode(mode) {
    state.mode = mode;
    const isDemo = mode === "demo";
    els.demoPane.classList.toggle("hidden", !isDemo);
    els.guidedPane.classList.toggle("hidden", isDemo);
    els.tabDemo.setAttribute("aria-selected", String(isDemo));
    els.tabGuided.setAttribute("aria-selected", String(!isDemo));
  }

  async function handleQuestion(question) {
    if (!question.trim()) return;
    state.chatHistory.push({ role: "user", text: question });
    renderChatLog();

    const det = answerFollowUp(question, state.activeProfile, state.report);
    const reply = await askGeminiIfConfigured(state.geminiKey, question, state.activeProfile, state.report, det);

    if (reply.updatedReport) {
      state.report = reply.updatedReport;
      renderYouthView();
      renderFamilyView();
    }
    state.chatHistory.push({ role: "bot", text: reply.text });
    renderChatLog();
  }

  // Event bindings
  els.profileList.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-pid]");
    if (!btn) return;
    const found = PERFILES.find((p) => p.id === btn.dataset.pid);
    if (found) {
      state.mode = "demo";
      state.activeProfile = found;
      recompute(true);
    }
  });

  els.btnViewYouth.addEventListener("click", () => switchView("youth"));
  els.btnViewFamily.addEventListener("click", () => switchView("family"));
  els.tabDemo.addEventListener("click", () => switchMode("demo"));
  els.tabGuided.addEventListener("click", () => switchMode("guided"));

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

    state.activeProfile = {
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
    recompute(true);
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

  els.btnOpenAiModal.addEventListener("click", () => {
    els.geminiKeyInput.value = state.geminiKey;
    els.aiModal.showModal();
  });
  els.btnSaveKey.addEventListener("click", () => {
    state.geminiKey = els.geminiKeyInput.value.trim();
    els.btnOpenAiModal.textContent = state.geminiKey ? "IA en vivo: Gemini activo" : "IA en vivo (opcional)";
    els.aiModal.close();
  });
  els.btnClearKey.addEventListener("click", () => {
    state.geminiKey = "";
    els.geminiKeyInput.value = "";
    els.btnOpenAiModal.textContent = "IA en vivo (opcional)";
    els.aiModal.close();
  });

  // Init
  renderGuidedInputs();
  recompute(true);
})();
