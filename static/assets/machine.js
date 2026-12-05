/* =====================================================================
   The machine.
   One chain reaction, built as a single vertical rig in WebGL. Nothing
   is cut between stages: the tripod the gavel knocks off the bench is
   the tripod that lands on the boot, and the boot it lands on is the
   boot that shifts the candle one level down. Scrolling lowers the
   camera down the rig, and the reaction happens as you pass it.
   ===================================================================== */

import * as T from '../vendor/three/three.module.min.js';
import { RoomEnvironment } from '../vendor/three/examples/jsm/environments/RoomEnvironment.js';

/* ---------- procedural materials ---------------------------------- */

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const tex = (canvas, rx = 1, ry = 1) => {
  const t = new T.CanvasTexture(canvas);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace;
  return t;
};
const grey = (canvas) => { const t = new T.CanvasTexture(canvas); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };

function woodCanvas(base, dark) {
  const c = cv(512, 512), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * 512, w = 0.5 + Math.random() * 3.2;
    x.strokeStyle = dark; x.globalAlpha = 0.05 + Math.random() * 0.2; x.lineWidth = w;
    x.beginPath();
    for (let px = 0; px <= 512; px += 16) {
      const yy = y + Math.sin(px * 0.013 + y) * 7 + Math.sin(px * 0.004 + y * 0.2) * 16;
      px ? x.lineTo(px, yy) : x.moveTo(px, yy);
    }
    x.stroke();
  }
  x.globalAlpha = 1;
  const d = x.getImageData(0, 0, 512, 512);
  for (let i = 0; i < d.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 16;
    d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n;
  }
  x.putImageData(d, 0, 0);
  return c;
}

function speckleCanvas(base, dots, size, density) {
  const c = cv(512, 512), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < density; i++) {
    x.fillStyle = dots[(Math.random() * dots.length) | 0];
    x.globalAlpha = 0.35 + Math.random() * 0.55;
    const r = size * (0.35 + Math.random());
    x.beginPath(); x.ellipse(Math.random() * 512, Math.random() * 512, r, r * (0.6 + Math.random() * 0.7), Math.random() * 3, 0, 7); x.fill();
  }
  return c;
}

function fibreCanvas(base) {
  const c = cv(256, 256), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    x.strokeStyle = Math.random() > .5 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.07)';
    x.lineWidth = 0.6; const sx = Math.random() * 256, sy = Math.random() * 256, a = Math.random() * 6.3;
    x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + Math.cos(a) * 7, sy + Math.sin(a) * 7); x.stroke();
  }
  return c;
}

function roughCanvas(lo, hi, grain) {
  const c = cv(256, 256), x = c.getContext('2d');
  const d = x.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = lo + Math.random() * (hi - lo);
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  if (grain) { x.globalAlpha = .5; x.drawImage(c, 1, 0); x.globalAlpha = 1; }
  return c;
}

/* ---------- the rig ------------------------------------------------ */

export function buildMachine(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;

  const scene = new T.Scene();
  scene.background = new T.Color(0x0b0a0c);
  scene.fog = new T.Fog(0x0b0a0c, 9, 26);

  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;

  const camera = new T.PerspectiveCamera(38, 1, 0.1, 120);

  /* materials */
  const woodT = tex(woodCanvas('#6d4526', '#2e1a0c'), 2, 2);
  const woodR = grey(roughCanvas(70, 150));
  const wood = new T.MeshPhysicalMaterial({ map: woodT, roughnessMap: woodR, roughness: .55, metalness: 0, clearcoat: .45, clearcoatRoughness: .35, bumpMap: woodR, bumpScale: .012 });
  const woodPale = new T.MeshPhysicalMaterial({ map: tex(woodCanvas('#9a6c3f', '#4a2d14'), 1, 3), roughness: .5, clearcoat: .4, clearcoatRoughness: .3 });
  const woodDark = new T.MeshPhysicalMaterial({ map: tex(woodCanvas('#4a2c16', '#1d0f06'), 2, 2), roughness: .5, clearcoat: .35 });

  const leatherC = speckleCanvas('#5a1b14', ['#3f100b', '#6e2a1f', '#4a1510'], 3.2, 5200);
  const leather = new T.MeshPhysicalMaterial({ map: tex(leatherC, 2, 2), roughness: .66, bumpMap: grey(roughCanvas(110, 150, true)), bumpScale: .012, clearcoat: .3, clearcoatRoughness: .7 });
  const rubber = new T.MeshStandardMaterial({ color: 0x241512, roughness: .95 });

  const steel = new T.MeshPhysicalMaterial({ color: 0x3f474f, metalness: .92, roughness: .34 });
  const steelDark = new T.MeshPhysicalMaterial({ color: 0x15181c, metalness: .7, roughness: .45 });
  const glass = new T.MeshPhysicalMaterial({ color: 0x0a1016, metalness: .1, roughness: .05, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 2.2 });

  const waxMat = new T.MeshPhysicalMaterial({ color: 0xece2cc, roughness: .55, transmission: .45, thickness: .5, ior: 1.45, attenuationColor: new T.Color(0xffd9a0), attenuationDistance: .5 });
  const flameMat = new T.MeshBasicMaterial({ color: 0xffb64a, transparent: true, opacity: .96 });

  const sashC = speckleCanvas('#a8132f', ['#7d0a22', '#c4274a'], 5, 600);
  const sash = new T.MeshPhysicalMaterial({ map: tex(sashC, 3, 1), roughness: .42, sheen: 1, sheenColor: new T.Color(0xff8899), sheenRoughness: .35, side: T.DoubleSide });

  const paperC = fibreCanvas('#f4f1e8');
  const paper = new T.MeshPhysicalMaterial({ map: tex(paperC), roughness: .88, bumpMap: grey(paperC), bumpScale: .004 });
  const photoInk = new T.MeshStandardMaterial({ color: 0x2b2f38, roughness: .35 });

  const stoneC = speckleCanvas('#4a4744', ['#6e6a65', '#2b2927', '#8a857d', '#3a3835'], 6, 2600);
  const stone = new T.MeshPhysicalMaterial({ map: tex(stoneC, 3, 3), roughness: .62, bumpMap: grey(stoneC), bumpScale: .006, clearcoat: .25 });

  const ledgeMat = new T.MeshPhysicalMaterial({ map: tex(stoneC, 2, 1), color: 0x5a5651, roughness: .72, bumpMap: grey(stoneC), bumpScale: .007, clearcoat: .2 });

  /* ---------- the shaft the machine is bolted to ---------- */
  const STAGE = [0, -10, -20, -30, -40];
  const SIDE  = [-1.1, 1.0, -1.0, 1.15, -0.8];

  const strutMat = new T.MeshPhysicalMaterial({ color: 0x1b1d22, roughness: .45, metalness: .75 });
  [-2.6, 2.6].forEach(x => {
    const c = new T.Mesh(new T.CylinderGeometry(.13, .13, 56, 16), strutMat);
    c.position.set(x, -20, -2.6); c.castShadow = true; c.receiveShadow = true; scene.add(c);
    /* a dim strip down each upright, so you can still read the rig mid-fall */
    const strip = new T.Mesh(new T.BoxGeometry(.05, 56, .05),
      new T.MeshBasicMaterial({ color: 0x2a3a4a }));
    strip.position.set(x, -20, -2.44); scene.add(strip);
  });
  for (let i = 0; i < 9; i++) {
    const w = new T.PointLight(0x9fb4d6, 26, 13, 2);
    w.position.set(i % 2 ? 2.4 : -2.4, 2 - i * 5.6, -1.6);
    scene.add(w);
  }

  const ledges = STAGE.map((y, i) => {
    const g = new T.Group();
    const w = 5.4, d = 2.6;
    const top = new T.Mesh(new T.BoxGeometry(w, .28, d), ledgeMat);
    top.receiveShadow = true; top.castShadow = true;
    const lip = new T.Mesh(new T.BoxGeometry(w, .5, .18), ledgeMat);
    lip.position.set(0, -.3, d / 2 - .09); lip.receiveShadow = true;
    const brace = new T.Mesh(new T.BoxGeometry(.3, .3, 2.4), ledgeMat);
    brace.position.set(0, -.28, -.4);
    g.add(top, lip, brace);
    g.position.set(SIDE[i] * 1.5, y, 0);
    scene.add(g);
    return g;
  });

  /* =======================  STAGE 1 — the gavel  ===================== */
  const s1 = ledges[0];
  const bench = new T.Mesh(new T.BoxGeometry(5.2, .34, 2.1), wood);
  bench.position.set(0, .31, 0); bench.castShadow = bench.receiveShadow = true; s1.add(bench);
  const benchEdge = new T.Mesh(new T.BoxGeometry(5.2, .3, .16), woodDark);
  benchEdge.position.set(0, .13, 1.05); s1.add(benchEdge);

  /* the plenum of little cards, as on the game board */
  const cards = new T.Group(); cards.position.set(0, .48, -.72); s1.add(cards);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) {
    const card = new T.Mesh(new T.BoxGeometry(.3, .4, .035), paper);
    const a = (i - 5) * 0.145;
    card.position.set(Math.sin(a) * 2.5, .2 + r * .01, -Math.cos(a) * 2.5 + 2.5 - r * .42);
    card.rotation.y = -a; card.rotation.x = -.14;
    card.castShadow = true; cards.add(card);
    const face = new T.Mesh(new T.PlaneGeometry(.22, .26), photoInk);
    face.position.copy(card.position); face.position.y += .04;
    face.position.z += Math.cos(a) * .02; face.rotation.copy(card.rotation);
    face.translateZ(.021); cards.add(face);
  }

  const block = new T.Mesh(new T.CylinderGeometry(.52, .58, .2, 48), woodPale);
  block.position.set(-.5, .58, .45); block.castShadow = block.receiveShadow = true; s1.add(block);

  const gavel = new T.Group();
  const head = new T.Mesh(new T.CylinderGeometry(.27, .27, .86, 40), woodPale);
  head.rotation.z = Math.PI / 2; head.castShadow = true; gavel.add(head);
  [-.3, .3].forEach(z => {
    const ring = new T.Mesh(new T.CylinderGeometry(.29, .29, .07, 40), woodDark);
    ring.rotation.z = Math.PI / 2; ring.position.x = z; ring.castShadow = true; gavel.add(ring);
  });
  const handle = new T.Mesh(new T.CylinderGeometry(.075, .095, 2.0, 24), woodPale);
  handle.rotation.z = Math.PI / 2; handle.position.x = 1.05; handle.castShadow = true; gavel.add(handle);
  const knob = new T.Mesh(new T.SphereGeometry(.13, 24, 18), woodPale);
  knob.position.x = 2.08; knob.castShadow = true; gavel.add(knob);
  const collar = new T.Mesh(new T.CylinderGeometry(.11, .11, .09, 24), woodDark);
  collar.rotation.z = Math.PI / 2; collar.position.x = .55; gavel.add(collar);
  gavel.position.set(-.5, .85, .45);
  s1.add(gavel);

  /* =======================  the tripod + camera  ===================== */
  /* one object: knocked off the bench, it falls to stage 2 and stays */
  const rig = new T.Group();
  const legs = new T.Group();
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + .4;
    const leg = new T.Mesh(new T.CylinderGeometry(.045, .032, 1.9, 14), steel);
    leg.position.set(Math.sin(a) * .28, .95, Math.cos(a) * .28);
    leg.rotation.set(Math.cos(a) * .17, 0, -Math.sin(a) * .17);
    leg.castShadow = true; legs.add(leg);
    const foot = new T.Mesh(new T.SphereGeometry(.055, 12, 10), rubber);
    foot.position.set(Math.sin(a) * .45, .02, Math.cos(a) * .45); legs.add(foot);
  }
  rig.add(legs);
  const spine = new T.Mesh(new T.CylinderGeometry(.06, .06, .5, 16), steel);
  spine.position.y = 2.05; rig.add(spine);
  const body = new T.Mesh(new T.BoxGeometry(.46, .96, .26), steelDark);
  body.position.y = 2.65; body.castShadow = true;
  const bevel = new T.Mesh(new T.BoxGeometry(.48, .92, .22), steelDark);
  bevel.position.y = 2.65; rig.add(body, bevel);
  [[0, .32, .14], [0, .32, -.14]].forEach(([x, y, z]) => {
    const barrel = new T.Mesh(new T.CylinderGeometry(.165, .185, .1, 28), steelDark);
    barrel.rotation.x = Math.PI / 2; barrel.position.set(x, 2.65 + y, z * 1.45); rig.add(barrel);
    const dome = new T.Mesh(new T.SphereGeometry(.16, 28, 20, 0, 6.3, 0, 1.3), glass);
    dome.position.set(x, 2.65 + y, z * 2.3); dome.rotation.x = z > 0 ? Math.PI / 2 : -Math.PI / 2;
    rig.add(dome);
  });
  const led = new T.Mesh(new T.CapsuleGeometry(.018, .09, 4, 8), new T.MeshBasicMaterial({ color: 0x27d3e0 }));
  led.rotation.z = Math.PI / 2; led.position.set(0, 2.3, .14); rig.add(led);
  rig.scale.setScalar(.62);
  rig.position.set(SIDE[0] * 1.5 + 1.8, .45, .1);
  scene.add(rig);

  /* the sweep it throws off while it is still looking around */
  const sweep = new T.Group(); scene.add(sweep);
  const rings = [0, 1, 2].map(i => {
    const r = new T.Mesh(new T.TorusGeometry(1, .012, 8, 96), new T.MeshBasicMaterial({ color: 0x5ad7e8, transparent: true, opacity: 0 }));
    r.rotation.x = Math.PI / 2; sweep.add(r); return r;
  });

  /* =======================  the boot  ================================ */
  function makeBoot() {
    const b = new T.Group();
    /* side profile, extruded and bevelled: z is forward, y is up */
    const sh = new T.Shape();
    sh.moveTo(-.42, .14);
    sh.lineTo(-.46, .50);
    sh.quadraticCurveTo(-.40, .72, -.33, .92);
    sh.lineTo(-.30, 1.26);
    sh.quadraticCurveTo(-.26, 1.33, -.08, 1.34);
    sh.lineTo(.16, 1.32);
    sh.quadraticCurveTo(.25, 1.30, .25, 1.18);
    sh.lineTo(.29, .60);
    sh.quadraticCurveTo(.40, .40, .66, .30);
    sh.quadraticCurveTo(.95, .23, 1.06, .19);
    sh.quadraticCurveTo(1.12, .17, 1.07, .14);
    sh.lineTo(-.42, .14);
    const bootGeo = new T.ExtrudeGeometry(sh, {
      depth: .46, bevelEnabled: true, bevelSize: .105, bevelThickness: .085, bevelSegments: 6, curveSegments: 20
    });
    bootGeo.rotateY(-Math.PI / 2);
    bootGeo.translate(-.25, 0, -.29);
    const upper = new T.Mesh(bootGeo, leather);
    upper.castShadow = upper.receiveShadow = true;

    const soleShape = new T.Shape();
    soleShape.moveTo(-.52, 0); soleShape.lineTo(1.10, 0);
    soleShape.lineTo(1.12, .1); soleShape.lineTo(-.50, .15); soleShape.lineTo(-.56, .02);
    const soleGeo = new T.ExtrudeGeometry(soleShape, { depth: .52, bevelEnabled: true, bevelSize: .06, bevelThickness: .035, bevelSegments: 3 });
    soleGeo.rotateY(-Math.PI / 2); soleGeo.translate(-.26, 0, -.30);
    const sole = new T.Mesh(soleGeo, rubber);
    sole.castShadow = sole.receiveShadow = true;

    const heel = new T.Mesh(new T.BoxGeometry(.56, .16, .42), rubber);
    heel.position.set(-.3, .07, 0); heel.rotation.y = Math.PI / 2; heel.castShadow = true;
    const cuff = new T.Mesh(new T.TorusGeometry(.27, .05, 10, 30), leather);
    cuff.rotation.x = Math.PI / 2; cuff.position.set(-.04, 1.33, 0); cuff.scale.set(1.22, 1.04, 1);
    const tongue = new T.Mesh(new T.BoxGeometry(.34, .46, .05), leather);
    tongue.position.set(.22, .95, 0); tongue.rotation.set(0, Math.PI / 2, 0); tongue.rotation.x = 0; tongue.rotation.z = .3;
    b.add(upper, sole, heel, cuff, tongue);
    const laceMat = new T.MeshStandardMaterial({ color: 0x241710, roughness: .95 });
    for (let i = 0; i < 5; i++) {
      const lace = new T.Mesh(new T.CylinderGeometry(.016, .016, .34, 8), laceMat);
      lace.rotation.set(0, 0, 0); lace.position.set(.24 - i * .03, .78 + i * .13, 0);
      b.add(lace);
      [-1, 1].forEach(sgn => {
        const eye = new T.Mesh(new T.TorusGeometry(.026, .009, 6, 12), steel);
        eye.position.set(.23 - i * .03, .78 + i * .13, sgn * .17); b.add(eye);
      });
    }
    return b;
  }
  const boot = makeBoot();
  boot.position.set(SIDE[1] * 1.5 + .5, STAGE[1] + .14, .35);
  boot.rotation.y = -1.22; scene.add(boot);

  const bootMate = makeBoot();   /* its pair, which never moves */
  bootMate.position.set(SIDE[2] * 1.5 - 1.75, STAGE[2] + .14, -.35);
  bootMate.rotation.y = -1.38; scene.add(bootMate);

  /* =======================  STAGE 3 — the candle  ==================== */
  const s3 = ledges[2];
  const shelf = new T.Mesh(new T.BoxGeometry(4.4, .22, 1.5), wood);
  shelf.position.set(.4, .25, 0); shelf.castShadow = shelf.receiveShadow = true; s3.add(shelf);

  const candle = new T.Group();
  const wax = new T.Mesh(new T.CylinderGeometry(.3, .32, .92, 32), waxMat);
  wax.position.y = .46; wax.castShadow = true;
  const drip = new T.Mesh(new T.CylinderGeometry(.33, .31, .1, 32), waxMat);
  drip.position.y = .9;
  const wick = new T.Mesh(new T.CylinderGeometry(.012, .012, .12, 6), new T.MeshStandardMaterial({ color: 0x14100b }));
  wick.position.y = .98;
  const flame = new T.Mesh(new T.SphereGeometry(.085, 16, 14), flameMat);
  flame.position.y = 1.1; flame.scale.set(1, 1.9, 1);
  const halo = new T.Mesh(new T.SphereGeometry(.2, 16, 12), new T.MeshBasicMaterial({ color: 0xff9a2e, transparent: true, opacity: .18 }));
  halo.position.y = 1.1; halo.scale.set(1, 1.6, 1);
  candle.add(wax, drip, wick, flame, halo);
  candle.position.set(SIDE[2] * 1.5 + .35, STAGE[2] + .36, .1);
  scene.add(candle);

  const candleLight = new T.PointLight(0xffa64a, 0, 11, 2);
  candleLight.position.set(candle.position.x, candle.position.y + 1.15, candle.position.z);
  candleLight.castShadow = true;
  candleLight.shadow.mapSize.set(512, 512); candleLight.shadow.bias = -0.002;
  scene.add(candleLight);

  /* the cord, strung between the two ledges, holding the sash furled */
  const cordMat = new T.MeshStandardMaterial({ color: 0x8a7558, roughness: .95 });
  const cord = new T.Mesh(new T.CylinderGeometry(.022, .022, 4.4, 8), cordMat);
  cord.rotation.z = Math.PI / 2;
  cord.position.set(SIDE[2] * 1.5 + 1.2, STAGE[2] + 1.62, .1);
  scene.add(cord);

  /* =======================  STAGE 4 — the sash  ====================== */
  const sashGroup = new T.Group();
  const SASH_W = 5.4, SASH_SEG = 40;
  const sashGeo = new T.PlaneGeometry(SASH_W, .62, SASH_SEG, 1);
  const sashMesh = new T.Mesh(sashGeo, sash);
  sashMesh.castShadow = true; sashGroup.add(sashMesh);
  sashGroup.position.set(SIDE[3] * 1.5 - .3, STAGE[3] + 2.5, .7);
  sashGroup.scale.x = 0.02;
  scene.add(sashGroup);
  const sashBase = sashGeo.attributes.position.array.slice();

  /* flash bulbs along the front of stage 4 */
  const flashes = [];
  for (let i = 0; i < 7; i++) {
    const l = new T.PointLight(0xdfe9ff, 0, 14, 2);
    l.position.set(SIDE[3] * 1.5 - 2.6 + i * .9, STAGE[3] + 1.1 + (i % 2) * .5, 2.6);
    scene.add(l); flashes.push(l);
  }

  /* the photographs */
  const picGeo = new T.BoxGeometry(.86, .022, 1.02);
  const picFaceGeo = new T.PlaneGeometry(.7, .66);
  const pics = [];
  for (let i = 0; i < 9; i++) {
    const g = new T.Group();
    const card = new T.Mesh(picGeo, paper); card.castShadow = card.receiveShadow = true;
    const face = new T.Mesh(picFaceGeo, new T.MeshStandardMaterial({
      color: new T.Color().setHSL(.08 + i * .02, .18, .22 + (i % 3) * .07), roughness: .3
    }));
    face.rotation.x = -Math.PI / 2; face.position.set(0, .013, -.13);
    g.add(card, face);
    g.userData = {
      from: new T.Vector3(SIDE[3] * 1.5 - 2.2 + Math.random() * 4.0, STAGE[3] + 3.4 + Math.random() * 1.4, .2 + Math.random() * .9),
      to:   new T.Vector3(SIDE[3] * 1.5 + .1 + (Math.random() - .5) * .5, STAGE[3] + .20 + i * .026, .1 + (Math.random() - .5) * .45),
      spin: (Math.random() - .5) * 5, tilt: (Math.random() - .5) * .5, t0: i * .055
    };
    g.position.copy(g.userData.from); g.visible = false;
    scene.add(g); pics.push(g);
  }

  /* =======================  STAGE 5 — the book  ====================== */
  const s5 = ledges[4];
  const plinth = new T.Mesh(new T.BoxGeometry(3.4, .2, 1.9), woodDark);
  plinth.position.set(.2, .24, 0); plinth.receiveShadow = plinth.castShadow = true; s5.add(plinth);

  const book = new T.Group();
  const back = new T.Mesh(new T.BoxGeometry(2.1, .09, 1.5), new T.MeshPhysicalMaterial({ color: 0x6a1f22, roughness: .62, clearcoat: .3, sheen: .6, sheenColor: new T.Color(0xaa5555) }));
  back.castShadow = back.receiveShadow = true;
  const pages = new T.Mesh(new T.BoxGeometry(2.0, .3, 1.42), paper);
  pages.position.y = .2; pages.castShadow = pages.receiveShadow = true;
  const lidPivot = new T.Group(); lidPivot.position.set(-1.05, .36, 0);
  const lid = new T.Mesh(new T.BoxGeometry(2.1, .09, 1.5), back.material);
  lid.position.set(1.05, 0, 0); lid.castShadow = true; lidPivot.add(lid);
  book.add(back, pages, lidPivot);
  book.position.set(SIDE[4] * 1.5 + .35, STAGE[4] + .36, .05);
  book.rotation.y = -.26;
  scene.add(book);

  /* the bookmark is the top photograph, so it is one of the pics */
  const mark = pics[pics.length - 1];

  /* ---------- lights that travel with the camera ---------- */
  const key = new T.SpotLight(0xfff2e2, 620, 30, .82, .62, 2);
  key.castShadow = true;
  key.shadow.mapSize.set(1536, 1536);
  key.shadow.camera.near = 1; key.shadow.camera.far = 22; key.shadow.bias = -0.0015;
  key.shadow.radius = 3;
  scene.add(key, key.target);

  const rim = new T.DirectionalLight(0x7f96c8, 1.1);
  scene.add(rim, rim.target);

  const fill = new T.PointLight(0xffd7b0, 70, 20, 2);
  scene.add(fill);

  const sky = new T.HemisphereLight(0x7f94bc, 0x120d0a, .2);
  scene.add(sky);

  /* ---------- the timeline ----------
     The camera descends the rig continuously, dwelling for a moment at
     each ledge. Every action is timed against that descent, so whatever
     is moving is always the thing in front of you. */
  const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const span = (t, a, b) => clamp01((t - a) / (b - a));
  const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const smooth = u => u * u * u * (u * (u * 6 - 15) + 10);
  const easeOut = u => 1 - Math.pow(1 - u, 3);
  const easeIn = u => u * u;
  const drop = u => u < .82 ? easeIn(u / .82) : 1 - Math.sin((u - .82) / .18 * Math.PI) * .055;
  const lerp = (a, b, u) => a + (b - a) * u;

  const N = STAGE.length;
  const tmpV = new T.Vector3();
  const focus = new T.Vector3(SIDE[0] * 1.5, .6, 0);   /* what the camera is watching */
  const want = new T.Vector3();
  let clock = 0, primed = false;

  /* the camera watches whichever object the reaction is in right now, so the
     descent is one unbroken move rather than five separate shots */
  function focusAt(t) {
    /* whichever object the reaction is in — never a point between two of
       them, because the handovers are physically adjacent anyway */
    if (t < .125)      want.set(SIDE[0] * 1.5 - .25, .95, .25);                                  /* the gavel */
    else if (t < .30)  want.set(rig.position.x + .1, rig.position.y + .95, rig.position.z);      /* the tripod */
    else if (t < .445) want.set(boot.position.x + .1, boot.position.y + .55, boot.position.z);   /* the boot */
    else if (t < .54)  want.set(candle.position.x - .25, candle.position.y + .95, candle.position.z);
    else if (t < .63)  want.set(sashGroup.position.x + .2, sashGroup.position.y - .05, sashGroup.position.z);
    else if (t < .77)  want.set(SIDE[3] * 1.5 + .1, STAGE[3] + 1.25, .5);                        /* the pile */
    else if (t < .90)  want.set(mark.position.x, mark.position.y + .35, mark.position.z);        /* the bookmark */
    else               want.set(book.position.x, book.position.y + .5, book.position.z);
    return want;
  }

  function place(t, dt) {
    const w = focusAt(t);
    /* a little lag, so the camera feels carried rather than glued */
    const k = primed ? Math.min(1, dt * 7) : 1; primed = true;
    focus.lerp(w, k);

    camera.position.set(focus.x * .45 + Math.sin(clock * .2) * .06, focus.y + 1.5, 8.6);
    camera.lookAt(focus.x * .82, focus.y - .25, -.2);

    key.position.set(focus.x * .4 + 4.4, focus.y + 5.4, 5.6);
    key.target.position.copy(focus); key.target.position.y -= .6;
    rim.position.set(focus.x - 8, focus.y + 3.2, -6);
    rim.target.position.copy(focus);
    fill.position.set(focus.x - 2.6, focus.y + 1.0, 4.8);
    scene.fog.near = 11; scene.fog.far = 34;
  }

  function frame(t, dt) {
    clock += dt;

    /* ---- 01 the gavel strikes, rebounds, and goes over ---- */
    const g = span(t, .015, .13);
    let ga;
    if (g < .44)      ga = lerp(-1.05, 0, easeIn(g / .44));
    else if (g < .56) ga = lerp(0, -.3, easeOut((g - .44) / .12));
    else              ga = lerp(-.3, .66, ease((g - .56) / .44));
    gavel.rotation.z = ga;
    gavel.rotation.y = lerp(0, -.2, span(t, .08, .13));

    /* ---- the tripod is knocked off and falls to the next ledge ---- */
    const fall = span(t, .135, .245);
    const x0 = SIDE[0] * 1.5 + 1.8, x1 = SIDE[1] * 1.5 - .35;
    rig.position.x = lerp(x0, x1, easeOut(fall));
    rig.position.y = lerp(.45, STAGE[1] + .5, drop(fall));
    rig.position.z = lerp(.1, .5, fall);
    rig.rotation.z = lerp(0, -1.45, easeOut(fall));
    rig.rotation.x = lerp(0, .18, fall);
    rig.rotation.y = lerp(0, .55, fall);

    /* the sweep it throws while it is upright and still looking round */
    const look = span(t, .25, .36);
    sweep.position.set(rig.position.x + .3, rig.position.y + 1.1, rig.position.z + .2);
    rings.forEach((r, i) => {
      const u = clamp01(look * 3.1 - i * .5), k = u % 1;
      r.scale.setScalar(.3 + k * 3.4);
      r.material.opacity = (look > .02 && look < .98) ? Math.sin(k * Math.PI) * .45 : 0;
    });

    /* ---- the boot takes the weight, then goes over the edge ---- */
    const land = span(t, .23, .29);
    const bf = span(t, .345, .445);
    const bx0 = SIDE[1] * 1.5 + .5, bx1 = SIDE[2] * 1.5 - .6;
    boot.position.x = lerp(bx0, bx1, easeOut(bf));
    boot.position.y = lerp(STAGE[1] + .14 - Math.sin(land * Math.PI) * .06, STAGE[2] + .14, drop(bf));
    boot.position.z = lerp(.35, .05, bf);
    boot.rotation.z = Math.sin(bf * Math.PI) * -2.0;
    boot.rotation.x = Math.sin(bf * Math.PI) * .55;
    boot.rotation.y = lerp(-1.22, -1.46, bf);

    /* ---- the boot shoves the candle into the cord ---- */
    const shove = span(t, .45, .505);
    boot.position.x += easeOut(shove) * .66;
    candle.position.x = SIDE[2] * 1.5 + .35 + easeOut(shove) * .8;
    candle.rotation.z = Math.sin(shove * Math.PI) * -.3;

    const lit = span(t, .33, .42);
    const flick = .88 + Math.sin(clock * 10.7) * .07 + Math.sin(clock * 23.3) * .045;
    flame.scale.set(flick, 1.9 * (2 - flick), flick);
    flame.visible = halo.visible = lit > 0;
    halo.material.opacity = .2 * lit * flick;
    candleLight.intensity = lit * 34 * flick;
    candleLight.position.set(candle.position.x, candle.position.y + 1.15, candle.position.z);

    /* ---- the cord burns through ---- */
    const burn = span(t, .495, .545);
    cord.scale.x = Math.max(.0001, 1 - burn);
    cord.visible = burn < .995;

    /* ---- the sash falls to the next ledge and unfurls ---- */
    const sd = span(t, .525, .615);
    sashGroup.position.y = lerp(STAGE[2] + 1.5, STAGE[3] + 2.35, easeIn(sd));
    sashGroup.position.x = lerp(SIDE[2] * 1.5 + 1.0, SIDE[3] * 1.5 - .3, easeOut(sd));
    sashGroup.scale.x = lerp(.02, 1, easeOut(span(t, .60, .70)));
    const pos = sashGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx = sashBase[i * 3], by = sashBase[i * 3 + 1];
      pos.setXYZ(i, bx, by, Math.sin(bx * 1.5 + clock * 2.1) * .16 + Math.sin(bx * .7 - clock * 1.2) * .09);
    }
    pos.needsUpdate = true; sashGeo.computeVertexNormals();

    /* ---- the flashes ---- */
    const show = span(t, .635, .735);
    flashes.forEach((l, i) => {
      const u = clamp01(show * 7.5 - i * .72) % 1;
      l.intensity = (show > .01 && show < .99) ? Math.pow(Math.max(0, Math.sin(u * Math.PI)), 7) * 1500 : 0;
    });

    /* ---- the photographs rain onto the plinth ---- */
    pics.forEach((p, i) => {
      const d = p.userData, last = i === pics.length - 1;
      const u = span(t, .63 + d.t0, .73 + d.t0);
      p.visible = u > .001;
      if (!p.visible) return;
      const a = d.from, b = d.to;
      p.position.set(lerp(a.x, b.x, easeOut(u)), lerp(a.y, b.y, drop(u)), lerp(a.z, b.z, u));
      p.rotation.set(d.tilt * (1 - u) * 2, d.spin * (1 - u) + d.tilt, d.tilt * (1 - u));
      if (last) {
        /* the top one carries on down and lands in the book as a bookmark */
        const sl = span(t, .765, .885);
        if (sl > 0) {
          p.position.set(
            lerp(b.x, book.position.x + .34, easeOut(sl)),
            lerp(b.y, book.position.y + .24, drop(sl)),
            lerp(b.z, book.position.z + .06, sl));
          p.rotation.set(lerp(0, -1.08, sl), lerp(d.tilt, -.26, sl), lerp(0, .18, sl));
          p.scale.setScalar(lerp(1, .74, sl));
        }
      }
    });

    /* ---- the book closes ---- */
    lidPivot.rotation.z = lerp(2.42, .055, ease(span(t, .90, .985)));

    /* and only now, with everything where it belongs, point the camera */
    place(t, dt);
  }

  function resize(w, h) {
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  function render() { renderer.render(scene, camera); }
  function dispose() { renderer.dispose(); pmrem.dispose(); }

  return { frame, render, resize, dispose, renderer };
}
