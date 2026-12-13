import * as T from "../vendor/three.module.min.js";
import {
  OrbitControls,
  RoomEnvironment,
  GLTFLoader,
  KTX2Loader,
  MeshoptDecoder,
} from "../vendor/architecture.js";
import { atmosphere } from "./atmosphere.js";
import { build } from "./waterfront.js";

const vector = (...a) => new T.Vector3(...a);
const mix = T.MathUtils.lerp;
const ease = window.studioMotion.ease;

export async function start(root, fallback) {
  const $ = (selector) => root.querySelector(selector);
  const stage = $(".viewport"),
    canvas = $(".model"),
    hour = $(".hour"),
    presets = [...root.querySelectorAll(".presets button")];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = matchMedia("(max-width:760px), (pointer:coarse)");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.45, 2900);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.095;
  controls.enablePan = false;
  controls.autoRotateSpeed = 0.4;
  controls.rotateSpeed = 0.53;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const sun = new T.DirectionalLight(0xffdfb1, 3.1);
  sun.target.position.set(0, 112, 0);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(mobile.matches ? 512 : 1024);
  Object.assign(sun.shadow.camera, { left: -98, right: 98, top: 166, bottom: -166, near: 140, far: 490 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = 0.09;
  const fill = new T.HemisphereLight(0xfff4e1, 0xffdfc3, 1.38);
  scene.add(fill);
  const ktx = new KTX2Loader()
    .setTranscoderPath("/assets/vendor/basis/")
    .setWorkerLimit(2)
    .detectSupport(renderer);
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const abort = new AbortController(),
    options = { signal: abort.signal };
  let texturesReady = false,
    disposed = false,
    frame = 0,
    visible = false,
    viewObserver,
    resizeObserver,
    env,
    materials;
  function pinsCleanup() {
    root.querySelectorAll(".point,.hour,.presets button,#factCard button").forEach((b) => (b.onclick = null));
  }
  function stop() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    abort.abort();
    viewObserver?.disconnect();
    resizeObserver?.disconnect();
    controls.dispose();
    if (!texturesReady) ktx.dispose();
    env?.dispose();
    sun.shadow.dispose();
    pinsCleanup();
    scene.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry.dispose();
        obj.material.dispose();
        if (obj.isInstancedMesh) obj.dispose();
      }
    });
    for (const item of Object.values(materials?.uniforms || {}))
      if (item.value?.isTexture) item.value.dispose();
    renderer.dispose();
    fallback();
  }
  canvas.addEventListener("webglcontextlost", stop, options);
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    console.warn(gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs));
    throw new Error("Unable to compile exterior shaders");
  };
  try {
    const [asset, ...textures] = await Promise.all([
      loader.loadAsync("/assets/model/shell.glb"),
      ...["curtain", "tide", "wind", "mist", "sky"].map((name) =>
        ktx.loadAsync("/assets/model/" + name + ".ktx2"),
      ),
    ]);
    if (disposed) return;
    ktx.dispose();
    texturesReady = true;
    const pmrem = new T.PMREMGenerator(renderer),
      room = new RoomEnvironment();
    env = pmrem.fromScene(room, 0.04, 0.1, 100, { size: 64 });
    room.dispose();
    pmrem.dispose();
    scene.environment = env.texture;
    scene.environmentIntensity = 0.56;
    materials = atmosphere({
      curtain: textures[0],
      tide: textures[1],
      wind: textures[2],
      mist: textures[3],
      skyPhoto: textures[4],
    });
    const building = build(scene, asset.scene, materials);
    const locations = [
      // look-at, camera offset, zoom range, horizontal range, polar range
      [[0, 129, 0], [156, 16, 461], 94, 805, Math.PI, 0.45, 1.71],
      [[0, 142, 0], [-43, 9, 76], 51, 284, Math.PI, 0.66, 1.83],
      [[-11, 206, 24], [-26, 4, 9], 18, 115, 1.37, 0.77, 1.48],
      [[15, 244, 0], [48, 21, 83], 46, 256, Math.PI, 0.44, 1.85],
      [[0, 19, 40], [44, -4, 110], 75, 350, 1.19, 0.79, 1.62],
    ];
    let index = 0,
      flight,
      light,
      dusk = 0,
      elapsed = 0,
      last = 0,
      held = false,
      resume = 0,
      first = true;
    let quality = 0,
      rolling = 0,
      frames = 0;
    const points = [
      [-6, 237, 11],
      [20, 158, 19],
      [-30, 104, 15],
      [11, 57, 21],
      [-42, 6, 67],
    ].map((a) => vector(...a));
    const pins = [...root.querySelectorAll(".point")],
      card = $("#factCard");
    let active = null,
      width = 0,
      height = 0,
      applied = -1;
    function close() {
      card.hidden = true;
      active?.setAttribute("aria-expanded", "false");
      active = null;
    }
    function resetFocus() {
      const previous = active;
      close();
      (previous && !previous.hidden ? previous : presets[index]).focus({ preventScroll: true });
    }
    pins.forEach(
      (pin) =>
        (pin.onclick = () => {
          if (pin === active) {
            close();
            return;
          }
          close();
          active = pin;
          pin.setAttribute("aria-expanded", "true");
          const fact = document.querySelectorAll("#facts dl > div")[pin.dataset.fact];
          card.querySelector("p").textContent =
            fact.firstElementChild.textContent + " — " + fact.lastElementChild.textContent;
          card.hidden = false;
          if (!reduce.matches)
            card.animate(
              [
                { opacity: 0, transform: "translateY(12px)" },
                { opacity: 1, transform: "translateY(0)" },
              ],
              { duration: 350, easing: "cubic-bezier(.22,1,.36,1)" },
            );
        }),
    );
    card.querySelector("button").onclick = resetFocus;
    root.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape" && active) resetFocus();
      },
      options,
    );
    function markers() {
      const placed = [];
      pins.forEach((pin, i) => {
        const point = points[i].clone().project(camera);
        const x = (1 + point.x) * width * 0.5,
          y = (1 - point.y) * height * 0.5;
        pin.hidden =
          point.z < -1 ||
          point.z > 1 ||
          x < 25 ||
          x > width - 25 ||
          y < Math.max(90, width * 0.03 + 74) ||
          y > height - 28 ||
          placed.some(([a, b]) => Math.hypot(x - a, y - b) < 49);
        if (pin.hidden) return;
        placed.push([x, y]);
        pin.style.transform = "translate3d(" + (x - 24) + "px," + (y - 24) + "px,0)";
      });
    }
    function resize() {
      if (stage.clientWidth === width && stage.clientHeight === height && applied === quality) return;
      width = stage.clientWidth;
      height = stage.clientHeight;
      applied = quality;
      camera.aspect = width / height;
      camera.fov = width < height ? 45 : 39;
      camera.updateProjectionMatrix();
      const ratio = Math.min(devicePixelRatio, mobile.matches ? 1.5 : 2);
      renderer.setPixelRatio(
        [ratio, ratio * 0.74, Math.min(0.74, ratio * 0.54), Math.min(0.74, ratio * 0.54)][quality],
      );
      renderer.setSize(width, height, false);
      stage.dataset.quality = ["full", "scaled", "low", "no-shadows"][quality];
      stage.dataset.ratio = renderer.getPixelRatio().toFixed(2);
      renderer.shadowMap.enabled = quality < 3;
      renderer.shadowMap.needsUpdate = quality < 3;
      queue();
    }
    function setLimits() {
      const [, off, near, far, range, low, high] = locations[index],
        theta = index === 2 ? 0 : Math.atan2(off[0], off[2]);
      controls.autoRotateSpeed = 0.4;
      Object.assign(controls, {
        minDistance: near,
        maxDistance: far,
        minPolarAngle: low,
        maxPolarAngle: high,
        minAzimuthAngle: range === Math.PI ? -Infinity : theta - range,
        maxAzimuthAngle: range === Math.PI ? Infinity : theta + range,
      });
    }
    function select(i, cut = false) {
      close();
      index = i;
      presets.forEach((el, k) => el.setAttribute("aria-pressed", i === k));
      const [target, offset] = locations[i];
      const end = vector(...offset);
      if (camera.aspect < 0.85 && i !== 0) end.multiplyScalar(1.15);
      const start = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      const finish = new T.Spherical().setFromVector3(end);
      finish.theta =
        start.theta + Math.atan2(Math.sin(finish.theta - start.theta), Math.cos(finish.theta - start.theta));
      flight = { start, finish, a: controls.target.clone(), b: vector(...target), t: cut ? 1 : 0 };
      controls.enabled = false;
      resume = elapsed + 5.4;
      queue();
    }
    function fly(dt) {
      const f = flight;
      f.t = reduce.matches ? 1 : Math.min(1, f.t + dt / 1.4);
      const t = ease(f.t),
        arc = Math.sin(Math.PI * t);
      const r = mix(f.start.radius, f.finish.radius, t) + arc * 36;
      const phi = mix(f.start.phi, f.finish.phi, t) - arc * 0.12;
      const theta = mix(f.start.theta, f.finish.theta, t);
      controls.target.lerpVectors(f.a, f.b, t);
      camera.position.setFromSphericalCoords(r, phi, theta).add(controls.target);
      camera.lookAt(controls.target);
      if (f.t === 1) {
        flight = null;
        setLimits();
        controls.enabled = true;
      }
    }
    presets.forEach((el, i) => (el.onclick = () => select(i)));
    hour.onclick = () => {
      light = { a: dusk, b: light ? 1 - light.b : dusk > 0.5 ? 0 : 1, t: 0 };
      hour.textContent = light.b ? hour.dataset.golden : hour.dataset.dusk;
      queue();
    };
    function lighting(dt) {
      if (light) {
        light.t = reduce.matches ? 1 : Math.min(1, light.t + dt / 2.7);
        dusk = mix(light.a, light.b, ease(light.t));
        if (light.t === 1) light = null;
        if (quality < 3) renderer.shadowMap.needsUpdate = true;
      }
      const u = materials.uniforms;
      u.sun.value.set(-0.57, 0.052 - 0.137 * dusk, -0.84).normalize();
      u.dusk.value = dusk;
      u.clockTime.value = elapsed;
      sun.position.copy(u.sun.value).multiplyScalar(325).add(sun.target.position);
      sun.intensity = 3.3 * (1 - dusk);
      fill.intensity = 0.83 - dusk * 0.69;
      scene.environmentIntensity = 0.22 - 0.18 * dusk;
    }
    function idle() {
      resume = elapsed + 4;
    }
    controls.addEventListener("start", () => {
      held = true;
      close();
      idle();
    });
    controls.addEventListener("end", () => {
      held = false;
      idle();
    });
    controls.addEventListener("change", () => {
      if (reduce.matches) queue();
    });
    canvas.addEventListener(
      "keydown",
      (event) => {
        if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "+", "-"].includes(event.key) || flight)
          return;
        event.preventDefault();
        idle();
        const polar = new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
        if (event.key === "+" || event.key === "-") polar.radius *= event.key === "+" ? 0.9 : 1.1;
        else if (event.key === "ArrowUp" || event.key === "ArrowDown")
          polar.phi += event.key === "ArrowUp" ? -0.06 : 0.06;
        else polar.theta += event.key === "ArrowLeft" ? -0.09 : 0.09;
        camera.position.setFromSpherical(polar).add(controls.target);
        controls.update();
        queue();
      },
      options,
    );
    function sample(dt) {
      rolling += dt;
      frames++;
      if (rolling < 2) return;
      const fps = frames / rolling;
      stage.dataset.fps = fps.toFixed(1);
      if (fps < 45 && quality < 3) {
        quality++;
        resize();
      } else if (fps < 30 && quality === 3) stop();
      frames = rolling = 0;
    }
    function queue() {
      if (!disposed && !frame && !document.hidden && (visible || first)) frame = requestAnimationFrame(draw);
    }
    function draw(now) {
      frame = 0;
      if (disposed || document.hidden || (!visible && !first)) return;
      try {
        const dt = last ? (now - last) * 0.001 : 0;
        last = now;
        elapsed += dt;
        controls.enableDamping = !reduce.matches;
        controls.autoRotate = !flight && !held && !active && !reduce.matches && elapsed >= resume;
        if (flight) fly(dt);
        else {
          // Keep the eye above the water plane, even at maximum zoom-out.
          controls.maxPolarAngle = Math.min(
            locations[index][6],
            Math.acos(-Math.min(1, (controls.target.y - 4) / controls.getDistance())),
          );
          const azimuth = controls.getAzimuthalAngle();
          if (azimuth <= controls.minAzimuthAngle + 0.006) controls.autoRotateSpeed = -0.4;
          if (azimuth >= controls.maxAzimuthAngle - 0.006) controls.autoRotateSpeed = 0.4;
          controls.update(Math.min(0.12, dt));
        }
        if (camera.position.y < 4) {
          camera.position.y = 4;
          camera.lookAt(controls.target);
        }
        lighting(dt);
        const lod = building.update(controls.getDistance(), dusk);
        if (stage.dataset.lod !== lod) stage.dataset.lod = lod;
        renderer.render(scene, camera);
        markers();
        if (first) {
          first = false;
          last = 0;
          stage.dataset.state = "ready";
          $(".model-cover").hidden = $(".placeholder").hidden = true;
          canvas.hidden = hour.hidden = $(".presets").hidden = false;
          loader
            .loadAsync("/assets/model/trim.glb")
            .then(({ scene }) => {
              if (!disposed) {
                building.detail(scene);
                queue();
              }
            })
            .catch(() => {
              stage.dataset.detail = "base";
            });
        } else if (!reduce.matches && dt > 0) sample(dt);
        if (!reduce.matches) queue();
      } catch (e) {
        console.warn(e);
        stop();
      }
    }
    function sync() {
      cancelAnimationFrame(frame);
      frame = 0;
      last = rolling = frames = 0;
      queue();
    }
    document.addEventListener("visibilitychange", sync, options);
    reduce.addEventListener(
      "change",
      () => {
        if (reduce.matches) {
          dusk = 0;
          light = null;
          hour.textContent = hour.dataset.dusk;
        }
        sync();
      },
      options,
    );
    viewObserver = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      sync();
    });
    viewObserver.observe(stage);
    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    resize();
    select(0, true);
    resume = 0;
  } catch (e) {
    stop();
    throw e;
  }
}
