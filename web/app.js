// Interactive Three.js + D3.js explainer for Cold-Welding Device & Method Audit.
// Updates 3D geometry, oxide layer fragmentation, metallic bridge count/scale,
// camera framing, and HUD telemetry visibly whenever Method, Env, Strain, or
// Twist/Shear changes. Uses `textContent` for safe DOM updates (OWASP XSS guidance).
//
// Verified references:
// - OWASP DOM-based XSS Prevention:
//   https://cheatsheetseries.owasp.org/cheatsheets/DOM_based_XSS_Prevention_Cheat_Sheet.html
//   Quote: "The most fundamental safe way to populate the DOM with untrusted
//   data is to use the safe assignment property textContent."
// - TWI Solid State Welding:
//   https://www.twi-global.com/technical-knowledge/faqs/what-is-solid-state-welding
// - The Action Lab (pavp6dps6q0): http://www.youtube.com/watch?v=pavp6dps6q0

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const METHOD_PROFILES = {
  fusion_arc_laser: {
    topColor: 0x38bdf8,
    botColor: 0x0284c7,
    bridgeColor: 0x34d399,
    oxideColor: 0xf59e0b,
    gapBase: 0.24,
    twistScale: 0.25,
    cameraPos: [4.2, 3.3, 4.4],
    cameraTarget: [0.0, 0.15, 0.0],
    modeTag: "MELT_POOL_FUSION",
  },
  solid_state_diffusion: {
    topColor: 0x818cf8,
    botColor: 0x4f46e5,
    bridgeColor: 0x22d3ee,
    oxideColor: 0xf97316,
    gapBase: 0.34,
    twistScale: 0.45,
    cameraPos: [3.2, 2.2, 5.2],
    cameraTarget: [0.0, 0.05, 0.0],
    modeTag: "DIFFUSION_SINTER",
  },
  cold_pressure_spd: {
    topColor: 0xf472b6,
    botColor: 0xdb2777,
    bridgeColor: 0x2dd4bf,
    oxideColor: 0xfb923c,
    gapBase: 0.46,
    twistScale: 1.35,
    cameraPos: [4.8, 2.4, 3.4],
    cameraTarget: [0.0, 0.0, 0.0],
    modeTag: "SPD_TWIST_GALLING",
  },
  budget_box_unverified: {
    topColor: 0x94a3b8,
    botColor: 0x475569,
    bridgeColor: 0xfbbf24,
    oxideColor: 0xef4444,
    gapBase: 0.68,
    twistScale: 0.75,
    cameraPos: [2.8, 4.1, 4.6],
    cameraTarget: [0.0, 0.1, 0.0],
    modeTag: "UNVERIFIED_AUDIT_BOX",
  },
};

const ENV_PROFILES = {
  vacuum_bag_twist: {
    label: "Vacuum Bag + Twist (pavp6dps6q0)",
    oxideFactor: 0.42,
    bridgeBoost: 1.15,
    twistBoost: 1.25,
    chamberTint: 0x0f172a,
    camOffset: [0.6, -0.3, 0.5],
  },
  ambient_air: {
    label: "Ambient Air + Oxide Film",
    oxideFactor: 1.0,
    bridgeBoost: 0.55,
    twistBoost: 0.65,
    chamberTint: 0x1e1b2e,
    camOffset: [-0.6, 0.4, 0.7],
  },
  high_vacuum_press: {
    label: "High Vacuum + Normal Press",
    oxideFactor: 0.25,
    bridgeBoost: 1.3,
    twistBoost: 0.5,
    chamberTint: 0x091626,
    camOffset: [0.0, -0.5, -0.7],
  },
  twist_galling_shear: {
    label: "Frictional Twist / Galling",
    oxideFactor: 0.58,
    bridgeBoost: 1.05,
    twistBoost: 1.6,
    chamberTint: 0x24141c,
    camOffset: [0.9, 0.2, -0.5],
  },
};

const state = {
  data: null,
  selectedMethodId: "cold_pressure_spd",
  envMode: "vacuum_bag_twist",
  strainPct: 55,
  twistPct: 40,
  schematicTab: "macro",
};

const els = {
  methodSelect: document.getElementById("methodSelect"),
  envSelect: document.getElementById("envSelect"),
  strainRange: document.getElementById("strainRange"),
  strainVal: document.getElementById("strainVal"),
  twistRange: document.getElementById("twistRange"),
  twistVal: document.getElementById("twistVal"),
  resetViewBtn: document.getElementById("resetViewBtn"),
  sourceBadge: document.getElementById("sourceBadge"),
  threeHost: document.getElementById("threeCanvasHost"),
  threeHud: document.getElementById("threeHud"),
  threeCaption: document.getElementById("threeCaption"),
  d3Host: document.getElementById("d3ChartHost"),
  claimsList: document.getElementById("claimsList"),
  schematicHost: document.getElementById("schematicHost"),
  schematicNotes: document.getElementById("schematicNotes"),
  tabMacro: document.getElementById("tabMacro"),
  tabOxide: document.getElementById("tabOxide"),
  tabGalling: document.getElementById("tabGalling"),
};

let scene, camera, renderer, controls, topCoupon, botCoupon, oxideMeshes, bridgeMeshes, frameRing;

function currentMethod() {
  const methods = (state.data && state.data.methods) || [];
  return methods.find((m) => m.method_id === state.selectedMethodId) || methods[0] || {
    method_id: state.selectedMethodId,
    method_name: "Cold Pressure Welding (Vacuum / Galling / Twist)",
    short_label: "Cold Weld / Galling",
    thermal_regime: "Near-ambient / sub-melting",
    evidence_summary: "Vacuum gallium vs. ambient indium twist/galling audit.",
    joint_efficacy_score: 0.78,
    process_control_score: 0.72,
    locator: "978-0-471-25376-1",
    citation_type: "ISBN",
  };
}

function initThree() {
  if (!els.threeHost) return;
  const w = Math.max(320, els.threeHost.clientWidth || 640);
  const h = Math.max(260, els.threeHost.clientHeight || 340);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1220);

  camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
  camera.position.set(4.5, 2.8, 4.2);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(w, h);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  els.threeHost.replaceChildren(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.target.set(0, 0.05, 0);

  const amb = new THREE.AmbientLight(0xffffff, 0.85);
  const key = new THREE.DirectionalLight(0xffffff, 1.35);
  key.position.set(5, 8, 6);
  const rim = new THREE.DirectionalLight(0x38bdf8, 0.65);
  rim.position.set(-5, 3, -5);
  scene.add(amb, key, rim);

  const grid = new THREE.GridHelper(6, 12, 0x334155, 0x1e293b);
  grid.position.y = -1.25;
  scene.add(grid);

  frameRing = new THREE.Mesh(
    new THREE.RingGeometry(2.15, 2.28, 36),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
  );
  frameRing.rotation.x = -Math.PI / 2;
  frameRing.position.y = -1.15;
  scene.add(frameRing);

  const couponGeo = new THREE.BoxGeometry(2.4, 0.45, 1.5);
  topCoupon = new THREE.Mesh(
    couponGeo,
    new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.35, metalness: 0.55 })
  );
  botCoupon = new THREE.Mesh(
    couponGeo,
    new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.4, metalness: 0.5 })
  );
  scene.add(topCoupon, botCoupon);

  oxideMeshes = [];
  const oxideGeo = new THREE.BoxGeometry(0.46, 0.11, 1.35);
  for (let i = 0; i < 5; i += 1) {
    const m = new THREE.Mesh(
      oxideGeo,
      new THREE.MeshStandardMaterial({ color: 0xfb923c, roughness: 0.65, metalness: 0.1 })
    );
    oxideMeshes.push(m);
    scene.add(m);
  }

  bridgeMeshes = [];
  const bridgeGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.55, 14);
  for (let i = 0; i < 7; i += 1) {
    const b = new THREE.Mesh(
      bridgeGeo,
      new THREE.MeshStandardMaterial({
        color: 0x2dd4bf,
        emissive: 0x0f766e,
        emissiveIntensity: 0.4,
        roughness: 0.25,
        metalness: 0.8,
      })
    );
    bridgeMeshes.push(b);
    scene.add(b);
  }

  window.addEventListener("resize", () => {
    if (!renderer || !camera || !els.threeHost) return;
    const nw = Math.max(320, els.threeHost.clientWidth || 640);
    const nh = Math.max(260, els.threeHost.clientHeight || 340);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
  });

  function animate() {
    requestAnimationFrame(animate);
    if (controls) controls.update();
    if (renderer && scene && camera) renderer.render(scene, camera);
  }
  animate();
}

function applyCameraProfile(forceSnap = false) {
  if (!camera || !controls) return;
  const mProf = METHOD_PROFILES[state.selectedMethodId] || METHOD_PROFILES.cold_pressure_spd;
  const eProf = ENV_PROFILES[state.envMode] || ENV_PROFILES.vacuum_bag_twist;
  const tx = mProf.cameraPos[0] + eProf.camOffset[0];
  const ty = mProf.cameraPos[1] + eProf.camOffset[1];
  const tz = mProf.cameraPos[2] + eProf.camOffset[2];
  if (forceSnap) {
    camera.position.set(tx, ty, tz);
    controls.target.set(mProf.cameraTarget[0], mProf.cameraTarget[1], mProf.cameraTarget[2]);
    controls.update();
  } else {
    camera.position.lerp(new THREE.Vector3(tx, ty, tz), 0.35);
    controls.target.lerp(
      new THREE.Vector3(mProf.cameraTarget[0], mProf.cameraTarget[1], mProf.cameraTarget[2]),
      0.35
    );
    controls.update();
  }
}

function updateThreeScene(snapCamera = false) {
  const m = currentMethod();
  const mProf = METHOD_PROFILES[m.method_id] || METHOD_PROFILES.cold_pressure_spd;
  const eProf = ENV_PROFILES[state.envMode] || ENV_PROFILES.vacuum_bag_twist;
  const strainNorm = state.strainPct / 100;
  const twistNorm = state.twistPct / 100;

  const ruptureIdx = Math.min(
    1,
    Math.max(0.05, 0.35 * strainNorm + 0.45 * twistNorm * eProf.twistBoost + (1 - eProf.oxideFactor) * 0.25)
  );
  const bridgeCount = Math.max(
    1,
    Math.min(bridgeMeshes.length, Math.round(ruptureIdx * eProf.bridgeBoost * bridgeMeshes.length))
  );
  const gap = Math.max(0.18, mProf.gapBase * (1.28 - 0.65 * strainNorm));
  const twistAngle = twistNorm * mProf.twistScale * eProf.twistBoost * 1.15;

  if (scene) {
    scene.background = new THREE.Color(eProf.chamberTint);
  }
  if (frameRing && frameRing.material) {
    frameRing.material.color.setHex(mProf.topColor);
  }

  if (topCoupon) {
    topCoupon.position.set(0, gap * 0.5 + 0.22, 0);
    topCoupon.rotation.y = twistAngle;
    topCoupon.scale.set(0.85 + 0.3 * strainNorm, 1.0, 0.85 + 0.25 * twistNorm);
    topCoupon.material.color.setHex(mProf.topColor);
  }
  if (botCoupon) {
    botCoupon.position.set(0, -(gap * 0.5 + 0.22), 0);
    botCoupon.rotation.y = -twistAngle * 0.65;
    botCoupon.scale.set(0.85 + 0.3 * strainNorm, 1.0, 0.85 + 0.25 * twistNorm);
    botCoupon.material.color.setHex(mProf.botColor);
  }

  oxideMeshes.forEach((mesh, idx) => {
    const xPos = (idx - (oxideMeshes.length - 1) / 2) * (0.52 + 0.14 * twistNorm);
    const intactFrac = Math.max(0.15, eProf.oxideFactor * (1.15 - 0.65 * ruptureIdx));
    mesh.position.set(xPos, 0, 0);
    mesh.rotation.z = (idx % 2 === 0 ? 1 : -1) * twistNorm * 0.32;
    mesh.scale.set(intactFrac, 1.0, 0.8 + 0.35 * strainNorm);
    mesh.material.color.setHex(mProf.oxideColor);
  });

  bridgeMeshes.forEach((mesh, idx) => {
    const active = idx < bridgeCount;
    mesh.visible = active;
    if (active) {
      const span = Math.max(0.8, 1.8 * strainNorm + 0.4);
      const xPos = bridgeCount === 1 ? 0 : -span * 0.5 + (idx / Math.max(1, bridgeCount - 1)) * span;
      const zPos = Math.sin(idx * 1.3 + twistAngle * 2.0) * 0.42;
      mesh.position.set(xPos, 0, zPos);
      mesh.scale.set(
        0.7 + 0.8 * ruptureIdx,
        Math.max(0.45, gap * 1.6),
        0.7 + 0.8 * ruptureIdx
      );
      mesh.material.color.setHex(mProf.bridgeColor);
    }
  });

  applyCameraProfile(snapCamera);

  if (els.threeHud) {
    els.threeHud.textContent =
      `3D State [${mProf.modeTag}] | Method: ${m.short_label || m.method_name} | ` +
      `Env: ${eProf.label} | Strain: ${state.strainPct}% | Twist/Shear: ${state.twistPct}% | ` +
      `Bridges: ${bridgeCount}/${bridgeMeshes.length} | Rupture Index: ${Math.round(ruptureIdx * 100)}%`;
  }
  if (els.threeCaption) {
    els.threeCaption.textContent =
      `${m.method_name} (${m.thermal_regime}, env=${state.envMode}) — ${m.evidence_summary} ` +
      `[Efficacy: ${Number(m.joint_efficacy_score).toFixed(2)}, Control: ${Number(m.process_control_score).toFixed(2)}, ` +
      `${m.citation_type}: ${m.locator}]`;
  }
}

function renderD3Chart() {
  if (!els.d3Host || !window.d3) return;
  const methods = (state.data && state.data.methods) || [];
  els.d3Host.replaceChildren();

  const width = Math.max(340, els.d3Host.clientWidth || 560);
  const height = Math.max(210, methods.length * 48 + 36);
  const margin = { top: 12, right: 36, bottom: 24, left: 145 };
  const innerW = Math.max(120, width - margin.left - margin.right);
  const innerH = Math.max(120, height - margin.top - margin.bottom);

  const svg = window.d3
    .select(els.d3Host)
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const g = svg.append("g").attr("transform", `translate(${margin.left},${margin.top})`);
  const x = window.d3.scaleLinear().domain([0, 1]).range([0, innerW]);
  const y0 = window.d3
    .scaleBand()
    .domain(methods.map((d) => d.method_id))
    .range([0, innerH])
    .padding(0.24);
  const y1 = window.d3
    .scaleBand()
    .domain(["efficacy", "control"])
    .range([0, y0.bandwidth()])
    .padding(0.12);

  g.append("g")
    .attr("transform", `translate(0,${innerH})`)
    .call(window.d3.axisBottom(x).ticks(5));

  g.append("g").call(
    window.d3
      .axisLeft(y0)
      .tickFormat((id) => {
        const found = methods.find((m) => m.method_id === id);
        return found ? found.short_label || found.method_name : id;
      })
  );

  const rows = g
    .selectAll(".method-row")
    .data(methods)
    .enter()
    .append("g")
    .attr("class", "method-row")
    .attr("transform", (d) => `translate(0,${y0(d.method_id)})`)
    .style("cursor", "pointer")
    .on("click", (_, d) => {
      state.selectedMethodId = d.method_id;
      if (els.methodSelect) els.methodSelect.value = d.method_id;
      renderAll(false);
    });

  rows
    .append("rect")
    .attr("x", 0)
    .attr("y", y1("efficacy"))
    .attr("width", (d) => x(Number(d.joint_efficacy_score) || 0))
    .attr("height", y1.bandwidth())
    .attr("fill", (d) => (d.method_id === state.selectedMethodId ? "#38bdf8" : "#0ea5e9"));

  rows
    .append("rect")
    .attr("x", 0)
    .attr("y", y1("control"))
    .attr("width", (d) => x(Number(d.process_control_score) || 0))
    .attr("height", y1.bandwidth())
    .attr("fill", "#a78bfa");

  rows
    .append("text")
    .attr("x", (d) => x(Number(d.joint_efficacy_score) || 0) + 5)
    .attr("y", y1("efficacy") + y1.bandwidth() * 0.78)
    .attr("fill", "#e2e8f0")
    .attr("font-size", "11px")
    .text((d) => Number(d.joint_efficacy_score).toFixed(2));
}

function renderClaims() {
  if (!els.claimsList) return;
  const claims = (state.data && state.data.claims) || [];
  els.claimsList.replaceChildren();

  claims.forEach((c) => {
    const card = document.createElement("div");
    card.className = "claim-card";

    const title = document.createElement("div");
    title.className = "claim-title";
    title.textContent = `${c.topic_area}: ${c.audit_verdict}`;

    const verif = document.createElement("div");
    verif.className = "claim-verif";
    verif.textContent = `Verification: ${c.required_verification}`;

    const refLine = document.createElement("div");
    refLine.className = "claim-ref";
    refLine.appendChild(document.createTextNode(`Ref [${c.citation_type}: ${c.locator}] — `));

    const link = document.createElement("a");
    link.href = c.source_url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = c.source_title;
    refLine.appendChild(link);

    card.append(title, verif, refLine);
    els.claimsList.appendChild(card);
  });
}

function renderSchematic() {
  if (!els.schematicHost || !els.schematicNotes) return;
  const m = currentMethod();
  const eProf = ENV_PROFILES[state.envMode] || ENV_PROFILES.vacuum_bag_twist;
  const tab = state.schematicTab;

  [
    [els.tabMacro, "macro"],
    [els.tabOxide, "oxide"],
    [els.tabGalling, "galling"],
  ].forEach(([btn, key]) => {
    if (!btn) return;
    if (key === tab) btn.classList.add("active");
    else btn.classList.remove("active");
  });

  const svgNs = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNs, "svg");
  svg.setAttribute("viewBox", "0 0 640 190");
  svg.setAttribute("class", "schematic-svg");

  const bg = document.createElementNS(svgNs, "rect");
  bg.setAttribute("x", "0");
  bg.setAttribute("y", "0");
  bg.setAttribute("width", "640");
  bg.setAttribute("height", "190");
  bg.setAttribute("fill", "#09111e");
  svg.appendChild(bg);

  const mkText = (x, y, txt, fill = "#cbd5e1", size = "12") => {
    const t = document.createElementNS(svgNs, "text");
    t.setAttribute("x", String(x));
    t.setAttribute("y", String(y));
    t.setAttribute("fill", fill);
    t.setAttribute("font-size", size);
    t.textContent = txt;
    return t;
  };

  if (tab === "macro") {
    const topR = document.createElementNS(svgNs, "rect");
    topR.setAttribute("x", "140");
    topR.setAttribute("y", "26");
    topR.setAttribute("width", "360");
    topR.setAttribute("height", "44");
    topR.setAttribute("fill", "#0284c7");
    svg.appendChild(topR);

    const botR = document.createElementNS(svgNs, "rect");
    botR.setAttribute("x", "140");
    botR.setAttribute("y", "114");
    botR.setAttribute("width", "360");
    botR.setAttribute("height", "44");
    botR.setAttribute("fill", "#334155");
    svg.appendChild(botR);

    svg.appendChild(mkText(235, 52, "UPPER COUPON (SCHEMATIC)", "#f8fafc", "13"));
    svg.appendChild(mkText(225, 140, "LOWER SUBSTRATE (SCHEMATIC)", "#f8fafc", "13"));
    svg.appendChild(mkText(24, 178, "Schematic (Non-Measured)", "#94a3b8", "11"));

    els.schematicNotes.textContent =
      `Active Mode: Schematic: Macro Joint & Twist\n` +
      `Modality: Synthetic Schematic Illustration (Not Measured Fractography)\n` +
      `State: ${m.method_name} | env=${state.envMode} @ ${state.strainPct}% strain, ${state.twistPct}% twist/shear\n` +
      `Inspect For: Macroscopic pressing, pressing+twist, and joint alignment under ${eProf.label}.\n` +
      `Caveat: Illustrative only; does not replace instrumented peel/lap-shear or cross-section testing.`;
  } else if (tab === "oxide") {
    const oxideBand = document.createElementNS(svgNs, "rect");
    oxideBand.setAttribute("x", "110");
    oxideBand.setAttribute("y", "86");
    oxideBand.setAttribute("width", "420");
    oxideBand.setAttribute("height", "14");
    oxideBand.setAttribute("fill", "#d97706");
    svg.appendChild(oxideBand);

    const bridges = Math.max(2, Math.min(7, Math.round((state.strainPct + state.twistPct) / 22)));
    for (let i = 0; i < bridges; i += 1) {
      const bx = 135 + i * 56;
      const br = document.createElementNS(svgNs, "rect");
      br.setAttribute("x", String(bx));
      br.setAttribute("y", "74");
      br.setAttribute("width", "24");
      br.setAttribute("height", "38");
      br.setAttribute("fill", "#22d3ee");
      svg.appendChild(br);
    }

    svg.appendChild(mkText(120, 44, "Schematic Substrate A (Plastic / Shear Zone)", "#38bdf8", "12"));
    svg.appendChild(mkText(120, 146, "Schematic Substrate B + Oxide / Bridges", "#cbd5e1", "12"));
    svg.appendChild(mkText(24, 178, "Schematic (Non-Measured)", "#94a3b8", "11"));

    els.schematicNotes.textContent =
      `Active Mode: Schematic: Bond Line vs. Oxide\n` +
      `Modality: Synthetic Schematic Illustration (Not Measured Metallography)\n` +
      `State: ${m.method_name} | env=${state.envMode} @ ${state.strainPct}% strain, ${state.twistPct}% twist/shear\n` +
      `Inspect For: Conceptual model of interfacial oxide film disruption vs. nascent metallic bridge count.\n` +
      `Caveat: Illustrative schematic only; true cross-section requires metallographic preparation and optical/SEM inspection.`;
  } else {
    const gallingIdx = Math.min(1, Math.max(0.05, (state.twistPct / 100) * 0.7 + (state.strainPct / 100) * 0.3));
    const pts = [0.75, 0.55, 0.35, 0.65, 0.42, 0.25, 0.70, 0.48, 0.28];
    pts.forEach((p, idx) => {
      const sq = document.createElementNS(svgNs, "rect");
      sq.setAttribute("x", String(125 + idx * 46));
      sq.setAttribute("y", String(Math.round(35 + (1 - p * gallingIdx) * 105)));
      sq.setAttribute("width", "12");
      sq.setAttribute("height", "12");
      sq.setAttribute("fill", "#06b6d4");
      svg.appendChild(sq);
    });

    svg.appendChild(mkText(120, 162, "Schematic galling/tackiness index — not measured SEM/fractography", "#94a3b8", "11"));
    svg.appendChild(mkText(24, 178, "Schematic (Non-Measured)", "#94a3b8", "11"));

    els.schematicNotes.textContent =
      `Active Mode: Schematic: Galling / Tackiness Index\n` +
      `Modality: Synthetic Schematic Illustration (Not Measured Fractography)\n` +
      `State: ${m.method_name} | env=${state.envMode} @ ${state.strainPct}% strain, ${state.twistPct}% twist/shear (schematic index: ${gallingIdx.toFixed(2)})\n` +
      `Inspect For: Conceptual shear/twist galling behavior vs. pull-test bond strength (cf. gallium vs. indium in pavp6dps6q0).\n` +
      `Caveat: Model-driven index only; surface tackiness or galling does not guarantee high tensile/peel strength.`;
  }

  els.schematicHost.replaceChildren(svg);
}

function renderAll(snapCamera = false) {
  if (els.strainVal) els.strainVal.textContent = `${state.strainPct}%`;
  if (els.twistVal) els.twistVal.textContent = `${state.twistPct}%`;
  updateThreeScene(snapCamera);
  renderD3Chart();
  renderClaims();
  renderSchematic();
}

function populateMethodSelect() {
  if (!els.methodSelect) return;
  const methods = (state.data && state.data.methods) || [];
  els.methodSelect.replaceChildren();
  methods.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = m.method_id;
    opt.textContent = m.method_name;
    els.methodSelect.appendChild(opt);
  });
  if (methods.some((m) => m.method_id === state.selectedMethodId)) {
    els.methodSelect.value = state.selectedMethodId;
  } else if (methods[0]) {
    state.selectedMethodId = methods[0].method_id;
    els.methodSelect.value = state.selectedMethodId;
  }
}

function bindEvents() {
  if (els.methodSelect) {
    els.methodSelect.addEventListener("change", (e) => {
      state.selectedMethodId = e.target.value;
      renderAll(true);
    });
  }
  if (els.envSelect) {
    els.envSelect.addEventListener("change", (e) => {
      state.envMode = e.target.value;
      renderAll(true);
    });
  }
  if (els.strainRange) {
    els.strainRange.addEventListener("input", (e) => {
      state.strainPct = Number(e.target.value) || 0;
      renderAll(false);
    });
  }
  if (els.twistRange) {
    els.twistRange.addEventListener("input", (e) => {
      state.twistPct = Number(e.target.value) || 0;
      renderAll(false);
    });
  }
  if (els.resetViewBtn) {
    els.resetViewBtn.addEventListener("click", () => {
      state.strainPct = 55;
      state.twistPct = 40;
      if (els.strainRange) els.strainRange.value = "55";
      if (els.twistRange) els.twistRange.value = "40";
      renderAll(true);
    });
  }
  if (els.tabMacro) {
    els.tabMacro.addEventListener("click", () => {
      state.schematicTab = "macro";
      renderSchematic();
    });
  }
  if (els.tabOxide) {
    els.tabOxide.addEventListener("click", () => {
      state.schematicTab = "oxide";
      renderSchematic();
    });
  }
  if (els.tabGalling) {
    els.tabGalling.addEventListener("click", () => {
      state.schematicTab = "galling";
      renderSchematic();
    });
  }
}

async function boot() {
  initThree();
  bindEvents();
  try {
    const resp = await fetch("audit_data.json", { cache: "no-store" });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    state.data = await resp.json();
    if (els.sourceBadge) {
      els.sourceBadge.textContent = "data: sqlite-json-snapshot";
    }
  } catch (err) {
    state.data = { methods: [], claims: [], trials: [] };
    if (els.sourceBadge) {
      els.sourceBadge.textContent = "data: fallback-empty";
    }
  }
  populateMethodSelect();
  renderAll(true);
}

boot();
