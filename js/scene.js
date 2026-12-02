/* ============================================================
   白底黑线 · Technical Line Art — Three.js 滚轮驱动场景 v2
   01 ORBIT 技术线稿太阳系（线框行星/轨道刻度/火箭/宇航员，滚轮推进缩放）
   02 GROWTH 一丛手绘植物（drawRange 依次绘制）
   03 DRIFT 三层视差雨伞（手绘抖动）
   04 GLOBE 经纬线框地球（手绘抖动）
   设计冻结：docs/DESIGN.md —— 场景互不重叠，滚动 lerp 平滑，连续运镜
   ============================================================ */

import * as THREE from "three";

/* ---------------- 调色（白底黑线） ---------------- */
const PAPER = 0xf8f7f3;
const INK = 0x1a1a1a;
const GRAY = 0x5f5e5a;
const LIGHT = 0x9a9a94;

const canvas = document.getElementById("cosmos");
const contactMail = document.querySelector(".contact-mail");
const _ndc = new THREE.Vector3();
const _dir = new THREE.Vector3();
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setClearColor(PAPER);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);

/* ---------------- 工具 ---------------- */
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
const fw = (p, a, b) => smooth((p - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;

function jitter(v, amount) {
  v.x += (Math.random() - 0.5) * amount;
  v.y += (Math.random() - 0.5) * amount;
  v.z += (Math.random() - 0.5) * amount;
  return v;
}

/* 手绘圆：顶点微抖的 LineLoop */
function circleLine(r, segments, mat, jitterAmt = 0) {
  const pts = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const v = new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0);
    if (jitterAmt) jitter(v, jitterAmt);
    pts.push(v);
  }
  return new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), mat);
}

/* 材质注册表：统一淡入淡出 */
function materialRegistry() {
  const mats = [];
  return {
    mats,
    make(color, base = 1) {
      const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0 });
      mats.push({ mat: m, base });
      return m;
    },
  };
}
function setSceneOpacity(entry, factor) {
  entry.reg.mats.forEach(({ mat, base }) => { mat.opacity = base * factor; });
  entry.group.visible = factor > 0.012;
}

/* ============================================================
   01 / ORBIT —— 技术线稿太阳系
   ============================================================ */
function buildOrbit() {
  const reg = materialRegistry();
  const group = new THREE.Group();
  const ink = reg.make(INK, 0.95);
  const gray = reg.make(GRAY, 0.75);
  const light = reg.make(LIGHT, 0.55);

  /* 太阳：双圈 + 16 根放射刻度 */
  group.add(circleLine(0.42, 48, ink, 0.012));
  group.add(circleLine(0.55, 48, gray, 0.012));
  const sunTicks = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    sunTicks.push(
      new THREE.Vector3(Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0),
      new THREE.Vector3(Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0));
  }
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(sunTicks), gray));

  /* 5 条轨道 + 每条轨道 12 个刻度（技术图纸感） */
  const orbitRadii = [1.4, 2.1, 2.9, 3.7, 4.5];
  const tickSegs = [];
  orbitRadii.forEach((r, idx) => {
    const orbitLine = circleLine(r, 144, idx % 2 ? gray : light, 0.025);
    group.add(orbitLine);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      tickSegs.push(
        new THREE.Vector3(Math.cos(a) * (r - 0.045), 0, Math.sin(a) * (r - 0.045)),
        new THREE.Vector3(Math.cos(a) * (r + 0.045), 0, Math.sin(a) * (r + 0.045)));
    }
  });
  const tickMat = reg.make(GRAY, 0.6);
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(tickSegs), tickMat));

  /* 线框行星：轮廓圆 + 1 经线 + 1 纬线（小地球画法） */
  function makePlanet(size, ringed) {
    const p = new THREE.Group();
    p.add(circleLine(size, 36, ink, 0.008));
    const lon = circleLine(size, 36, gray);
    lon.scale.x = 0.42;
    const lat = circleLine(size, 36, gray);
    lat.scale.y = 0.42;
    p.add(lon, lat);
    if (ringed) {
      const ring = circleLine(size * 2.2, 48, gray, 0.01);
      ring.scale.y = 0.3;
      ring.rotation.z = 0.4;
      const ring2 = circleLine(size * 1.8, 48, light);
      ring2.scale.y = 0.3;
      ring2.rotation.z = 0.4;
      p.add(ring, ring2);
    }
    return p;
  }

  const planetDefs = [
    { orbit: 0, size: 0.1, speed: 0.6, phase: 0.6 },
    { orbit: 1, size: 0.15, speed: 0.42, phase: 2.4 },
    { orbit: 2, size: 0.19, speed: 0.3, phase: 4.4, ringed: true },
    { orbit: 3, size: 0.12, speed: 0.2, phase: 1.1 },
    { orbit: 4, size: 0.08, speed: 0.12, phase: 3.5 },
  ];
  const planets = planetDefs.map((d) => {
    const mesh = makePlanet(d.size, d.ringed);
    group.add(mesh);
    return { ...d, mesh };
  });

  /* 火箭：沿线轨道飞行，机头朝切线方向 */
  function makeRocket() {
    const r = new THREE.Group();
    const pts = [];
    const S = (a, b) => pts.push(a, b);
    // 机身
    S(new THREE.Vector3(-0.42, 0.13, 0), new THREE.Vector3(0.18, 0.13, 0));
    S(new THREE.Vector3(-0.42, -0.13, 0), new THREE.Vector3(0.18, -0.13, 0));
    S(new THREE.Vector3(-0.42, 0.13, 0), new THREE.Vector3(-0.42, -0.13, 0));
    // 机头（圆锥）
    const nose = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.18, 0.13, 0),
      new THREE.Vector3(0.5, 0.05, 0),
      new THREE.Vector3(0.58, 0, 0)).getPoints(8);
    const nose2 = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0.18, -0.13, 0),
      new THREE.Vector3(0.5, -0.05, 0),
      new THREE.Vector3(0.58, 0, 0)).getPoints(8);
    for (let i = 0; i < nose.length - 1; i++) { S(nose[i], nose[i + 1]); S(nose2[i], nose2[i + 1]); }
    // 尾翼 ×2
    S(new THREE.Vector3(-0.42, 0.13, 0), new THREE.Vector3(-0.62, 0.32, 0));
    S(new THREE.Vector3(-0.62, 0.32, 0), new THREE.Vector3(-0.3, 0.13, 0));
    S(new THREE.Vector3(-0.42, -0.13, 0), new THREE.Vector3(-0.62, -0.32, 0));
    S(new THREE.Vector3(-0.62, -0.32, 0), new THREE.Vector3(-0.3, -0.13, 0));
    // 舷窗
    r.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), ink));
    r.add(circleLine(0.065, 20, gray));
    r.children[1].position.set(0.02, 0, 0);
    // 尾焰：三条波浪线
    const flame = [];
    [-0.07, 0, 0.07].forEach((y0, k) => {
      const wave = [];
      for (let i = 0; i <= 8; i++) {
        wave.push(new THREE.Vector3(-0.44 - i * 0.055, y0 + Math.sin(i * 1.4 + k) * 0.03, 0));
      }
      for (let i = 0; i < wave.length - 1; i++) flame.push(wave[i], wave[i + 1]);
    });
    const flameMat = reg.make(LIGHT, 0.8);
    r.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(flame), flameMat));
    return r;
  }
  const rocket = makeRocket();
  const rocketR = 2.5;
  group.add(rocket);

  /* 宇航员：头盔 + 身体线条 + 安全绳，缓慢漂浮翻滚 */
  function makeAstronaut() {
    const a = new THREE.Group();
    a.add(circleLine(0.15, 24, ink, 0.01)); // 头盔
    const visor = circleLine(0.09, 20, gray); // 面窗
    visor.position.set(0.03, 0.02, 0.01);
    visor.scale.x = 0.7;
    a.add(visor);
    const body = [];
    const S = (p, q) => body.push(p, q);
    S(new THREE.Vector3(0, -0.16, 0), new THREE.Vector3(0, -0.48, 0));       // 躯干
    S(new THREE.Vector3(0, -0.26, 0), new THREE.Vector3(0.2, -0.38, 0));     // 手臂
    S(new THREE.Vector3(0, -0.26, 0), new THREE.Vector3(-0.19, -0.34, 0));
    S(new THREE.Vector3(0, -0.48, 0), new THREE.Vector3(0.13, -0.72, 0));    // 腿
    S(new THREE.Vector3(0, -0.48, 0), new THREE.Vector3(-0.12, -0.7, 0));
    // 背包
    S(new THREE.Vector3(-0.14, -0.2, -0.02), new THREE.Vector3(-0.14, -0.44, -0.02));
    S(new THREE.Vector3(-0.24, -0.2, -0.02), new THREE.Vector3(-0.24, -0.44, -0.02));
    S(new THREE.Vector3(-0.14, -0.2, -0.02), new THREE.Vector3(-0.24, -0.2, -0.02));
    S(new THREE.Vector3(-0.14, -0.44, -0.02), new THREE.Vector3(-0.24, -0.44, -0.02));
    a.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(body), ink));
    // 安全绳：一条手绘曲线飘向远处
    const tether = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.24, -0.32, -0.02),
      new THREE.Vector3(-0.7, -0.1, 0.05),
      new THREE.Vector3(-1.1, -0.35, 0),
      new THREE.Vector3(-1.6, -0.1, 0.05),
    ]).getPoints(24);
    a.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(
      tether.map((p) => jitter(p.clone(), 0.02))), gray));
    return a;
  }
  const astronaut = makeAstronaut();
  astronaut.position.set(1.6, 0.6, 0.9);
  group.add(astronaut);

  /* 彗星：椭圆轨道 + 渐隐拖尾 */
  const cometRx = 5.4, cometRz = 2.8;
  const head = circleLine(0.08, 24, ink);
  group.add(head);
  const TAIL = 9;
  const tailPos = new Float32Array(TAIL * 3);
  const tailCol = new Float32Array(TAIL * 3);
  const cInk = new THREE.Color(GRAY), cFade = new THREE.Color(PAPER);
  for (let i = 0; i < TAIL; i++) {
    const c = cInk.clone().lerp(cFade, i / (TAIL - 1));
    tailCol[i * 3] = c.r; tailCol[i * 3 + 1] = c.g; tailCol[i * 3 + 2] = c.b;
  }
  const tailGeo = new THREE.BufferGeometry();
  tailGeo.setAttribute("position", new THREE.BufferAttribute(tailPos, 3));
  tailGeo.setAttribute("color", new THREE.BufferAttribute(tailCol, 3));
  const tailMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0 });
  reg.mats.push({ mat: tailMat, base: 0.9 });
  group.add(new THREE.Line(tailGeo, tailMat));

  group.rotation.x = 0.42;
  scene.add(group);
  return { group, reg, planets, orbitRadii, head, cometRx, cometRz, tailGeo, TAIL, rocket, rocketR, astronaut };
}
const orbit = buildOrbit();

/* ============================================================
   02 / GROWTH —— 一丛手绘植物（依次绘制）
   ============================================================ */
function buildGrowth() {
  const reg = materialRegistry();
  const group = new THREE.Group();
  const ink = reg.make(INK, 0.9);
  const gray = reg.make(GRAY, 0.7);

  /* 地线 + 刻度 */
  const groundPts = [];
  groundPts.push(new THREE.Vector3(-3.2, -2.5, 0), new THREE.Vector3(3.2, -2.5, 0));
  for (let i = 0; i < 13; i++) {
    const x = -2.9 + i * 0.48;
    groundPts.push(new THREE.Vector3(x, -2.5, 0), new THREE.Vector3(x - 0.1, -2.68, 0));
  }
  const ground = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(groundPts), gray);

  /* 全部植物画进一个 LineSegments，按加入顺序生长 */
  const segs = [];
  const pushSeg = (a, b) => segs.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const pushPath = (pts) => { for (let i = 0; i < pts.length - 1; i++) pushSeg(pts[i], pts[i + 1]); };

  /* 叶子：尖叶轮廓 + 3 条叶脉 */
  function leaf(attach, angle, len, width) {
    const dir = new THREE.Vector2(Math.cos(angle), Math.sin(angle));
    const tip = new THREE.Vector3(attach.x + dir.x * len, attach.y + dir.y * len, 0);
    const perp = new THREE.Vector2(-dir.y, dir.x);
    const ctrlU = new THREE.Vector3(attach.x + dir.x * len * 0.5 + perp.x * width, attach.y + dir.y * len * 0.5 + perp.y * width, 0);
    const ctrlL = new THREE.Vector3(attach.x + dir.x * len * 0.5 - perp.x * width, attach.y + dir.y * len * 0.5 - perp.y * width, 0);
    const upper = new THREE.QuadraticBezierCurve3(attach, ctrlU, tip).getPoints(10);
    const lower = new THREE.QuadraticBezierCurve3(tip, ctrlL, attach).getPoints(10);
    pushPath(upper.map((p) => jitter(p.clone(), 0.02)));
    pushPath(lower.map((p) => jitter(p.clone(), 0.02)));
    pushSeg(attach, tip);
    const m1 = new THREE.QuadraticBezierCurve3(attach, ctrlU, tip).getPoint(0.45);
    const m2 = new THREE.QuadraticBezierCurve3(attach, ctrlL, tip).getPoint(0.45);
    const b = new THREE.Vector3().lerpVectors(attach, tip, 0.3);
    pushSeg(b, jitter(m1.clone(), 0.02));
    pushSeg(b, jitter(m2.clone(), 0.02));
  }

  /* --- 主株：S 形茎 + 8 叶 + 卷须 --- */
  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -2.5, 0),
    new THREE.Vector3(-0.18, -1.3, 0),
    new THREE.Vector3(0.14, -0.1, 0),
    new THREE.Vector3(-0.1, 1.1, 0),
    new THREE.Vector3(0.08, 2.1, 0),
  ]);
  pushPath(stemCurve.getPoints(56).map((p) => jitter(p.clone(), 0.015)));
  const leafFracs = [0.16, 0.28, 0.4, 0.5, 0.6, 0.7, 0.8, 0.88];
  leafFracs.forEach((f, i) => {
    const attach = stemCurve.getPoint(f);
    const side = i % 2 === 0 ? 1 : -1;
    const angle = side > 0 ? 0.5 + Math.random() * 0.25 : Math.PI - 0.5 - Math.random() * 0.25;
    const len = lerp(0.85, 0.42, f);
    leaf(attach, angle, len, len * 0.24);
  });
  const top = stemCurve.getPoint(0.98);
  const tendril = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const a = t * Math.PI * 5;
    const r = 0.22 * (1 - t * 0.85);
    tendril.push(new THREE.Vector3(top.x + 0.12 + Math.cos(a) * r + t * 0.35, top.y + Math.sin(a) * r + t * 0.3, 0));
  }
  pushPath(tendril);

  /* --- 新芽：短茎 + 2 叶 --- */
  const sproutBase = new THREE.Vector3(-1.35, -2.5, 0);
  const sproutTop = new THREE.Vector3(-1.28, -1.45, 0);
  const sproutCurve = new THREE.QuadraticBezierCurve3(
    sproutBase, new THREE.Vector3(-1.5, -2.0, 0), sproutTop);
  pushPath(sproutCurve.getPoints(14).map((p) => jitter(p.clone(), 0.015)));
  leaf(sproutTop.clone(), 0.9, 0.42, 0.12);
  leaf(sproutTop.clone(), Math.PI - 0.75, 0.38, 0.11);

  /* --- 花：茎 + 5 瓣 + 花心 --- */
  const flowerBase = new THREE.Vector3(1.25, -2.5, 0);
  const flowerTop = new THREE.Vector3(1.32, -1.15, 0);
  const flowerCurve = new THREE.QuadraticBezierCurve3(
    flowerBase, new THREE.Vector3(1.05, -1.8, 0), flowerTop);
  pushPath(flowerCurve.getPoints(16).map((p) => jitter(p.clone(), 0.015)));
  leaf(flowerCurve.getPoint(0.45), Math.PI - 0.6, 0.4, 0.12);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + 0.3;
    const petal = [];
    for (let i = 0; i <= 12; i++) {
      const t = (i / 12) * Math.PI * 2;
      // 椭圆花瓣，沿角度偏移
      const px = Math.cos(t) * 0.1;
      const py = Math.sin(t) * 0.2;
      petal.push(new THREE.Vector3(
        flowerTop.x + Math.cos(a) * 0.22 + px * Math.cos(a) - py * Math.sin(a),
        flowerTop.y + Math.sin(a) * 0.22 + px * Math.sin(a) + py * Math.cos(a), 0));
    }
    pushPath(petal.map((p) => jitter(p.clone(), 0.015)));
  }
  const centerPts = [];
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * Math.PI * 2;
    centerPts.push(new THREE.Vector3(flowerTop.x + Math.cos(t) * 0.07, flowerTop.y + Math.sin(t) * 0.07, 0));
  }
  pushPath(centerPts);

  /* --- 草丛：5 根弯叶 --- */
  for (let k = 0; k < 5; k++) {
    const bx = 2.15 + k * 0.14;
    const blade = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(bx, -2.5, 0),
      new THREE.Vector3(bx + 0.08, -2.0, 0),
      new THREE.Vector3(bx + (k - 2) * 0.12, -1.55 + Math.random() * 0.2, 0)).getPoints(10);
    pushPath(blade.map((p) => jitter(p.clone(), 0.015)));
  }

  const plantGeo = new THREE.BufferGeometry();
  plantGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(segs), 3));
  const plant = new THREE.LineSegments(plantGeo, ink);
  const totalVertices = segs.length / 3;

  /* --- 蝴蝶 ×2：身体 + 四片翅膀，翅膀绕躯干扇动 --- */
  const bflyReg = materialRegistry();
  function makeButterfly(scale) {
    const b = new THREE.Group();
    const bInk = bflyReg.make(INK, 0.9);
    const body = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(0, -0.14, 0)]), bInk);
    b.add(body);
    // 触角
    const antennae = new THREE.LineSegments(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(0.06, 0.22, 0),
        new THREE.Vector3(0, 0.12, 0), new THREE.Vector3(-0.06, 0.22, 0)]), bInk);
    b.add(antennae);
    function wing(side) {
      const w = new THREE.Group();
      const upper = circleLine(0.16, 20, bInk, 0.015);
      upper.scale.set(1, 1.35, 1);
      upper.position.set(side * 0.15, 0.08, 0);
      const lower = circleLine(0.11, 18, bInk, 0.015);
      lower.scale.set(1, 1.2, 1);
      lower.position.set(side * 0.11, -0.1, 0);
      w.add(upper, lower);
      return w;
    }
    const wl = wing(-1), wr = wing(1);
    b.add(wl, wr);
    b.scale.setScalar(scale);
    b.userData = { wl, wr };
    return b;
  }
  const bflies = [
    { mesh: makeButterfly(1.0), cx: -0.4, cy: 0.6, phase: 0 },
    { mesh: makeButterfly(0.75), cx: 1.1, cy: 0.1, phase: 2.1 },
  ];
  bflies.forEach((bf) => group.add(bf.mesh));

  group.add(ground, plant);
  group.position.set(2.0, 0.2, 0); // 文字在左，植物群在右
  scene.add(group);

  return { group, reg, bflyReg, bflies, plantGeo, totalVertices };
}
const growth = buildGrowth();

/* ============================================================
   03 / DRIFT —— 三层视差雨伞（手绘抖动线条）
   ============================================================ */
function buildUmbrella(mat, scale) {
  const u = new THREE.Group();
  const r = 1.0;
  const apex = new THREE.Vector3(0, 1.0, 0);
  const rimY = 0.28;
  const spokes = 10;

  const rimPts = [];
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    const p = new THREE.Vector3(Math.cos(a) * r, rimY, Math.sin(a) * r);
    rimPts.push(p);
    u.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([jitter(apex.clone(), 0.02), jitter(p.clone(), 0.035)]), mat));
  }

  /* 伞面纬线 2 圈（手绘抖动） */
  [[0.44, 0.72], [0.78, 0.5]].forEach(([rr, yy]) => {
    const ring = circleLine(rr, 32, mat, 0.035);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = yy;
    u.add(ring);
  });

  /* 波浪裙边 */
  for (let i = 0; i < spokes; i++) {
    const p1 = rimPts[i];
    const p2 = rimPts[(i + 1) % spokes];
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    mid.y -= 0.14;
    mid.multiplyScalar(1.05);
    const curve = new THREE.QuadraticBezierCurve3(p1, jitter(mid, 0.03), p2);
    u.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(
      curve.getPoints(8).map((p) => jitter(p.clone(), 0.015))), mat));
  }

  /* 伞杆 + 弯钩 */
  const shaftBottom = new THREE.Vector3(0, -1.1, 0);
  u.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([apex, jitter(shaftBottom.clone(), 0.02)]), mat));
  const hook = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI;
    hook.push(jitter(new THREE.Vector3(Math.cos(a) * 0.2 - 0.2, -1.1 - Math.sin(a) * 0.2, 0), 0.02));
  }
  u.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(hook), mat));

  u.scale.setScalar(scale);
  return u;
}

function buildDrift() {
  const reg = materialRegistry();
  const group = new THREE.Group();

  const layers = [
    { speed: 1.0, color: INK, base: 0.95, items: [[-2.6, 0.6, 0.8, 1.05], [1.8, -1.4, 1.2, 0.95], [3.4, 1.8, 0.4, 1.1]] },
    { speed: 0.6, color: GRAY, base: 0.8, items: [[-0.6, 1.9, -1.6, 0.85], [2.8, -0.4, -2.0, 0.8], [-3.8, -1.8, -1.4, 0.9]] },
    { speed: 0.3, color: LIGHT, base: 0.65, items: [[0.6, 0.2, -3.8, 0.62], [-2.0, 2.8, -4.2, 0.58], [4.4, 2.6, -3.4, 0.55]] },
  ];

  const umbrellas = [];
  layers.forEach((layer) => {
    layer.items.forEach(([x, y, z, s], i) => {
      const mat = reg.make(layer.color, layer.base);
      const u = buildUmbrella(mat, s);
      u.position.set(x, y, z);
      u.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * Math.PI, (Math.random() - 0.5) * 0.35);
      u.userData = {
        baseY: y,
        phase: (x + y + i) * 1.3,
        speed: layer.speed,
        mat,
        base: layer.base,
        stagger: umbrellas.length,
      };
      umbrellas.push(u);
      group.add(u);
    });
  });

  group.position.x = -1.6; // 文字在右，雨伞群在左
  scene.add(group);
  return { group, reg, umbrellas };
}
const drift = buildDrift();

/* ============================================================
   05 / GLOBE —— 大洲轮廓地球（从下方升起）+ 飞鸟
   ============================================================ */
function buildGlobe() {
  const reg = materialRegistry();
  const group = new THREE.Group();
  const ink = reg.make(INK, 0.9);
  const light = reg.make(LIGHT, 0.5);
  const R = 2.2;

  /* 经纬网格做稀疏，只当陪衬（不再是"网球"主体） */
  for (let k = 0; k < 6; k++) {
    const lon = circleLine(R, 72, light, 0.025);
    lon.rotation.y = (k / 6) * Math.PI;
    group.add(lon);
  }
  [-30, 0, 30].forEach((d) => {
    const phi = (d / 180) * Math.PI;
    const lat = circleLine(R * Math.cos(phi), 72, light, 0.025);
    lat.rotation.x = Math.PI / 2;
    lat.position.y = R * Math.sin(phi);
    group.add(lat);
  });

  /* 大洲轮廓：[纬度, 经度] 折线投影到球面（粗略手绘感即可） */
  function ll(latDeg, lonDeg) {
    const phi = ((90 - latDeg) / 180) * Math.PI;
    const theta = ((lonDeg + 180) / 180) * Math.PI;
    const r = R * 1.004;
    return new THREE.Vector3(
      -r * Math.sin(phi) * Math.cos(theta),
      r * Math.cos(phi),
      r * Math.sin(phi) * Math.sin(theta));
  }
  const continents = [
    /* 非洲 */
    [[15, -17], [30, -10], [35, 0], [37, 10], [32, 20], [31, 32], [28, 35], [12, 43], [11, 51], [4, 48], [-5, 42], [-12, 40], [-20, 35], [-28, 32], [-34, 26], [-35, 19], [-30, 17], [-20, 14], [-10, 12], [-1, 9], [4, 6], [6, 0], [5, -8], [10, -15]],
    /* 南美洲 */
    [[5, -52], [8, -60], [11, -70], [8, -77], [2, -80], [-5, -80], [-12, -77], [-20, -72], [-28, -70], [-38, -72], [-50, -68], [-55, -65], [-45, -58], [-32, -52], [-25, -45], [-15, -38], [-8, -35], [-2, -42], [0, -50]],
    /* 北美洲 */
    [[50, -60], [55, -70], [60, -80], [65, -95], [68, -110], [70, -125], [70, -140], [70, -155], [62, -165], [55, -160], [58, -150], [55, -135], [48, -125], [38, -122], [28, -115], [22, -105], [18, -95], [12, -85], [8, -80], [15, -78], [22, -85], [28, -90], [30, -82], [38, -75], [45, -68]],
    /* 欧亚大陆 */
    [[36, 0], [38, -8], [43, -10], [48, -2], [50, 0], [54, 10], [58, 5], [62, 10], [68, 18], [70, 30], [68, 45], [70, 60], [72, 75], [75, 90], [77, 105], [73, 120], [72, 135], [70, 150], [68, 160], [66, 170], [65, 178], [60, 170], [55, 160], [50, 150], [45, 140], [42, 130], [38, 122], [32, 120], [22, 110], [10, 105], [5, 100], [15, 95], [22, 88], [15, 80], [20, 72], [25, 65], [28, 58], [30, 50], [38, 45], [40, 38], [42, 30], [38, 25], [40, 15], [38, 8]],
    /* 澳大利亚 */
    [[-22, 114], [-18, 122], [-13, 130], [-12, 136], [-11, 142], [-15, 146], [-22, 150], [-28, 153], [-35, 150], [-39, 146], [-38, 140], [-33, 134], [-32, 128], [-34, 122], [-35, 116], [-28, 113]],
  ];
  continents.forEach((poly) => {
    const pts = poly.map(([lat, lon]) => jitter(ll(lat, lon), 0.02));
    group.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), ink));
  });

  group.rotation.z = 0.18;
  group.position.y = -0.5;
  scene.add(group);

  /* 飞鸟 ×3：简单鸟轮廓（两段弧线），横穿画面循环飞行 */
  const birdReg = materialRegistry();
  const birdMat = birdReg.make(INK, 0.85);
  function makeBird(scale) {
    const c1 = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-0.18, 0, 0), new THREE.Vector3(-0.09, 0.12, 0), new THREE.Vector3(0, 0, 0)).getPoints(6);
    const c2 = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.09, 0.12, 0), new THREE.Vector3(0.18, 0, 0)).getPoints(6);
    const g = new THREE.Group();
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(c1.concat(c2)), birdMat));
    g.scale.setScalar(scale);
    return g;
  }
  const birds = [
    { mesh: makeBird(1.0), speed: 0.9, off: 0, h: 1.6 },
    { mesh: makeBird(0.75), speed: 0.7, off: 6, h: 2.2 },
    { mesh: makeBird(0.6), speed: 1.1, off: 11, h: 1.1 },
  ];
  birds.forEach((b) => scene.add(b.mesh));

  return { group, reg, birdReg, birds, baseY: -0.5 };
}
const globe = buildGlobe();

/* ============================================================
   滚动时间轴（冻结值，互不重叠）+ 平滑滚动 + 连续运镜
   ============================================================ */
let targetP = 0;
let smoothP = 0;

function computeScroll() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  targetP = max > 0 ? clamp01(window.scrollY / max) : 0;
}
window.addEventListener("scroll", computeScroll, { passive: true });
computeScroll();

let mouseTX = 0, mouseTY = 0, mouseX = 0, mouseY = 0;
document.addEventListener("mousemove", (e) => {
  mouseTX = (e.clientX / window.innerWidth - 0.5) * 2;
  mouseTY = (e.clientY / window.innerHeight - 0.5) * 2;
});

const clock = new THREE.Clock();

function animate() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  // 帧率无关的指数跟随：高刷不再发冲，低刷不再一顿一顿
  const scrollK = 1 - Math.exp(-dt * 2.8);
  const mouseK = 1 - Math.exp(-dt * 2.2);
  smoothP += (targetP - smoothP) * scrollK;
  if (Math.abs(targetP - smoothP) < 0.00035) smoothP = targetP;
  mouseX += (mouseTX - mouseX) * mouseK;
  mouseY += (mouseTY - mouseY) * mouseK;
  const p = smoothP;

  /* --- 01 ORBIT：持续放大穿越，直到画面里一根线都不剩（无淡化） --- */
  const oVis = p < 0.245 ? 1 : 0;
  setSceneOpacity(orbit, oVis);
  if (orbit.group.visible) {
    const boost = p * 3.0;
    orbit.planets.forEach((pl) => {
      const a = pl.phase + t * pl.speed + boost;
      const R = orbit.orbitRadii[pl.orbit];
      pl.mesh.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
      pl.mesh.rotation.z = t * 0.4;
    });
    /* 穿越时星系持续膨胀，把所有线条推出画框 */
    orbit.group.scale.setScalar(1 + fw(p, 0.10, 0.235) * 1.3);
    const rA = t * 0.45 + p * 3.5;
    orbit.rocket.position.set(Math.cos(rA) * orbit.rocketR, 0.05, Math.sin(rA) * orbit.rocketR);
    orbit.rocket.rotation.y = -(rA + Math.PI / 2);
    orbit.astronaut.position.y = 0.6 + Math.sin(t * 0.5) * 0.15;
    orbit.astronaut.rotation.z = Math.sin(t * 0.3) * 0.25;
    orbit.astronaut.rotation.y = t * 0.15;
    const cA = t * 0.32 + p * 4.0;
    orbit.head.position.set(Math.cos(cA) * orbit.cometRx, 0, Math.sin(cA) * orbit.cometRz);
    const tp = orbit.tailGeo.attributes.position.array;
    for (let j = 0; j < orbit.TAIL; j++) {
      const a = cA - j * 0.05;
      tp[j * 3] = Math.cos(a) * orbit.cometRx;
      tp[j * 3 + 1] = 0;
      tp[j * 3 + 2] = Math.sin(a) * orbit.cometRz;
    }
    orbit.tailGeo.attributes.position.needsUpdate = true;
    orbit.group.rotation.y = Math.sin(t * 0.1) * 0.05;
  }

  /* --- 02 GROWTH：绘制即入场（无淡化），倒放擦除即离场；蝴蝶伴飞 --- */
  const gVis = p >= 0.245 && p <= 0.56 ? 1 : 0;
  setSceneOpacity(growth, gVis);
  if (growth.group.visible) {
    const gGrow = fw(p, 0.26, 0.38);
    const gUndraw = fw(p, 0.44, 0.53);
    const displayFrac = gGrow * (1 - gUndraw);
    growth.plantGeo.setDrawRange(0, Math.floor(growth.totalVertices * displayFrac));
    growth.group.rotation.y = Math.sin(t * 0.3) * 0.04 + mouseX * 0.02;
    /* 蝴蝶：从右侧飞入（无淡化），绕植物八字飞行，向上飞走 */
    const bOn = p >= 0.30 && p <= 0.50;
    growth.bflyReg.mats.forEach(({ mat, base }) => { mat.opacity = bOn ? base : 0; });
    const enterX = (1 - fw(p, 0.30, 0.34)) * 5;   // 飞入位移
    const flyUp = fw(p, 0.42, 0.50) * 7;          // 飞走位移
    growth.bflies.forEach((bf) => {
      bf.mesh.visible = bOn;
      if (!bf.mesh.visible) return;
      const ph = bf.phase;
      bf.mesh.position.set(
        bf.cx + Math.sin(t * 0.7 + ph) * 0.9 + enterX,
        bf.cy + Math.sin(t * 1.1 + ph * 2) * 0.5 + flyUp,
        0.3 + Math.sin(t * 0.5 + ph) * 0.2);
      bf.mesh.rotation.z = Math.sin(t * 0.7 + ph) * 0.3;
      const flap = Math.sin(t * 9 + ph) * 0.85;
      bf.mesh.userData.wl.rotation.y = flap;
      bf.mesh.userData.wr.rotation.y = -flap;
    });
  }

  /* --- 03 DRIFT：错峰渐显，再逐把随上漂淡出（不再整簇瞬间出现） --- */
  let driftOn = false;
  drift.umbrellas.forEach((u) => {
    const i = u.userData.stagger;
    const in0 = 0.546 + i * 0.011;
    const in1 = in0 + 0.052;
    const out0 = 0.668 + i * 0.005;
    const out1 = out0 + 0.052;
    const fadeIn = fw(p, in0, in1);
    const fadeOut = 1 - fw(p, out0, out1);
    const o = fadeIn * fadeOut;
    u.userData.mat.opacity = u.userData.base * o;
    const shown = o > 0.015;
    u.visible = shown;
    if (!shown) return;
    driftOn = true;
    // 淡入落在进入画面的那段位移上，避免还在屏幕外就一起变成实线
    const enter = lerp(-5.2, 0, fw(p, in0, in1 + 0.012));
    const exitRise = fw(p, out0, out1 + 0.008) * 8.5;
    u.position.y = u.userData.baseY
      + (enter + exitRise) * u.userData.speed
      + Math.sin(t * 0.55 + u.userData.phase) * 0.18;
    u.rotation.y += dt * 0.12;
    u.rotation.z = Math.sin(t * 0.4 + u.userData.phase) * 0.07 + mouseX * 0.025;
  });
  drift.group.visible = driftOn;

  /* --- 05 GLOBE：等 ARTS 画作留出空隙后再从下方升起 --- */
  const globeAt = 0.872;
  const glVis = p >= globeAt ? 1 : 0;
  setSceneOpacity(globe, glVis);
  const birdOn = p >= 0.905 && p < 0.97;
  const birdFade = birdOn ? 1 - fw(p, 0.945, 0.968) : 0;
  globe.birdReg.mats.forEach(({ mat, base }) => { mat.opacity = base * birdFade; });
  if (globe.group.visible) {
    globe.group.position.x = 0;
    globe.group.position.y = lerp(-5.5, globe.baseY, fw(p, globeAt, 0.945));
    globe.group.rotation.y = t * 0.12 + p * 0.8;
    globe.group.rotation.z = 0.18 + Math.sin(t * 0.2) * 0.02;
    globe.group.scale.setScalar(1 + fw(p, 0.95, 1.0) * 0.12);
    globe.birds.forEach((b) => {
      b.mesh.visible = birdFade > 0.02;
      if (!b.mesh.visible) return;
      b.mesh.position.set(((t * b.speed + b.off) % 16) - 8, b.h + Math.sin(t * 0.8 + b.off) * 0.3, -1);
      b.mesh.scale.y = b.mesh.scale.x * (0.35 + 0.65 * Math.abs(Math.sin(t * 6 + b.off))); // 扇翅
    });
  } else {
    globe.birds.forEach((b) => { b.mesh.visible = false; });
  }

  /* --- 运镜：首屏穿越太阳系(z 10.5→0.9，穿过中心直至无线)，之后拉回并缓慢推进 --- */
  const zHero = lerp(10.5, 0.9, fw(p, 0.0, 0.22));
  const zRest = lerp(9.8, 8.4, smooth(fw(p, 0.26, 1.0)));
  const camZ = lerp(zHero, zRest, fw(p, 0.22, 0.28));
  const camY = lerp(0.1, 0.7, smooth(p));
  camera.position.set(mouseX * 0.35, camY - mouseY * 0.25, camZ);
  camera.lookAt(0, lerp(0, 0.4, smooth(p)), 0);
  camera.updateMatrixWorld();

  /* 末屏：球心落到邮箱中心并扶正，和居中的页脚共用一条中线 */
  if (globe.group.visible && contactMail) {
    const align = fw(p, 0.93, 0.99);
    const rect = contactMail.getBoundingClientRect();
    if (align > 0 && rect.width > 0 && rect.top < window.innerHeight && rect.bottom > 0) {
      const ndcX = (rect.left + rect.right) / window.innerWidth - 1;
      const ndcY = 1 - (rect.top + rect.bottom) / window.innerHeight;
      _ndc.set(ndcX, ndcY, 0.2).unproject(camera);
      _dir.subVectors(_ndc, camera.position);
      if (Math.abs(_dir.z) > 1e-4) {
        const tHit = -camera.position.z / _dir.z;
        globe.group.position.x = lerp(0, camera.position.x + _dir.x * tHit, align);
        globe.group.position.y = lerp(globe.group.position.y, camera.position.y + _dir.y * tHit, align);
        globe.group.rotation.z = lerp(0.18 + Math.sin(t * 0.2) * 0.02, 0, align);
      }
    }
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
