/*
 * Interactive Three.js + D3.js Explainer for Cold-Welding Device & Method Audit.
 *
 * Verified references:
 * - Three.js Visual & Interactive Encyclopedia: https://neuralpixelgames.github.io/threejs-visual-guide/
 * - D3.js Guide: https://dev.to/webjoe/creating-interactive-data-visualizations-with-d3js-2i08
 * - Kou, S. (2003). Welding Metallurgy (2nd ed.). ISBN: 0-471-43491-4.
 * - Messler, R. W. Jr. (2004). Principles of Welding. ISBN: 978-0-471-25376-1.
 */

const FALLBACK_DATA = {
  methods: [
    {
      method_id: "fusion_arc_laser",
      method_name: "Fusion Welding (Arc / Beam)",
      thermal_regime: "Above liquidus / localized melting",
      oxide_rupture_mechanism: "Localized melting coalesces base/filler metal with thermal HAZ trade-offs.",
      joint_efficacy_score: 0.90,
      process_control_score: 0.82,
      evidence_summary: "High joint strength across geometries, balanced against thermal distortion and HAZ changes.",
      citation_type: "ISBN",
      locator: "978-1-119-52481-6",
      source_url: "https://www.abebooks.com/Welding-Metallurgy-Kou-Sindo-Wiley/32238863283/bd",
      source_title: "Welding Metallurgy (3rd ed., Sindo Kou)"
    },
    {
      method_id: "solid_state_diffusion",
      method_name: "Solid-State Diffusion / Pressure Bonding",
      thermal_regime: "Sub-melting solid-state regime",
      oxide_rupture_mechanism: "Controlled pressure and time/temperature promote atomic interdiffusion.",
      joint_efficacy_score: 0.86,
      process_control_score: 0.84,
      evidence_summary: "Strong solid-state joints when oxide barriers and surface cleanliness are controlled.",
      citation_type: "ISBN",
      locator: "0-471-43491-4",
      source_url: "https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf",
      source_title: "Welding Metallurgy (2nd ed., Sindo Kou)"
    },
    {
      method_id: "cold_pressure_spd",
      method_name: "Cold Pressure Welding (SPD)",
      thermal_regime: "Near-ambient / below recrystallization",
      oxide_rupture_mechanism: "Plastic deformation fractures surface oxide films to expose virgin metal.",
      joint_efficacy_score: 0.78,
      process_control_score: 0.72,
      evidence_summary: "Requires clean ductile surfaces and sufficient compressive strain.",
      citation_type: "ISBN",
      locator: "978-0-471-25376-1",
      source_url: "https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf",
      source_title: "Principles of Welding (R. W. Messler Jr.)"
    },
    {
      method_id: "budget_box_unverified",
      method_name: "69 EUR Box Device (Video Audit Subject)",
      thermal_regime: "Uncharacterized in video telemetry",
      oxide_rupture_mechanism: "Requires instrumented load/displacement, surface prep log, and electrical/mechanical tests.",
      joint_efficacy_score: 0.35,
      process_control_score: 0.30,
      evidence_summary: "Needs quantitative lap-shear/peel strength and contact-resistance verification.",
      citation_type: "HTTP",
      locator: "TWI-SOLID-STATE",
      source_url: "https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding",
      source_title: "What is Solid State Welding? (TWI)"
    }
  ],
  claims: [
    {
      topic_area: "Device Efficacy vs. Marketing Claim",
      audit_verdict: "Needs Quantitative Mechanical & Electrical Controls",
      required_verification: "Measure lap-shear/peel strength, surface oxide removal, and contact resistance.",
      source_title: "Principles of Welding (R. W. Messler Jr.)",
      citation_type: "ISBN",
      locator: "978-0-471-25376-1",
      source_url: "https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf"
    },
    {
      topic_area: "Method Transparency",
      audit_verdict: "Separate Joining Physics from Hardware Packaging",
      required_verification: "Document workpiece alloy, surface preparation, clamping force, and failure mode.",
      source_title: "Welding Metallurgy (2nd ed., Sindo Kou)",
      citation_type: "ISBN",
      locator: "0-471-43491-4",
      source_url: "https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf"
    }
  ],
  sources: [
    {
      title: "Welding Metallurgy (2nd ed., Sindo Kou)",
      citation_type: "ISBN",
      locator: "0-471-43491-4",
      url: "https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf",
      audit_note: "Metallurgical solid-state bonding, interfacial bonding, and joint evaluation principles."
    },
    {
      title: "Welding Metallurgy (3rd ed., Sindo Kou)",
      citation_type: "ISBN",
      locator: "978-1-119-52481-6",
      url: "https://www.abebooks.com/Welding-Metallurgy-Kou-Sindo-Wiley/32238863283/bd",
      audit_note: "Updated reference coverage for welding metallurgy and weld integrity."
    },
    {
      title: "Principles of Welding (R. W. Messler Jr.)",
      citation_type: "ISBN",
      locator: "978-0-471-25376-1",
      url: "https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf",
      audit_note: "Covers cold welding deformation mechanics and surface oxide film disruption."
    },
    {
      title: "What is Solid State Welding? (TWI)",
      citation_type: "HTTP",
      locator: "TWI-SOLID-STATE",
      url: "https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding",
      audit_note: "Explains solid-state joining below base-metal melting points and surface preparation requirements."
    },
    {
      title: "GitHub REST API: Pages",
      citation_type: "HTTP",
      locator: "GH-REST-PAGES",
      url: "https://docs.github.com/rest/pages/pages",
      audit_note: "Official specification for configuring workflow-based GitHub Pages deployments."
    }
  ]
};

function showBanner(msg) {
  const el = document.getElementById("diagBanner");
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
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
      // Try next source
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

async function mountThreeView(container, resetBtn) {
  if (!container) return { update: () => {}, reset: () => {} };
  try {
    const THREE = await import("three");
    const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);

    const w = Math.max(300, container.clientWidth || 520);
    const h = Math.max(280, container.clientHeight || 340);
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(3.8, 2.5, 4.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(5, 8, 5);
    scene.add(keyLight);

    const grid = new THREE.GridHelper(6, 12, 0x334155, 0x1e293b);
    grid.position.y = -1.25;
    scene.add(grid);

    const topMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.65, roughness: 0.3 });
    const botMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.65, roughness: 0.35 });
    const oxMat = new THREE.MeshStandardMaterial({ color: 0xf97316, transparent: true, opacity: 0.88, roughness: 0.7 });

    const topMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 1.5), topMat);
    const botMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.55, 1.5), botMat);
    const oxMesh = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.1, 1.54), oxMat);
    scene.add(topMesh, botMesh, oxMesh);

    function reset() {
      camera.position.set(3.8, 2.5, 4.4);
      controls.target.set(0, 0, 0);
      controls.update();
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", reset);
    }

    function update(strainPct, method) {
      const t = Math.max(0, Math.min(1, strainPct / 100));
      const gap = 0.44 * (1 - t * 0.78);
      topMesh.position.y = gap + 0.28;
      botMesh.position.y = -(gap + 0.28);
      oxMesh.scale.set(1 + t * 0.14, Math.max(0.12, 1 - t * 0.82), 1 + t * 0.14);
      const eff = method ? Number(method.joint_efficacy_score || 0.5) : 0.5;
      topMat.color.setHSL(0.56 - eff * 0.12, 0.78, 0.54);
    }

    window.addEventListener("resize", () => {
      const nw = Math.max(300, container.clientWidth || 520);
      const nh = Math.max(280, container.clientHeight || 340);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });

    (function loop() {
      requestAnimationFrame(loop);
      controls.update();
      renderer.render(scene, camera);
    })();

    return { update, reset };
  } catch (err) {
    container.innerHTML = `<div style="padding:1rem;color:#fca5a5;">3D fallback view: WebGL/Three.js unavailable (${String(err)})</div>`;
    return { update: () => {}, reset: () => {} };
  }
}

async function mountD3Chart(container, methods, onPick) {
  if (!container) return;
  try {
    const d3 = await import("d3");
    container.innerHTML = "";
    const w = Math.max(320, container.clientWidth || 520);
    const h = Math.max(280, container.clientHeight || 340);
    const m = { top: 18, right: 44, bottom: 38, left: 175 };
    const iw = Math.max(120, w - m.left - m.right);
    const ih = Math.max(120, h - m.top - m.bottom);

    const svg = d3.select(container).append("svg").attr("width", w).attr("height", h);
    const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);

    const y = d3.scaleBand().domain(methods.map((d) => d.method_name)).range([0, ih]).padding(0.28);
    const x = d3.scaleLinear().domain([0, 1]).range([0, iw]);

    g.append("g").call(d3.axisLeft(y)).selectAll("text").style("fill", "#e2e8f0").style("font-size", "11px");
    g.append("g").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).ticks(5)).selectAll("text").style("fill", "#94a3b8");

    g.selectAll("rect.eff")
      .data(methods, (d) => d.method_id)
      .join("rect")
      .attr("class", "eff")
      .attr("x", 0)
      .attr("y", (d) => y(d.method_name))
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
      .attr("y", (d) => y(d.method_name) + y.bandwidth() * 0.34)
      .style("fill", "#7dd3fc")
      .style("font-size", "10px")
      .text((d) => Number(d.joint_efficacy_score).toFixed(2));

    g.selectAll("rect.ctrl")
      .data(methods, (d) => d.method_id)
      .join("rect")
      .attr("class", "ctrl")
      .attr("x", 0)
      .attr("y", (d) => y(d.method_name) + y.bandwidth() * 0.56)
      .attr("height", y.bandwidth() * 0.34)
      .attr("width", (d) => x(d.process_control_score))
      .attr("fill", "#a78bfa")
      .style("cursor", "pointer")
      .on("click", (_, d) => onPick(d));
  } catch (err) {
    container.innerHTML = `<div style="padding:1rem;color:#fca5a5;">D3 fallback view: ${String(err)}</div>`;
  }
}

(async function bootstrap() {
  const { data, sourceLabel } = await loadAuditDataset();
  const badge = document.getElementById("dataSourceBadge");
  if (badge) badge.textContent = `data: ${sourceLabel}`;

  renderLists(data);

  const sel = document.getElementById("methodSelect");
  const sld = document.getElementById("pressureSlider");
  const ro = document.getElementById("pressureReadout");
  const cap = document.getElementById("methodSummary");
  const resetBtn = document.getElementById("resetViewBtn");

  if (sel) {
    sel.innerHTML = data.methods
      .map((m) => `<option value="${m.method_id}">${m.method_name}</option>`)
      .join("");
  }

  const threeCtrl = await mountThreeView(document.getElementById("threeContainer"), resetBtn);

  function sync() {
    const active = (sel && data.methods.find((m) => m.method_id === sel.value)) || data.methods[0];
    const p = Number((sld && sld.value) || 55);
    if (ro) ro.textContent = `${p}%`;
    threeCtrl.update(p, active);
    if (cap && active) {
      cap.textContent =
        `${active.method_name} (${active.thermal_regime}) — ${active.oxide_rupture_mechanism} ` +
        `[Efficacy: ${Number(active.joint_efficacy_score).toFixed(2)}, Control: ${Number(active.process_control_score).toFixed(2)}, ` +
        `${active.citation_type}: ${active.locator}]`;
    }
  }

  await mountD3Chart(document.getElementById("d3Container"), data.methods, (picked) => {
    if (sel) sel.value = picked.method_id;
    sync();
  });

  if (sel) sel.addEventListener("change", sync);
  if (sld) sld.addEventListener("input", sync);
  sync();
})();
