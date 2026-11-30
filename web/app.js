/*
 * Interactive Three.js + D3.js + Schematic/Galling Explainer.
 * Uses safe DOM node/textContent construction per OWASP DOM XSS guidance
 * and explicit Three.js disposal / setAnimationLoop lifecycle management.
 *
 * Verified references:
 * - OWASP DOM-based XSS Prevention:
 *   https://cheatsheetseries.owasp.org/cheatsheets/DOM_based_XSS_Prevention_Cheat_Sheet.html
 * - Three.js Resource Disposal:
 *   https://threejs.org/manual/pages/how-to-dispose-of-objects.html
 * - TWI Solid State Welding:
 *   https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding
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
      method_name: "Cold Pressure Welding (Vacuum / Galling / Twist)",
      short_label: "Cold Weld / Galling",
      thermal_regime: "Near-ambient / sub-melting",
      oxide_rupture_mechanism: "Surface oxide disruption plus normal/shear sliding or twisting exposes bare metal; tackiness/galling differs from structural bond strength.",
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
      audit_verdict: "Distinguish Surface Tackiness/Galling from Structural Joint Strength",
      required_verification: "Compare ambient oxide films, vacuum chamber/bagging, and soft-metal twist/friction galling against pull-test strength.",
      source_title: "What is Solid State Welding? (TWI)",
      citation_type: "HTTP",
      locator: "TWI-SOLID-STATE",
      source_url: "https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding"
    }
  ],
  trials: [
    {
      material_pair: "Gallium / Gallium (Vacuum Chamber & Vacuum Bag)",
      environment_mode: "Vacuum + mechanical press/wiggle/twist",
      shear_twist_index: 0.65,
      joint_strength_note: "Surface adhesion/tackiness observed under vacuum bag + twist, but separated easily on pull test.",
      reference_video: "https://www.youtube.com/watch?v=pavp6dps6q0"
    },
    {
      material_pair: "Indium / Indium (Ambient Air + Flat Twist)",
      environment_mode: "Ambient air + frictional twist",
      shear_twist_index: 0.85,
      joint_strength_note: "Soft metal flat contact + twist produced strong sticking/galling even in ambient air.",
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

const SCHEMATIC_MODES = [
  {
    id: "macro",
    label: "Schematic: Macro Joint & Twist",
    scaleBar: "Schematic (Non-Measured)",
    modality: "Synthetic Schematic Illustration (Not Measured Microscopy)",
    whatToInspect: "Conceptual coupon overlap, vacuum bag vs. ambient air context, and twist/shear offset.",
    diagnosticLimitation: "Illustrative diagram only; does not represent measured specimen photography or calibrated load data."
  },
  {
    id: "cross_section",
    label: "Schematic: Bond Line vs. Oxide",
    scaleBar: "Schematic (Non-Measured)",
    modality: "Synthetic Schematic Illustration (Not Measured Metallography)",
    whatToInspect: "Conceptual model of interfacial oxide film disruption vs. nascent metallic bridge count.",
    diagnosticLimitation: "Illustrative schematic only; true cross-section requires metallographic preparation and optical/SEM inspection."
  },
  {
    id: "galling_tack",
    label: "Schematic: Galling / Tackiness Index",
    scaleBar: "Schematic (Non-Measured)",
    modality: "Synthetic Schematic Illustration (Not Measured Fractography)",
    whatToInspect: "Conceptual shear/twist galling behavior vs. pull-test bond strength (cf. gallium vs. indium in pavp6dps6q0).",
    diagnosticLimitation: "Model-driven index only; surface tackiness or galling does not guarantee high tensile/peel strength."
  }
];

function clamp01(v, fallback = 0.5) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

function labelOf(m, idx = 0) {
  const raw = (m && (m.short_label || m.method_name)) || `Method ${idx + 1}`;
  return `${raw} [${idx + 1}]`;
}

function safeHref(url) {
  try {
    const parsed = new URL(String(url || ""), window.location.origin);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
  } catch (_) {
    // Fallback
  }
  return "https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding";
}

function appendLink(parent, text, url) {
  const a = document.createElement("a");
  a.textContent = text;
  a.href = safeHref(url);
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  parent.appendChild(a);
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
    claimEl.textContent = "";
    (data.claims || []).forEach((c) => {
      const item = document.createElement("div");
      item.className = "claim-item";

      const head = document.createElement("strong");
      head.textContent = `${c.topic_area || "Claim"}: `;
      item.appendChild(head);

      const verdict = document.createElement("span");
      verdict.textContent = c.audit_verdict || "";
      item.appendChild(verdict);

      item.appendChild(document.createElement("br"));
      const verLine = document.createElement("span");
      verLine.textContent = `Verification: ${c.required_verification || ""}`;
      item.appendChild(verLine);

      item.appendChild(document.createElement("br"));
      const refLine = document.createElement("span");
      refLine.textContent = `Ref [${c.citation_type || "REF"}: ${c.locator || ""}] — `;
      appendLink(refLine, c.source_title || c.source_url || "Source", c.source_url);
      item.appendChild(refLine);

      claimEl.appendChild(item);
    });
  }

  const trialEl = document.getElementById("trialList");
  if (trialEl) {
    trialEl.textContent = "";
    (data.trials || []).forEach((tr) => {
      const item = document.createElement("div");
      item.className = "claim-item";

      const head = document.createElement("strong");
      head.textContent = `Trial (${tr.material_pair || "Pair"}): `;
      item.appendChild(head);

      const desc = document.createElement("span");
      desc.textContent = `${tr.environment_mode || ""} — Shear/Twist Index: ${clamp01(tr.shear_twist_index, 0).toFixed(2)} — ${tr.joint_strength_note || ""} `;
      item.appendChild(desc);

      if (tr.reference_video) {
        appendLink(item, "video ref", tr.reference_video);
      }
      trialEl.appendChild(item);
    });
  }

  const citeEl = document.getElementById("citationList");
  if (citeEl) {
    citeEl.textContent = "";
    (data.sources || []).forEach((s) => {
      const li = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = `${s.title || "Source"} `;
      li.appendChild(title);

      const meta = document.createElement("span");
      meta.textContent = `[${s.citation_type || "REF"}: ${s.locator || ""}] — `;
      li.appendChild(meta);

      appendLink(li, s.url || "", s.url);
      li.appendChild(document.createElement("br"));

      const note = document.createElement("span");
      note.textContent = s.audit_note || "";
      li.appendChild(note);

      citeEl.appendChild(li);
    });
  }
}

function renderMicroscopy(modeId, strainPct, twistPct, envMode, method) {
  const mode = SCHEMATIC_MODES.find((m) => m.id === modeId) || SCHEMATIC_MODES[0];
  const wrap = document.getElementById("microscopyCanvasWrap");
  const meta = document.getElementById("microscopyMeta");
  if (!wrap || !meta) return;

  const t = clamp01(strainPct / 100, 0.55);
  const wTwist = clamp01(twistPct / 100, 0.4);
  const eff = clamp01(method && method.joint_efficacy_score, 0.5);
  const envBonus = envMode === "vacuum_bag_twist" ? 0.14 : envMode === "ambient_twist_gall" ? 0.08 : 0.0;
  const bondIndex = clamp01((t * 0.6 + wTwist * 0.4) * (0.45 + eff * 0.55) + envBonus, 0.5);

  const svgNs = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNs, "svg");
  svg.setAttribute("viewBox", "0 0 480 185");
  svg.setAttribute("width", "100%");
  svg.setAttribute("height", "190");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", mode.label);

  const bg = document.createElementNS(svgNs, "rect");
  bg.setAttribute("x", "0");
  bg.setAttribute("y", "0");
  bg.setAttribute("width", "480");
  bg.setAttribute("height", "185");
  bg.setAttribute("fill", "#060a13");
  svg.appendChild(bg);

  function addRect(x, y, w, h, fill, opacity = "1") {
    const r = document.createElementNS(svgNs, "rect");
    r.setAttribute("x", String(x));
    r.setAttribute("y", String(y));
    r.setAttribute("width", String(w));
    r.setAttribute("height", String(h));
    r.setAttribute("fill", fill);
    r.setAttribute("opacity", String(opacity));
    svg.appendChild(r);
    return r;
  }

  function addText(x, y, txt, fill = "#e2e8f0", size = "10", weight = "400") {
    const el = document.createElementNS(svgNs, "text");
    el.setAttribute("x", String(x));
    el.setAttribute("y", String(y));
    el.setAttribute("fill", fill);
    el.setAttribute("font-size", size);
    el.setAttribute("font-weight", weight);
    el.textContent = txt;
    svg.appendChild(el);
    return el;
  }

  if (mode.id === "macro") {
    const shiftX = 80 + t * 24 + wTwist * 18;
    addRect(40, 50, 205, 32, "#38bdf8", "0.85");
    addRect(shiftX, 82, 205, 32, "#94a3b8", "0.85");
    addText(142, 70, "UPPER COUPON (SCHEMATIC)", "#082f49", "10", "700");
    addText(shiftX + 12, 102, `LOWER (${envMode}, twist=${twistPct}%)`, "#0f172a", "10", "700");
  } else if (mode.id === "cross_section") {
    addRect(35, 28, 410, 58, "#1e293b", "1");
    addRect(35, 98, 410, 58, "#0f172a", "1");
    addRect(35, 88, 410, 10, "#f97316", (0.92 - bondIndex * 0.68).toFixed(2));
    const bridges = Math.max(1, Math.round(bondIndex * 8));
    for (let i = 0; i < bridges; i += 1) {
      addRect(55 + i * 48 + wTwist * 8, 86, 22, 14, "#22d3ee", "1");
    }
    addText(46, 50, "Schematic Substrate A (Plastic / Shear Zone)", "#93c5fd", "10");
    addText(46, 138, "Schematic Substrate B + Oxide / Bridges", "#cbd5e1", "10");
  } else {
    addRect(35, 24, 410, 140, "#090d16", "1");
    const count = Math.max(2, Math.round(bondIndex * 16));
    for (let i = 0; i < count; i += 1) {
      const cx = 55 + ((i * 37 + wTwist * 20) % 380);
      const cy = 42 + ((i * 29) % 98);
      addRect(cx, cy, 12, 12, "#22d3ee", "0.75");
    }
    addText(46, 156, "Schematic galling/tackiness index — not measured SEM/fractography", "#94a3b8", "10");
  }

  addRect(334, 158, 132, 18, "#0f172a", "1");
  addText(341, 171, mode.scaleBar, "#e2e8f0", "10");

  wrap.textContent = "";
  wrap.appendChild(svg);

  meta.textContent = "";
  const lines = [
    ["Active Mode: ", mode.label],
    ["Modality: ", mode.modality],
    ["State: ", `${method ? method.method_name : "N/A"} | env=${envMode} @ ${strainPct}% strain, ${twistPct}% twist/shear (schematic index: ${bondIndex.toFixed(2)})`],
    ["Inspect For: ", mode.whatToInspect],
    ["Caveat: ", mode.diagnosticLimitation]
  ];
  lines.forEach(([k, v], idx) => {
    const div = document.createElement("div");
    if (idx > 0) div.style.marginTop = "0.35rem";
    const strong = document.createElement("strong");
    strong.textContent = k;
    const span = document.createElement("span");
    span.textContent = v;
    div.appendChild(strong);
    div.appendChild(span);
    meta.appendChild(div);
  });
}

async function mountThreeView(container, resetBtn) {
  if (!container) return { update: () => {}, dispose: () => {} };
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
    container.textContent = "";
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

    const topGeo = new THREE.BoxGeometry(2.6, 0.52, 1.5);
    const botGeo = new THREE.BoxGeometry(2.6, 0.52, 1.5);
    const oxGeo = new THREE.BoxGeometry(2.64, 0.08, 1.54);
    const brGeo = new THREE.BoxGeometry(0.24, 0.14, 0.75);

    const topMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.65, roughness: 0.3 });
    const botMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.35 });
    const oxMat = new THREE.MeshStandardMaterial({ color: 0xf97316, transparent: true, opacity: 0.88, roughness: 0.7 });
    const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, roughness: 0.25, metalness: 0.8 });

    const topMesh = new THREE.Mesh(topGeo, topMat);
    const botMesh = new THREE.Mesh(botGeo, botMat);
    const oxMesh = new THREE.Mesh(oxGeo, oxMat);
    const bridges = [];
    for (let i = -2; i <= 2; i += 1) {
      const b = new THREE.Mesh(brGeo, bridgeMat);
      b.position.set(i * 0.46, 0, 0);
      bridges.push(b);
      scene.add(b);
    }
    scene.add(topMesh, botMesh, oxMesh);

    const onReset = () => {
      camera.position.set(3.8, 2.4, 4.4);
      controls.target.set(0, 0, 0);
      controls.update();
    };
    if (resetBtn) resetBtn.addEventListener("click", onReset);

    function update(strainPct, twistPct, method) {
      const t = clamp01(strainPct / 100, 0.55);
      const tw = clamp01(twistPct / 100, 0.4);
      const gap = 0.42 * (1 - t * 0.78);
      topMesh.position.y = gap + 0.26;
      topMesh.rotation.y = tw * 0.35;
      botMesh.position.y = -(gap + 0.26);
      oxMesh.scale.set(1 + t * 0.14, Math.max(0.12, 1 - t * 0.82), 1 + t * 0.14);
      const eff = clamp01(method && method.joint_efficacy_score, 0.5);
      topMat.color.setHSL(0.56 - eff * 0.12, 0.78, 0.54);
      const bridgeScaleY = Math.max(0.05, (t * 0.7 + tw * 0.3) * eff * 1.35);
      bridges.forEach((b) => {
        b.scale.set(1, bridgeScaleY, 1);
      });
    }

    const onResize = () => {
      const nw = Math.max(300, container.clientWidth || 520);
      const nh = Math.max(280, container.clientHeight || 320);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    renderer.setAnimationLoop(() => {
      controls.update();
      renderer.render(scene, camera);
    });

    const dispose = () => {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", onResize);
      if (resetBtn) resetBtn.removeEventListener("click", onReset);
      controls.dispose();
      topGeo.dispose();
      botGeo.dispose();
      oxGeo.dispose();
      brGeo.dispose();
      topMat.dispose();
      botMat.dispose();
      oxMat.dispose();
      bridgeMat.dispose();
      renderer.dispose();
    };
    window.addEventListener("pagehide", dispose, { once: true });

    return { update, dispose };
  } catch (err) {
    container.textContent = `3D fallback view: ${String(err)}`;
    return { update: () => {}, dispose: () => {} };
  }
}

async function mountD3Chart(container, methods, onPick) {
  if (!container) return { setActive: () => {} };
  try {
    const d3 = await import("d3");
    container.textContent = "";
    const w = Math.max(340, container.clientWidth || 520);
    const h = Math.max(280, container.clientHeight || 320);
    const m = { top: 16, right: 44, bottom: 34, left: 142 };
    const iw = Math.max(120, w - m.left - m.right);
    const ih = Math.max(120, h - m.top - m.bottom);

    const labeled = methods.map((d, idx) => ({
      ...d,
      _uniqueLabel: labelOf(d, idx),
      _eff: clamp01(d.joint_efficacy_score, 0),
      _ctrl: clamp01(d.process_control_score, 0)
    }));

    const svg = d3.select(container).append("svg").attr("width", w).attr("height", h);
    const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

    const y = d3.scaleBand().domain(labeled.map((d) => d._uniqueLabel)).range([0, ih]).padding(0.28);
    const x = d3.scaleLinear().domain([0, 1]).range([0, iw]);

    const yAxis = g.append("g").call(d3.axisLeft(y));
    yAxis.selectAll("text").style("fill", "#e2e8f0").style("font-size", "10.5px");

    g.append("g")
      .attr("transform", `translate(0,${ih})`)
      .call(d3.axisBottom(x).ticks(5))
      .selectAll("text")
      .style("fill", "#94a3b8");

    g.selectAll("rect.eff")
      .data(labeled, (d) => d.method_id)
      .join("rect")
      .attr("class", "eff")
      .attr("x", 0)
      .attr("y", (d) => y(d._uniqueLabel))
      .attr("height", y.bandwidth() * 0.52)
      .attr("width", (d) => x(d._eff))
      .attr("fill", "#38bdf8")
      .style("cursor", "pointer")
      .on("click", (_, d) => onPick(d));

    g.selectAll("text.eff-val")
      .data(labeled, (d) => d.method_id)
      .join("text")
      .attr("class", "eff-val")
      .attr("x", (d) => x(d._eff) + 4)
      .attr("y", (d) => y(d._uniqueLabel) + y.bandwidth() * 0.34)
      .style("fill", "#7dd3fc")
      .style("font-size", "10px")
      .text((d) => d._eff.toFixed(2));

    g.selectAll("rect.ctrl")
      .data(labeled, (d) => d.method_id)
      .join("rect")
      .attr("class", "ctrl")
      .attr("x", 0)
      .attr("y", (d) => y(d._uniqueLabel) + y.bandwidth() * 0.56)
      .attr("height", y.bandwidth() * 0.34)
      .attr("width", (d) => x(d._ctrl))
      .attr("fill", "#a78bfa")
      .style("cursor", "pointer")
      .on("click", (_, d) => onPick(d));

    function setActive(activeId) {
      yAxis
        .selectAll("text")
        .style("fill", (lbl) => {
          const found = labeled.find((item) => item._uniqueLabel === lbl);
          return found && found.method_id === activeId ? "#38bdf8" : "#e2e8f0";
        })
        .style("font-weight", (lbl) => {
          const found = labeled.find((item) => item._uniqueLabel === lbl);
          return found && found.method_id === activeId ? "700" : "400";
        });
    }

    return { setActive };
  } catch (err) {
    container.textContent = `D3 fallback view: ${String(err)}`;
    return { setActive: () => {} };
  }
}

(async function bootstrap() {
  const { data, sourceLabel } = await loadAuditDataset();
  const badge = document.getElementById("dataSourceBadge");
  if (badge) badge.textContent = `data: ${sourceLabel}`;

  renderLists(data);

  const sel = document.getElementById("methodSelect");
  const envSel = document.getElementById("envSelect");
  const sld = document.getElementById("pressureSlider");
  const twSld = document.getElementById("twistSlider");
  const ro = document.getElementById("pressureReadout");
  const twRo = document.getElementById("twistReadout");
  const cap = document.getElementById("methodSummary");
  const resetBtn = document.getElementById("resetViewBtn");
  const tabsEl = document.getElementById("microscopyTabs");

  let activeMicroMode = SCHEMATIC_MODES[0].id;
  if (tabsEl) {
    tabsEl.textContent = "";
    SCHEMATIC_MODES.forEach((m, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `tab-btn ${idx === 0 ? "active" : ""}`;
      btn.setAttribute("data-mode", m.id);
      btn.textContent = m.label;
      tabsEl.appendChild(btn);
    });
  }

  if (sel) {
    sel.textContent = "";
    data.methods.forEach((m) => {
      const opt = document.createElement("option");
      opt.value = m.method_id;
      opt.textContent = m.method_name;
      sel.appendChild(opt);
    });
  }

  const threeCtrl = await mountThreeView(document.getElementById("threeContainer"), resetBtn);
  const d3Ctrl = await mountD3Chart(document.getElementById("d3Container"), data.methods, (picked) => {
    if (sel) sel.value = picked.method_id;
    sync();
  });

  function sync() {
    const active = (sel && data.methods.find((m) => m.method_id === sel.value)) || data.methods[0];
    const envMode = (envSel && envSel.value) || "vacuum_bag_twist";
    const p = Number((sld && sld.value) || 55);
    const tw = Number((twSld && twSld.value) || 40);
    if (ro) ro.textContent = `${p}%`;
    if (twRo) twRo.textContent = `${tw}%`;
    threeCtrl.update(p, tw, active);
    d3Ctrl.setActive(active ? active.method_id : "");
    renderMicroscopy(activeMicroMode, p, tw, envMode, active);
    if (cap && active) {
      cap.textContent =
        `${active.method_name} (${active.thermal_regime}, env=${envMode}) — ${active.oxide_rupture_mechanism} ` +
        `[Efficacy: ${clamp01(active.joint_efficacy_score, 0).toFixed(2)}, Control: ${clamp01(active.process_control_score, 0).toFixed(2)}, ` +
        `${active.citation_type}: ${active.locator}]`;
    }
  }

  if (tabsEl) {
    tabsEl.addEventListener("click", (ev) => {
      const btn = ev.target.closest(".tab-btn");
      if (!btn) return;
      activeMicroMode = btn.getAttribute("data-mode") || SCHEMATIC_MODES[0].id;
      tabsEl.querySelectorAll(".tab-btn").forEach((b) => b.classList.toggle("active", b === btn));
      sync();
    });
  }

  if (sel) sel.addEventListener("change", sync);
  if (envSel) envSel.addEventListener("change", sync);
  if (sld) sld.addEventListener("input", sync);
  if (twSld) twSld.addEventListener("input", sync);
  sync();
})();
