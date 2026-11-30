/*
 * Interactive Three.js + D3.js + Microscopy/Galling Explainer.
 *
 * Verified references:
 * - Three.js Visual & Interactive Encyclopedia: https://neuralpixelgames.github.io/threejs-visual-guide/
 * - D3.js Interactive Data Visualization Guide: https://dev.to/webjoe/creating-interactive-data-visualizations-with-d3js-2i08
 * - Kou, S. (2003). Welding Metallurgy (2nd ed.). ISBN: 0-471-43491-4.
 * - Messler, R. W. Jr. (2004). Principles of Welding. ISBN: 978-0-471-25376-1.
 * - TWI Solid State Welding: https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding
 */

const FALLBACK_DATA = {
  methods: [
    {
      method_id: "fusion_arc_laser",
      method_name: "Fusion Welding (Arc / Beam)",
      short_label: "Fusion (Arc/Beam)",
      thermal_regime: "Above liquidus / localized melting",
      oxide_rupture_mechanism: "Localized melting coalesces base/filler metal with thermal HAZ trade-offs.",
      joint_efficacy_score: 0.90,
      process_control_score: 0.82,
      citation_type: "ISBN",
      locator: "978-1-119-52481-6",
      source_url: "https://www.abebooks.com/Welding-Metallurgy-Kou-Sindo-Wiley/32238863283/bd",
      source_title: "Welding Metallurgy (3rd ed., Sindo Kou)"
    },
    {
      method_id: "solid_state_diffusion",
      method_name: "Solid-State Diffusion / Pressure Bonding",
      short_label: "Diffusion Bonding",
      thermal_regime: "Sub-melting solid-state regime",
      oxide_rupture_mechanism: "Controlled pressure and time/temperature promote atomic interdiffusion.",
      joint_efficacy_score: 0.86,
      process_control_score: 0.84,
      citation_type: "ISBN",
      locator: "0-471-43491-4",
      source_url: "https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf",
      source_title: "Welding Metallurgy (2nd ed., Sindo Kou)"
    },
    {
      method_id: "cold_pressure_spd",
      method_name: "Cold Pressure Welding (SPD / Vacuum / Galling)",
      short_label: "Cold Weld / Galling",
      thermal_regime: "Near-ambient / sub-melting",
      oxide_rupture_mechanism: "Oxide disruption plus normal/shear sliding or twisting exposes bare metal; surface tackiness differs from structural bond strength.",
      joint_efficacy_score: 0.78,
      process_control_score: 0.72,
      citation_type: "ISBN",
      locator: "978-0-471-25376-1",
      source_url: "https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf",
      source_title: "Principles of Welding (R. W. Messler Jr.)"
    },
    {
      method_id: "budget_box_unverified",
      method_name: "69 EUR Box Device (Video Audit Subject)",
      short_label: "69 EUR Box (Audit)",
      thermal_regime: "Uncharacterized in video telemetry",
      oxide_rupture_mechanism: "Requires instrumented load/displacement, surface prep log, and electrical/mechanical tests.",
      joint_efficacy_score: 0.35,
      process_control_score: 0.30,
      citation_type: "HTTP",
      locator: "TWI-SOLID-STATE",
      source_url: "https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding",
      source_title: "What is Solid State Welding? (TWI)"
    }
  ],
  claims: [
    {
      topic_area: "Primary Audit Subject (M2Xh4jekJ6Y)",
      audit_verdict: "Needs Quantitative Mechanical & Electrical Controls",
      required_verification: "Measure lap-shear/peel strength, surface oxide removal, and contact resistance.",
      source_title: "Principles of Welding (R. W. Messler Jr.)",
      citation_type: "ISBN",
      locator: "978-0-471-25376-1",
      source_url: "https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf"
    },
    {
      topic_area: "Vacuum & Galling Physics (pavp6dps6q0)",
      audit_verdict: "Distinguish Surface Tackiness/Galling from High-Strength Bond",
      required_verification: "Compare ambient oxide films, vacuum pressure/bagging, and soft-metal twist/friction galling with pull-test strength.",
      source_title: "What is Solid State Welding? (TWI)",
      citation_type: "HTTP",
      locator: "TWI-SOLID-STATE",
      source_url: "https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding"
    }
  ],
  trials: [
    {
      material_pair: "Gallium / Gallium (Vacuum Chamber & Vacuum Bag)",
      environment_mode: "Vacuum + mechanical press/twist",
      shear_twist_index: 0.65,
      joint_strength_note: "Surface adhesion/tackiness observed under vacuum, but separated easily on pull test.",
      reference_video: "https://www.youtube.com/watch?v=pavp6dps6q0"
    },
    {
      material_pair: "Indium / Indium (Ambient Air + Twist)",
      environment_mode: "Ambient air + frictional twist",
      shear_twist_index: 0.85,
      joint_strength_note: "Soft metal flat contact + twist produced strong sticking/galling even in air.",
      reference_video: "https://www.youtube.com/watch?v=pavp6dps6q0"
    }
  ],
  sources: [
    {
      title: "Welding Metallurgy (2nd ed., Sindo Kou)",
      citation_type: "ISBN",
      locator: "0-471-43491-4",
      url: "https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf",
      audit_note: "Quote: \"Cold welding is a solid-state welding process in which coalescence is produced by the use of mechanical force alone at room temperature.\""
    },
    {
      title: "Welding Metallurgy (3rd ed., Sindo Kou)",
      citation_type: "ISBN",
      locator: "978-1-119-52481-6",
      url: "https://www.abebooks.com/Welding-Metallurgy-Kou-Sindo-Wiley/32238863283/bd",
      audit_note: "Updated welding metallurgy reference covering microstructure, weldability, and joint integrity."
    },
    {
      title: "Principles of Welding (R. W. Messler Jr.)",
      citation_type: "ISBN",
      locator: "978-0-471-25376-1",
      url: "https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf",
      audit_note: "Quote: \"Cold welding (CW) is a solid-state welding process in which coalescence is produced by the localized application of pressure at room temperature without melting.\""
    },
    {
      title: "What is Solid State Welding? (TWI)",
      citation_type: "HTTP",
      locator: "TWI-SOLID-STATE",
      url: "https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding",
      audit_note: "Quote: \"Solid-state welding is a group of welding processes that produces coalescence at temperatures essentially below the melting point of the base materials being joined, without the addition of filler metal.\""
    },
    {
      title: "GitHub REST API: Pages",
      citation_type: "HTTP",
      locator: "GH-REST-PAGES",
      url: "https://docs.github.com/rest/pages/pages",
      audit_note: "Quote: \"The Pages API lets you configure and manage GitHub Pages sites for a repository.\""
    }
  ]
};

const MICROSCOPY_MODES = [
  {
    id: "macro",
    label: "Optical Macro (Joint & Die)",
    scaleBar: "Scale: 2.0 mm",
    modality: "Stereo Optical / Macro Imaging",
    whatToInspect: "Overlap alignment, die indentation, vacuum/twist adhesion vs. pull separation, and gross deformation.",
    diagnosticLimitation: "Cannot resolve sub-micron oxide remnants or nascent atomic bond bridges across the seam."
  },
  {
    id: "cross_section",
    label: "Cross-Section (Oxide & Bond Line)",
    scaleBar: "Scale: 25 um",
    modality: "Metallographic Cross-Section (Optical / OM)",
    whatToInspect: "Continuity of bond line, fragmented oxide stringers, galling shear bands, and unbonded micro-gaps.",
    diagnosticLimitation: "Requires sectioning, mounting, grinding/polishing, and etching; represents a 2D plane."
  },
  {
    id: "sem_fractography",
    label: "SEM Fractography (Failure Surface)",
    scaleBar: "Scale: 10 um",
    modality: "Scanning Electron Microscopy (SEM)",
    whatToInspect: "Ductile micro-void dimples (true metallic tear) vs. smooth oxide/interfacial delamination or galled smears.",
    diagnosticLimitation: "Inspects post-fracture surfaces; best paired with four-point contact resistance and pull-force logs."
  }
];

function labelOf(m) {
  return m.short_label || m.method_name;
}

async function loadAuditDataset() {
  for (const [endpoint, label] of [
    ["/api/audit", "sqlite-api"],
    ["./audit_data.json", "sqlite-json-snapshot"]
  ]) {
    try {
      const resp = await fetch(endpoint, { cache: "no-store" });
      if (resp.ok) {
        const parsed = await resp.json();
        if (parsed && Array.isArray(parsed.methods) && parsed.methods.length > 0) {
          return { data: parsed, sourceLabel: label };
        }
      }
    } catch (_) {
      // Fall through
    }
  }
  return { data: FALLBACK_DATA, sourceLabel: "embedded-fallback" };
}

function renderLists(data) {
  const claimEl = document.getElementById("claimList");
  if (claimEl) {
    claimEl.innerHTML = (data.claims || [])
      .map(
        (c) => `
        <div class="claim-item">
          <strong>${c.topic_area}:</strong> ${c.audit_verdict}<br />
          <span>Verification: ${c.required_verification}</span><br />
          <span>Ref [${c.citation_type}: ${c.locator}] — <a href="${c.source_url}" target="_blank" rel="noopener">${c.source_title}</a></span>
        </div>`
      )
      .join("");
  }

  const trialEl = document.getElementById("trialList");
  if (trialEl) {
    trialEl.innerHTML = (data.trials || [])
      .map(
        (tr) => `
        <div class="claim-item">
          <strong>Trial (${tr.material_pair}):</strong> ${tr.environment_mode} —
          <span>Shear/Twist Index: ${Number(tr.shear_twist_index || 0).toFixed(2)}</span> —
          <span>${tr.joint_strength_note}</span>
          (<a href="${tr.reference_video}" target="_blank" rel="noopener">video ref</a>)
        </div>`
      )
      .join("");
  }

  const citeEl = document.getElementById("citationList");
  if (citeEl) {
    citeEl.innerHTML = (data.sources || [])
      .map(
        (s) => `
        <li>
          <strong>${s.title}</strong> [${s.citation_type}: <code>${s.locator}</code>] —
          <a href="${s.url}" target="_blank" rel="noopener">${s.url}</a><br />
          <span>${s.audit_note}</span>
        </li>`
      )
      .join("");
  }
}

function renderMicroscopy(modeId, strainPct, twistPct, method) {
  const mode = MICROSCOPY_MODES.find((m) => m.id === modeId) || MICROSCOPY_MODES[0];
  const wrap = document.getElementById("microscopyCanvasWrap");
  const meta = document.getElementById("microscopyMeta");
  if (!wrap || !meta) return;

  const t = Math.max(0, Math.min(1, strainPct / 100));
  const wTwist = Math.max(0, Math.min(1, twistPct / 100));
  const eff = method ? Number(method.joint_efficacy_score || 0.5) : 0.5;
  const bondIndex = Math.min(1, (t * 0.65 + wTwist * 0.35) * (0.45 + eff * 0.65));

  let innerSvg = "";
  if (mode.id === "macro") {
    const shiftX = 85 + t * 25 + wTwist * 18;
    innerSvg = `
      <rect x="40" y="52" width="205" height="32" rx="4" fill="#38bdf8" opacity="0.85" />
      <rect x="${shiftX}" y="84" width="205" height="32" rx="4" fill="#94a3b8" opacity="0.85" />
      <text x="142" y="72" fill="#082f49" font-size="11" font-weight="bold">UPPER COUPON</text>
      <text x="${shiftX + 14}" y="104" fill="#0f172a" font-size="11" font-weight="bold">LOWER COUPON (twist=${twistPct}%)</text>
    `;
  } else if (mode.id === "cross_section") {
    const bridges = Math.max(1, Math.round(bondIndex * 8));
    let bridgeRects = "";
    for (let i = 0; i < bridges; i += 1) {
      const bx = 55 + i * 48 + wTwist * 8;
      bridgeRects += `<rect x="${bx}" y="86" width="22" height="14" rx="2" fill="#22d3ee" />`;
    }
    innerSvg = `
      <rect x="35" y="28" width="410" height="58" fill="#1e293b" stroke="#475569" />
      <rect x="35" y="98" width="410" height="58" fill="#0f172a" stroke="#475569" />
      <rect x="35" y="88" width="410" height="10" fill="#f97316" opacity="${(0.92 - bondIndex * 0.68).toFixed(2)}" />
      ${bridgeRects}
      <text x="46" y="50" fill="#93c5fd" font-size="11">Substrate A (Cold-Worked / Galled Zone)</text>
      <text x="46" y="138" fill="#cbd5e1" font-size="11">Substrate B + Interface Oxide / Bridges</text>
    `;
  } else {
    const features = Math.max(2, Math.round(bondIndex * 18));
    let marks = "";
    for (let i = 0; i < features; i += 1) {
      const cx = 55 + ((i * 37 + wTwist * 20) % 380);
      const cy = 42 + ((i * 29) % 102);
      marks += `<circle cx="${cx}" cy="${cy}" r="6" fill="none" stroke="#38bdf8" stroke-width="1.3" opacity="0.85" />`;
    }
    innerSvg = `
      <rect x="35" y="24" width="410" height="140" fill="#090d16" stroke="#334155" />
      ${marks}
      <text x="46" y="156" fill="#94a3b8" font-size="10">Fractography / galling view (place specimen images in web/assets/microscopy/)</text>
    `;
  }

  wrap.innerHTML = `
    <svg viewBox="0 0 480 185" width="100%" height="190" role="img" aria-label="${mode.label}">
      <rect x="0" y="0" width="480" height="185" fill="#060a13" />
      ${innerSvg}
      <rect x="348" y="158" width="118" height="18" rx="3" fill="#0f172a" stroke="#475569" />
      <text x="355" y="171" fill="#e2e8f0" font-size="10">${mode.scaleBar}</text>
    </svg>
  `;

  meta.innerHTML = `
    <div><strong>Active Mode:</strong> ${mode.label}</div>
    <div><strong>Modality:</strong> ${mode.modality}</div>
    <div><strong>State:</strong> ${method ? method.method_name : "N/A"} @ ${strainPct}% strain, ${twistPct}% twist/shear (bond index: ${bondIndex.toFixed(2)})</div>
    <div style="margin-top:0.35rem;"><strong>Inspect For:</strong> ${mode.whatToInspect}</div>
    <div style="margin-top:0.35rem;"><strong>Instrument Caveat:</strong> ${mode.diagnosticLimitation}</div>
  `;
}

async function mountThreeView(container, resetBtn) {
  if (!container) return { update: () => {} };
  try {
    const THREE = await import("three");
    const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);

    const w = Math.max(300, container.clientWidth || 520);
    const h = Math.max(280, container.clientHeight || 320);
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.8, 2.4, 4.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.72));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(5, 8, 5);
    scene.add(keyLight);

    const grid = new THREE.GridHelper(6, 12, 0x334155, 0x1e293b);
    grid.position.y = -1.2;
    scene.add(grid);

    const topMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.65, roughness: 0.3 });
    const botMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.35 });
    const oxMat = new THREE.MeshStandardMaterial({ color: 0xf97316, transparent: true, opacity: 0.88, roughness: 0.7 });
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, roughness: 0.25, metalness: 0.8 });

    const topMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.52, 1.5), topMat);
    const botMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.52, 1.5), botMat);
    const oxMesh = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.08, 1.54), oxMat);
    const bridges = [];
    for (let i = -2; i <= 2; i += 1) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.75), bridgeMat);
      b.position.set(i * 0.46, 0, 0);
      bridges.push(b);
      scene.add(b);
    }
    scene.add(topMesh, botMesh, oxMesh);

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        camera.position.set(3.8, 2.4, 4.4);
        controls.target.set(0, 0, 0);
        controls.update();
      });
    }

    function update(strainPct, twistPct, method) {
      const t = Math.max(0, Math.min(1, strainPct / 100));
      const tw = Math.max(0, Math.min(1, twistPct / 100));
      const gap = 0.42 * (1 - t * 0.78);
      topMesh.position.y = gap + 0.26;
      topMesh.rotation.y = tw * 0.35;
      botMesh.position.y = -(gap + 0.26);
      oxMesh.scale.set(1 + t * 0.14, Math.max(0.12, 1 - t * 0.82), 1 + t * 0.14);
      const eff = method ? Number(method.joint_efficacy_score || 0.5) : 0.5;
      topMat.color.setHSL(0.56 - eff * 0.12, 0.78, 0.54);
      const bridgeScaleY = Math.max(0.05, (t * 0.7 + tw * 0.3) * eff * 1.35);
      bridges.forEach((b) => {
        b.scale.set(1, bridgeScaleY, 1);
      });
    }

    window.addEventListener("resize", () => {
      const nw = Math.max(300, container.clientWidth || 520);
      const nh = Math.max(280, container.clientHeight || 320);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });

    (function loop() {
      requestAnimationFrame(loop);
      controls.update();
      renderer.render(scene, camera);
    })();

    return { update };
  } catch (err) {
    container.innerHTML = `<div style="padding:1rem;color:#fca5a5;">3D fallback view: ${String(err)}</div>`;
    return { update: () => {} };
  }
}

async function mountD3Chart(container, methods, onPick) {
  if (!container) return { setActive: () => {} };
  try {
    const d3 = await import("d3");
    container.innerHTML = "";
    const w = Math.max(340, container.clientWidth || 520);
    const h = Math.max(280, container.clientHeight || 320);
    const m = { top: 16, right: 44, bottom: 34, left: 132 };
    const iw = Math.max(120, w - m.left - m.right);
    const ih = Math.max(120, h - m.top - m.bottom);

    const svg = d3.select(container).append("svg").attr("width", w).attr("height", h);
    const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

    const y = d3.scaleBand().domain(methods.map(labelOf)).range([0, ih]).padding(0.28);
    const x = d3.scaleLinear().domain([0, 1]).range([0, iw]);

    const yAxis = g.append("g").call(d3.axisLeft(y));
    yAxis.selectAll("text").style("fill", "#e2e8f0").style("font-size", "11px");

    g.append("g")
      .attr("transform", `translate(0,${ih})`)
      .call(d3.axisBottom(x).ticks(5))
      .selectAll("text")
      .style("fill", "#94a3b8");

    g.selectAll("rect.eff")
      .data(methods, (d) => d.method_id)
      .join("rect")
      .attr("class", "eff")
      .attr("x", 0)
      .attr("y", (d) => y(labelOf(d)))
      .attr("height", y.bandwidth() * 0.52)
      .attr("width", (d) => x(d.joint_efficacy_score))
      .attr("fill", "#38bdf8")
      .style("cursor", "pointer")
      .on("click", (_, d) => onPick(d));

    g.selectAll("text.eff-val")
      .data(methods, (d) => d.method_id)
      .join("text")
      .attr("class", "eff-val")
      .attr("x", (d) => x(d.joint_efficacy_score) + 4)
      .attr("y", (d) => y(labelOf(d)) + y.bandwidth() * 0.34)
      .style("fill", "#7dd3fc")
      .style("font-size", "10px")
      .text((d) => Number(d.joint_efficacy_score).toFixed(2));

    g.selectAll("rect.ctrl")
      .data(methods, (d) => d.method_id)
      .join("rect")
      .attr("class", "ctrl")
      .attr("x", 0)
      .attr("y", (d) => y(labelOf(d)) + y.bandwidth() * 0.56)
      .attr("height", y.bandwidth() * 0.34)
      .attr("width", (d) => x(d.process_control_score))
      .attr("fill", "#a78bfa")
      .style("cursor", "pointer")
      .on("click", (_, d) => onPick(d));

    function setActive(activeId) {
      yAxis.selectAll("text").style("fill", (lbl) => {
        const found = methods.find((item) => labelOf(item) === lbl);
        return found && found.method_id === activeId ? "#38bdf8" : "#e2e8f0";
      }).style("font-weight", (lbl) => {
        const found = methods.find((item) => labelOf(item) === lbl);
        return found && found.method_id === activeId ? "700" : "400";
      });
    }

    return { setActive };
  } catch (err) {
    container.innerHTML = `<div style="padding:1rem;color:#fca5a5;">D3 fallback view: ${String(err)}</div>`;
    return { setActive: () => {} };
  }
}

(async function bootstrap() {
  const { data, sourceLabel } = await loadAuditDataset();
  const badge = document.getElementById("dataSourceBadge");
  if (badge) badge.textContent = `data: ${sourceLabel}`;

  renderLists(data);

  const sel = document.getElementById("methodSelect");
  const sld = document.getElementById("pressureSlider");
  const twSld = document.getElementById("twistSlider");
  const ro = document.getElementById("pressureReadout");
  const twRo = document.getElementById("twistReadout");
  const cap = document.getElementById("methodSummary");
  const resetBtn = document.getElementById("resetViewBtn");
  const tabsEl = document.getElementById("microscopyTabs");

  let activeMicroMode = MICROSCOPY_MODES[0].id;
  if (tabsEl) {
    tabsEl.innerHTML = MICROSCOPY_MODES.map(
      (m, idx) => `<button type="button" class="tab-btn ${idx === 0 ? "active" : ""}" data-mode="${m.id}">${m.label}</button>`
    ).join("");
  }

  if (sel) {
    sel.innerHTML = data.methods
      .map((m) => `<option value="${m.method_id}">${m.method_name}</option>`)
      .join("");
  }

  const threeCtrl = await mountThreeView(document.getElementById("threeContainer"), resetBtn);
  const d3Ctrl = await mountD3Chart(document.getElementById("d3Container"), data.methods, (picked) => {
    if (sel) sel.value = picked.method_id;
    sync();
  });

  function sync() {
    const active = (sel && data.methods.find((m) => m.method_id === sel.value)) || data.methods[0];
    const p = Number((sld && sld.value) || 55);
    const tw = Number((twSld && twSld.value) || 40);
    if (ro) ro.textContent = `${p}%`;
    if (twRo) twRo.textContent = `${tw}%`;
    threeCtrl.update(p, tw, active);
    d3Ctrl.setActive(active ? active.method_id : "");
    renderMicroscopy(activeMicroMode, p, tw, active);
    if (cap && active) {
      cap.textContent =
        `${active.method_name} (${active.thermal_regime}) — ${active.oxide_rupture_mechanism} ` +
        `[Efficacy: ${Number(active.joint_efficacy_score).toFixed(2)}, Control: ${Number(active.process_control_score).toFixed(2)}, ` +
        `${active.citation_type}: ${active.locator}]`;
    }
  }

  if (tabsEl) {
    tabsEl.addEventListener("click", (ev) => {
      const btn = ev.target.closest(".tab-btn");
      if (!btn) return;
      activeMicroMode = btn.getAttribute("data-mode") || MICROSCOPY_MODES[0].id;
      tabsEl.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      sync();
    });
  }

  if (sel) sel.addEventListener("change", sync);
  if (sld) sld.addEventListener("input", sync);
  if (twSld) twSld.addEventListener("input", sync);
  sync();
})();
