/*
 * TripletEnT Studio — Interactive UI Controller, Jablonski Diagram,
 * EnT-vs-SET Selectivity Quadrant, 3D T₁ Spin-Density Viewer & E→Z PSS Curve
 */

(function () {
  "use strict";

  const E = window.TripletEnT;

  const state = {
    theme: "dark",
    activeMode: "screening",
    lastScreen: null,
    selectedPcId: null,
    viewer3d: null,
    t1CubeMode: "t1_spin",
    lastEz: null,
    activeEzTwist: 6.2,
    lastBimol: null,
    activeInputTargetId: null,
    jsmeApplet: null,
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderLatex(el, tex) {
    if (!el) return;
    if (window.katex) {
      try {
        window.katex.render(tex, el, { displayMode: true, throwOnError: false });
        return;
      } catch (_) {}
    }
    el.innerHTML = `<code class="mono">${escapeHtml(tex)}</code>`;
  }

  // =========================================================================
  // 1. INTERACTIVE JABLONSKI DIAGRAM SVG (PC S₀ -> S₁ -> T₁ --EnT--> Sub T₁)
  // =========================================================================
  function renderJablonskiSVG(sub, catRow) {
    const W = 390, H = 275;
    const pc = catRow.pc;
    const pcS1 = Number((28591.0 / pc.lambdaMaxNm).toFixed(1));
    const maxE = Math.max(pcS1, sub.es1Kcal, pc.etKcal, sub.etKcal, 75) + 8;
    const yOf = (kcal) => H - 32 - (kcal / maxE) * (H - 58);

    const yS0 = yOf(0);
    const yPcS1 = yOf(pcS1);
    const yPcT1 = yOf(pc.etKcal);
    const ySubT1 = yOf(sub.etKcal);
    const ySubS1 = yOf(Math.min(maxE - 4, sub.es1Kcal));

    const txtCol = state.theme === "light" ? "#0f172a" : "#e2e8f0";
    const mutedCol = state.theme === "light" ? "#64748b" : "#94a3b8";
    const entOk = catRow.dG_EnT <= 2.5;
    const arrowCol = entOk ? "#10b981" : "#f43f5e";

    return `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" style="font-family: 'JetBrains Mono', monospace;">
        <text x="95" y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="${txtCol}">${escapeHtml(pc.name.slice(0, 20))}</text>
        <text x="300" y="18" text-anchor="middle" font-size="10.5" font-weight="700" fill="${txtCol}">Substrate</text>

        <!-- Ground states S0 -->
        <line x1="40" y1="${yS0.toFixed(1)}" x2="150" y2="${yS0.toFixed(1)}" stroke="${mutedCol}" stroke-width="2.5" />
        <text x="95" y="${(yS0 + 14).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="${mutedCol}">S₀ (0 kcal)</text>

        <line x1="245" y1="${yS0.toFixed(1)}" x2="355" y2="${yS0.toFixed(1)}" stroke="${mutedCol}" stroke-width="2.5" />
        <text x="300" y="${(yS0 + 14).toFixed(1)}" text-anchor="middle" font-size="9.5" fill="${mutedCol}">S₀ (0 kcal)</text>

        <!-- PC S1 & ISC -->
        <line x1="40" y1="${yPcS1.toFixed(1)}" x2="105" y2="${yPcS1.toFixed(1)}" stroke="#38bdf8" stroke-width="2.6" />
        <text x="72" y="${(yPcS1 - 6).toFixed(1)}" text-anchor="middle" font-size="9" fill="#38bdf8">S₁ (${pc.lambdaMaxNm}nm)</text>

        <!-- Excitation arrow S0 -> S1 -->
        <line x1="62" y1="${(yS0 - 3).toFixed(1)}" x2="62" y2="${(yPcS1 + 4).toFixed(1)}" stroke="#38bdf8" stroke-width="2" />
        <polygon points="62,${yPcS1.toFixed(1)} 58,${(yPcS1 + 7).toFixed(1)} 66,${(yPcS1 + 7).toFixed(1)}" fill="#38bdf8" />

        <!-- ISC dashed curve S1 -> T1 -->
        <path d="M105 ${yPcS1.toFixed(1)} Q122 ${(0.5 * (yPcS1 + yPcT1)).toFixed(1)} 125 ${yPcT1.toFixed(1)}" fill="none" stroke="#a855f7" stroke-width="1.6" stroke-dasharray="3 2" />
        <text x="132" y="${(0.5 * (yPcS1 + yPcT1)).toFixed(1)}" font-size="8.5" fill="#a855f7">ISC</text>

        <!-- PC T1 -->
        <line x1="95" y1="${yPcT1.toFixed(1)}" x2="170" y2="${yPcT1.toFixed(1)}" stroke="#a855f7" stroke-width="3" />
        <text x="132" y="${(yPcT1 + 13).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#a855f7">T₁ ${pc.etKcal.toFixed(1)}</text>

        <!-- Substrate S1 (faint) & T1 -->
        <line x1="285" y1="${ySubS1.toFixed(1)}" x2="355" y2="${ySubS1.toFixed(1)}" stroke="${mutedCol}" stroke-width="1.5" stroke-dasharray="3 3" />
        <text x="320" y="${(ySubS1 - 5).toFixed(1)}" text-anchor="middle" font-size="8.5" fill="${mutedCol}">S₁ (${sub.lambdaOnsetNm}nm)</text>

        <line x1="230" y1="${ySubT1.toFixed(1)}" x2="335" y2="${ySubT1.toFixed(1)}" stroke="#f59e0b" stroke-width="3" />
        <text x="282" y="${(ySubT1 + 13).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#f59e0b">T₁ ${sub.etKcal.toFixed(1)}</text>

        <!-- Dexter EnT Transfer Arrow -->
        <line x1="172" y1="${yPcT1.toFixed(1)}" x2="226" y2="${ySubT1.toFixed(1)}" stroke="${arrowCol}" stroke-width="2.4" stroke-dasharray="${entOk ? "none" : "4 3"}" />
        <circle cx="228" cy="${ySubT1.toFixed(1)}" r="3.4" fill="${arrowCol}" />
        <rect x="155" y="${(0.5 * (yPcT1 + ySubT1) - 21).toFixed(1)}" width="92" height="17" rx="4" fill="rgba(15,23,42,0.85)" stroke="${arrowCol}" stroke-width="1" />
        <text x="201" y="${(0.5 * (yPcT1 + ySubT1) - 9).toFixed(1)}" text-anchor="middle" font-size="8.8" font-weight="700" fill="${arrowCol}">ΔG=${catRow.dG_EnT >= 0 ? "+" : ""}${catRow.dG_EnT} kcal</text>
      </svg>`;
  }

  // =========================================================================
  // 2. EnT vs. SET SELECTIVITY QUADRANT SCATTER PLOT SVG
  // =========================================================================
  function renderSelectivityQuadrantSVG(screenRes) {
    const W = 420, H = 275;
    const padL = 46, padR = 18, padT = 22, padB = 34;
    const rows = screenRes.rankedCatalysts;
    const subEt = screenRes.substrate.etKcal;

    // X-axis: Photocatalyst E_T (38 .. 78 kcal/mol); Y-axis: Worst Competing ΔG_SET (-28 .. +32 kcal/mol)
    const xMin = 38, xMax = 78;
    const yMin = -28, yMax = 32;
    const xOf = (et) => padL + ((et - xMin) / (xMax - xMin)) * (W - padL - padR);
    const yOf = (dgSet) => H - padB - ((Math.max(yMin, Math.min(yMax, dgSet)) - yMin) / (yMax - yMin)) * (H - padT - padB);

    const xSub = xOf(Math.max(xMin, Math.min(xMax, subEt)));
    const yZeroSet = yOf(1.5);
    const txtCol = state.theme === "light" ? "#0f172a" : "#e2e8f0";
    const subCol = state.theme === "light" ? "#64748b" : "#94a3b8";

    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" style="font-family: 'JetBrains Mono', monospace;">`,
      // Green Clean EnT Zone (E_T(PC) >= E_T(Sub) AND min ΔG_SET > +1.5 kcal/mol)
      `<rect x="${xSub.toFixed(1)}" y="${padT}" width="${Math.max(0, W - padR - xSub).toFixed(1)}" height="${Math.max(0, yZeroSet - padT).toFixed(1)}" fill="rgba(16,185,129,0.13)" />`,
      `<text x="${Math.min(W - 65, xSub + 6).toFixed(1)}" y="${padT + 13}" font-size="8.5" font-weight="700" fill="#10b981">CLEAN EnT ZONE</text>`,
      // Threshold lines
      `<line x1="${xSub.toFixed(1)}" y1="${padT}" x2="${xSub.toFixed(1)}" y2="${H - padB}" stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="4 3" />`,
      `<line x1="${padL}" y1="${yZeroSet.toFixed(1)}" x2="${W - padR}" y2="${yZeroSet.toFixed(1)}" stroke="#f43f5e" stroke-width="1.3" stroke-dasharray="4 3" />`,
      `<text x="${padL + 4}" y="${(yZeroSet + 11).toFixed(1)}" font-size="8" fill="#f43f5e">SET Competes Below (ΔG_SET &lt; +1.5)</text>`,
      // Axes
      `<line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="${subCol}" stroke-width="1.2" />`,
      `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="${subCol}" stroke-width="1.2" />`,
      `<text x="${0.5 * (padL + W - padR)}" y="${H - 7}" text-anchor="middle" font-size="9.5" fill="${txtCol}">Photocatalyst E_T(PC*) (kcal/mol)</text>`,
      `<text x="13" y="${0.5 * (padT + H - padB)}" text-anchor="middle" font-size="9.5" fill="${txtCol}" transform="rotate(-90 13 ${0.5 * (padT + H - padB)})">Min ΔG_SET (kcal/mol)</text>`,
    ];

    for (const tickX of [40, 50, 60, 70]) {
      const tx = xOf(tickX);
      parts.push(`<text x="${tx.toFixed(1)}" y="${H - padB + 13}" text-anchor="middle" font-size="8.5" fill="${subCol}">${tickX}</text>`);
    }

    rows.forEach((r) => {
      const cx = xOf(r.pc.etKcal);
      const cy = yOf(r.minDG_SET);
      const col =
        r.badgeClass === "verdict-clean"
          ? "#10b981"
          : r.badgeClass === "verdict-warn"
          ? "#f59e0b"
          : r.badgeClass === "verdict-rev"
          ? "#38bdf8"
          : r.badgeClass === "verdict-set"
          ? "#a855f7"
          : "#64748b";
      const isSel = state.selectedPcId === r.pc.id;
      parts.push(
        `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${isSel ? 6.5 : 4.6}" fill="${col}" stroke="#ffffff" stroke-width="${isSel ? 1.8 : 0.8}" style="cursor:pointer;" data-pc-dot="${r.pc.id}">` +
          `<title>${escapeHtml(r.pc.name)}: E_T=${r.pc.etKcal}, min ΔG_SET=${r.minDG_SET} kcal/mol (${r.verdict})</title>` +
        `</circle>`
      );
    });

    parts.push("</svg>");
    return parts.join("");
  }

  // =========================================================================
  // 3. 3D T₁ BIRADICAL SPIN-DENSITY VIEWER (3Dmol.js)
  // =========================================================================
  function render3DTripletViewer(sub, resetCam = false) {
    const container = $("t1Mol3dContainer");
    if (!container || typeof window.$3Dmol === "undefined") return;
    if (!state.viewer3d) {
      state.viewer3d = window.$3Dmol.createViewer(container, {
        backgroundColor: state.theme === "light" ? "#f1f5f9" : "#070b16",
        antialias: true,
      });
    }
    const v = state.viewer3d;
    v.setBackgroundColor(state.theme === "light" ? "#f1f5f9" : "#070b16");
    v.removeAllModels();
    v.removeAllSurfaces();
    v.removeAllLabels();

    v.addModel(sub.xyzString, "xyz");
    v.setStyle({}, { stick: { radius: 0.13, colorscheme: "Jmol" }, sphere: { scale: 0.25, colorscheme: "Jmol" } });

    const cubeMode = state.t1CubeMode;
    const cubeStr = E.generateTripletCube(sub, cubeMode);
    const vol = new window.$3Dmol.VolumeData(cubeStr, "cube");

    if (cubeMode === "t1_spin") {
      v.addIsosurface(vol, { isoval: 0.032, color: "#a855f7", opacity: 0.78, smoothness: 2 });
    } else {
      v.addIsosurface(vol, { isoval: 0.035, color: "#ef4444", opacity: 0.78, smoothness: 2 });
      v.addIsosurface(vol, { isoval: -0.035, color: "#38bdf8", opacity: 0.78, smoothness: 2 });
    }

    const top2 = sub.heavySpinTable.slice(0, 2).map((x) => `${x.label} (${x.t1Spin.toFixed(2)})`).join(", ");
    $("t1SpinTopBadge").textContent = `T₁ Diradical Max: ${top2}`;

    if (resetCam) v.zoomTo();
    v.render();
  }

  // =========================================================================
  // MODE 01 RUNNER: 20-PHOTOCATALYST COMPATIBILITY MATRIX
  // =========================================================================
  function updateSelectedCatalystInspector() {
    if (!state.lastScreen || !state.lastScreen.rankedCatalysts.length) return;
    const row =
      state.lastScreen.rankedCatalysts.find((r) => r.pc.id === state.selectedPcId) ||
      state.lastScreen.rankedCatalysts[0];
    state.selectedPcId = row.pc.id;

    $("jablonskiSubtitle").textContent = `Inspecting: ${row.pc.name} (${row.pc.ledLabel})`;
    $("jablonskiSvgBox").innerHTML = renderJablonskiSVG(state.lastScreen.substrate, row);
    $("quadrantSvgBox").innerHTML = renderSelectivityQuadrantSVG(state.lastScreen);

    $("quadrantSvgBox").querySelectorAll("[data-pc-dot]").forEach((dot) => {
      dot.addEventListener("click", () => {
        state.selectedPcId = dot.getAttribute("data-pc-dot");
        updateSelectedCatalystInspector();
      });
    });

    const tex1 = String.raw`\Delta G_{\text{EnT}} = ${state.lastScreen.substrate.etKcal} - ${row.pc.etKcal} = \mathbf{${row.dG_EnT >= 0 ? "+" : ""}${row.dG_EnT}\text{ kcal/mol}}, \quad \log_{10}k_{\text{EnT}} = ${row.logK_EnT}, \quad \Phi_{\text{EnT}} = \mathbf{${row.phiEnTPct}\%}`;
    const tex2 = String.raw`\Delta G_{\text{SET,ox}} = \mathbf{${row.dG_SET_ox >= 0 ? "+" : ""}${row.dG_SET_ox}}, \quad \Delta G_{\text{SET,red}} = \mathbf{${row.dG_SET_red >= 0 ? "+" : ""}${row.dG_SET_red}\text{ kcal/mol}} \;\Longrightarrow\; \text{${row.minDG_SET > 1.5 ? "SET Disfavored (Clean EnT)" : "Competing SET Active!"}}`;
    renderLatex($("katexDexterEq"), tex1);
    renderLatex($("katexRehmWellerEq"), tex2);
  }

  function renderScreeningTableRows() {
    if (!state.lastScreen) return;
    const q = ($("pcSearchInput")?.value || "").trim().toLowerCase();
    const fam = $("pcFamilyFilter")?.value || "all";

    const filtered = state.lastScreen.rankedCatalysts.filter((r) => {
      if (q && !r.pc.name.toLowerCase().includes(q) && !r.pc.family.toLowerCase().includes(q)) {
        return false;
      }
      if (fam !== "all") {
        if (fam === "Organo") {
          return !r.pc.family.includes("Ir(III)") && !r.pc.family.includes("Ru(II)") && !r.pc.family.includes("TADF");
        }
        return r.pc.family.includes(fam);
      }
      return true;
    });

    const tbody = $("screenCatalystTable").querySelector("tbody");
    tbody.innerHTML = filtered
      .map(
        (r) => `
        <tr class="${r.rank === 1 ? "rank-1" : ""}" data-pc-row="${r.pc.id}" style="cursor:pointer;">
          <td><strong>#${r.rank}</strong></td>
          <td><strong>${escapeHtml(r.pc.name)}</strong><br/><span style="font-size:0.68rem;color:var(--text-muted);">${escapeHtml(r.pc.family)}</span></td>
          <td>${escapeHtml(r.pc.ledLabel)}${r.directAbsWarning ? ' <span title="Substrate absorbs near LED!">⚠️UV</span>' : ""}</td>
          <td><strong>${r.pc.etKcal.toFixed(1)}</strong></td>
          <td>${r.pc.tauUs}</td>
          <td style="color:${r.dG_EnT <= 0 ? "var(--accent-emerald)" : r.dG_EnT <= 3 ? "var(--accent-amber)" : "var(--accent-rose)"};">${r.dG_EnT >= 0 ? "+" : ""}${r.dG_EnT.toFixed(1)}</td>
          <td>${r.logK_EnT.toFixed(2)}</td>
          <td><strong>${r.phiEnTPct.toFixed(1)}%</strong></td>
          <td style="color:${r.dG_SET_ox <= 1.5 ? "var(--accent-amber)" : "var(--text-secondary)"};">${r.dG_SET_ox >= 0 ? "+" : ""}${r.dG_SET_ox.toFixed(1)}</td>
          <td style="color:${r.dG_SET_red <= 1.5 ? "var(--accent-amber)" : "var(--text-secondary)"};">${r.dG_SET_red >= 0 ? "+" : ""}${r.dG_SET_red.toFixed(1)}</td>
          <td><span class="v-badge ${r.badgeClass}">${escapeHtml(r.verdict)}</span></td>
        </tr>`
      )
      .join("");

    tbody.querySelectorAll("[data-pc-row]").forEach((tr) => {
      tr.addEventListener("click", () => {
        state.selectedPcId = tr.getAttribute("data-pc-row");
        updateSelectedCatalystInspector();
      });
    });
  }

  function runScreeningMode() {
    const errEl = $("screenErrorBanner");
    errEl.style.display = "none";
    try {
      const smiles = $("screenSmilesInput").value.trim();
      const concM = Number($("screenConcInput").value || 0.10);
      const ledFilterNm = $("screenLedSelect").value;
      const etOverrideKcal = $("overrideEtInput").value.trim();
      const eOxOverride = $("overrideEoxInput").value.trim();
      const eRedOverride = $("overrideEredInput").value.trim();

      const res = E.screenPhotocatalystsForSubstrate(smiles, {
        concM,
        ledFilterNm,
        etOverrideKcal: etOverrideKcal === "" ? null : Number(etOverrideKcal),
        eOxOverride: eOxOverride === "" ? null : Number(eOxOverride),
        eRedOverride: eRedOverride === "" ? null : Number(eRedOverride),
      });
      state.lastScreen = res;
      state.selectedPcId = res.topCatalyst?.pc.id || null;

      const s = res.substrate;
      $("screenChromophoreBadge").textContent = s.chromophoreClass;
      $("kpiSubEt").textContent = s.etKcal.toFixed(1);
      $("kpiSubEtEv").textContent = `${s.etEv} eV · Λ_HL = ${s.lambdaOverlap}`;
      $("kpiSubLambda").textContent = `${s.lambdaOnsetNm} nm`;
      $("kpiSubS1").textContent = `S₁ ≈ ${s.es1Kcal} kcal/mol`;
      $("kpiSubEox").textContent = `+${s.eOxVsSce.toFixed(2)} V`;
      $("kpiSubEred").textContent = `${s.eRedVsSce.toFixed(2)} V`;

      if (res.topCatalyst) {
        $("kpiTopPc").textContent = res.topCatalyst.pc.name;
        $("kpiTopPcSub").textContent = `${res.topCatalyst.pc.ledLabel} · Φ = ${res.topCatalyst.phiEnTPct}%`;
      } else {
        $("kpiTopPc").textContent = "No Match at LED";
        $("kpiTopPcSub").textContent = "Widen LED filter";
      }
      $("kpiCleanCount").textContent = `${res.cleanCount}`;
      $("kpiWarnCount").textContent = `${res.competingSetCount} with SET competition`;

      render3DTripletViewer(s, true);
      updateSelectedCatalystInspector();
      renderScreeningTableRows();
    } catch (err) {
      errEl.textContent = err.message || String(err);
      errEl.style.display = "block";
    }
  }

  // =========================================================================
  // MODE 02: CONTRA-THERMODYNAMIC E -> Z PHOTOISOMERIZATION CURVE
  // =========================================================================
  function renderEzBellCurveSVG(ezRes) {
    const W = 760, H = 240;
    const padL = 52, padR = 24, padT = 22, padB = 36;
    const xMin = 38, xMax = 78;
    const xOf = (et) => padL + ((et - xMin) / (xMax - xMin)) * (W - padL - padR);
    const yOf = (pct) => H - padB - (pct / 100.0) * (H - padT - padB);

    const xE = xOf(ezRes.subE.etKcal);
    const xZ = xOf(ezRes.subZ.etKcal);
    const txtCol = state.theme === "light" ? "#0f172a" : "#e2e8f0";
    const subCol = state.theme === "light" ? "#64748b" : "#94a3b8";

    // Continuous theoretical PSS curve across E_T = 38..78
    const pts = [];
    for (let et = xMin; et <= xMax; et += 0.5) {
      const kE = 3.2e9 / (1 + Math.exp((ezRes.subE.etKcal - et) / 0.592));
      const kZ = Math.max(3.2e9 / (1 + Math.exp((ezRes.subZ.etKcal - et) / 0.592)), 0.018 * kE);
      const phi = (kE * 3e-6 * 0.05) / (1 + kE * 3e-6 * 0.05);
      const r = (kE * 0.52) / (kZ * 0.48);
      const zPct = phi < 0.01 ? 0 : (100 * r) / (1 + r);
      pts.push(`${xOf(et).toFixed(1)},${yOf(zPct).toFixed(1)}`);
    }

    const parts = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="${H}" style="font-family: 'JetBrains Mono', monospace;">`,
      `<rect x="${xE.toFixed(1)}" y="${padT}" width="${Math.max(2, xZ - xE).toFixed(1)}" height="${H - padT - padB}" fill="rgba(16,185,129,0.15)" />`,
      `<line x1="${xE.toFixed(1)}" y1="${padT}" x2="${xE.toFixed(1)}" y2="${H - padB}" stroke="#10b981" stroke-width="1.5" stroke-dasharray="4 3" />`,
      `<line x1="${xZ.toFixed(1)}" y1="${padT}" x2="${xZ.toFixed(1)}" y2="${H - padB}" stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="4 3" />`,
      `<text x="${xE.toFixed(1)}" y="${padT - 5}" text-anchor="middle" font-size="9" font-weight="700" fill="#10b981">E_T(E)=${ezRes.subE.etKcal}</text>`,
      `<text x="${xZ.toFixed(1)}" y="${padT - 5}" text-anchor="middle" font-size="9" font-weight="700" fill="#f59e0b">E_T(Z)=${ezRes.subZ.etKcal}</text>`,
      `<polyline fill="none" stroke="#38bdf8" stroke-width="2.4" points="${pts.join(" ")}" />`,
      `<line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="${subCol}" stroke-width="1.2" />`,
      `<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="${subCol}" stroke-width="1.2" />`,
      `<text x="${0.5 * (padL + W - padR)}" y="${H - 8}" text-anchor="middle" font-size="10" fill="${txtCol}">Sensitizer Triplet Energy E_T(PC*) (kcal/mol) — Shaded Window = Selective E → Z Pumping</text>`,
      `<text x="15" y="${0.5 * (padT + H - padB)}" text-anchor="middle" font-size="10" fill="${txtCol}" transform="rotate(-90 15 ${0.5 * (padT + H - padB)})">% Z-Isomer at PSS</text>`,
    ];

    ezRes.rankedCatalysts.forEach((r) => {
      const cx = xOf(r.pc.etKcal);
      const cy = yOf(r.pssZ);
      parts.push(
        `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.5" fill="${r.pssZ >= 85 ? "#10b981" : "#94a3b8"}" stroke="#fff" stroke-width="0.9">` +
          `<title>${escapeHtml(r.pc.name)} (E_T=${r.pc.etKcal}): ${r.pssZ}:${r.pssE} Z:E</title></circle>`
      );
    });
    parts.push("</svg>");
    return parts.join("");
  }

  function runEzMode() {
    const errEl = $("ezErrorBanner");
    errEl.style.display = "none";
    try {
      const res = E.solveEZPhotoisomerization($("ezSmilesE").value.trim(), $("ezSmilesZ").value.trim(), {
        twistPenaltyZ: state.activeEzTwist,
      });
      state.lastEz = res;
      $("ezComputedEtE").textContent = `E_T(E) = ${res.subE.etKcal} kcal/mol`;
      $("ezComputedEtZ").textContent = `E_T(Z) = ${res.subZ.etKcal} kcal/mol (ΔE_T = +${res.deltaEtWindow})`;
      $("ezCurveSubtitle").textContent = `Optimal Selective Window: ${res.subE.etKcal} – ${res.subZ.etKcal} kcal/mol · Top Sensitizer: ${res.topSensitizer.pc.name} (${res.topSensitizer.pssZ}:${res.topSensitizer.pssE} Z:E)`;
      $("ezBellCurveBox").innerHTML = renderEzBellCurveSVG(res);

      const tbody = $("ezRankTable").querySelector("tbody");
      tbody.innerHTML = res.rankedCatalysts
        .map(
          (r) => `
          <tr class="${r.rank === 1 ? "rank-1" : ""}">
            <td><strong>#${r.rank}</strong></td>
            <td><strong>${escapeHtml(r.pc.name)}</strong></td>
            <td>${escapeHtml(r.pc.ledLabel)}</td>
            <td>${r.pc.etKcal.toFixed(1)}</td>
            <td>${r.dGE >= 0 ? "+" : ""}${r.dGE.toFixed(1)}</td>
            <td>${r.dGZ >= 0 ? "+" : ""}${r.dGZ.toFixed(1)}</td>
            <td>${r.kRatioEZ}×</td>
            <td>${r.phiConversionE}%</td>
            <td><span class="v-badge ${r.pssZ >= 85 ? "verdict-clean" : r.pssZ >= 50 ? "verdict-rev" : "verdict-dead"}">${r.pssZ} : ${r.pssE} Z:E</span></td>
          </tr>`
        )
        .join("");
    } catch (err) {
      errEl.textContent = err.message || String(err);
      errEl.style.display = "block";
    }
  }

  // =========================================================================
  // MODE 03: BIMOLECULAR [2+2] & CROSS-SENSITIZATION ORTHOGONALITY
  // =========================================================================
  function runBimolMode() {
    const errEl = $("bimolErrorBanner");
    errEl.style.display = "none";
    try {
      const res = E.solveBimolecularEnTCompatibility($("bimolSmilesA").value.trim(), $("bimolSmilesB").value.trim());
      state.lastBimol = res;
      $("bimolInfoA").textContent = `E_T = ${res.subA.etKcal} kcal · E_ox = +${res.subA.eOxVsSce}V`;
      $("bimolInfoB").textContent = `E_T = ${res.subB.etKcal} kcal · E_ox = +${res.subB.eOxVsSce}V`;
      $("bimolSummarySubtitle").textContent = `Lowest-Triplet Acceptor: ${res.primaryTag} (ΔE_T separation = ${res.etSeparation} kcal/mol) · Top Pick: ${res.topCatalyst.pc.name}`;

      const tbody = $("bimolRankTable").querySelector("tbody");
      tbody.innerHTML = res.rankedCatalysts
        .map(
          (r) => `
          <tr class="${r.rank === 1 ? "rank-1" : ""}">
            <td><strong>#${r.rank}</strong></td>
            <td><strong>${escapeHtml(r.pc.name)}</strong></td>
            <td>${escapeHtml(r.pc.ledLabel)}</td>
            <td>${r.pc.etKcal.toFixed(1)}</td>
            <td>${r.dGA >= 0 ? "+" : ""}${r.dGA.toFixed(1)}</td>
            <td>${r.dGB >= 0 ? "+" : ""}${r.dGB.toFixed(1)}</td>
            <td><strong>${r.primarySharePct}%</strong></td>
            <td style="color:${r.worstSetDG <= 1.5 ? "var(--accent-amber)" : "var(--text-secondary)"};">${r.worstSetDG >= 0 ? "+" : ""}${r.worstSetDG} kcal</td>
            <td><span class="v-badge ${r.badgeClass}">${escapeHtml(r.status)}</span></td>
          </tr>`
        )
        .join("");
    } catch (err) {
      errEl.textContent = err.message || String(err);
      errEl.style.display = "block";
    }
  }

  // =========================================================================
  // PRESETS, MODALS & EVENT WIRING
  // =========================================================================
  function populatePresets() {
    const s1 = $("screenPresetSelect");
    E.ENT_PRESETS.screening.forEach((p, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = p.label;
      s1.appendChild(opt);
    });
    s1.addEventListener("change", () => {
      const p = E.ENT_PRESETS.screening[Number(s1.value)];
      if (!p) return;
      $("screenSmilesInput").value = p.smiles;
      $("screenConcInput").value = p.concM;
      $("overrideEtInput").value = "";
      $("overrideEoxInput").value = "";
      $("overrideEredInput").value = "";
      $("screenPresetNote").textContent = p.note;
      runScreeningMode();
    });
    $("screenPresetNote").textContent = E.ENT_PRESETS.screening[0].note;

    const s2 = $("ezPresetSelect");
    E.ENT_PRESETS.isomerization.forEach((p, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = p.label;
      s2.appendChild(opt);
    });
    const applyEz = (p) => {
      $("ezSmilesE").value = p.smilesE;
      $("ezSmilesZ").value = p.smilesZ;
      state.activeEzTwist = p.twistPenaltyZ;
      $("ezPresetNote").textContent = p.note;
    };
    s2.addEventListener("change", () => {
      const p = E.ENT_PRESETS.isomerization[Number(s2.value)];
      if (!p) return;
      applyEz(p);
      runEzMode();
    });
    applyEz(E.ENT_PRESETS.isomerization[0]);

    const s3 = $("bimolPresetSelect");
    E.ENT_PRESETS.bimolecular.forEach((p, idx) => {
      const opt = document.createElement("option");
      opt.value = String(idx);
      opt.textContent = p.label;
      s3.appendChild(opt);
    });
    const applyBimol = (p) => {
      $("bimolSmilesA").value = p.smilesA;
      $("bimolSmilesB").value = p.smilesB;
      $("bimolPresetNote").textContent = p.note;
    };
    s3.addEventListener("change", () => {
      const p = E.ENT_PRESETS.bimolecular[Number(s3.value)];
      if (!p) return;
      applyBimol(p);
      runBimolMode();
    });
    applyBimol(E.ENT_PRESETS.bimolecular[0]);
  }

  function bindEvents() {
    $("themeToggleBtn").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", state.theme);
      $("themeToggleBtn").textContent = state.theme === "dark" ? "☀️ Daylight Lab" : "🌙 Dark Photolab";
      if (state.lastScreen) {
        render3DTripletViewer(state.lastScreen.substrate, false);
        updateSelectedCatalystInspector();
      }
      if (state.lastEz) $("ezBellCurveBox").innerHTML = renderEzBellCurveSVG(state.lastEz);
    });

    document.querySelectorAll(".mode-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        const m = btn.getAttribute("data-mode");
        state.activeMode = m;
        document.querySelectorAll(".mode-tab").forEach((b) => b.classList.toggle("active", b === btn));
        document.querySelectorAll(".mode-panel").forEach((p) => p.classList.toggle("active", p.id === `panel-${m}`));
        if (m === "screening" && state.viewer3d) {
          setTimeout(() => { state.viewer3d.resize(); state.viewer3d.render(); }, 40);
        }
        if (m === "isomerization" && !state.lastEz) runEzMode();
        if (m === "bimolecular" && !state.lastBimol) runBimolMode();
      });
    });

    $("runScreenBtn").addEventListener("click", runScreeningMode);
    $("screenLedSelect").addEventListener("change", runScreeningMode);
    $("pcSearchInput").addEventListener("input", renderScreeningTableRows);
    $("pcFamilyFilter").addEventListener("change", renderScreeningTableRows);
    $("screenSmilesInput").addEventListener("keydown", (e) => { if (e.key === "Enter") runScreeningMode(); });
    $("t1CubeModeSelect").addEventListener("change", (e) => {
      state.t1CubeMode = e.target.value;
      if (state.lastScreen) render3DTripletViewer(state.lastScreen.substrate, false);
    });

    $("runEzBtn").addEventListener("click", runEzMode);
    $("runBimolBtn").addEventListener("click", runBimolMode);

    // Modals
    document.querySelectorAll("[data-sketch-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeInputTargetId = btn.getAttribute("data-sketch-target");
        $("sketchModal").classList.add("open");
        setTimeout(() => {
          if (!state.jsmeApplet && window.JSApplet && window.JSApplet.JSME) {
            state.jsmeApplet = new window.JSApplet.JSME("jsmeContainer", "100%", "340px", { options: "newlook,star" });
          }
          const cur = $(state.activeInputTargetId)?.value?.trim();
          if (state.jsmeApplet && cur) {
            try { state.jsmeApplet.readGenericMolecularInput(cur); } catch (_) {}
          }
        }, 80);
      });
    });

    document.querySelectorAll("[data-lookup-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeInputTargetId = btn.getAttribute("data-lookup-target");
        $("lookupStatusMsg").textContent = "";
        $("lookupQueryInput").value = "";
        $("lookupModal").classList.add("open");
        setTimeout(() => $("lookupQueryInput").focus(), 50);
      });
    });

    const closeSketch = () => $("sketchModal").classList.remove("open");
    $("closeSketchModalBtn").addEventListener("click", closeSketch);
    $("cancelSketchBtn").addEventListener("click", closeSketch);
    $("useSketchSmilesBtn").addEventListener("click", () => {
      if (state.jsmeApplet && state.activeInputTargetId) {
        const smi = state.jsmeApplet.smiles();
        if (smi) {
          $(state.activeInputTargetId).value = smi;
          closeSketch();
          if (state.activeInputTargetId === "screenSmilesInput") runScreeningMode();
          else if (state.activeInputTargetId.startsWith("ez")) runEzMode();
          else if (state.activeInputTargetId.startsWith("bimol")) runBimolMode();
        }
      }
    });

    const closeLookup = () => $("lookupModal").classList.remove("open");
    $("closeLookupModalBtn").addEventListener("click", closeLookup);
    $("cancelLookupBtn").addEventListener("click", closeLookup);
    const execLookup = async () => {
      const q = $("lookupQueryInput").value.trim();
      const msg = $("lookupStatusMsg");
      msg.style.color = "var(--text-secondary)";
      msg.textContent = "Resolving...";
      try {
        const res = await E.resolveChemicalName(q);
        if (state.activeInputTargetId) $(state.activeInputTargetId).value = res.smiles;
        msg.style.color = "var(--accent-emerald)";
        msg.textContent = `Resolved (${res.source}): ${res.smiles}`;
        setTimeout(() => {
          closeLookup();
          if (state.activeInputTargetId === "screenSmilesInput") runScreeningMode();
          else if (state.activeInputTargetId.startsWith("bimol")) runBimolMode();
        }, 250);
      } catch (err) {
        msg.style.color = "var(--accent-rose)";
        msg.textContent = err.message || String(err);
      }
    };
    $("runLookupBtn").addEventListener("click", execLookup);
    $("lookupQueryInput").addEventListener("keydown", (e) => { if (e.key === "Enter") execLookup(); });
  }

  function boot() {
    populatePresets();
    bindEvents();
    runScreeningMode();

    const kTimer = setInterval(() => {
      if (window.katex) {
        clearInterval(kTimer);
        updateSelectedCatalystInspector();
      }
    }, 150);
    setTimeout(() => clearInterval(kTimer), 5000);

    const rdTimer = setInterval(async () => {
      if (typeof window.initRDKitModule === "function") {
        clearInterval(rdTimer);
        const m = await E.initRDKit();
        if (m) $("engineStatusText").textContent = "24 Sensitizers · STO-3G + RDKit Ready";
      }
    }, 300);
    setTimeout(() => clearInterval(rdTimer), 10000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
