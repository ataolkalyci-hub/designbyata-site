// The four landing angles share one lens. Positions on each texture are measured
// in turns from its left edge and fractions of a half-turn down from the zenith.
window.AstraTour = (() => {
  const tau = 2 * Math.PI;
  const sites = [
    { id: 'coast', yaw: 0, pitch: 0.147, span: 166, narrow: 103, gate: [0.535, 0.555] },
    { id: 'pool', yaw: -2.82, pitch: -0.153, span: 147, narrow: 90, gate: [0.13, 0.628] },
    { id: 'room', yaw: -0.838, pitch: -0.098, span: 158, narrow: 95, gate: [0.452, 0.552] },
    { id: 'roof', yaw: 0.077, pitch: -0.108, span: 155, narrow: 98, gate: [0.575, 0.523] },
  ];
  const limit = (x, a, b) => Math.min(b, Math.max(a, x));
  const wrap = (x) => x - tau * Math.floor(x / tau + 0.5);
  const ease = (x) => 1 - (1 - x) ** 4;
  const initial = (i) => ({ i, yaw: sites[i].yaw, pitch: sites[i].pitch, zoom: 1 });

  // A panoramic perspective lens keeps the villa's vertical lines straight.
  // For every camera ray, sample the sphere in longitude and latitude.
  const vertex = `
    attribute vec2 xy;
    varying vec2 screen;
    void main(){screen=xy;gl_Position=vec4(xy,0.0,1.0);}
  `;
  const fragment = `
    precision highp float;
    varying vec2 screen;
    uniform sampler2D photo;
    uniform vec4 camera;
    uniform float scene, seconds, life;
    const float PI=3.14159265359;
    float inside(float v,float a,float b){
      return smoothstep(a,a+.008,v)*(1.-smoothstep(b-.008,b,v));
    }
    vec3 view(vec2 uv){
      // The panoramic textures overlap at the rear meridian.
      uv.x=.01+.98*uv.x;
      vec3 color=texture2D(photo,uv).rgb;
      float edge=min(uv.x,1.-uv.x);
      if(edge<.02){
        vec3 rear=texture2D(photo,vec2(uv.x+.98*sign(.5-uv.x),uv.y)).rgb;
        color=mix(color,rear,.5*(1.-smoothstep(.01,.02,edge)));
      }
      return color;
    }
    void main(){
      float a=2.*atan(screen.x*camera.z*.5);
      float horizon=scene<.5?-.102:scene<2.5?-.056:0.;
      float elevation=atan((screen.y*camera.w+tan(camera.y-horizon))*(.5+.5*cos(a)))+horizon;
      vec2 uv=vec2(fract(.5+(a+camera.x)/(2.*PI)),.5-elevation/PI);
      float x=uv.x, y=uv.y;
      float water=0., fire=0., glow=0.;
      float t=seconds;
      if(scene<.5){
        float ledge=.667-.048*pow(abs(x-.5)*4.,2.);
        float jetty=.055+pow(max(0.,y-.68),1.7)*1.18;
        water=inside(y,.538,.94)*smoothstep(.155,.207,abs(x-.5));
        water=max(water,inside(y,ledge,.89)*smoothstep(jetty,jetty+.015,abs(x-.5)));
        water=max(water,inside(x,.344,.566)*inside(y,.551,.572)*.51);
      }else if(scene<1.5){
        float side=min(x,1.-x);
        water=inside(y,.521,.817)*(1.-smoothstep(.092,.103,side+max(0.,y-.671)*.54));
        glow=(1.-smoothstep(.11,.32,y))*(1.-smoothstep(.31,.47,side));
      }else if(scene<2.5){
        water=inside(x,.395,.619)*inside(y,.526,.59)*.48;
        water*=1.-inside(x,.425,.464);
        fire=inside(x,.129,.217)*inside(y,.563,.612);
      }else{
        water=inside(x,.377,.766)*inside(y,.504,.55);
        water=max(water,inside(x,.58,.68)*inside(y,.515,.571));
        water*=1.-inside(x,.493,.53);
        water*=1.-inside(x,.631,.659);
        fire=inside(x,.494,.527)*inside(y,.607,.654);
      }
      float wave=sin(t*1.43+y*407.+sin(x*141.-t*1.98))+.56*sin(x*251.+y*530.+t*2.31);
      float flicker=sin(t*8.3+x*627.+y*71.)+.52*sin(t*13.2-x*403.+y*39.);
      uv.y+=life*(wave*water*.00137+fire*flicker*.0027);
      uv.x+=life*.00068*sin(y*334.+x*85.+t*1.58)*water;
      vec3 col=view(uv);
      col*=1.+life*(water*wave*.018+fire*flicker*.14+glow*wave*.031);
      gl_FragColor=vec4(col,1.);
    }
  `;
  function sphere(canvas) {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: 'low-power',
    });
    if (!gl) throw Error('WebGL unavailable');
    const program = gl.createProgram();
    for (const [kind, code] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const vertices = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'xy');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const u = (name) => gl.getUniformLocation(program, name);
    const camera = u('camera'),
      seconds = u('seconds'),
      scene = u('scene'),
      life = u('life');
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return {
      set(img) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      },
      draw(p, x, y, t, moving) {
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform4f(camera, p.yaw, p.pitch, x, y);
        gl.uniform1f(scene, p.i);
        gl.uniform1f(seconds, t);
        gl.uniform1f(life, moving ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (!moving) gl.flush();
      },
      destroy() {
        gl.deleteBuffer(vertices);
        gl.deleteTexture(texture);
        gl.deleteProgram(program);
      },
    };
  }

  // Browsers without WebGL use the same horizontal lens and all four viewpoints.
  function strips(canvas) {
    const c = canvas.getContext('2d', { alpha: false });
    let image;
    return {
      set(img) {
        image = img;
      },
      draw(p, x, y) {
        const w = canvas.width,
          h = canvas.height;
        const a = (u) => 2 * Math.atan((u / w - 0.5) * x);
        const step = Math.max(2, Math.ceil(w / 340));
        for (let j = 0; j < w; j += step) {
          const d = a(j),
            v = (d + p.yaw) / tau + 0.5;
          const span = Math.atan(y * (0.5 + 0.5 * Math.cos(d))) / Math.PI;
          c.drawImage(
            image,
            (v - Math.floor(v)) * image.width,
            (0.5 - p.pitch / Math.PI - span) * image.height,
            ((a(j + step) - d) * image.width) / tau,
            2 * span * image.height,
            j,
            0,
            step + 1,
            h,
          );
        }
      },
      destroy() {},
    };
  }

  return function mount(root, { signal, base, motion, menu, controls, save, message }) {
    const look = root.querySelector('#look');
    const frame = look.parentElement;
    const buttons = Array.from(root.querySelectorAll('[data-stop]'));
    const gate = root.querySelector('.tour-gate');
    const status = root.querySelector('.tour-status');
    const images = new Map();
    const touches = new Map();
    const listen = (node, event, fn) => node.addEventListener(event, fn, { signal });
    const isEnglish = () => document.documentElement.lang === 'en';
    let renderer,
      canvas,
      cover,
      loaded,
      visible = false,
      requested = 0,
      fallingBack = false;
    let camera = initial(0),
      pose = { ...camera },
      destination,
      flight,
      drag,
      previousTap,
      near = false;
    let width,
      height,
      raf = 0,
      time = 0,
      last = 0,
      free = true,
      lensX,
      lensY;

    function makeRenderer() {
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      if (!fallingBack) {
        try {
          renderer = sphere(canvas);
        } catch {
          fallingBack = true;
          canvas = document.createElement('canvas');
        }
      }
      if (fallingBack) renderer = strips(canvas);
      canvas.setAttribute('aria-hidden', 'true');
      look.prepend(canvas);
      listen(canvas, 'webglcontextlost', (event) => {
        event.preventDefault();
        if (signal.aborted || fallingBack) return;
        canvas.remove();
        fallingBack = true;
        makeRenderer();
        if (loaded) renderer.set(loaded);
        measure();
      });
    }
    function measure() {
      width = look.clientWidth;
      height = look.clientHeight;
      if (!canvas || !width || !height) return;
      const factor = Math.min(
        devicePixelRatio || 1,
        1.65,
        (fallingBack ? 1000 : 1700) / Math.max(width, height),
      );
      canvas.width = Math.round(width * factor);
      canvas.height = Math.round(height * factor);
      paint();
      if (motion.matches) wake();
    }
    function paint() {
      if (!loaded || !width || !height) return;
      const site = sites[pose.i];
      const aspect = width / height;
      const span = Math.min(site.span, site.narrow + 50 * (aspect - 0.78));
      lensX = (2 * Math.tan((span * tau) / 1440)) / pose.zoom;
      lensY = lensX / limit(aspect, 0.95, 2.17);
      renderer.draw(pose, lensX, lensY, time, !motion.matches);
      const a = wrap(((site.gate[0] - 0.5) * tau) / 0.98 - pose.yaw);
      const elevation = (0.5 - site.gate[1]) * Math.PI - pose.pitch;
      const x = width * (0.5 + Math.tan(a / 2) / lensX);
      const horizon = [-0.102, -0.056, -0.056, 0][pose.i];
      const vertical =
        Math.tan((0.5 - site.gate[1]) * Math.PI - horizon) / (0.5 + 0.5 * Math.cos(a)) -
        Math.tan(pose.pitch - horizon);
      const y = height * (0.5 - vertical / (2 * lensY));
      gate.hidden =
        !!drag ||
        x < 27 ||
        x > width - 27 ||
        y < 28 ||
        y > height - 28 ||
        Math.abs(elevation) > 1.48 ||
        pose.zoom > 1.14;
      if (!gate.hidden) {
        gate.style.transform =
          'translate3d(' + Math.round(x - 25) + 'px,' + Math.round(y - 25) + 'px,0)';
        gate.classList.toggle('flip', x > width - 134);
      }
    }
    function tick(now) {
      raf = 0;
      if (!visible || document.hidden || menu.open || signal.aborted || !loaded) return;
      const dt = last ? Math.min(now - last, 75) : 0;
      time += dt / 1000;
      last = now;
      if (flight) {
        const f = motion.matches ? 1 : limit((now - flight.start) / flight.ms, 0, 1);
        const t = ease(f);
        for (const k of ['yaw', 'pitch', 'zoom']) pose[k] = flight.from[k] + flight.diff[k] * t;
        if (f === 1) {
          flight = null;
          pose = { ...camera };
        }
      } else if (free && !motion.matches) {
        pose.yaw = camera.yaw + Math.sin(time * 0.21) * 0.047;
        pose.pitch = camera.pitch + Math.sin(time * 0.16) * 0.008;
      }
      paint();
      // A still frame also needs to reach WebKit's second display buffer.
      if (
        flight ||
        (!motion.matches && (!fallingBack || free)) ||
        (motion.matches && dt === 0 && now > 0)
      )
        raf = requestAnimationFrame(tick);
    }
    function wake() {
      cancelAnimationFrame(raf);
      last = 0;
      if (visible && !document.hidden && !menu.open && loaded) raf = requestAnimationFrame(tick);
    }
    function stop() {
      free = false;
      flight = null;
      camera = { ...pose };
    }
    function aim(target, ms = 520) {
      camera = {
        ...target,
        zoom: limit(target.zoom, 1, 1.85),
        yaw: wrap(target.yaw),
        pitch: limit(target.pitch, -0.54, 0.53),
      };
      if (motion.matches || !ms) {
        flight = null;
        pose = { ...camera };
        paint();
        if (motion.matches) wake();
        return;
      }
      flight = {
        start: performance.now(),
        ms,
        from: { ...pose },
        diff: {
          yaw: wrap(camera.yaw - pose.yaw),
          pitch: camera.pitch - pose.pitch,
          zoom: camera.zoom - pose.zoom,
        },
      };
      wake();
    }
    function read(i) {
      if (!images.has(i)) {
        const img = new Image();
        img.src = base + 'media/tour-' + sites[i].id + '.webp';
        images.set(
          i,
          img
            .decode()
            .then(() => img)
            .catch((err) => {
              if (img.naturalWidth) return img;
              images.delete(i);
              throw err;
            }),
        );
      }
      return images.get(i);
    }

    // Copy just the last rendered frame while changing textures. The previous
    // view remains in place throughout network and decode delays.
    function hold() {
      cover?.remove();
      cover = document.createElement('canvas');
      cover.width = canvas.width;
      cover.height = canvas.height;
      cover.setAttribute('aria-hidden', 'true');
      paint();
      cover.getContext('2d').drawImage(canvas, 0, 0);
      look.append(cover);
      return cover;
    }
    async function visit(i, restore) {
      if (signal.aborted || !sites[i]) return;
      const request = ++requested;
      destination = i;
      if (loaded && i === pose.i) {
        frame.removeAttribute('aria-busy');
        free = false;
        aim(restore || initial(i), restore ? 0 : 750);
        return;
      }
      frame.setAttribute('aria-busy', 'true');
      let image;
      try {
        image = await read(i);
      } catch {
        if (request === requested && !signal.aborted) {
          frame.removeAttribute('aria-busy');
          destination = null;
          message(
            'View unavailable. Choose a room to try again.',
            'Görünüm yüklenemedi. Bir mekân seçerek tekrar deneyin.',
          );
        }
        return;
      }
      if (request !== requested || signal.aborted) return;
      if (!renderer) {
        makeRenderer();
        measure();
      }
      const instant = !!restore || motion.matches;
      const previous = loaded && !instant ? hold() : null;
      touches.clear();
      drag = null;
      flight = null;
      renderer.set(image);
      loaded = image;
      pose = { ...(restore || initial(i)) };
      time = 0;
      free = !restore;
      if (!instant) pose.zoom = 1.065;
      buttons.forEach((el, j) => el.setAttribute('aria-pressed', j === i));
      gate
        .querySelector('span')
        .replaceWith(buttons[(i + 1) % sites.length].firstElementChild.cloneNode(true));
      frame.removeAttribute('aria-busy');
      frame.classList.add('ready');
      if (previous) {
        const fade = previous.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 745,
          easing: 'cubic-bezier(.37,0,.63,1)',
          fill: 'both',
        });
        fade.onfinish = () => {
          previous.remove();
          if (cover === previous) cover = null;
        };
      }
      aim(restore || initial(i), instant ? 0 : 1180);
      paint();
      wake();
      if (!restore && visible) {
        status.textContent = buttons[i].textContent;
        if (previous) save();
      }
    }
    controls(buttons, (i) => visit(i));
    gate.onclick = () => {
      look.focus({ preventScroll: true });
      visit((pose.i + 1) % sites.length);
    };
    function adjust(type) {
      if (!loaded) return;
      free = false;
      if (type === 'reset') aim(initial(pose.i), 780);
      else aim({ ...camera, zoom: camera.zoom * (type === 'in' ? 1.23 : 1 / 1.23) });
    }
    root.querySelectorAll('[data-lens]').forEach((el) => (el.onclick = () => adjust(el.dataset.lens)));
    function toggleZoom() {
      if (!loaded) return;
      free = false;
      aim({ ...camera, zoom: camera.zoom > 1.07 ? 1 : 1.63 }, 660);
    }
    listen(look, 'keydown', (e) => {
      if (!loaded || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key;
      if (key === '+' || key === '=') adjust('in');
      else if (key === '-') adjust('out');
      else if (key === '0' || key === 'Home') adjust('reset');
      else if (key === 'Enter') toggleZoom();
      else if (['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(key)) {
        free = false;
        const step = 0.3 / camera.zoom;
        aim(
          {
            ...camera,
            yaw: camera.yaw + (key === 'ArrowRight' ? step : key === 'ArrowLeft' ? -step : 0),
            pitch:
              camera.pitch + (key === 'ArrowUp' ? step * 0.55 : key === 'ArrowDown' ? -step * 0.55 : 0),
          },
          390,
        );
      } else return;
      e.preventDefault();
    });
    function gap() {
      const [a, b] = touches.values();
      return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
    }
    listen(look, 'pointerdown', (e) => {
      if (!loaded || e.button !== 0 || touches.size === 2) return;
      look.setPointerCapture(e.pointerId);
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stop();
      drag = { ...pose, x: e.clientX, y: e.clientY, start: performance.now(), moved: false };
      if (touches.size === 2) {
        drag.gap = gap();
        drag.moved = true;
      }
    });
    listen(look, 'pointermove', (e) => {
      if (!drag || !touches.has(e.pointerId)) return;
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (Math.hypot(dx, dy) > 4) drag.moved = true;
      if (!drag.moved) return;
      if (drag.gap && touches.size === 2) aim({ ...pose, zoom: (drag.zoom * gap()) / drag.gap }, 0);
      else
        aim(
          {
            ...pose,
            yaw: drag.yaw - (dx * lensX * 2) / width,
            pitch: drag.pitch + (dy * lensY * 1.6) / height,
          },
          0,
        );
    });
    function release(e) {
      if (!touches.delete(e.pointerId) || !drag) return;
      if (touches.size) {
        const point = touches.values().next().value;
        drag = { ...pose, ...point, moved: true };
        return;
      }
      const now = performance.now();
      if (e.type === 'pointerup' && !drag.moved && now - drag.start < 380) {
        if (
          previousTap &&
          now - previousTap.time < 365 &&
          Math.hypot(drag.x - previousTap.x, drag.y - previousTap.y) < 40
        ) {
          toggleZoom();
          previousTap = null;
        } else previousTap = { time: now, x: drag.x, y: drag.y };
      } else previousTap = null;
      drag = null;
      paint();
    }
    for (const name of ['lostpointercapture', 'pointercancel', 'pointerup']) listen(look, name, release);
    const sizing = new ResizeObserver(measure);
    sizing.observe(look);
    const preload = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near = true;
        if (destination == null) visit(0);
        preload.disconnect();
      },
      { rootMargin: '420px' },
    );
    preload.observe(root);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && near && destination == null) visit(0);
      wake();
    });
    observer.observe(look);
    for (const [node, event] of [
      [document, 'visibilitychange'],
      [menu, 'close'],
      [motion, 'change'],
    ])
      listen(node, event, wake);
    signal.addEventListener('abort', () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      preload.disconnect();
      sizing.disconnect();
      renderer?.destroy();
      images.clear();
    });
    return {
      snapshot() {
        const copy = root.cloneNode(true);
        copy.removeAttribute('id');
        copy.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
        if (loaded) {
          paint();
          copy.querySelectorAll('canvas').forEach((out, i) => {
            const input = i === 0 ? canvas : cover;
            if (input) out.getContext('2d').drawImage(input, 0, 0);
          });
        }
        return copy;
      },
      pose: () => (loaded ? { ...(flight ? camera : pose) } : null),
      restore(saved) {
        if (sites[saved.i]) visit(saved.i, saved);
      },
    };
  };
})();
