(() => {
  "use strict";
  const stage = document.querySelector("#tourStage"),
    start = stage.querySelector(".start"),
    live = stage.querySelector(".live"),
    exit = stage.querySelector(".exit"),
    stops = [...stage.querySelectorAll(".go")],
    status = stage.querySelector("[role=status]"),
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  const tr = document.documentElement.lang === "tr";
  const fallback = tr
    ? "3D tur açılamadı. Aynı mekânı aşağıdaki üç açıdan inceleyebilirsiniz."
    : "3D unavailable. Explore the same space in the three views below.";
  let destroy;
  if (!window.WebGL2RenderingContext) return;
  start.hidden = false;
  start.onclick = async () => {
    start.disabled = true;
    status.textContent = tr ? "3D tur yükleniyor…" : "Loading the walkthrough…";
    try {
      const T = await import("https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js");
      const sky = await new T.TextureLoader().loadAsync(stage.dataset.sky);
      launch(T, sky);
    } catch {
      destroy?.();
      status.textContent = fallback;
      start.disabled = false;
    }
  };
  function launch(T, sky) {
    const canvas = live.querySelector("canvas");
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
    const scene = new T.Scene(),
      camera = new T.PerspectiveCamera(64, 1, 0.04, 120);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    sky.colorSpace = T.SRGBColorSpace;
    sky.mapping = T.EquirectangularReflectionMapping;
    scene.environment = sky;
    scene.environmentIntensity = 0.23;
    // A curved horizon keeps the bay in perspective as the viewer turns.
    const backdrop = new T.Mesh(
      new T.CylinderGeometry(48, 48, 54, 96, 1, true),
      new T.MeshBasicMaterial({ side: T.BackSide, map: sky }),
    );
    sky.wrapS = T.MirroredRepeatWrapping;
    sky.repeat.x = 2.5;
    sky.offset.x = 0.25;
    backdrop.position.y = -2;
    scene.add(backdrop);
    const sun = new T.DirectionalLight(0xffe1b0, 3.35);
    sun.position.set(4.9, 5, -10);
    sun.target.position.set(-1, 0, 1);
    scene.add(sun, sun.target, new T.HemisphereLight(0xfff5e9, 0xffdbc0, 0.88));
    sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536);
    Object.assign(sun.shadow.camera, { top: 7, bottom: -7, left: -8, right: 8, near: 0.1, far: 28 });
    sun.shadow.normalBias = 0.012;
    sun.shadow.bias = -0.0002;
    const textures = new Set([sky]);
    let seed = 917;
    function random() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    function surface(type) {
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      const g = c.getContext("2d"),
        data = g.createImageData(512, 512);
      for (let x = 0; x < 512; x++)
        for (let y = 0; y < 512; y++) {
          const q = 4 * (y * 512 + x),
            a = x + 4 * Math.sin(0.015 * y + 0.03 * x) + 2 * Math.sin(y * 0.033);
          const grain =
            type === "wood"
              ? 185 + 25 * Math.cos(a * 0.27) + 14 * Math.cos(a * 1.5) + random() * 32
              : type === "stone"
                ? 231 +
                  9 * Math.sin(a * 0.065 + y * 0.17) +
                  random() * 14 +
                  7 * Math.sin(y * 0.045 + x * 0.008)
                : 187 + random() * 60 + ((x % 2) + (y % 2)) * 4;
          data.data.set([grain, grain, grain, 255], q);
        }
      g.putImageData(data, 0, 0);
      const tex = new T.CanvasTexture(c);
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.repeat.set(type === "stone" ? 4 : 2, 2);
      tex.anisotropy = 4;
      textures.add(tex);
      return tex;
    }
    const stone = surface("stone"),
      wood = surface("wood"),
      fabric = surface("linen");
    const mat = (color, map = null, roughness = 0.78, metalness = 0) =>
      new T.MeshStandardMaterial({ color, map, roughness, metalness });
    const oak = mat(0x885538, wood),
      dark = mat(0x35241b),
      cream = mat(0xfff3db, fabric),
      sand = mat(0xd4bc9a, fabric),
      floor = mat(0xead9bd, stone, 0.42),
      ivory = mat(0xfaf4ea),
      metal = mat(0x594338, null, 0.32, 0.7),
      tan = mat(0xb37545, null, 0.56),
      linen = mat(0xf3e1c4, fabric),
      glass = mat(0x9fb7bd, null, 0.1, 0.35);
    Object.assign(glass, { transparent: true, opacity: 0.19, depthWrite: false, side: T.DoubleSide });
    function mesh(geo, m, x, y, z, shadow = true) {
      const o = new T.Mesh(geo, m);
      o.position.set(x, y, z);
      o.castShadow = shadow;
      o.receiveShadow = shadow;
      scene.add(o);
      return o;
    }
    const cube = new T.BoxGeometry(),
      geos = new Map();
    function box(m, x, y, z, w, h, d, r = 0, rot = 0) {
      let geo = cube;
      if (r) {
        const key = [w, h, d, r].join();
        if (!geos.has(key)) {
          const geo = new T.BoxGeometry(w, h, d, 10, 10, 10),
            pos = geo.attributes.position;
          const max = new T.Vector3(w / 2 - r, h / 2 - r, d / 2 - r),
            min = max.clone().negate();
          for (let i = 0; i < pos.count; i++) {
            const v = new T.Vector3().fromBufferAttribute(pos, i),
              q = v.clone().clamp(min, max);
            v.sub(q).normalize().multiplyScalar(r).add(q);
            pos.setXYZ(i, v.x, v.y, v.z);
          }
          geo.computeVertexNormals();
          geos.set(key, geo);
        }
        geo = geos.get(key);
      }
      const o = mesh(geo, m, x, y, z, m !== glass);
      if (!r) o.scale.set(w, h, d);
      o.rotation.y = rot;
      return o;
    }
    const bounce = new T.PointLight(0xffe6ca, 28, 16);
    bounce.position.set(-1.6, 2.1, -6.5);
    scene.add(bounce);
    const sphere = new T.SphereGeometry(1, 24, 16);
    function oval(m, x, y, z, w, h, d) {
      const o = mesh(sphere, m, x, y, z);
      o.scale.set(w, h, d);
      return o;
    }
    const cylinder = new T.CylinderGeometry(1, 1, 1, 36);
    function post(m, x, y, z, w, h) {
      const o = mesh(cylinder, m, x, y, z);
      o.scale.set(w, h, w);
      return o;
    }
    // Soft contact shadows below furniture, in addition to sunlight.
    const shade = document.createElement("canvas");
    shade.width = shade.height = 128;
    const pen = shade.getContext("2d"),
      rad = pen.createRadialGradient(64, 64, 3, 64, 64, 64);
    rad.addColorStop(0, "#271608ac");
    rad.addColorStop(1, "#27160800");
    pen.fillStyle = rad;
    pen.fillRect(0, 0, 128, 128);
    const tex = new T.CanvasTexture(shade);
    textures.add(tex);
    const ambient = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
    function shadow(x, z, w, d) {
      const o = mesh(new T.PlaneGeometry(w, d), ambient, x, 0.037, z, false);
      o.rotation.x = -Math.PI / 2;
    }
    box(floor, 0, -0.12, 0, 11, 0.24, 16);
    box(ivory, 0, 3.65, 0, 11, 0.3, 16);
    box(dark, 0, 1.75, 7.8, 10, 3.5, 0.2);
    box(ivory, 4.95, 1.75, 1.65, 0.2, 3.5, 12.4);
    box(dark, -5, 1.75, 1.65, 0.2, 3.5, 12.4);
    for (let i = 0; i < 20; i++) box(oak, -4.87, 1.74, -4.2 + i * 0.61, 0.08, 3.47, 0.6);
    for (let i = 0; i < 8; i++) box(oak, -4.74, 1.74, 3.7 + i * 0.075, 0.2, 3.47, 0.045);
    for (let x of [-1, 1]) {
      box(oak, x * 3.38, 1.75, 4, 3.15, 3.5, 0.16);
      box(metal, x * 4.65, 3.48, 0, 0.06, 0.04, 13);
      for (let z of [-4, -2, 0, 2, 4, 6])
        post(new T.MeshBasicMaterial({ color: 0xffeac0 }), x * 3.85, 3.49, z, 0.064, 0.02);
    }
    for (let x of [-4.8, -3.2, -1.6, 1.6, 3.2, 4.8]) {
      box(metal, x, 1.75, -4.5, 0.06, 3.5, 0.11);
      if (Math.abs(x) > 2) box(glass, x - Math.sign(x) * 0.8, 1.75, -4.5, 1.57, 3.46, 0.02);
    }
    box(metal, 0, 0.02, -4.5, 9.8, 0.04, 0.1);
    for (let x = -4.5; x <= 4.5; x += 1.5) box(glass, x, 0.58, -7.6, 1.49, 1.16, 0.035);
    box(metal, 0, 1.17, -7.6, 10.5, 0.035, 0.04);
    for (let side of [-1, 1]) {
      box(glass, 5 * side, 0.58, -6, 0.04, 1.16, 3.2);
      box(metal, 5 * side, 1.17, -6, 0.04, 0.035, 3.2);
      for (let i = 0; i < 9; i++) oval(linen, side * (4.1 + i * 0.09), 1.72, -4.18, 0.085, 2.65, 0.11);
    }
    // Living room and original relief artwork.
    box(linen, -0.4, 0.018, -0.5, 6.6, 0.032, 4.9);
    box(cream, -4.73, 1.94, -0.3, 0.09, 2.14, 3.7);
    oval(oak, -4.66, 1.98, 0.33, 0.03, 0.9, 0.96);
    oval(dark, -4.61, 1.68, -0.64, 0.025, 0.59, 0.58);
    box(floor, 4.65, 1.75, -0.3, 0.35, 3.45, 4.4);
    box(dark, 4.33, 0.29, -0.3, 0.68, 0.42, 4.7);
    box(metal, 4.46, 1.65, -0.3, 0.08, 0.07, 2.6);
    shadow(-2.9, -0.55, 3.4, 6);
    box(dark, -2.9, 0.16, -0.4, 1.1, 0.23, 4.2);
    for (let i = 0; i < 4; i++) {
      const z = -2.03 + i * 1.09;
      box(cream, -2.85, 0.36, z, 1.46, 0.37, 1.085, 0.135);
      box(linen, -3.39, 0.74, z, 0.45, 0.94, 1.08, 0.155).rotation.z = 0.13;
      const pillow = box(i % 2 ? sand : ivory, -3.01, 0.84, z + 0.17, 0.27, 0.61, 0.7, 0.13);
      pillow.rotation.z = 0.23;
      pillow.rotation.x = 0.15 - i * 0.14;
    }
    for (let z of [-2.66, 1.85]) box(cream, -2.85, 0.59, z, 1.48, 0.78, 0.24, 0.11);
    box(cream, -1.65, 0.34, 1.23, 1.3, 0.42, 1.06, 0.13);
    shadow(-0.52, -0.77, 4, 4);
    box(dark, -0.54, 0.25, -0.73, 1.35, 0.41, 1.92, 0.03);
    box(oak, -0.54, 0.5, -0.73, 1.65, 0.18, 2.23, 0.04);
    box(ivory, -0.14, 0.62, -0.22, 0.5, 0.06, 0.35, 0, -0.14);
    box(tan, -0.14, 0.68, -0.22, 0.43, 0.055, 0.31, 0, 0.08);
    oval(floor, -0.77, 0.8, -1.05, 0.26, 0.27, 0.26);
    post(floor, -0.77, 1.04, -1.05, 0.092, 0.15);
    for (let z of [-1.8, 1.22]) {
      const rot = z < 0 ? -0.66 : 0.54;
      shadow(1.98, z, 2.4, 2.3);
      post(metal, 1.98, 0.18, z, 0.46, 0.34);
      box(tan, 1.98, 0.48, z, 1.12, 0.39, 1.16, 0.18, rot);
      box(tan, 2.38, 0.83, z - Math.sin(rot) * 0.51, 0.34, 0.93, 1.25, 0.16, rot);
    }
    for (let x of [-3.3, 3.3]) {
      box(oak, x, 0.24, -6.15, 1.25, 0.16, 2.2, 0.05);
      box(cream, x, 0.43, -6.15, 1.2, 0.24, 2.14, 0.09);
      box(cream, x, 0.78, -5.31, 1.2, 0.25, 0.91, 0.1).rotation.x = 0.9;
      shadow(x, -6.15, 2.5, 3.4);
    }
    const leaf = mat(0x556131);
    function tree(x, z) {
      shadow(x, z, 2, 2);
      post(floor, x, 0.36, z, 0.4, 0.72);
      post(oak, x, 1.36, z, 0.042, 1.6);
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4,
          dx = Math.cos(a),
          dz = Math.sin(a),
          h = 1.35 + random() * 0.85;
        const twig = post(oak, x + dx * 0.3, h + 0.24, z + dz * 0.3, 0.014, 0.78);
        twig.quaternion.setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          new T.Vector3(dx * 0.6, 0.5, dz * 0.6).normalize(),
        );
        for (let j = 0; j < 13; j++) {
          const l = oval(
            leaf,
            x + dx * 0.6 + random() * 0.51 - 0.25,
            h + 0.24 + random() * 0.58,
            z + dz * 0.6 + random() * 0.51 - 0.25,
            0.12,
            0.025,
            0.055,
          );
          l.rotation.set(random(), a, random());
        }
      }
    }
    tree(-3.72, -3.5);
    tree(3.72, 2.6);
    const views = [
      [0.35, 1.53, 5.5, 0.05, -0.067],
      [0.92, 1.45, 2.51, 0.5, -0.135],
      [-0.45, 1.52, -5.15, -0.62, -0.16],
    ];
    let index = 0,
      point = views[0].slice(),
      from,
      begin,
      frame = 0,
      drag = null,
      visible = true,
      disposed = false;
    function draw(now) {
      frame = 0;
      if (!visible || disposed || document.hidden) return;
      if (from) {
        let t =
          motion.matches || document.body.classList.contains("paused")
            ? 1
            : Math.max(0, Math.min(1, (now - begin) / 600));
        t = (1 - Math.cos(Math.PI * t)) / 2;
        point = from.map((v, i) => v + (views[index][i] - v) * t);
        if (t === 1) from = null;
        else queue();
      }
      camera.position.set(...point);
      camera.rotation.set(point[4], point[3], 0, "YXZ");
      renderer.render(scene, camera);
    }
    function queue() {
      if (!frame && !disposed) frame = requestAnimationFrame(draw);
    }
    function move(i) {
      index = i;
      from = point.slice();
      begin = performance.now();
      stops.forEach((el, j) => el.setAttribute("aria-pressed", i === j));
      queue();
    }
    function look(x, y) {
      if (from) return;
      point[3] += x;
      point[4] = Math.max(-1, Math.min(1, point[4] + y));
      queue();
    }
    function resize() {
      const w = canvas.clientWidth,
        h = canvas.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w < h ? 78 : 64;
      camera.updateProjectionMatrix();
      queue();
    }
    let frozenAt = null;
    function syncVisibility() {
      if (document.hidden || !visible) {
        frozenAt ??= performance.now();
        cancelAnimationFrame(frame);
        frame = 0;
      } else if (frozenAt !== null) {
        if (from) begin += performance.now() - frozenAt;
        frozenAt = null;
        queue();
      }
    }
    const onscreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncVisibility();
    });
    const size = new ResizeObserver(resize);
    const events = new AbortController();
    function on(el, type, fn) {
      el.addEventListener(type, fn, { signal: events.signal });
    }
    destroy = () => {
      disposed = true;
      cancelAnimationFrame(frame);
      events.abort();
      onscreen.disconnect();
      size.disconnect();
      const resources = new Set(textures);
      scene.traverse((o) => {
        if (o.isMesh) {
          resources.add(o.geometry);
          resources.add(o.material);
        }
      });
      resources.forEach((obj) => obj.dispose());
      sun.shadow.dispose();
      renderer.dispose();
      live.hidden = true;
      start.hidden = false;
      start.disabled = false;
      status.textContent = "";
      destroy = null;
    };
    function leave() {
      destroy();
      start.focus({ preventScroll: true });
    }
    on(document, "visibilitychange", syncVisibility);
    on(exit, "click", leave);
    on(canvas, "webglcontextlost", (e) => {
      e.preventDefault();
      leave();
      status.textContent = fallback;
      canvas.replaceWith(canvas.cloneNode());
    });
    on(canvas, "pointerdown", (e) => {
      canvas.setPointerCapture(e.pointerId);
      drag = [e.clientX, e.clientY];
    });
    on(canvas, "lostpointercapture", () => (drag = null));
    on(canvas, "pointermove", (e) => {
      if (drag) {
        look((e.clientX - drag[0]) * 0.004, (e.clientY - drag[1]) * 0.004);
        drag = [e.clientX, e.clientY];
      }
    });
    on(live, "keydown", (e) => {
      const key = e.key;
      if (key === "Escape") leave();
      else if (["1", "2", "3"].includes(key)) move(+key - 1);
      else if (key.startsWith("Arrow")) {
        e.preventDefault();
        look(
          ((key === "ArrowLeft") - (key === "ArrowRight")) * 0.14,
          ((key === "ArrowUp") - (key === "ArrowDown")) * 0.1,
        );
      }
    });
    stops.forEach((b, i) => on(b, "click", () => move(i)));
    on(window, "pagehide", destroy);
    live.hidden = false;
    start.hidden = true;
    status.textContent = "";
    size.observe(canvas);
    onscreen.observe(canvas);
    resize();
    move(0);
    canvas.focus({ preventScroll: true });
    live.scrollIntoView({ block: "center" });
  }
})();
