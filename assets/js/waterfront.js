import * as T from "../vendor/three.module.min.js";
import { bays, level, perimeter } from "./profile.js";

export function build(scene, shell, atmosphere) {
  const solid = (color, metalness = 0, roughness = 0.6) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, side: T.DoubleSide });
  const ivory = solid(0xfff6e7, 0.08, 0.27),
    metal = solid(0x95836d, 0.8, 0.24),
    charcoal = solid(0x24262a, 0.54, 0.33);
  const pane = new T.MeshPhysicalMaterial({
    color: 0x6b8896,
    metalness: 0.75,
    roughness: 0.078,
    clearcoat: 1,
    envMapIntensity: 1.38,
  });
  const glow = new T.MeshStandardMaterial({ color: 0xeedabe, emissive: 0xffc888, emissiveIntensity: 0.26 });
  const timber = solid(0xae8565),
    leaves = solid(0x495229),
    stone = solid(0xe7d4ba),
    bark = solid(0x67533e);
  const shrub = new T.IcosahedronGeometry(0.5, 0),
    parasol = new T.ConeGeometry(1.88, 0.6, 10);
  const box = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(0.5, 0.5, 1, 16),
    ball = new T.SphereGeometry(0.5, 18, 10);
  const base = new T.Group(),
    mid = new T.Group(),
    close = new T.Group();
  scene.add(base, mid, close, shell);
  // Merge repetitive elements by geometry and material, keeping a batch per LOD.
  const batches = [],
    dummy = new T.Object3D();
  function instance(parent, geo, mat, x, y, z, w, h, d, rotation = 0, rz = 0, rx = 0) {
    let batch = batches.find((b) => b.geo === geo && b.mat === mat && b.parent === parent);
    if (!batch) {
      batch = { geo, mat, parent, items: [] };
      batches.push(batch);
    }
    dummy.position.set(x, y, z);
    dummy.scale.set(w, h, d);
    dummy.rotation.set(rx, rotation, rz, "YXZ");
    dummy.updateMatrix();
    batch.items.push(dummy.matrix.clone());
  }
  const block = (mat, ...args) => instance(base, box, mat, ...args);
  const span = (parent, mat, a, b, w, d) => {
    const [x, y, z] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      dz = b[2] - z;
    instance(
      parent,
      box,
      mat,
      x + dx / 2,
      y + dy / 2,
      z + dz / 2,
      w,
      Math.hypot(dx, dy, dz),
      d,
      Math.atan2(-dz, dx),
      -Math.atan2(Math.hypot(dx, dz), dy),
    );
  };
  const coat = {
    porcelain: ivory,
    shadow: charcoal,
    spine: ivory,
    roof: pane,
    rail: metal,
    fascia: glow,
    impostor: atmosphere.glass,
    balustrade: new T.MeshPhysicalMaterial({
      color: 0xb9dfeb,
      metalness: 0.46,
      roughness: 0.13,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
    }),
  };
  function dress(root) {
    root.traverse((m) => {
      if (m.isMesh) {
        m.material.dispose();
        m.material = coat[m.name];
        m.castShadow = m.name === "porcelain";
        m.receiveShadow = m.castShadow;
      }
    });
  }
  dress(shell);
  const impostor = shell.getObjectByName("impostor");
  // One instanced quadrilateral per pair of bays. Corner offsets encode the curved taper.
  const grid = new T.PlaneGeometry();
  const offsets = [],
    normal = new T.Vector3(),
    along = new T.Vector3(),
    up = new T.Vector3();
  const matrix = new T.Matrix4();
  const windows = new T.InstancedMesh(grid, atmosphere.glass, bays * 66);
  for (let i = 0; i < 66; i++)
    for (let j = 0; j < bays; j++) {
      const at = (y, k, o = 0) => new T.Vector3(...perimeter(y, k, o));
      const a = at(i, j),
        b = at(i, j + 1),
        c = at(i + 1, j),
        d = at(i + 1, j + 1);
      along.subVectors(b, a);
      up.subVectors(c, a);
      normal.crossVectors(up, along).normalize();
      matrix
        .makeBasis(along, up, normal)
        .setPosition(a.clone().addScaledVector(along, 0.5).addScaledVector(up, 0.5));
      windows.setMatrixAt(i * bays + j, matrix);
      offsets.push(...d.sub(c).sub(along).toArray());
      span(close, metal, a.toArray(), c.toArray(), 0.105, 0.105);
      span(
        close,
        metal,
        a.addScaledVector(along, 0.5).toArray(),
        c.addScaledVector(along, 0.5).toArray(),
        0.064,
        0.064,
      );
      const post = perimeter(i, j, 1.6);
      instance(close, box, metal, post[0], post[1] + 0.69, post[2], 0.055, 1.1, 0.055);
    }
  grid.setAttribute("corner", new T.InstancedBufferAttribute(new Float32Array(offsets), 3));
  // The fourth point of the tapered face departs from an affine plane at the crown.
  atmosphere.glass.vertexShader =
    "#ifdef USE_INSTANCING\nattribute vec3 corner;\n#endif\n" +
    atmosphere.glass.vertexShader.replace(
      "norm=mat3(instanceMatrix)*norm;",
      "q.xyz+=corner*uv.x*uv.y; norm=mat3(instanceMatrix)*norm;",
    );
  mid.add(windows);
  for (let j of [-11, 11, 0]) {
    let last;
    for (let i = 0; i <= 66; i++) {
      const a = perimeter(i, j, 2.15);
      if (last) span(base, j === 0 ? glow : ivory, last, a, j === 0 ? 0.5 : 0.68, 0.53);
      last = a;
    }
    span(base, glow, last, [34, 275, 0], 0.48, 0.48);
  }
  for (let j = 0; j < bays; j += 2) {
    const start = perimeter(66, j, 1.78);
    span(base, metal, start, [34, 275, 0], 0.17, 0.18);
  }
  // Horizon and coastal districts.
  scene.add(new T.Mesh(new T.SphereGeometry(2100, 48, 24), atmosphere.dome));
  const water = new T.Mesh(new T.PlaneGeometry(3800, 3800), atmosphere.water);
  water.rotation.x = -Math.PI / 2;
  scene.add(water);
  let seed = 791;
  const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
  for (let i = 0; i < 260; i++) {
    const angle = i * 2.39996,
      distance = 644 + 460 * rnd();
    const x = Math.cos(angle) * distance,
      z = Math.sin(angle) * distance;
    const high = Math.pow(rnd(), 2) * (0.3 + 0.7 * Math.abs(Math.sin(angle * 3 + 0.1)));
    const h = 13 + 163 * high * (0.24 + 0.76 * Math.abs(Math.cos(angle + 0.43))),
      w = 16 + rnd() * 29,
      d = 14 + rnd() * 30;
    instance(base, box, atmosphere.city, x, h / 2, z, w, h, d);
    instance(base, box, atmosphere.city, x, h + 2, z, w * 0.76, 4, d * 0.8);
    instance(base, box, atmosphere.city, x, 4, z, w + 40, 8, d + 29);
    instance(
      base,
      box,
      atmosphere.city,
      Math.cos(angle) * 861,
      1,
      Math.sin(angle) * 861,
      150,
      2,
      520,
      Math.PI / 2 - angle,
    );
    for (let j = 0; j < 4; j++) {
      const a = angle + j * 0.006;
      instance(
        base,
        shrub,
        leaves,
        Math.cos(a) * 608,
        2 + rnd() * 3,
        Math.sin(a) * 608,
        19 + rnd() * 19,
        6 + 8 * rnd(),
        20,
      );
    }
  }
  // Palm fronds with a curved midrib and staggered leaflets, one instanced canopy mesh.
  const frond = new T.BufferGeometry(),
    pos = [];
  for (let k = 0; k < 12; k++) {
    const a = k * 2.39996,
      f = 1 - 0.52 * rnd(),
      lift = 0.42 + rnd() * 0.74;
    const P = (t, r) => [
      f * t * Math.cos(a) + r * Math.sin(a),
      lift * t - 0.99 * t * t,
      -f * t * Math.sin(a) + r * Math.cos(a),
    ];
    for (let j = 0; j < 9; j++) {
      const t = j / 10;
      for (let side of [-1, 1])
        pos.push(...P(t, 0), ...P(t + 0.14, 0.095 * side * Math.sin(t * Math.PI)), ...P(t + 0.15, 0));
    }
  }
  frond.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  frond.computeVertexNormals();
  function palm(x, y, z, h) {
    instance(base, cyl, bark, x, y + h / 2, z, 0.042 * h, h, 0.042 * h);
    instance(base, frond, leaves, x, y + h, z, h * 0.63, h * 0.53, h * 0.63, rnd() * Math.PI);
  }
  // Promenade, stepped podium, recessed lobby lighting.
  block(stone, 0, 1, 0, 148, 2, 102);
  block(timber, 0, 2.05, 0, 144, 0.12, 98);
  for (let i = 0; i < 3; i++) {
    instance(base, cyl, pane, 0, 4 + 3.8 * i, 0, 108 - 9 * i, 3.9, 67 - i * 5);
    instance(base, cyl, ivory, 0, 6 + 3.8 * i, 0, 115 - 9 * i, 0.62, 73 - i * 5);
    instance(base, cyl, glow, 0, 5.62 + 3.8 * i, 0, 112 - 9 * i, 0.12, 70 - i * 5);
  }
  for (let i = 0; i < 66; i++) {
    let u = (i * Math.PI) / 33;
    instance(base, cyl, ivory, 54 * Math.cos(u), 4, 34 * Math.sin(u), 0.48, 4, 0.48);
  }
  for (let j = -8; j <= 8; j++) {
    for (let side of [-1, 1]) {
      palm(j * 8.35, 2, side * (40 + rnd() * 4), 6 + 6 * rnd());
      instance(base, shrub, leaves, j * 8.3, 2.4, side * 39, 8, 2 + rnd(), 4);
      if (Math.abs(j) < 6) palm(side * 65, 2, j * 7, 7 + 5 * rnd());
    }
  }
  // Elevated terrace adjoining the shared levels.
  const deckY = level(52);
  block(ivory, -11, deckY - 0.57, 21, 42, 1, 19);
  block(timber, -11, deckY, 21, 41, 0.1, 18.6);
  for (let i = 0; i < 3; i++) {
    const x = -25 + i * 13;
    span(base, ivory, [x, deckY - 9, 13], [x, deckY - 0.95, 29], 0.42, 0.75);
  }
  for (let i = 0; i < 32; i++) block(metal, -30.8 + i * 1.28, deckY + 0.07, 25, 0.02, 0.015, 10);
  block(stone, -14, deckY + 0.12, 25, 30, 0.26, 10);
  block(atmosphere.water, -14, deckY + 0.29, 25, 29.5, 0.1, 9.68);
  for (let i = 0; i < 6; i++) {
    const x = -28 + i * 2.18;
    block(charcoal, x, deckY + 0.15, 18.3, 1.28, 0.22, 2.72);
    block(ivory, x, deckY + 0.34, 18.3, 1.34, 0.19, 2.9);
    block(ivory, x, deckY + 0.78, 17.27, 1.34, 0.19, 1.28, 0, 0, 0.67);
  }
  for (let i = 0; i < 3; i++) palm(6, deckY, 16 + i * 5, 4.3 + rnd());
  for (let i = 0; i < 12; i++) {
    instance(base, shrub, leaves, 5.5, deckY + 0.52, 14 + i * 1.27, 3, 1.6, 2.5);
    instance(base, cyl, stone, -31, deckY + 0.6, 12 + i * 1.6, 0.06, 1.2, 0.06);
  }
  for (let x of [-26, -21.6, -17.25]) {
    instance(base, cyl, metal, x, deckY + 1.4, 17.4, 0.07, 2.8, 0.07);
    instance(base, parasol, ivory, x, deckY + 2.95, 17.4, 1, 1, 1);
  }
  block(metal, -31, deckY + 1.21, 21, 0.075, 0.08, 18);
  block(stone, 5.4, deckY + 0.22, 21, 2.7, 0.45, 16);
  for (let i = 0; i < 180; i++) {
    const x = (rnd() - 0.5) * 139,
      z = (rnd() > 0.5 ? 1 : -1) * (32 + rnd() * 13);
    instance(base, shrub, leaves, x, 2.6, z, 2 + 4 * rnd(), 1 + 4 * rnd(), 2 + rnd() * 4);
  }
  // Floating docks and motor yachts at the marina.
  for (let i = -2; i <= 2; i++) {
    const x = 29 * i;
    block(timber, x, 0.68, 68, 2, 0.57, 36);
    for (let j = 0; j < 5; j++) instance(base, cyl, metal, x, 1, 54 + j * 7, 0.48, 2, 0.48);
    for (let side of [-1, 1]) {
      const z = 67 + 7 * rnd(),
        w = 5 + 2 * rnd(),
        d = 15 + 10 * rnd(),
        cx = x + side * 7;
      instance(base, ball, ivory, cx, 1.1, z, w, 3.3, d);
      instance(base, ball, charcoal, cx, 1.25, z, w * 1.01, 1, d * 1.012);
      block(ivory, cx, 2.3, z - 1, w * 0.7, 0.7, d * 0.63);
      block(pane, cx, 3.05, z - 2, w * 0.6, 1, d * 0.36);
      block(ivory, cx, 3.63, z - 2, w * 0.68, 0.24, d * 0.4);
      block(metal, cx, 4.4, z - 3, 0.17, 2, 0.17);
    }
  }
  for (const { geo, mat, parent, items } of batches) {
    const m = new T.InstancedMesh(geo, mat, items.length);
    items.forEach((matrix, i) => m.setMatrixAt(i, matrix));
    m.castShadow = parent === base && mat !== atmosphere.city && mat !== atmosphere.water;
    m.receiveShadow = mat === stone || mat === timber || mat === ivory;
    parent.add(m);
  }
  let detailed = false;
  return {
    detail(trim) {
      dress(trim);
      close.add(trim);
      detailed = true;
    },
    update(distance, dusk) {
      impostor.visible = distance > 600;
      mid.visible = !impostor.visible;
      close.visible = distance < 235 && detailed;
      glow.emissiveIntensity = 0.27 + dusk * 1.8;
      return close.visible ? "near" : mid.visible ? "mid" : "far";
    },
  };
}
