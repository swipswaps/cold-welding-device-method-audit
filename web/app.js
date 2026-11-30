/*
 * Verified references:
 * - Three.js Visual & Interactive Encyclopedia: https://neuralpixelgames.github.io/threejs-visual-guide/
 * - D3.js Guide: https://dev.to/webjoe/creating-interactive-data-visualizations-with-d3js-2i08
 * - Kou, S. Welding Metallurgy (2nd ed.), ISBN: 0-471-43491-4
 * - Messler, R. W. Jr. Principles of Welding, ISBN: 978-0-471-25376-1
 */
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import * as d3 from "d3";

const FALLBACK_DATA = {
  methods: [
    { method_id: "solid_state_diffusion", method_name: "Solid-State Diffusion Bonding", thermal_regime: "Sub-melting solid-state", oxide_rupture_mechanism: "Atomic interdiffusion across cleaned interface", joint_efficacy_score: 0.86, process_control_score: 0.84, citation_type: "ISBN", locator: "0-471-43491-4", source_url: "https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf", source_title: "Welding Metallurgy (2nd ed.)" },
    { method_id: "cold_pressure_spd", method_name: "Cold Pressure Welding (SPD)", thermal_regime: "Below recrystallization", oxide_rupture_mechanism: "Plastic deformation fractures surface oxide", joint_efficacy_score: 0.78, process_control_score: 0.72, citation_type: "ISBN", locator: "978-0-471-25376-1", source_url: "https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf", source_title: "Principles of Welding" },
    { method_id: "budget_box_unverified", method_name: "69 EUR Box Device (Video Audit)", thermal_regime: "Uncharacterized in video", oxide_rupture_mechanism: "Requires load/peel/resistance verification", joint_efficacy_score: 0.35, process_control_score: 0.30, citation_type: "HTTP", locator: "AIP-2681-020021", source_url: "https://pubs.aip.org/aip/acp/article/2681/1/020021/2832419/Solid-state-welding-and-its-applications-A", source_title: "Solid-state welding review" }
  ],
  claims: [
    { topic_area: "Device Efficacy vs. Marketing Claim", audit_verdict: "Needs Quantitative Mechanical & Electrical Controls", required_verification: "Measure lap-shear/peel load, surface prep, and contact resistance.", source_title: "Principles of Welding", citation_type: "ISBN", locator: "978-0-471-25376-1", source_url: "https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf" }
  ],
  sources: [
    { title: "Welding Metallurgy (2nd ed., Sindo Kou)", citation_type: "ISBN", locator: "0-471-43491-4", url: "https://dl.ojocv.gov.et/admin_/book/Welding%20Metallurgy%20Second%20Edition%20By%20Sindo%20Kou.pdf", audit_note: "Solid-state bonding and weld integrity reference." },
    { title: "Principles of Welding (R. W. Messler Jr.)", citation_type: "ISBN", locator: "978-0-471-25376-1", url: "https://rexresearch1.com/WeldingLibrary/PrinciplesWeldingProcessesPhysicsChemistryMetallurgyMessler.pdf", audit_note: "Cold welding and surface oxide barrier mechanics." }
  ]
};

function initThree(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1120);
  const w = container.clientWidth || 500;
  const h = container.clientHeight || 360;
  const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
  camera.position.set(3.6, 2.4, 4.2);
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(w, h);
  container.innerHTML = "";
  container.appendChild(renderer.domElement);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  scene.add(new THREE.AmbientLight(0xffffff, 0.65));
  const light = new THREE.DirectionalLight(0xffffff, 1.1);
  light.position.set(5, 8, 5);
  scene.add(light);
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 1.4), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.6, roughness: 0.35 }));
  const bot = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.55, 1.4), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 }));
  const ox = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.08, 1.42), new THREE.MeshStandardMaterial({ color: 0xf97316, transparent: true, opacity: 0.85 }));
  scene.add(top, bot, ox);
  function update(strainPct, method) {
    const t = Math.max(0, Math.min(1, strainPct / 100));
    const gap = 0.42 * (1 - t * 0.75);
    top.position.y = gap + 0.28;
    bot.position.y = -(gap + 0.28);
    ox.scale.set(1 + t * 0.15, Math.max(0.15, 1 - t * 0.8), 1 + t * 0.15);
    const eff = method ? Number(method.joint_efficacy_score || 0.5) : 0.5;
    top.material.color.setHSL(0.55 - eff * 0.15, 0.75, 0.52);
  }
  (function loop() { requestAnimationFrame(loop); controls.update(); renderer.render(scene, camera); })();
  return { update };
}

function initD3(container, methods, onPick) {
  container.innerHTML = "";
  const w = container.clientWidth || 500;
  const h = container.clientHeight || 360;
  const m = { top: 20, right: 20, bottom: 44, left: 155 };
  const svg = d3.select(container).append("svg").attr("width", w).attr("height", h);
  const g = svg.append("g").attr("transform", `translate(${m.left},${m.top})`);
  const iw = Math.max(120, w - m.left - m.right);
  const ih = Math.max(120, h - m.top - m.bottom);
  const y = d3.scaleBand().domain(methods.map((d) => d.method_name)).range([0, ih]).padding(0.28);
  const x = d3.scaleLinear().domain([0, 1]).range([0, iw]);
  g.append("g").call(d3.axisLeft(y)).selectAll("text").style("fill", "#e2e8f0").style("font-size", "11px");
  g.append("g").attr("transform", `translate(0,${ih})`).call(d3.axisBottom(x).ticks(5)).selectAll("text").style("fill", "#94a3b8");
  g.selectAll("rect.eff").data(methods, (d) => d.method_id).join("rect").attr("class", "eff").attr("x", 0).attr("y", (d) => y(d.method_name)).attr("height", y.bandwidth() * 0.55).attr("width", (d) => x(d.joint_efficacy_score)).attr("fill", "#38bdf8").style("cursor", "pointer").on("click", (_, d) => onPick(d));
  g.selectAll("rect.ctrl").data(methods, (d) => d.method_id).join("rect").attr("class", "ctrl").attr("x", 0).attr("y", (d) => y(d.method_name) + y.bandwidth() * 0.58).attr("height", y.bandwidth() * 0.35).attr("width", (d) => x(d.process_control_score)).attr("fill", "#a78bfa").style("cursor", "pointer").on("click", (_, d) => onPick(d));
}

async function main() {
  let data = FALLBACK_DATA;
  try { const r = await fetch("/api/audit"); if (r.ok) data = await r.json(); } catch {}
  const three = initThree(document.getElementById("threeContainer"));
  const sel = document.getElementById("methodSelect");
  const sld = document.getElementById("pressureSlider");
  const ro = document.getElementById("pressureReadout");
  const cap = document.getElementById("methodSummary");
  sel.innerHTML = data.methods.map((m) => `<option value="${m.method_id}">${m.method_name}</option>`).join("");
  function sync() {
    const active = data.methods.find((m) => m.method_id === sel.value) || data.methods[0];
    const p = Number(sld.value || 55);
    ro.textContent = `${p}%`;
    three.update(p, active);
    cap.textContent = `${active.method_name} (${active.thermal_regime}) — ${active.oxide_rupture_mechanism} [${active.citation_type} ${active.locator}]`;
  }
  initD3(document.getElementById("d3Container"), data.methods, (d) => { sel.value = d.method_id; sync(); });
  sel.addEventListener("change", sync);
  sld.addEventListener("input", sync);
  document.getElementById("claimList").innerHTML = data.claims.map((c) => `<div class="claim-item"><strong>${c.topic_area}:</strong> ${c.audit_verdict}<br/><span>${c.required_verification}</span><br/><a href="${c.source_url}" target="_blank" rel="noopener">${c.source_title} (${c.citation_type}: ${c.locator})</a></div>`).join("");
  document.getElementById("citationList").innerHTML = data.sources.map((s) => `<li><strong>${s.title}</strong> [${s.citation_type}: <code>${s.locator}</code>] — <a href="${s.url}" target="_blank" rel="noopener">${s.url}</a><br/><span>${s.audit_note}</span></li>`).join("");
  sync();
}
main();
