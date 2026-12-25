import {
  WebGLRenderer, Scene, PerspectiveCamera, Fog, HemisphereLight, DirectionalLight, PointLight, Group, Mesh, InstancedMesh, Object3D,
  BufferGeometry, BufferAttribute, PlaneGeometry, BoxGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, CircleGeometry, ShapeGeometry, ExtrudeGeometry, Shape,
  MeshStandardMaterial, MeshBasicMaterial, PointsMaterial, Points, TextureLoader, SRGBColorSpace, CanvasTexture, Color, Vector3, PCFShadowMap, DoubleSide,
} from 'three';

const GAP = 60;          // distance between stops along the ridge
const INK = 0x1b4453, TEAL = 0x2fd6d0, SNOW = 0xffffff, RED = 0xe2452a, GOLD = 0xf2b01e, WOOD = 0x8a5a36;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;

// repeatable noise
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j);
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
};
const ridge = (x, y) => { let s = 0, a = .55; for (let k = 0; k < 4; k++) { s += a * (1 - Math.abs(noise(x, y) * 2 - 1)); x = x * 2.07 + 5; y = y * 2.07 + 9; a *= .48; } return s; };
const height = (x, z) => {
  const near = (noise(x * .16, z * .16) - .5) * .9 * smooth(6, 14, Math.hypot((((x + GAP / 2) % GAP) + GAP) % GAP - GAP / 2, z));
  const back = smooth(-16, -95, z), r = ridge(x * .021, z * .024);
  return near + back * Math.max(0, r - .42) * 80 * (1 - .72 * Math.exp(-(((x + 13 + z * .05) / 27) ** 2))) - smooth(13, 34, z) * 12;
};

const dot = (() => { // soft round snowflakes and sparks
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(16, 16, 14, 0, 7); x.fill();
  return new CanvasTexture(c);
})();
const mat = (color, o) => new MeshStandardMaterial({ color, roughness: .85, flatShading: true, ...o });
const solid = (geo, material, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, material); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const box = (w, h, d, material, x, y, z) => solid(new BoxGeometry(w, h, d), material, x, y, z);

function terrain(count) {
  const w = GAP * count + 210, d = 176, geo0 = new PlaneGeometry(w, d, Math.round(w / 2.6), Math.round(d / 2.6)).rotateX(-Math.PI / 2).translate(GAP * (count - 1) / 2, 0, -58);
  const p = geo0.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + (hash(i, 1) - .5) * 1.2, z = p.getZ(i) + (hash(i, 2) - .5) * 1.2;
    p.setXYZ(i, x, height(x, z), z);
  }
  const geo = geo0.toNonIndexed(); geo.computeVertexNormals();
  const q = geo.attributes.position, col = new Float32Array(q.count * 3);
  const snow = new Color(0xe3f1f6), rock = new Color(0x2c4d5c), c = new Color();
  for (let i = 0; i < q.count; i += 3) {
    const a = new Vector3().fromBufferAttribute(q, i), b = new Vector3().fromBufferAttribute(q, i + 1), e = new Vector3().fromBufferAttribute(q, i + 2);
    const up = Math.abs(b.sub(a).cross(e.sub(a)).normalize().y);
    const bare = a.z < -26 ? 1 - smooth(.5, .74, up + (hash(i, 3) - .5) * .18) : 0;
    c.copy(snow).lerp(rock, bare);
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  geo.setAttribute('color', new BufferAttribute(col, 3));
  const m = new Mesh(geo, mat(0xffffff, { vertexColors: true, roughness: 1 }));
  m.receiveShadow = true;
  return m;
}

function pines(count) {
  const n = 46 * count, g = new Group(), dummy = new Object3D();
  const layers = [[1.5, 2.6, 1.7], [1.15, 2.2, 3.1], [.75, 1.8, 4.4]].map(([r, h, y]) => new InstancedMesh(new ConeGeometry(r, h, 7).translate(0, y, 0), mat(0x1c4348), n));
  const caps = new InstancedMesh(new ConeGeometry(.5, 1.15, 7).translate(0, 4.78, 0), mat(SNOW), n);
  const trunk = new InstancedMesh(new CylinderGeometry(.2, .26, 1, 6).translate(0, .4, 0), mat(WOOD), n);
  for (let i = 0; i < n; i++) {
    const x = hash(i, 11) * (GAP * count + 40) - 45, z = -13 - hash(i, 12) ** 1.5 * 26, s = .7 + hash(i, 13) * .9;
    const stop = Math.abs((((x + GAP / 2) % GAP) + GAP) % GAP - GAP / 2) < 15 && z > -19;
    dummy.position.set(x, height(x, z) - .2, z); dummy.scale.setScalar(stop ? .001 : s); dummy.rotation.y = i; dummy.updateMatrix();
    for (const m of [...layers, caps, trunk]) m.setMatrixAt(i, dummy.matrix);
  }
  g.add(...layers, caps, trunk);
  return g;
}

function flags(from, to, sag, n) {
  const g = new Group(), colors = [0x2467b0, 0xffffff, 0xd8352a, 0x2f8f4e, 0xf4c022].map((c) => new MeshStandardMaterial({ color: c, side: DoubleSide, roughness: .9 }));
  const at = (t) => new Vector3().lerpVectors(from, to, t).setY(mix(from.y, to.y, t) - Math.sin(Math.PI * t) * sag);
  const cord = mat(0xf3e9da), list = [];
  for (let i = 0; i < n; i++) {
    const a = at(i / n), b = at((i + 1) / n), len = a.distanceTo(b);
    const s = new Mesh(new CylinderGeometry(.025, .025, len, 4), cord);
    s.position.lerpVectors(a, b, .5); s.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), b.clone().sub(a).normalize()); g.add(s);
    const f = new Mesh(new PlaneGeometry(len * .84, len * .84 * 1.05, 3, 3).translate(0, -len * .45, 0), colors[i % 5]);
    f.position.copy(s.position); f.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); f.castShadow = true; g.add(f); list.push(f);
  }
  return { group: g, tick: (t) => list.forEach((f, i) => { f.rotation.x = .28 + Math.sin(t * 2.1 + i * .7) * .22 + Math.sin(t * 3.7 + i) * .08; }) };
}

const pole = (x, z, h) => solid(new CylinderGeometry(.09, .14, h, 6), mat(WOOD), x, h / 2, z);

// ---------- stops
function peak(x, z, r, h, seed) {        // one snow-capped mountain of the range the yeti is forging
  const g = new Group(), rows = 5, n = 9, at = (k, i) => {
    const q = k / rows, a = (i % n) / n * 6.283 + seed, w = r * (1 - q) * (1 + (hash(i % n, seed + k) - .5) * .42);
    return [Math.cos(a) * w, q * h, Math.sin(a) * w * .72];
  };
  const p = [], c = [], rock = new Color(0x1d4250), snow = new Color(0xf2fbfd);
  const face = (u, v, w, k, i) => { p.push(...u, ...v, ...w); const f = k === rows - 1 || (k === rows - 2 && hash(i, seed) > .3) ? snow : rock; for (let j = 0; j < 3; j++) c.push(f.r, f.g, f.b); };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) {
    face(at(k, i), at(k + 1, i), at(k, i + 1), k, i);
    if (k < rows - 1) face(at(k + 1, i), at(k + 1, i + 1), at(k, i + 1), k, i + 7);
  }
  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); geo.setAttribute('color', new BufferAttribute(new Float32Array(c), 3)); geo.computeVertexNormals();
  g.add(solid(geo, mat(0xffffff, { vertexColors: true, side: DoubleSide }))); g.position.set(x, -.12, z);
  return g;
}

function hero(data) {
  const g = new Group(), skin = mat(0xffffff, { vertexColors: true, roughness: .6, metalness: .05 });
  const part = ({ p, i, light }, z = 0) => {      // navy, with the logo's white patches of fur
    const flat = new BufferGeometry(); flat.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); flat.setIndex(i);
    const geo = flat.toNonIndexed(), c = new Float32Array(i.length * 3), pale = new Set(light), dark = new Color(INK), fur = new Color(0xe8f3f6);
    for (let k = 0; k < i.length; k++) (pale.has(Math.floor(k / 3)) ? fur : dark).toArray(c, k * 3);
    geo.setAttribute('color', new BufferAttribute(c, 3)); geo.computeVertexNormals();
    return solid(geo, skin, 0, 0, z);
  };
  const yeti = new Group(), arms = new Group(); arms.position.fromArray(data.shoulder);
  yeti.add(part(data.body), arms); g.add(yeti);
  arms.add(part(data.near, .92), part(data.far, -.92));
  const hammer = new Group(); hammer.position.set(2.86, -1.92, .1); hammer.rotation.z = -1.16;   // lies across both hands
  hammer.add(solid(new CylinderGeometry(.13, .15, 3.1, 8), mat(0x6d5442), 0, 0, 0), box(1.75, .82, .82, mat(0x8fa7b1, { roughness: .35, metalness: .5 }), .06, 1.35, 0), box(.2, .92, .92, mat(0x4c6673, { metalness: .4 }), .88, 1.35, 0), box(.2, .92, .92, mat(0x4c6673, { metalness: .4 }), -.76, 1.35, 0));
  arms.add(hammer);
  const range = new Group(), main = peak(3.12, 0, 2.9, 3.2, 3.1); range.add(main, peak(5.1, -.7, 2.0, 1.95, 1.2), peak(1.35, -1.5, 1.5, 1.45, 5.7)); g.add(range);
  const glow = new PointLight(TEAL, 0, 20, 1.5); glow.position.set(3.7, 3.7, 1.9); g.add(glow);

  // the four-pointed spark from the logo
  const star = new Shape(); star.moveTo(0, 1); star.quadraticCurveTo(.12, .12, .72, 0); star.quadraticCurveTo(.12, -.12, 0, -1); star.quadraticCurveTo(-.12, -.12, -.72, 0); star.quadraticCurveTo(-.12, .12, 0, 1);
  const spark = new Mesh(new ShapeGeometry(star, 6), new MeshBasicMaterial({ color: 0x6ff0ea, fog: false, toneMapped: false, side: DoubleSide })); g.add(spark);

  const N = 60, pos = new Float32Array(N * 3).fill(-99), seeds = Array.from({ length: N }, (_, i) => ({ a: hash(i, 21) * 6.283, up: 2.5 + hash(i, 22) * 6.5, out: 1 + hash(i, 23) * 4.4 }));
  const sg = new BufferGeometry(); sg.setAttribute('position', new BufferAttribute(pos, 3));
  const sparks = new Points(sg, new PointsMaterial({ color: 0x63e6e2, size: .17, map: dot, alphaTest: .5, fog: false })); sparks.frustumCulled = false; g.add(sparks);
  const disc = new Mesh(new CircleGeometry(17, 64), new MeshBasicMaterial({ color: 0xd9eceb, fog: false, toneMapped: false })); disc.position.set(-17, 27, -138); g.add(disc);

  const PERIOD = 2.3, HIT = .64;   // the hammer lands at 64% of each swing
  return { group: g, tick(t) {
    const u = (t / PERIOD) % 1, up = .8;
    const a = u < .5 ? up * smooth(.04, .48, u) : u < HIT ? up * (1 - ((u - .5) / (HIT - .5)) ** 2.4) : Math.max(0, Math.sin((u - HIT) * 22)) * .07 * (1 - smooth(HIT, .9, u));
    arms.rotation.z = a;
    yeti.rotation.z = -.03 + a * .055; yeti.scale.y = 1 + Math.sin(t * 1.4) * .005;
    const since = ((u - HIT + 1) % 1) * PERIOD, flash = Math.exp(-since * 3.2);
    glow.intensity = 7 + flash * 30;
    main.scale.y = 1 - Math.exp(-since * 9) * .035;
    spark.position.set(4.35 + since * .22, 4.0 + since * .35, .6); spark.rotation.z = -.35; spark.scale.setScalar(.16 + flash * .62);
    for (let i = 0; i < N; i++) {
      const s = seeds[i], y = 3.2 + s.up * since - 7.5 * since * since;
      if (since > 1.5 || y < 0) pos[i * 3 + 1] = -99;
      else { pos[i * 3] = 3.3 + Math.cos(s.a) * s.out * since; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.sin(s.a) * s.out * since; }
    }
    sg.attributes.position.needsUpdate = true;
  } };
}

let repaint = () => {};     // asks for a new picture when motion is off
function phone(src) {
  const g = new Group(), r = .34, w = 3.3, h = 7.0;
  const rounded = (w, h, r) => { const s = new Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  g.add(solid(new ExtrudeGeometry(rounded(w, h, r), { depth: .22, bevelSize: .05, bevelThickness: .05, bevelSegments: 2 }), new MeshStandardMaterial({ color: 0x0c171d, roughness: .35, metalness: .4 }), 0, 0, -.27));
  const tex = new TextureLoader().load(src, (t) => {         // fill the glass, keeping the top of the picture
    const want = 3.12 / 6.76, got = t.image.width / t.image.height;
    if (got > want) { t.repeat.x = want / got; t.offset.x = (1 - t.repeat.x) / 2; } else { t.repeat.y = got / want; t.offset.y = 1 - t.repeat.y; }
    repaint();
  });
  tex.colorSpace = SRGBColorSpace; tex.anisotropy = 8;
  const glass = new Mesh(new PlaneGeometry(3.12, 6.76), new MeshBasicMaterial({ map: tex, toneMapped: false, fog: false })); glass.position.z = .02;
  g.add(glass);
  return g;
}

// A browser window whose page is laid tile by tile, then turns into the next sample website.
function website() {
  const g = new Group(), W = 11.4, H = 7.6, cols = 5, rows = 4, win = new Group(); win.position.set(-.4, 5.1, -1.2); win.rotation.y = -.1; g.add(win);
  const frame = mat(0x0b1b23, { roughness: .4, metalness: .3 });
  win.add(box(W + .5, H + 1.35, .3, frame, 0, .42, -.25), box(W + .5, .9, .1, mat(0xdfeaee), 0, H / 2 + .62, -.05), box(6.2, .46, .06, mat(0xffffff), .5, H / 2 + .62, .03));
  [0x0f8f99, 0x7fb4c2, 0x2a5566].forEach((c, i) => { const d = solid(new CylinderGeometry(.15, .15, .06, 20).rotateX(Math.PI / 2), mat(c), -W / 2 + .3 + i * .48, H / 2 + .62, .04); win.add(d); });
  win.add(box(.5, 1.6, .5, frame, -3.4, -H / 2 - .7, -.6), box(.5, 1.6, .5, frame, 3.4, -H / 2 - .7, -.6));
  const pages = ['restaurant', 'clinic', 'shop'].map((n) => {
    const t = new TextureLoader().load(`/products/sample-${n}.webp`, () => repaint()); t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    return new MeshBasicMaterial({ map: t, toneMapped: false, fog: false, side: DoubleSide });
  });
  const tiles = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const geo = new PlaneGeometry(W / cols, H / rows), uv = geo.attributes.uv;
    for (let k = 0; k < 4; k++) uv.setXY(k, (c + uv.getX(k)) / cols, 1 - (r + 1 - uv.getY(k)) / rows);
    const m = new Mesh(geo, pages[0]); m.userData = { x: (c + .5) * W / cols - W / 2, y: H / 2 - (r + .5) * H / rows, i: r * cols + c, d: c + r }; win.add(m); tiles.push(m);
  }
  const ph = phone('/products/sample-phone.webp'); ph.scale.setScalar(.72); g.add(ph);
  return { group: g, tick(t, k) {
    const HOLD = 5.2, n = Math.floor(t / HOLD), u = t - n * HOLD, built = clamp(k * 1.3) * (tiles.length + 4);
    for (const m of tiles) {
      const { x, y, i, d } = m.userData, q = smooth(i, i + 4, built), turn = smooth(0, .55, u - 3.6 - d * .11), half = turn < .5;
      m.visible = q > .01; m.material = pages[(half ? n : n + 1) % 3];
      m.position.set(x + (1 - q) * (hash(i, 51) - .5) * 9, y + (1 - q) * 7, .04 + (1 - q) * 7 + Math.sin(turn * Math.PI) * .5);
      m.rotation.set((1 - q) * 2.2, half ? turn * Math.PI : (turn - 1) * Math.PI, (1 - q) * (hash(i, 52) - .5) * 2);
    }
    ph.position.set(5.9, 3.4 + Math.sin(t * .9) * .12, 3.2); ph.rotation.set(-.03, -.26 + Math.sin(t * .6) * .06, .03);
  } };
}

function construction(src) {
  const g = new Group(), floors = [], tower = new Group(); tower.position.set(-1.6, 0, -3.2); g.add(tower);
  const slab = mat(0xe9e2d6), glass = mat(0x2a5566, { roughness: .3 }), lit = mat(0xffd9a0, { emissive: 0xffb45e, emissiveIntensity: .85 }), column = mat(0xc9bfae), work = mat(RED);
  tower.add(box(7.4, .5, 6.4, mat(0xb9b0a1), 0, .1, 0));
  for (let i = 0; i < 7; i++) {
    const f = new Group();
    f.add(box(6.4, .28, 5.4, slab, 0, 1.46, 0));
    for (const x of [-2.8, 0, 2.8]) for (const z of [-2.3, 2.3]) f.add(box(.3, 1.34, .3, column, x, .66, z));
    if (i < 5) { f.add(box(5.7, 1.3, 4.5, glass, 0, .66, 0)); for (let k = 0; k < 4; k++) if (hash(i, k + 40) > .42) f.add(box(1.0, .84, .06, lit, -2.1 + k * 1.4, .66, 2.26)); } else for (let k = 0; k < 4; k++) f.add(box(.09, 1.3, .09, work, -2.1 + k * 1.4, .66, 2.55));
    tower.add(f); floors.push(f);
  }
  // crane
  const steel = mat(GOLD), crane = new Group(); crane.position.set(5.0, 0, -5.2);
  for (const [x, z] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) crane.add(box(.13, 14, .13, steel, x, 7, z));
  for (let i = 0; i < 11; i++) { const b = box(1.25, .09, .09, steel, 0, .8 + i * 1.25, .4); b.rotation.z = i % 2 ? .75 : -.75; crane.add(b); }
  const jib = new Group(); jib.position.y = 14;
  jib.add(box(13.5, .16, .16, steel, -4.6, .5, .3), box(13.5, .16, .16, steel, -4.6, .5, -.3), box(.8, 1.1, .8, mat(0xf6f1e6), .2, .1, 0), box(1.6, 1.1, 1, mat(0x5d6f78), 2.4, .1, 0), box(.14, 2.4, .14, steel, 0, 1.7, 0));
  const stay = box(9.2, .06, .06, steel, -4.4, 1.7, 0); stay.rotation.z = .24; jib.add(stay);
  const cable = box(.05, 1, .05, mat(0x333333), -8.4, 0, 0), load = box(1.9, .3, 1.3, slab, -8.4, 0, 0); jib.add(cable, load); crane.add(jib); g.add(crane);
  const site = [[-6.5, .35, 2.4, .7], [-5.7, .35, 2.7, .7], [-6.1, 1.05, 2.55, .7], [6.2, .3, 1.4, .6]].map(([x, y, z, s]) => box(s, s, s, mat(0xc9a06a), x, y, z)); g.add(...site);
  let ph; if (src) { ph = phone(src); g.add(ph); }
  return { group: g, tick(t, k) {
    const built = clamp(k * 1.25) * 7;
    floors.forEach((f, i) => { const q = smooth(i, i + 1, built); f.visible = q > .01; f.position.y = .35 + i * 1.6 + (1 - q) * 4; f.scale.setScalar(mix(.6, 1, q)); });
    jib.rotation.y = Math.sin(t * .28) * .5 - .12;
    const drop = 2.1 + Math.sin(t * .5) * .7; cable.scale.y = drop; cable.position.y = .4 - drop / 2; load.position.y = .3 - drop;
    if (ph) { ph.position.set(4.6, 4.5 + Math.sin(t * .9) * .14, 4.2); ph.rotation.set(-.03, -.2 + Math.sin(t * .6) * .07, .02); }
  } };
}

function archery(src) {
  const g = new Group(), butt = new Group();
  const rings = [[3.5, 0xf6f3ea], [2.8, 0x1a1f22], [2.1, 0x2d8fc4], [1.4, RED], [.7, GOLD]];
  const straw = solid(new CylinderGeometry(3.9, 3.9, .9, 40), mat(0xd9b36c), 0, 0, -.5); straw.rotation.x = Math.PI / 2; butt.add(straw);
  rings.forEach(([r, c], i) => { const m = solid(new CylinderGeometry(r, r, .06, 48), mat(c, { flatShading: false }), 0, 0, i * .05); m.rotation.x = Math.PI / 2; butt.add(m); });
  butt.position.y = 5.2; butt.rotation.x = -.1; g.add(butt);
  const wood = mat(WOOD);
  for (const x of [-1, 1]) { const l = box(.36, 9.6, .36, wood, x * 2.7, 4.4, -1.1); l.rotation.z = x * .19; g.add(l); }
  const back = box(.36, 9.4, .36, wood, 0, 4.2, -3); back.rotation.x = .42; g.add(back, box(6.2, .34, .5, wood, 0, 1.4, -.75));
  const shaft = mat(0x27343b), feather = mat(RED, { side: DoubleSide }), tip = mat(0xcfd6da);
  const hits = [[.18, .12], [-.95, .75], [1.25, -.55], [-.3, -1.25]], arrows = hits.map(([x, y]) => {
    const a = new Group(), s = solid(new CylinderGeometry(.055, .055, 4.2, 6).rotateX(Math.PI / 2), shaft, 0, 0, 2.0); a.add(s, solid(new ConeGeometry(.11, .4, 6).rotateX(-Math.PI / 2), tip, 0, 0, -.15));
    for (let k = 0; k < 3; k++) { const f = new Mesh(new PlaneGeometry(.34, .9).rotateX(Math.PI / 2).translate(.2, 0, 3.6), feather); f.rotation.z = k * 2.094; a.add(f); }
    a.userData = { x, y }; butt.add(a); return a;
  });
  let ph; if (src) { ph = phone(src); g.add(ph); ph.position.set(-6, 4.5, 3); ph.rotation.y = .3; }
  const f = flags(new Vector3(-13, 9, -9), new Vector3(12, 10.5, -11), 2.2, 20); g.add(f.group, pole(-13, -9, 9.1), pole(12, -11, 10.6));
  return { group: g, tick(t, k) {
    const cycle = t % 11;
    arrows.forEach((a, i) => {
      const since = cycle - i * 1.7 - .4, fly = clamp(since / .42), { x, y } = a.userData;
      a.visible = since > 0 && cycle < 10.4 && k > .5;
      a.position.set(x + (1 - fly) * 9, y + (1 - fly) * 1.6 + Math.sin(fly * Math.PI) * .9, .25 + (1 - fly) * 30);
      const wobble = since > .42 ? Math.exp(-(since - .42) * 5) * Math.sin(since * 48) * .07 : 0;
      a.rotation.set(wobble - .03, .06 + (1 - fly) * .24, 0);
    });
    const last = arrows.reduce((m, a, i) => { const s = cycle - i * 1.7 - .82; return s > 0 && s < m ? s : m; }, 9);
    butt.rotation.x = -.1 - Math.exp(-last * 6) * .035;
    f.tick(t);
  } };
}

function blocks(src) {
  const g = new Group(), colors = [INK, 0x0f8f99, 0xb9d3dc, 0x2f6f86, SNOW], list = [];
  for (let i = 0; i < 17; i++) {
    const lvl = i < 8 ? 0 : i < 13 ? 1 : i < 16 ? 2 : 3, k = [0, 8, 13, 16][lvl], n = [8, 5, 3, 1][lvl], a = (i - k) / n * 6.283 + lvl * .4, r = [3.4, 2.1, 1.25, 0][lvl];
    const b = box(1.9, 1.9, 1.9, mat(colors[(i * 3 + lvl) % 5]), Math.cos(a) * r, .95 + lvl * 1.92, Math.sin(a) * r); b.rotation.y = -a; b.userData = { y: b.position.y, a }; g.add(b); list.push(b);
  }
  const ring = solid(new TorusGeometry(4.7, .07, 6, 60).rotateX(Math.PI / 2), mat(TEAL, { emissive: TEAL, emissiveIntensity: .5 }), 0, 5, 0); g.add(ring);
  let ph; if (src) { ph = phone(src); g.add(ph); ph.position.set(5, 4.4, 3.8); ph.rotation.y = -.25; }
  return { group: g, tick(t, k) {
    const b = clamp(k * 1.25) * list.length;
    list.forEach((m, i) => { const q = smooth(i, i + 1.5, b); m.visible = q > .01; m.position.y = m.userData.y + (1 - q) * 6; m.rotation.y = -m.userData.a + (1 - q) * 2; });
    ring.position.y = 4.6 + Math.sin(t * .8) * 1.6; ring.rotation.z = Math.sin(t * .6) * .12;
  } };
}

function stars() {
  const p = [];
  for (let i = 0; i < 420; i++) { const a = -.9 + hash(i, 41) * 1.8, up = .1 + hash(i, 42) ** 1.4 * .8; p.push(Math.sin(a) * 210, up * 130, -Math.cos(a) * 170); }
  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  const m = new Points(geo, new PointsMaterial({ color: 0xcfeff2, size: 2.2, map: dot, sizeAttenuation: false, transparent: true, opacity: .75, depthWrite: false, fog: false })); m.frustumCulled = false;
  return m;
}

function snowfall() {
  const N = innerWidth < 700 ? 260 : 520, p = new Float32Array(N * 3);
  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(p, 3));
  const m = new Points(geo, new PointsMaterial({ color: 0xffffff, size: .14, map: dot, transparent: true, opacity: .85, depthWrite: false })); m.frustumCulled = false;
  return { points: m, tick(t, cx) {
    for (let i = 0; i < N; i++) {
      p[i * 3] = cx - 26 + (hash(i, 31) * 52 + t * .9 + Math.sin(t * .7 + i) * .5) % 52;
      p[i * 3 + 1] = 20 - (hash(i, 32) * 22 + t * (.9 + hash(i, 33) * .8)) % 22;
      p[i * 3 + 2] = -14 + hash(i, 34) * 30;
    }
    geo.attributes.position.needsUpdate = true;
  } };
}

const KINDS = { hero, website, construction, archery, blocks };
// camera position, what it looks at, for each kind of stop
const VIEW = {
  hero: { eye: [3.4, 3.6, 19], look: [.7, 4.0, 0] },
  website: { eye: [4.5, 5.4, 21], look: [.6, 4.7, 0] },
  construction: { eye: [6, 7, 27], look: [1.2, 7.3, 0] },
  archery: { eye: [7.5, 5.6, 17], look: [0, 5.0, 0] },
  blocks: { eye: [6, 6, 17], look: [1, 4.2, 0] },
};

export async function start(canvas) {
  const yeti = await (await fetch('/models/yeti.json')).json();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = () => innerWidth < 960;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(); scene.fog = new Fog(0x2b6b78, 38, 190);
  const camera = new PerspectiveCamera(38, 1, .5, 260);

  scene.add(new HemisphereLight(0x7fb4cc, 0x1a3a47, 1.35));
  const sun = new DirectionalLight(0xcfe6ff, 1.9); sun.castShadow = true; sun.shadow.mapSize.setScalar(small() ? 1024 : 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .04;
  Object.assign(sun.shadow.camera, { left: -19, right: 19, top: 19, bottom: -12, near: 1, far: 70 });
  const rim = new DirectionalLight(0x8ff0ee, 2.4);
  scene.add(sun, sun.target, rim, rim.target);

  const sections = [...document.querySelectorAll('[data-stop]')];
  const stops = sections.map((el, i) => {
    const kind = KINDS[el.dataset.stop] ? el.dataset.stop : 'blocks';
    const s = KINDS[kind](kind === 'hero' ? yeti : el.dataset.shot);
    s.group.position.x = i * GAP; scene.add(s.group);
    return { ...s, el, view: VIEW[kind], side: i === 0 ? 1 : el.classList.contains('right') ? -1 : 1 };
  });
  const snow = snowfall(), sky = stars(), lamp = new PointLight(0x7ff0ea, 0, 26, 1.6); // the lamp follows the mouse
  scene.add(sky, lamp);
  scene.add(terrain(stops.length), pines(stops.length), snow.points);

  let W, H;
  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small() ? 1.5 : 1.75)); renderer.setSize(W, H, false);
    camera.aspect = W / H; dirty = true;
  };

  /** Which stop is on screen: 0 is the hero, 1.5 is halfway between the first and second product. */
  const progress = () => {
    const mid = innerHeight / 2, c = stops.map((s) => { const r = s.el.getBoundingClientRect(); return r.top + r.height / 2 - mid; });
    if (c[0] >= 0) return 0;
    for (let i = 1; i < c.length; i++) if (c[i] > 0) return i - 1 + smooth(.12, .88, -c[i - 1] / (c[i] - c[i - 1]));
    return c.length - 1;
  };
  const eye = new Vector3(), look = new Vector3(), a = new Vector3();
  let at = progress(), mx = 0, my = 0, px = 0, py = 0, dirty = true;
  repaint = () => { dirty = true; };
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  addEventListener('scroll', () => { dirty = true; }, { passive: true });
  new ResizeObserver(resize).observe(canvas); resize();

  const place = (out, key, i, f) => {
    const s = stops[i], n = stops[Math.min(i + 1, stops.length - 1)];
    out.fromArray(s.view[key]).setX(out.x * (key === 'eye' ? s.side : 1) + i * GAP);
    a.fromArray(n.view[key]).setX(a.x * (key === 'eye' ? n.side : 1) + Math.min(i + 1, stops.length - 1) * GAP);
    return out.lerp(a, f);
  };
  function draw(t) {
    const i = Math.min(Math.floor(at), stops.length - 1), f = at - i, next = stops[Math.min(i + 1, stops.length - 1)];
    place(eye, 'eye', i, f); place(look, 'look', i, f);
    const travel = Math.sin(Math.PI * f), tall = small();
    // Narrow screens stand further back and keep the subject in the free half of the screen.
    const back = tall ? clamp(1.12 / camera.aspect, 1, 2.1) : clamp(1.75 / camera.aspect, 1, 1.5);
    eye.sub(look).multiplyScalar(back).add(look);
    eye.z += travel * 9; eye.y += travel * 4 + (tall ? 1.5 : 0) - py * 1.2; eye.x += px * 2.6;
    camera.position.copy(eye); camera.lookAt(look);
    const side = mix(stops[i].side, next.side, f);
    if (tall) camera.setViewOffset(W, H, 0, H * mix(i === 0 ? -.2 : .2, .2, i === 0 ? smooth(0, 1, f) : 1), W, H);
    else camera.setViewOffset(W, H, -side * W * .2, 0, W, H);
    camera.updateProjectionMatrix();
    sun.target.position.set(look.x, 3, 0); sun.position.set(look.x - 13, 19, 21);
    rim.target.position.copy(sun.target.position); rim.position.set(look.x + 14, 9, -16);
    stops.forEach((s, k) => { const d = Math.abs(at - k); s.group.visible = d < 1; if (d < 1) s.tick(t, still ? 1 : clamp(1.55 - d * 1.7)); });
    lamp.position.set(look.x + px * 20, 6 - py * 11, 8); lamp.intensity = Math.min(1, Math.hypot(px, py) * 4) * 90;
    sky.position.x = camera.position.x;
    snow.tick(t, look.x);
    renderer.render(scene, camera);
  }

  // ?frame=seconds draws one fixed moment; the preview pictures are made with it.
  const frame = new URLSearchParams(location.search).get('frame');
  const covered = () => stops.at(-1).el.getBoundingClientRect().bottom < 0;
  let clock = 0, before = performance.now(), slow = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(.05, (now - before) / 1000), lag = now - before; before = now;
    if (document.hidden || covered()) return;
    const goal = progress();
    if (still || frame !== null) { if (!dirty && at === goal) return; at = goal; dirty = false; draw(Number(frame ?? 1.1)); return; }
    clock += dt;
    at += (goal - at) * (1 - Math.exp(-dt * 5)); if (Math.abs(goal - at) < .0004) at = goal;
    px += (mx - px) * (1 - Math.exp(-dt * 3)); py += (my - py) * (1 - Math.exp(-dt * 3));
    draw(clock);
    // Slow device: lower the resolution step by step rather than dropping frames.
    slow = lag > 34 ? slow + 1 : Math.max(0, slow - .5);
    if (slow > 40 && renderer.getPixelRatio() > .8) { renderer.setPixelRatio(renderer.getPixelRatio() * .8); slow = 0; }
  });
  canvas.addEventListener('webglcontextlost', () => document.body.classList.remove('live'));
  canvas.addEventListener('webglcontextrestored', () => document.body.classList.add('live'));
  requestAnimationFrame(() => document.body.classList.add('live'));
}
