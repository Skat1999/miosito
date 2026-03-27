import * as THREE from "https://unpkg.com/three@0.164.1/build/three.module.js";

const isMobile = window.matchMedia("(max-width: 760px)").matches;
const gsapLib = window.gsap;
const scrollTriggerLib = window.ScrollTrigger;

if (gsapLib && scrollTriggerLib) gsapLib.registerPlugin(scrollTriggerLib);

const sceneState = {
  camX: 0,
  camY: 0.85,
  camZ: 9.8,
  lookX: 0,
  lookY: 0.15,
  lookZ: 0,
};

const HERO_CAMERA = {
  camX: 0,
  camY: isMobile ? 0.64 : 0.85,
  camZ: isMobile ? 8.7 : 6.85,
  lookX: 0,
  lookY: isMobile ? 0.08 : 0.15,
  lookZ: 0,
};

const defaultFog = { near: 14, far: 62 };

/** Scroll-driven camera override in sezione Servizi (fase tunnel). */
let tunnelSceneOverride = null;

function initGalaxyScene() {
  const canvas = document.querySelector("#galaxy-canvas");
  if (!canvas || !gsapLib) return;
  const postHeroFlow = document.querySelector(".post-hero-flow-ref");

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x0a0a0a, 14, 62);
  const camera = new THREE.PerspectiveCamera(46, 1, 0.1, 120);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !isMobile });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.3 : 1.7));
  const heroSection = document.querySelector("#hero");

  // IT network environment (nodes + links) instead of galaxy planets.
  const networkPoints = [];
  const pointsGeo = new THREE.BufferGeometry();
  const pointsCount = isMobile ? 140 : 240;
  const pointsPos = new Float32Array(pointsCount * 3);
  for (let i = 0; i < pointsCount; i += 1) {
    const i3 = i * 3;
    const x = (Math.random() - 0.5) * 90;
    const y = (Math.random() - 0.5) * 30;
    const z = -Math.random() * 70;
    pointsPos[i3] = x;
    pointsPos[i3 + 1] = y;
    pointsPos[i3 + 2] = z;
    networkPoints.push(new THREE.Vector3(x, y, z));
  }
  pointsGeo.setAttribute("position", new THREE.BufferAttribute(pointsPos, 3));
  const nodeCloud = new THREE.Points(
    pointsGeo,
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: isMobile ? 0.05 : 0.06,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(nodeCloud);

  const linkPositions = [];
  const linkCount = isMobile ? 100 : 170;
  for (let i = 0; i < linkCount; i += 1) {
    const a = networkPoints[Math.floor(Math.random() * networkPoints.length)];
    const b = networkPoints[Math.floor(Math.random() * networkPoints.length)];
    if (a.distanceTo(b) < 12) {
      linkPositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
  }
  const linksGeo = new THREE.BufferGeometry();
  linksGeo.setAttribute("position", new THREE.Float32BufferAttribute(linkPositions, 3));
  const links = new THREE.LineSegments(
    linksGeo,
    new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.18,
    })
  );
  scene.add(links);

  // Data packets moving through the network.
  const packetCount = isMobile ? 14 : 24;
  const packets = [];
  const packetMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
  });
  for (let i = 0; i < packetCount; i += 1) {
    const packet = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), packetMat);
    const from = networkPoints[Math.floor(Math.random() * networkPoints.length)];
    const to = networkPoints[Math.floor(Math.random() * networkPoints.length)];
    packet.position.copy(from);
    scene.add(packet);
    packets.push({
      mesh: packet,
      from,
      to,
      progress: Math.random(),
      speed: 0.002 + Math.random() * 0.004,
    });
  }

  // Circuit floor for a stronger IT context.
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(120, 90, 40, 40),
    new THREE.MeshStandardMaterial({
      color: 0x0a0a0a,
      roughness: 0.85,
      metalness: 0.1,
      transparent: true,
      opacity: 0.35,
    })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -4.2, -20);
  scene.add(floor);
  const floorGrid = new THREE.GridHelper(120, 42, 0x222222, 0x222222);
  floorGrid.position.set(0, -4.18, -20);
  floorGrid.material.opacity = 0.18;
  floorGrid.material.transparent = true;
  scene.add(floorGrid);

  // Hero-only stage: laptop and close-up foreground effects.
  const heroStage = new THREE.Group();
  scene.add(heroStage);
  const laptop = new THREE.Group();
  heroStage.add(laptop);
  const laptopShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x000000,
    metalness: 0.58,
    roughness: 0.28,
    clearcoat: 0.65,
    clearcoatRoughness: 0.28,
  });
  const laptopDarkMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    metalness: 0.24,
    roughness: 0.34,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.2, 3.9), laptopShellMat);
  const keyboardDeck = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.03, 3.45), laptopDarkMat);
  keyboardDeck.position.set(0, 0.11, 0.08);
  base.add(keyboardDeck);

  const trackpad = new THREE.Mesh(
    new THREE.BoxGeometry(1.65, 0.012, 1.05),
    new THREE.MeshStandardMaterial({ color: 0x000000, metalness: 0.24, roughness: 0.38 })
  );
  trackpad.position.set(0, 0.13, 1.05);
  base.add(trackpad);

  // Transparent keyboard surface: only white backlit characters are visible.
  const kbCanvas = document.createElement("canvas");
  kbCanvas.width = 2048;
  kbCanvas.height = 1024;
  const kbCtx = kbCanvas.getContext("2d");
  if (kbCtx) {
    kbCtx.clearRect(0, 0, kbCanvas.width, kbCanvas.height);

    const rows = [
      ["1","2","3","4","5","6","7","8","9","0","-","=","del"],
      ["q","w","e","r","t","y","u","i","o","p","[","]","\\"],
      ["a","s","d","f","g","h","j","k","l",";","'","enter"],
      ["z","x","c","v","b","n","m",",",".","/","shift"],
      ["fn","ctrl","alt","cmd","space","cmd","alt"],
    ];
    const widths = { del: 1.6, enter: 1.8, shift: 2.1, space: 4.8, fn: 1.2, ctrl: 1.3, alt: 1.3, cmd: 1.3 };
    const keyW = 108;
    const keyH = 92;
    const gap = 16;
    let y = 130;
    rows.forEach((row) => {
      let x = 140;
      row.forEach((k) => {
        const unit = widths[k] || 1;
        const w = keyW * unit + gap * (unit - 1);
        kbCtx.fillStyle = "rgba(255,255,255,0.98)";
        kbCtx.shadowColor = "rgba(255,255,255,0.95)";
        kbCtx.shadowBlur = 10;
        kbCtx.font = "600 34px Inter, Arial, sans-serif";
        kbCtx.textAlign = "center";
        kbCtx.textBaseline = "middle";
        kbCtx.fillText(k.toUpperCase(), x + w / 2, y + keyH / 2);
        kbCtx.shadowBlur = 0;
        x += w + gap;
      });
      y += keyH + gap;
    });
  }

  const kbTexture = new THREE.CanvasTexture(kbCanvas);
  kbTexture.minFilter = THREE.LinearFilter;
  kbTexture.magFilter = THREE.LinearFilter;
  kbTexture.colorSpace = THREE.SRGBColorSpace;

  const keyboardSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(5.1, 2.7),
    new THREE.MeshBasicMaterial({
      map: kbTexture,
      transparent: true,
      opacity: 1,
      toneMapped: false,
      depthWrite: false,
    })
  );
  keyboardSurface.rotation.x = -Math.PI / 2;
  keyboardSurface.position.set(0, 0.142, -0.28);
  base.add(keyboardSurface);

  const keyboardGlow = new THREE.PointLight(0xffffff, 0.52, 7);
  keyboardGlow.position.set(0, 0.33, -0.35);
  base.add(keyboardGlow);

  const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 5.2, 18), laptopShellMat);
  hinge.rotation.z = Math.PI / 2;
  hinge.position.set(0, 0.1, -1.72);
  base.add(hinge);

  const screenPivot = new THREE.Group();
  // Vertical screen frame (real laptop proportions).
  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(6.1, 3.9, 0.14), laptopShellMat);
  const screenInset = new THREE.Mesh(new THREE.BoxGeometry(5.55, 3.35, 0.08), laptopDarkMat);
  screenInset.position.set(0, 0.06, 0.01);
  screenFrame.add(screenInset);

  // Draw terminal prompt directly on laptop display.
  const termCanvas = document.createElement("canvas");
  termCanvas.width = isMobile ? 1000 : 1800;
  termCanvas.height = isMobile ? 1700 : 1120;
  const termCtx = termCanvas.getContext("2d");
  const termTexture = new THREE.CanvasTexture(termCanvas);
  termTexture.minFilter = THREE.LinearFilter;
  termTexture.magFilter = THREE.LinearFilter;
  termTexture.colorSpace = THREE.SRGBColorSpace;

  const displayPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(5.05, 3.0),
    new THREE.MeshBasicMaterial({
      map: termTexture,
      transparent: true,
      opacity: 1,
      toneMapped: false,
      depthTest: false,
    })
  );
  // Keep text plane slightly in front of the screen to avoid z-fighting.
  displayPlane.position.set(0, 0.05, 0.09);
  screenInset.add(displayPlane);

  // Soft screen glow to improve readability in dark scenes.
  const screenGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.18, 3.12),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      depthTest: false,
    })
  );
  screenGlow.position.set(0, 0.05, 0.06);
  screenInset.add(screenGlow);

  const terminalState = {
    typed: "",
    full: isMobile
      ? "sabato@console:~$ whoami\nConsulente Informatico\n\nsabato@console:~$ skills\n\n\n- Sviluppo Web\n\n- Automazioni\n\n- Infrastrutture IT\n\n- Assistenza hw/sw\n"
      : "sabato@console:~$ whoami\nConsulente Informatico\n\nsabato@console:~$ skills\n- Sviluppo Web\n- Automazioni\n- Infrastrutture IT\n- Assistenza hw/sw\n",
    showCursor: true,
    done: false,
  };
  const logoImage = new Image();
  let logoReady = false;
  const inlineLogoSvg = `<svg width="680" height="320" viewBox="0 0 680 320" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="spStroke" x1="126" y1="92" x2="286" y2="196" gradientUnits="userSpaceOnUse"><stop stop-color="#F7E5B3"/><stop offset="1" stop-color="#A8873A"/></linearGradient></defs><path d="M138 110 Q138 98 150 98 L182 98 Q194 98 194 110 L194 118 Q194 130 182 130 L150 130 Q138 130 138 142 L138 150 Q138 162 150 162 L182 162 Q194 162 194 150" fill="none" stroke="url(#spStroke)" stroke-width="7" stroke-linecap="round"/><path d="M212 162 L212 98 L240 98 Q264 98 264 118 L264 130 Q264 150 240 150 L212 150" fill="none" stroke="url(#spStroke)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="280" cy="158" r="6" fill="#C9A45A" opacity="0.82"/><line x1="308" y1="90" x2="308" y2="182" stroke="rgba(201,164,90,0.42)" stroke-width="1.4"/><text x="328" y="126" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="600" fill="#FFFFFF" letter-spacing="0.8">Sabato Pescatore</text><text x="330" y="154" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" font-weight="500" fill="#C9A45A" letter-spacing="2.4">CONSULENTE INFORMATICO</text><text x="330" y="178" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="500" fill="rgba(233,203,132,0.78)" letter-spacing="0.5">Web Developer  ·  IT Systems  ·  Hardware &amp; Software</text><line x1="138" y1="188" x2="286" y2="188" stroke="#A8873A" stroke-width="2" stroke-linecap="round" opacity="0.6"/><rect x="138" y="200" width="8" height="8" rx="2" fill="#C9A45A" opacity="0.9"/><rect x="152" y="200" width="8" height="8" rx="2" fill="#C9A45A" opacity="0.6"/><rect x="166" y="200" width="8" height="8" rx="2" fill="#C9A45A" opacity="0.3"/></svg>`;
  logoImage.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(inlineLogoSvg)}`;
  logoImage.onload = () => {
    logoReady = true;
    drawTerminal();
  };

  const drawTerminal = () => {
    if (!termCtx) return;
    termCtx.clearRect(0, 0, termCanvas.width, termCanvas.height);
    termCtx.fillStyle = "#000000";
    termCtx.fillRect(0, 0, termCanvas.width, termCanvas.height);
    termCtx.fillStyle = "rgba(255, 255, 255, 0.2)";
    termCtx.fillRect(0, 0, termCanvas.width, 84);
    termCtx.strokeStyle = "rgba(255, 255, 255, 0.75)";
    termCtx.lineWidth = 3;
    termCtx.strokeRect(2, 2, termCanvas.width - 4, termCanvas.height - 4);

    const titleFontSize = isMobile ? 36 : 50;
    const bodyFontSize = isMobile ? 56 : 72;
    const lineStep = isMobile ? 58 : 80;
    const textStartY = isMobile ? 182 : 178;
    const textX = isMobile ? 38 : 62;
    termCtx.fillStyle = "#f5f1e7";
    termCtx.font = `${titleFontSize}px Menlo, Monaco, Consolas, monospace`;
    termCtx.fillText("terminal://sabato-pescatore", textX, 56);

    termCtx.fillStyle = "#f2eadb";
    termCtx.font = `${bodyFontSize}px Menlo, Monaco, Consolas, monospace`;
    const lines = terminalState.typed.split("\n");
    lines.forEach((line, idx) => {
      termCtx.fillText(line, textX, textStartY + idx * lineStep);
    });
    if (terminalState.showCursor) {
      const last = lines[lines.length - 1] || "";
      const cursorX = textX + termCtx.measureText(last).width + 6;
      const cursorY = textStartY + (lines.length - 1) * lineStep;
      termCtx.fillRect(cursorX, cursorY - (isMobile ? 30 : 42), isMobile ? 14 : 18, isMobile ? 32 : 44);
    }

    // Show centered logo only after typing is complete.
    if (terminalState.done) {
      // Keep your chosen size, but auto-center horizontally.
      if (logoReady) {
        const logoW = isMobile ? 760 : 840;
        const logoH = isMobile ? 470 : 540;
        const logoX = (termCanvas.width - logoW) / 2;
        const logoY = isMobile ? 965 : 730;
        termCtx.drawImage(logoImage, logoX, logoY, logoW, logoH);
      }
    }

    termTexture.needsUpdate = true;
  };
  drawTerminal();
  base.position.set(0, -0.9, 0);
  screenPivot.position.set(0, -0.8, -1.92);
  screenFrame.position.set(0, 1.72, 0);
  screenPivot.add(screenFrame);
  laptop.add(base, screenPivot);
  laptop.position.set(0, isMobile ? 0.1 : -0.02, 0);
  laptop.scale.set(isMobile ? 1.04 : 1.95, isMobile ? 1.04 : 1.95, isMobile ? 1.04 : 1.95);

  const heroPhone = isMobile ? new THREE.Group() : null;
  if (heroPhone) {
    heroStage.add(heroPhone);
    const phoneBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.68, 5.38, 0.22),
      laptopShellMat
    );
    const phoneBezel = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5.08), laptopDarkMat);
    phoneBezel.position.set(0, 0, 0.111);
    phoneBody.add(phoneBezel);
    const phoneScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(2.22, 4.58),
      new THREE.MeshBasicMaterial({
        map: termTexture,
        transparent: true,
        toneMapped: false,
      })
    );
    phoneScreen.position.set(0, 0, 0.122);
    phoneBody.add(phoneScreen);
    const phoneGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.32, 4.7),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
      })
    );
    phoneGlow.position.set(0, 0, 0.115);
    phoneBody.add(phoneGlow);
    heroPhone.add(phoneBody);
    heroPhone.position.set(0, -0.05, 0.2);
    heroPhone.scale.set(1.18, 1.18, 1.18);
    heroPhone.visible = true;
  }
  laptop.visible = !isMobile;
  if (isMobile) {
    laptop.scale.set(1.02, 1.02, 1.02);
    laptop.position.set(0, -0.1, 0.28);
    screenPivot.rotation.x = -0.95;
  }

  const heroForeground = new THREE.Group();
  heroStage.add(heroForeground);

  // Removed side towers in hero as requested.

  // Side HUD rings: keep the effect without crossing the laptop.
  const ringMatA = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.32 });
  const ringMatB = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 });
  const sideArcGeoA = new THREE.TorusGeometry(2.55, 0.024, 16, 120, Math.PI * 1.08);
  const sideArcGeoB = new THREE.TorusGeometry(2.1, 0.02, 16, 100, Math.PI * 1.04);

  const leftRingA = new THREE.Mesh(sideArcGeoA, ringMatA);
  leftRingA.position.set(-5.2, -0.18, -1.95);
  leftRingA.rotation.set(Math.PI / 2.0, 0.55, 0.08);
  const leftRingB = new THREE.Mesh(sideArcGeoB, ringMatB);
  leftRingB.position.set(-5.25, -0.22, -1.75);
  leftRingB.rotation.set(Math.PI / 2.0, 0.52, -0.05);

  const rightRingA = new THREE.Mesh(sideArcGeoA, ringMatA);
  rightRingA.position.set(5.2, -0.18, -1.95);
  rightRingA.rotation.set(Math.PI / 2.0, -0.55, -0.08);
  const rightRingB = new THREE.Mesh(sideArcGeoB, ringMatB);
  rightRingB.position.set(5.25, -0.22, -1.75);
  rightRingB.rotation.set(Math.PI / 2.0, -0.52, 0.05);

  heroForeground.add(leftRingA, leftRingB, rightRingA, rightRingB);

  // Removed glass-like translucent panes in hero to keep a cleaner look.

  // Light hub markers only (no “tower” racks) — visual weight is on code prompt panels.
  const zoneData = [
    { section: "#services", pos: new THREE.Vector3(9, 0.9, -12) },
    { section: "#process", pos: new THREE.Vector3(10, -0.8, -28) },
    { section: "#about", pos: new THREE.Vector3(-11, -0.4, -20) },
    { section: "#contact", pos: new THREE.Vector3(0, -0.6, -44) },
  ];
  const techZones = zoneData.map((zone, idx) => {
    const group = new THREE.Group();
    group.position.copy(zone.pos);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x222222,
        emissiveIntensity: 0.55,
        roughness: 0.36,
        metalness: 0.2,
      })
    );
    core.position.y = 0.15;
    group.add(core);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.02, 14, 80),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.12,
      })
    );
    ring.rotation.x = Math.PI / 2;
    group.add(ring);
    scene.add(group);
    return { ...zone, group, core, ring };
  });

  const ambient = new THREE.AmbientLight(0xffffff, 0.4);
  const key = new THREE.PointLight(0xffffff, 1.7, 110);
  key.position.set(1.8, 4.2, 7.5);
  const fill = new THREE.PointLight(0xffffff, 1.0, 120);
  fill.position.set(-5.5, 1.8, 6);
  const rim = new THREE.PointLight(0x222222, 1.0, 100);
  rim.position.set(0, 2.5, -7);
  const topGlow = new THREE.PointLight(0xffffff, 1.1, 70);
  topGlow.position.set(0, 5.5, 3.8);
  scene.add(ambient, key, fill, rim, topGlow);

  /** IDE-style floating prompt boxes (HTML / CSS / Next.js / TS). */
  const createPromptPanel = (x, y, z, title, lines, gw = 4.6, gh = 2.55) => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 600;
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    const headerH = 48;
    ctx.fillStyle = "#161b22";
    ctx.fillRect(0, 0, c.width, headerH);
    ctx.fillStyle = "#f85149";
    ctx.beginPath();
    ctx.arc(22, headerH / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d29922";
    ctx.beginPath();
    ctx.arc(42, headerH / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(62, headerH / 2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e6edf3";
    ctx.font = "600 22px ui-monospace, Menlo, Monaco, monospace";
    ctx.fillText(title, 88, 32);
    ctx.fillStyle = "#0d1117";
    ctx.fillRect(0, headerH, c.width, c.height - headerH);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, c.width - 2, c.height - 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = "22px Menlo, Monaco, ui-monospace, monospace";
    const lineHeight = 32;
    lines.forEach((line, idx) => {
      ctx.fillText(line, 28, headerH + 36 + idx * lineHeight);
    });
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(gw, gh),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: true,
      })
    );
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };

  const codePanels = [
    createPromptPanel(-7, 2.2, -11, "HTML · index.html", [
      "<!DOCTYPE html>",
      "<html lang='it'>",
      "  <body>",
      "    <main id='app'></main>",
      "  </body>",
      "</html>",
    ]),
    createPromptPanel(6.5, 1.6, -14, "CSS · globals.css", [
      ":root { --bg: #fdfbf7; }",
      ".hero { display: grid; gap: 1rem; }",
      "@media (max-width: 760px) {",
      "  .hero { padding: 1rem; }",
      "}",
    ]),
    createPromptPanel(-8.5, 0.4, -22, "Next.js · app/page.tsx", [
      "import Hero from '@/components/Hero'",
      "export default function Page() {",
      "  return <Hero />",
      "}",
    ]),
    createPromptPanel(7.2, 2.4, -26, "TypeScript · api/route.ts", [
      "export async function GET() {",
      "  return Response.json({ ok: true })",
      "}",
    ]),
    createPromptPanel(-6, -0.2, -30, "React · component.tsx", [
      "'use client'",
      "import { useState } from 'react'",
      "export function Card() {",
      "  const [open, setOpen] = useState(false)",
      "  return <button onClick={() => setOpen(!open)}>",
    ]),
    createPromptPanel(5.5, 1.1, -35, "package.json", [
      '{ "scripts": {',
      '  "dev": "next dev",',
      '  "build": "next build"',
      "}}",
    ]),
    createPromptPanel(-9, 2.8, -38, "Terminal", [
      "$ npm run build",
      "$ next start",
      "✓ Ready on http://localhost:3000",
    ]),
    createPromptPanel(8, -0.4, -18, "CSS · layout.module.css", [
      ".grid { display: grid; }",
      ".span2 { grid-column: span 2; }",
    ]),
    createPromptPanel(-4.5, 2.0, -46, "Next · middleware.ts", [
      "import { NextResponse } from 'next/server'",
      "export function middleware(req) {",
      "  return NextResponse.next()",
      "}",
    ]),
    createPromptPanel(4, 1.3, -8, "HTML · semantic", [
      "<section aria-label='servizi'>",
      "  <h2>Soluzioni digitali</h2>",
      "</section>",
    ]),
  ].filter(Boolean);

  const pointer = { x: 0, y: 0 };
  window.addEventListener("mousemove", (e) => {
    pointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
    pointer.y = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  const resize = () => {
    const { innerWidth, innerHeight } = window;
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener("resize", resize);

  const introTl = gsapLib.timeline({ defaults: { ease: "power3.out" } });
  let introDone = false;
  const OPEN_LID_X = -0.6;
  const CLOSED_LID_X = -2.95;
  const OPEN_SCALE = isMobile ? 1.04 : 1.95;
  const CLOSED_SCALE = isMobile ? 0.88 : 1.5;
  const lerp = (a, b, tValue) => a + (b - a) * tValue;

  // Force initial closed state before first render.
  screenPivot.rotation.x = CLOSED_LID_X;
  laptop.scale.set(CLOSED_SCALE, CLOSED_SCALE, CLOSED_SCALE);
  introTl.fromTo(sceneState, { camZ: 24, camY: 1.2 }, { camZ: isMobile ? 7.6 : 6.85, camY: HERO_CAMERA.camY, duration: 2.2 });
  introTl
    .fromTo(screenPivot.rotation, { x: CLOSED_LID_X }, { x: OPEN_LID_X, duration: 1.4 }, "-=1.5")
    .fromTo(
      laptop.scale,
      { x: isMobile ? 0.9 : 1.2, y: isMobile ? 0.9 : 1.2, z: isMobile ? 0.9 : 1.2 },
      { x: OPEN_SCALE, y: OPEN_SCALE, z: OPEN_SCALE, duration: 1.25 },
      "-=1.4"
    )
    .add(() => {
      introDone = true;
    });

  const startTyping = () => {
    let index = 0;
    terminalState.done = false;
    const timer = setInterval(() => {
      terminalState.typed += terminalState.full.charAt(index);
      drawTerminal();
      index += 1;
      if (index >= terminalState.full.length) {
        clearInterval(timer);
        terminalState.done = true;
        drawTerminal();
      }
    }, 24);
  };
  gsapLib.delayedCall(2.2, startTyping);
  setInterval(() => {
    terminalState.showCursor = !terminalState.showCursor;
    drawTerminal();
  }, 460);

  if (gsapLib && scrollTriggerLib) {
    // Journey through IT hubs by sections.
    techZones.forEach((p) => {
      // In services section we pin card storytelling, so keep screen/camera effect stable.
      if (p.section === "#services") return;
      gsapLib.to(sceneState, {
        camX: p.pos.x * 0.72,
        camY: p.pos.y * 0.45,
        camZ: p.pos.z + 11.2,
        lookX: p.pos.x,
        lookY: p.pos.y,
        lookZ: p.pos.z,
        ease: "none",
        scrollTrigger: {
          trigger: p.section,
          start: "top center",
          end: "bottom center",
          scrub: true,
        },
      });
    });
  }

  const clock = new THREE.Clock();
  let servicesViewLock = null;
  let perfFrame = 0;
  const servicesSectionEl = document.querySelector("#services");
  const animate = () => {
    perfFrame += 1;
    const t = clock.getElapsedTime();
    // Laptop effects only in hero; hide earlier before services starts.
    let inHero = window.scrollY <= window.innerHeight * (isMobile ? 0.92 : 0.55);
    if (heroSection) {
      const heroRect = heroSection.getBoundingClientRect();
      inHero = heroRect.bottom > window.innerHeight * (isMobile ? 0.18 : 0.58);
    }

    const freezeServicesBg = document.body.classList.contains("services-freeze-bg");
    const tunnelMode = document.body.classList.contains("services-tunnel-mode");
    let servicesInView = false;
    if (servicesSectionEl) {
      const sr = servicesSectionEl.getBoundingClientRect();
      servicesInView = sr.top < window.innerHeight && sr.bottom > 0;
    }

    if (freezeServicesBg) {
      if (!servicesViewLock) {
        servicesViewLock = {
          camX: sceneState.camX,
          camY: sceneState.camY,
          camZ: sceneState.camZ,
          lookX: sceneState.lookX,
          lookY: sceneState.lookY,
          lookZ: sceneState.lookZ,
          cameraX: camera.position.x,
          cameraY: camera.position.y,
          cameraZ: camera.position.z,
        };
      }
      sceneState.camX = servicesViewLock.camX;
      sceneState.camY = servicesViewLock.camY;
      sceneState.camZ = servicesViewLock.camZ;
      sceneState.lookX = servicesViewLock.lookX;
      sceneState.lookY = servicesViewLock.lookY;
      sceneState.lookZ = servicesViewLock.lookZ;
    } else {
      servicesViewLock = null;
      if (tunnelSceneOverride) {
        sceneState.camX = tunnelSceneOverride.camX;
        sceneState.camY = tunnelSceneOverride.camY;
        sceneState.camZ = tunnelSceneOverride.camZ;
        sceneState.lookX = tunnelSceneOverride.lookX;
        sceneState.lookY = tunnelSceneOverride.lookY;
        sceneState.lookZ = tunnelSceneOverride.lookZ;
      }
    }

    canvas.style.visibility = "visible";

    heroStage.visible = inHero;

    // Hide global 3D world while inside hero to avoid unwanted overlays.
    nodeCloud.visible = !inHero;
    links.visible = !inHero;
    floor.visible = false;
    floorGrid.visible = false;
    packets.forEach((packet) => {
      packet.mesh.visible = !inHero && !tunnelMode;
    });
    techZones.forEach((zone) => {
      zone.group.visible = !inHero;
    });
    codePanels.forEach((panel) => {
      panel.visible = !inHero && !tunnelMode;
    });
    if (postHeroFlow) {
      postHeroFlow.style.opacity = inHero ? "0" : "0.72";
    }

    if (inHero) {
      if (isMobile) {
        if (heroPhone) {
          heroPhone.rotation.y = Math.sin(t * 0.35) * 0.045;
          heroPhone.rotation.x = -0.03;
          heroPhone.position.y = -0.05 + Math.sin(t * 0.6) * 0.018;
        }
      } else {
        // Keep laptop stable and drive lid by hero scroll progress.
        let closeProgress = 0;
        if (heroSection) {
          const heroRect = heroSection.getBoundingClientRect();
          const closeStart = heroSection.offsetHeight * 0.08;
          const closeRange = heroSection.offsetHeight * 0.58;
          closeProgress = Math.min(Math.max((-heroRect.top - closeStart) / closeRange, 0), 1);
        }
        if (introDone) {
          const lidX = lerp(OPEN_LID_X, CLOSED_LID_X, closeProgress);
          const s = lerp(OPEN_SCALE, CLOSED_SCALE, closeProgress);
          screenPivot.rotation.x = lidX;
          laptop.scale.set(s, s, s);
        }
        laptop.rotation.y = 0;
        laptop.rotation.x = -0.03;
        laptop.position.y = lerp(0.02, -0.08, closeProgress);
      }
      leftRingA.rotation.z = t * 0.08;
      rightRingA.rotation.z = -t * 0.08;
      leftRingB.rotation.z = -t * 0.06;
      rightRingB.rotation.z = t * 0.06;
    } else {
      // Ensure closed state when user leaves hero section.
      if (isMobile) {
        screenPivot.rotation.x = -0.95;
      } else {
        screenPivot.rotation.x = CLOSED_LID_X;
        laptop.scale.set(CLOSED_SCALE, CLOSED_SCALE, CLOSED_SCALE);
      }
      const staticCarousel = freezeServicesBg && !tunnelMode;
      if (!staticCarousel) {
        if (tunnelMode) {
          // Tunnel continuo ma leggero (meno carico durante lo scroll Servizi).
          const tk = 0.32;
          nodeCloud.rotation.y = t * 0.01 * tk;
          links.rotation.y = t * 0.006 * tk;
          techZones.forEach((p, i) => {
            p.group.rotation.y = t * 0.12 * tk + i * 0.4;
            p.core.rotation.x = t * 0.35 * tk;
            p.core.rotation.y = t * 0.28 * tk;
            p.ring.rotation.z = t * 0.1 * tk;
          });
        } else {
          nodeCloud.rotation.y = t * 0.01;
          links.rotation.y = t * 0.006;

          techZones.forEach((p, i) => {
            p.group.rotation.y = t * 0.25 + i * 0.4;
            p.core.rotation.x = t * 0.8;
            p.core.rotation.y = t * 0.6;
            p.ring.rotation.z = t * 0.2;
          });

          packets.forEach((packet) => {
            packet.progress += packet.speed;
            if (packet.progress >= 1) {
              packet.progress = 0;
              packet.from = networkPoints[Math.floor(Math.random() * networkPoints.length)];
              packet.to = networkPoints[Math.floor(Math.random() * networkPoints.length)];
            }
            packet.mesh.position.lerpVectors(packet.from, packet.to, packet.progress);
          });

          const lightCodePanels = servicesInView;
          codePanels.forEach((panel, i) => {
            if (lightCodePanels && perfFrame % 2 !== 0) return;
            panel.lookAt(camera.position.x, camera.position.y, camera.position.z);
            panel.position.y += Math.sin(t * 0.9 + i) * 0.0018;
          });
        }
      }
    }

    if (scene.fog && scene.fog.near !== undefined) {
      if (tunnelMode) {
        scene.fog.near = 7;
        scene.fog.far = 40;
      } else {
        scene.fog.near = defaultFog.near;
        scene.fog.far = defaultFog.far;
      }
    }

    // Keep desktop and keyboard lighting hidden while lid is mostly closed.
    const lidIsOpenEnough = isMobile ? true : screenPivot.rotation.x > -1.2;
    displayPlane.visible = lidIsOpenEnough;
    screenGlow.visible = lidIsOpenEnough;
    keyboardSurface.visible = lidIsOpenEnough;

    const useHeroLock = inHero && introDone;
    const targetCam = useHeroLock
      ? HERO_CAMERA
      : freezeServicesBg && servicesViewLock
        ? {
            camX: servicesViewLock.camX,
            camY: servicesViewLock.camY,
            camZ: servicesViewLock.camZ,
            lookX: servicesViewLock.lookX,
            lookY: servicesViewLock.lookY,
            lookZ: servicesViewLock.lookZ,
          }
        : sceneState;
    const pointerX = useHeroLock || freezeServicesBg || tunnelMode ? 0 : pointer.x * 0.4;
    const pointerY = useHeroLock || freezeServicesBg || tunnelMode ? 0 : pointer.y * 0.3;

    if (freezeServicesBg && servicesViewLock) {
      camera.position.set(servicesViewLock.cameraX, servicesViewLock.cameraY, servicesViewLock.cameraZ);
    } else {
      camera.position.x += (targetCam.camX + pointerX - camera.position.x) * 0.06;
      camera.position.y += (targetCam.camY - pointerY - camera.position.y) * 0.06;
      camera.position.z += (targetCam.camZ - camera.position.z) * 0.07;
    }
    camera.lookAt(targetCam.lookX, targetCam.lookY, targetCam.lookZ);

    const capPR = Math.min(window.devicePixelRatio, isMobile ? 1.3 : 1.7);
    const lightServices =
      freezeServicesBg || tunnelMode || (servicesInView && !inHero);
    const targetPR = lightServices ? Math.min(capPR, isMobile ? 1.08 : 1.15) : capPR;
    if (renderer.getPixelRatio() !== targetPR) {
      renderer.setPixelRatio(targetPR);
    }

    renderer.render(scene, camera);
    requestAnimationFrame(animate);
  };
  animate();
}

/**
 * GSAP + ScrollTrigger animations for all sections.
 */
function initScrollAnimations() {
  if (!gsapLib || !scrollTriggerLib) return;

  // Section-level transitions on scroll down/up.
  const sections = gsapLib
    .utils
    .toArray("main > section")
    .filter((section) => section.id !== "hero");

  sections.forEach((section) => {
    gsapLib.fromTo(
      section,
      {
        opacity: 0,
      },
      {
        opacity: 1,
        duration: 0.45,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top 80%",
          end: "bottom 20%",
          toggleActions: "play reverse play reverse",
        },
      }
    );
  });

  // Global reveal pattern.
  gsapLib.utils.toArray(".section-head, .timeline-step, .portfolio-card, .contact-card").forEach((el) => {
    gsapLib.fromTo(
      el,
      { y: 32, opacity: 0, filter: "blur(8px)" },
      {
        y: 0,
        opacity: 1,
        filter: "blur(0px)",
        duration: 0.9,
        ease: "power2.out",
        scrollTrigger: {
          trigger: el,
          start: "top 85%",
          toggleActions: "play none none reverse",
        },
      }
    );
  });

  // Text mask reveal.
  gsapLib.to(".mask-reveal", {
    clipPath: "inset(0% 0 0 0)",
    duration: 1,
    ease: "power3.out",
    scrollTrigger: {
      trigger: "#about",
      start: "top 72%",
      toggleActions: "play reverse play reverse",
    },
  });

  const aboutVisual = document.querySelector(".about-visual");
  if (aboutVisual) {
    // About visual parallax.
    gsapLib.to(aboutVisual, {
      y: isMobile ? -20 : -46,
      ease: "none",
      scrollTrigger: {
        trigger: "#about",
        scrub: true,
        start: "top bottom",
        end: "bottom top",
      },
    });
  }

  window.addEventListener("load", () => scrollTriggerLib.refresh());
}

function initAutomationsEffects() {
  const section = document.querySelector("#automations-partner");
  if (!section) return;

  const features = Array.from(section.querySelectorAll(".automations-feature"));
  const steps = Array.from(section.querySelectorAll(".automations-step"));
  const shots = Array.from(section.querySelectorAll(".automations-shot"));
  const brandChip = section.querySelector(".automations-brand__chip");

  if (gsapLib && scrollTriggerLib) {
    const revealTargets = [...features, ...steps, ...shots];
    if (brandChip) revealTargets.push(brandChip);
    gsapLib.fromTo(
      revealTargets,
      { y: 20, opacity: 0, filter: "blur(6px)" },
      {
        y: 0,
        opacity: 1,
        filter: "blur(0px)",
        duration: 0.7,
        stagger: 0.07,
        ease: "power2.out",
        scrollTrigger: {
          trigger: section,
          start: "top 78%",
          once: true,
        },
      }
    );
  }

  if (isMobile) return;

  const addTilt = (items, xVar, yVar, maxTilt) => {
    items.forEach((item) => {
      item.addEventListener("mousemove", (event) => {
        const rect = item.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        const tiltY = ((x - centerX) / centerX) * maxTilt;
        const tiltX = -((y - centerY) / centerY) * (maxTilt - 0.5);
        item.style.setProperty(xVar, `${tiltX.toFixed(2)}deg`);
        item.style.setProperty(yVar, `${tiltY.toFixed(2)}deg`);
      });
      item.addEventListener("mouseleave", () => {
        item.style.removeProperty(xVar);
        item.style.removeProperty(yVar);
      });
    });
  };

  addTilt(features, "--ax", "--ay", 4);
  addTilt(steps, "--sx", "--sy", 3);
}

function initProcessDynamic() {
  if (!gsapLib || !scrollTriggerLib) return;
  if (document.querySelector("#process.workflow-web")) return;
  const tiles = gsapLib.utils.toArray(".process-tile");
  if (!tiles.length) return;
  const processSection = document.querySelector("#process");
  const previewWrap = document.querySelector(".workflow-preview");
  const previewImg = document.querySelector("#process-hero-image");
  if (!processSection) return;

  // Progressive open, no pin: avoids conflicts with 3D camera flow.
  gsapLib.set(tiles, {
    autoAlpha: 0.72,
    scaleY: 0.8,
    y: 10,
    transformOrigin: "top center",
    filter: "blur(2px)",
  });

  const tileMeta = tiles.map((tile) => {
    const image = tile.querySelector("img");
    const contentNodes = Array.from(tile.children).filter((node) => node.tagName !== "IMG");
    if (image) gsapLib.set(image, { autoAlpha: 0, y: 16, scale: 1.08 });
    gsapLib.set(contentNodes, { autoAlpha: 0, y: 10 });
    return { tile, image, contentNodes };
  });

  let activeWorkflowIndex = 0;
  let previewSwitchTimer = null;
  const applyWorkflowPreview = (nextIndex) => {
    if (!previewImg || !previewWrap) return;
    const clamped = Math.max(0, Math.min(tileMeta.length - 1, nextIndex));
    const nextSrc = tileMeta[clamped]?.tile?.dataset?.workflowImage;
    if (!nextSrc || previewImg.src === nextSrc) return;
    if (previewSwitchTimer) window.clearTimeout(previewSwitchTimer);
    previewWrap.classList.add("is-switching");
    previewSwitchTimer = window.setTimeout(() => {
      previewImg.src = nextSrc;
      previewWrap.classList.remove("is-switching");
    }, 160);
  };
  applyWorkflowPreview(0);

  const clamp01 = (value) => Math.min(1, Math.max(0, value));
  const tilesCount = tileMeta.length;
  scrollTriggerLib.create({
    trigger: processSection,
    start: "top 74%",
    end: "bottom 18%",
    scrub: true,
    onUpdate: (self) => {
      // Complete card opening before section end to avoid clipping with next section.
      const p = clamp01(self.progress / 0.82);
      tileMeta.forEach((meta, index) => {
        const openStart = index * 0.2;
        const local = clamp01((p - openStart) / 0.24);
        const easeOpen = gsapLib.parseEase("power3.out")(local);
        if (easeOpen >= 0.58) activeWorkflowIndex = index;
        meta.tile.classList.toggle("is-active", easeOpen > 0.52);
        gsapLib.set(meta.tile, {
          autoAlpha: 0.72 + easeOpen * 0.28,
          scaleY: 0.8 + easeOpen * 0.2,
          y: 10 - easeOpen * 10,
          filter: `blur(${(1 - easeOpen) * 2}px)`,
        });
        gsapLib.set(meta.contentNodes, {
          autoAlpha: 0.65 + easeOpen * 0.35,
          y: 4 - easeOpen * 4,
        });
        if (meta.image) {
          gsapLib.set(meta.image, {
            autoAlpha: 0.7 + easeOpen * 0.3,
            y: 8 - easeOpen * 8,
            scale: 1.03 - easeOpen * 0.03,
          });
        }
      });
      applyWorkflowPreview(activeWorkflowIndex);
    },
  });

  tiles.forEach((tile, index) => {
    tile.addEventListener("mouseenter", () => applyWorkflowPreview(index));
    tile.addEventListener("focusin", () => applyWorkflowPreview(index));
  });
}

function initWorkflowMorph() {
  const section = document.querySelector("#process.workflow-morph");
  if (!section) return;

  const wordEl = section.querySelector(".workflow-morph__word");
  const subEl = section.querySelector("#workflow-morph-sub");
  const previewWrap = section.querySelector(".workflow-morph__preview");
  const previewImg = section.querySelector("#workflow-morph-preview-img");
  const steps = Array.from(section.querySelectorAll(".workflow-step"));
  const cards = Array.from(section.querySelectorAll(".workflow-photo-card"));
  if (!wordEl || !subEl || !steps.length || !cards.length) return;

  const words = ["Ascolto le tue esigenze", "Progetto il sito insieme a te", "Sviluppo", "Messa online e supporto"];
  const subs = [
    "Ti faccio domande semplici per capire obiettivi, pubblico e risultati che vuoi ottenere.",
    "Ti mostro una proposta chiara delle pagine e la miglioriamo con il tuo feedback.",
    "Realizzo il progetto passo dopo passo e ti aggiorno sempre su cosa sto facendo.",
    "Pubblico il sito, controllo che sia veloce e resto disponibile per miglioramenti futuri.",
  ];
  const previewImages = [
    "https://images.unsplash.com/photo-1467232004584-a241de8bcf5d?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1558655146-9f40138edfeb?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=1200&q=80",
    "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=1200&q=80",
  ];
  if (!words.length) return;

  let currentIndex = 0;
  let paused = false;
  let animating = false;
  let autoTimer = null;

  const setActiveUI = (index) => {
    const clamped = ((index % words.length) + words.length) % words.length;
    steps.forEach((step, i) => step.classList.toggle("active", i === clamped));
    cards.forEach((card, i) => {
      card.classList.toggle("active", i === clamped);
      const img = card.querySelector(".workflow-photo-card__img");
      if (img && i === clamped) img.classList.remove("was-active");
    });
    subEl.style.opacity = "0";
    window.setTimeout(() => {
      subEl.textContent = subs[clamped];
      subEl.style.opacity = "1";
    }, 100);
    currentIndex = clamped;
  };

  const setPreview = (index, dir = 1) => {
    if (!previewWrap || !previewImg) return;
    const nextSrc = previewImages[index];
    if (!nextSrc) return;
    previewWrap.classList.add("is-switching");
    previewImg.style.transform = `translateX(${dir > 0 ? 28 : -28}px) scale(1.03)`;
    window.setTimeout(() => {
      previewImg.style.backgroundImage = `url('${nextSrc}')`;
      previewImg.style.transform = "translateX(0) scale(1)";
      previewWrap.classList.remove("is-switching");
    }, 170);
  };

  const toAnimatedWordTokens = (text, dir = 1) =>
    text
      .trim()
      .split(/\s+/)
      .map(
        (word) =>
          `<span class="wf-word-token" style="opacity:0;transform:translateY(${8 * dir}px)">${word}</span>`
      )
      .join(" ");

  const toWordTokens = (text) =>
    text
      .trim()
      .split(/\s+/)
      .map((word) => `<span class="wf-word-token">${word}</span>`)
      .join(" ");

  const morphTo = (nextIndex) => {
    if (nextIndex === currentIndex || animating) return;
    if (animating) return;
    animating = true;
    const dir = nextIndex > currentIndex ? 1 : -1;
    const currentChars = Array.from(wordEl.querySelectorAll("span"));
    currentChars.forEach((charEl, i) => {
      window.setTimeout(() => {
        charEl.style.opacity = "0";
        charEl.style.transform = `translateY(${-8 * dir}px)`;
      }, i * 25);
    });

    const prevCard = cards[currentIndex];
    const prevImg = prevCard?.querySelector(".workflow-photo-card__img");
    if (prevImg) {
      prevImg.classList.add("was-active");
      window.setTimeout(() => prevImg.classList.remove("was-active"), 500);
    }

    window.setTimeout(() => {
      const nextWord = words[nextIndex];
      wordEl.innerHTML = toAnimatedWordTokens(nextWord, dir);
      Array.from(wordEl.querySelectorAll("span")).forEach((charEl, i) => {
        window.setTimeout(() => {
          charEl.style.opacity = "1";
          charEl.style.transform = "translateY(0)";
        }, i * 34);
      });
      setActiveUI(nextIndex);
      setPreview(nextIndex, dir);
      window.setTimeout(() => {
        cards.forEach((card) => {
          const img = card.querySelector(".workflow-photo-card__img");
          if (!img) return;
          if (card.classList.contains("active")) img.classList.remove("was-active");
        });
        animating = false;
      }, 320);
    }, currentChars.length * 25 + 50);
  };

  const seedWord = (value) => {
    wordEl.innerHTML = toWordTokens(value);
  };

  const startAuto = () => {
    if (autoTimer) window.clearInterval(autoTimer);
    autoTimer = window.setInterval(() => {
      if (paused || animating) return;
      morphTo((currentIndex + 1) % words.length);
    }, 2800);
  };

  setActiveUI(0);
  seedWord(words[0]);
  setPreview(0, 1);
  startAuto();

  section.addEventListener("mouseenter", () => {
    paused = true;
  });
  section.addEventListener("mouseleave", () => {
    paused = false;
  });
  section.addEventListener("focusin", () => {
    paused = true;
  });
  section.addEventListener("focusout", () => {
    const focusedInside = section.contains(document.activeElement);
    if (!focusedInside) paused = false;
  });

  [...steps, ...cards].forEach((el) => {
    const idx = Number(el.dataset.step || "0");
    el.addEventListener("mouseenter", () => {
      paused = true;
      morphTo(idx);
    });
    el.addEventListener("focusin", () => {
      paused = true;
      morphTo(idx);
    });
    el.addEventListener("click", () => {
      paused = true;
      morphTo(idx);
    });
  });
}

function initAboutSatisfaction() {
  const bar = document.querySelector("#about-satisfaction-track");
  const fill = document.querySelector("#about-satisfaction-fill");
  const value = document.querySelector("#about-satisfaction-value");
  if (!bar || !fill || !value) return;

  const setProgress = (percent) => {
    const clamped = Math.max(0, Math.min(100, percent));
    fill.style.width = `${clamped}%`;
    bar.style.setProperty("--satisfaction-progress", String(clamped));
    value.textContent = `${Math.round(clamped)}%`;
  };

  setProgress(0);

  if (gsapLib && scrollTriggerLib) {
    const meterState = { progress: 0 };
    let tween = null;
    let loopTween = null;
    const stopTweens = () => {
      meterState.progress = 0;
      if (tween) tween.kill();
      if (loopTween) loopTween.kill();
      tween = null;
      loopTween = null;
    };

    const playToFullThenLoop = () => {
      stopTweens();
      setProgress(0);
      tween = gsapLib.to(meterState, {
        progress: 100,
        duration: 1.8,
        ease: "power2.out",
        onUpdate: () => setProgress(meterState.progress),
        onComplete: () => {
          loopTween = gsapLib.fromTo(
            meterState,
            { progress: 88 },
            {
              progress: 100,
              duration: 1.05,
              ease: "sine.inOut",
              repeat: -1,
              yoyo: true,
              onUpdate: () => setProgress(meterState.progress),
            }
          );
        },
      });
    };

    scrollTriggerLib.create({
      trigger: "#about",
      start: "top 78%",
      end: "bottom 20%",
      onEnter: playToFullThenLoop,
      onEnterBack: playToFullThenLoop,
      onLeave: () => {
        if (tween) tween.pause();
        if (loopTween) loopTween.pause();
      },
      onLeaveBack: () => {
        stopTweens();
        setProgress(0);
      },
    });
    return;
  }

  setProgress(100);
}

function initAboutTypewriter() {
  const aboutTitleTyping = document.querySelector("#about-title-typewriter");
  const aboutTyping = document.querySelector("#about-typewriter");
  const aboutBook = document.querySelector(".about-text");
  if (aboutBook) aboutBook.classList.remove("is-open");
  if (!aboutTitleTyping && !aboutTyping) {
    if (aboutBook && gsapLib && scrollTriggerLib) {
      scrollTriggerLib.create({
        trigger: "#about",
        start: "top 78%",
        onEnter: () => {
          aboutBook.classList.remove("is-open");
          window.setTimeout(() => aboutBook.classList.add("is-open"), 60);
        },
        onEnterBack: () => {
          aboutBook.classList.remove("is-open");
          window.setTimeout(() => aboutBook.classList.add("is-open"), 60);
        },
        onLeaveBack: () => {
          aboutBook.classList.remove("is-open");
        },
      });
    }
    return;
  }
  const titleText = aboutTitleTyping?.dataset.fullText || "";
  const bodyText = aboutTyping?.dataset.fullText || "";
  if (!titleText && !bodyText) return;

  let started = false;
  let timer = null;
  let titleTimer = null;
  const runTyping = () => {
    if (started) return;
    started = true;
    let titleIndex = 0;
    let bodyIndex = 0;
    if (aboutTitleTyping) aboutTitleTyping.textContent = "";
    if (aboutTyping) aboutTyping.textContent = "";

    const startBody = () => {
      if (!aboutTyping || !bodyText) return;
      timer = setInterval(() => {
        bodyIndex += 1;
        aboutTyping.textContent = bodyText.slice(0, bodyIndex);
        if (bodyIndex >= bodyText.length) {
          clearInterval(timer);
          timer = null;
          aboutTyping.classList.add("is-done");
        }
      }, 20);
    };

    if (aboutTitleTyping && titleText) {
      titleTimer = setInterval(() => {
        titleIndex += 1;
        aboutTitleTyping.textContent = titleText.slice(0, titleIndex);
        if (titleIndex >= titleText.length) {
          clearInterval(titleTimer);
          titleTimer = null;
          aboutTitleTyping.classList.add("is-done");
          startBody();
        }
      }, 26);
    } else {
      startBody();
    }
  };

  const resetTyping = () => {
    started = false;
    if (titleTimer) clearInterval(titleTimer);
    if (timer) clearInterval(timer);
    titleTimer = null;
    timer = null;
    if (aboutTitleTyping) {
      aboutTitleTyping.textContent = "";
      aboutTitleTyping.classList.remove("is-done");
    }
    if (aboutTyping) {
      aboutTyping.textContent = "";
      aboutTyping.classList.remove("is-done");
    }
    if (aboutBook) aboutBook.classList.remove("is-open");
  };

  if (gsapLib && scrollTriggerLib) {
    scrollTriggerLib.create({
      trigger: "#about",
      start: "top 78%",
      onEnter: () => {
        resetTyping();
        if (aboutBook) window.setTimeout(() => aboutBook.classList.add("is-open"), 60);
        runTyping();
      },
      onEnterBack: () => {
        resetTyping();
        if (aboutBook) window.setTimeout(() => aboutBook.classList.add("is-open"), 60);
        runTyping();
      },
      onLeaveBack: () => {
        if (aboutBook) aboutBook.classList.remove("is-open");
      },
    });
  } else {
    runTyping();
  }
}

function initAboutBookFlip() {
  const layout = document.querySelector("#about-book-layout");
  const btn = document.querySelector("#about-book-flip-btn");
  if (!layout || !btn) return;

  btn.addEventListener("click", () => {
    layout.classList.toggle("is-flipped");
  });
}

function initServicesCarousel() {
  const trackInner = document.querySelector("#services-track-inner");
  if (!trackInner) return;

  const cards = Array.from(trackInner.querySelectorAll(".service-card"));
  if (!cards.length) return;

  document.body.classList.remove("services-freeze-bg");
  document.body.classList.remove("services-tunnel-mode");
  document.body.classList.remove("services-show-all-cards");
  tunnelSceneOverride = null;

  cards.forEach((card) => {
    card.classList.remove("is-past");
    card.classList.remove("is-active");
    card.style.removeProperty("transform");
    card.style.removeProperty("opacity");
    card.style.removeProperty("filter");
    card.style.removeProperty("pointer-events");
  });

  const setActiveCard = (activeCard) => {
    cards.forEach((card) => {
      card.classList.toggle("is-active", card === activeCard);
    });
  };
  let activeIndex = 0;
  let autoRotateTimer = null;
  let isUserInteracting = false;

  const resetTilt = (card) => {
    card.style.removeProperty("--rx");
    card.style.removeProperty("--ry");
    card.style.removeProperty("--mx");
    card.style.removeProperty("--my");
  };

  cards.forEach((card, index) => {
    card.classList.add("is-reveal");
    card.addEventListener("mouseenter", () => {
      isUserInteracting = true;
      activeIndex = index;
      setActiveCard(card);
    });
    card.addEventListener("focusin", () => {
      isUserInteracting = true;
      activeIndex = index;
      setActiveCard(card);
    });
    card.addEventListener("mousemove", (event) => {
      if (isMobile) return;
      const rect = card.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateY = ((x - centerX) / centerX) * 5.5;
      const rotateX = -((y - centerY) / centerY) * 4.8;
      card.style.setProperty("--rx", `${rotateX.toFixed(2)}deg`);
      card.style.setProperty("--ry", `${rotateY.toFixed(2)}deg`);
      card.style.setProperty("--mx", `${((x / rect.width) * 100).toFixed(2)}%`);
      card.style.setProperty("--my", `${((y / rect.height) * 100).toFixed(2)}%`);
    });
    card.addEventListener("mouseleave", () => {
      resetTilt(card);
      isUserInteracting = false;
    });
    card.addEventListener("focusout", () => {
      const focusedInside = card.contains(document.activeElement);
      if (!focusedInside) isUserInteracting = false;
    });
    if (index === 0) {
      activeIndex = 0;
      setActiveCard(card);
    }
  });

  const rotateActiveCard = () => {
    if (isUserInteracting || document.hidden) return;
    activeIndex = (activeIndex + 1) % cards.length;
    setActiveCard(cards[activeIndex]);
  };

  const startAutoRotate = () => {
    if (autoRotateTimer) window.clearInterval(autoRotateTimer);
    autoRotateTimer = window.setInterval(rotateActiveCard, 2200);
  };

  trackInner.addEventListener("mouseenter", () => {
    isUserInteracting = true;
    trackInner.classList.add("is-paused");
  });

  trackInner.addEventListener("mouseleave", () => {
    isUserInteracting = false;
    trackInner.classList.remove("is-paused");
  });

  if (gsapLib && scrollTriggerLib) {
    gsapLib.to(cards, {
      y: 0,
      opacity: 1,
      scale: 1,
      filter: "blur(0px)",
      duration: 0.75,
      ease: "power2.out",
      stagger: 0.12,
      scrollTrigger: {
        trigger: "#services",
        start: "top 78%",
        once: true,
      },
      onStart: () => {
        cards.forEach((card) => card.classList.remove("is-reveal"));
        startAutoRotate();
      },
    });
  } else {
    cards.forEach((card) => card.classList.remove("is-reveal"));
    startAutoRotate();
  }
}

/**
 * Count-up effect for about stats.
 */
function initCounters() {
  if (!gsapLib || !scrollTriggerLib) return;
  const counters = document.querySelectorAll(".stat-number");

  counters.forEach((counter) => {
    const target = Number(counter.dataset.target || "0");
    const values = { count: 0 };
    gsapLib.to(values, {
      count: target,
      duration: 1.2,
      ease: "power2.out",
      onUpdate: () => {
        counter.textContent = Math.round(values.count).toString();
      },
      scrollTrigger: {
        trigger: counter,
        start: "top 85%",
      },
    });
  });
}

/**
 * Lightweight tilt interaction for service cards.
 */
function initCardTilt() {
  if (isMobile) return;
  const cards = document.querySelectorAll(".process-tile");

  cards.forEach((card) => {
    card.addEventListener("mousemove", (event) => {
      const rect = card.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateY = ((x - centerX) / centerX) * 4;
      const rotateX = -((y - centerY) / centerY) * 4;
      card.style.transform = `perspective(700px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
    });

    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });
  });
}

function initNavHomeOnlyOnScroll() {
  const nav = document.querySelector(".site-nav");
  if (!nav) return;

  const threshold = 64;
  const updateNavMode = () => {
    document.body.classList.toggle("nav-home-only", window.scrollY > threshold);
  };

  updateNavMode();
  window.addEventListener("scroll", updateNavMode, { passive: true });
}

initGalaxyScene();
initScrollAnimations();
initProcessDynamic();
initWorkflowMorph();
initAboutTypewriter();
initAboutBookFlip();
initAboutSatisfaction();
initServicesCarousel();
initAutomationsEffects();
initCounters();
initCardTilt();
initNavHomeOnlyOnScroll();
