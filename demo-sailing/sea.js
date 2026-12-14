// Each plate has its own shoreline. Aerial coordinates follow wind-1122.webp.
// The hull, cables and crew are the original, unwarped photograph.
(() => {
  const { reduced } = edition;
  const { refract, register } = window.photoSurface;
  const aerial = document.querySelector(".aerial");
  const photo = aerial.querySelector("img");
  const gallery = document.getElementById("current");

  // The same clock stops when a plate is off screen, behind a dialog,
  // in a background tab, or if motion is reduced.
  function observe(element, prepare) {
    let draw,
      last,
      time = 0,
      frame,
      visible = false;
    function tick(now) {
      if (!last || now - last >= 30) {
        if (last) time += Math.min(80, now - last) * 0.001;
        last = now;
        draw(time);
      }
      frame = requestAnimationFrame(tick);
    }
    function refresh() {
      cancelAnimationFrame(frame);
      last = 0;
      if (!visible || document.hidden || reduced.matches || document.querySelector("dialog[open]")) return;
      draw ||= prepare();
      frame = requestAnimationFrame(tick);
    }
    const observer = new MutationObserver(refresh);
    for (const dialog of document.querySelectorAll("dialog"))
      observer.observe(dialog, { attributes: true, attributeFilter: ["open"] });
    new IntersectionObserver(
      (entries) => {
        visible = entries.at(-1).intersectionRatio >= 0.001;
        refresh();
      },
      { threshold: 0.001 },
    ).observe(element);
    reduced.addEventListener("change", refresh);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
  }

  // Red = open water, green = stream of foam, blue = sunlit ripples.
  // A low-resolution mask softens the edge from still water to fast wake.
  function currents() {
    const field = document.createElement("canvas");
    field.width = 281;
    field.height = 351;
    const ctx = field.getContext("2d");
    ctx.scale(field.width / 1122, field.height / 1402);
    ctx.fillStyle = "#ff0000";
    ctx.fillRect(0, 0, 1122, 1402);
    const light = ctx.createRadialGradient(1056, 1084, 75, 1056, 1084, 460);
    light.addColorStop(0, "#ff00ff");
    light.addColorStop(1, "#ff0000");
    ctx.fillStyle = light;
    ctx.fillRect(0, 0, 1122, 1402);
    const foam = new Path2D(
      "M-65 1291Q140 1084 277 1066M61 1470Q151 1267 336 1101M297 1130Q671 1092 872 773",
    );
    ctx.lineCap = "round";
    ctx.strokeStyle = "#ffff00";
    for (const [size, opacity] of [
      [181, 0.12],
      [139, 0.25],
      [102, 0.33],
      [60, 0.55],
    ]) {
      ctx.lineWidth = size;
      ctx.globalAlpha = opacity;
      ctx.stroke(foam);
    }
    ctx.globalAlpha = 1;
    const fixed = new Path2D(
      "M0 0H398Q347 192 0 281ZM589 33L623 35L901 652L935 661L911 709Q734 1050 339 1123Q280 1134 260 1062Q235 1012 289 977ZM346 910L328 973L388 932Z",
    );
    ctx.fillStyle = ctx.strokeStyle = "#000";
    ctx.fill(fixed);
    for (const [size, opacity] of [
      [71, 0.18],
      [41, 0.35],
      [22, 0.72],
      [11, 1],
    ]) {
      ctx.lineWidth = size;
      ctx.globalAlpha = opacity;
      ctx.stroke(fixed);
    }
    ctx.globalAlpha = 1;
    return field;
  }

  const vertex = `
    attribute vec2 point;
    varying vec2 uv;
    void main() {
      gl_Position=vec4(point,0.,1.);
      uv=point*vec2(.5,-.5)+.5;
    }
  `;
  // Two staggered samples let crests travel continuously towards the
  // stern. A smaller crossing swell separates the sun glitter from the wake.
  const fragment = `
    precision highp float;
    varying vec2 uv;
    uniform sampler2D image, mask;
    uniform float time;
    void main() {
      vec3 m=texture2D(mask,uv).rgb;
      vec3 base=texture2D(image,uv).rgb;
      if(m.r<.01){ gl_FragColor=vec4(base,1.); return; }
      vec2 p=uv*vec2(1122.,1402.);
      float a=sin(p.y*.065+p.x*.018-time*1.7);
      float b=sin(p.y*.132-p.x*.086-time*2.7+a);
      float c=cos(p.y*.057+p.x*.092+time*1.87+b);
      float froth=m.g*m.r;
      vec2 ripple=vec2(a+b*.75,c-a*.63+b*.32)*(1.+2.1*froth);
      // Fade the current at the crop boundary to avoid repeating the last texel.
      vec2 edge=smoothstep(vec2(0.),vec2(.042),min(uv,1.-uv));
      float phase=fract(time*.46+.071*a+.035*b);
      vec2 flow=vec2(-1.,.83)*(14.+60.*froth);
      vec2 scale=edge*m.r/vec2(1122.,1402.);
      vec2 current=uv+scale*ripple;
      vec3 x=texture2D(image,current-scale*flow*(phase-.5)).rgb;
      vec3 y=texture2D(image,current-scale*flow*(fract(phase+.5)-.5)).rgb;
      vec3 sea=mix(y,x,smoothstep(0.,1.,1.-abs(2.*phase-1.)));
      float glint=m.b*smoothstep(.42,.84,sea.r)*(.64*a+.38*b+.43*c);
      sea+=vec3(1.,.93,.69)*glint*.29;
      sea*=1.+(.016+.036*froth)*(a+c);
      gl_FragColor=vec4(mix(base,sea,m.r*(.76+.24*froth)),1.);
    }
  `;
  function channel() {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl", { antialias: false, depth: false, alpha: false });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "point");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    function texture(unit, name) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.uniform1i(gl.getUniformLocation(program, name), unit);
      for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
        gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
      for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
    }
    function upload(el) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, el);
    }
    texture(1, "mask");
    upload(currents());
    texture(0, "image");
    const seconds = gl.getUniformLocation(program, "time");
    canvas.className = "flow";
    canvas.setAttribute("aria-hidden", "true");
    let source;
    return (time) => {
      if (!photo.naturalWidth || !photo.complete) return;
      if (source !== photo.currentSrc) {
        const width = Math.min(1122, Math.round(aerial.clientWidth * Math.min(1.75, devicePixelRatio)));
        canvas.width = width;
        canvas.height = Math.round((width * 1402) / 1122);
        gl.viewport(0, 0, canvas.width, canvas.height);
        upload(photo);
        source = photo.currentSrc;
        if (!canvas.isConnected) {
          aerial.append(canvas);
          aerial.classList.add("underway");
        }
      }
      if (gl.isContextLost()) return false;
      gl.uniform1f(seconds, time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    };
  }
  function underSail() {
    let sail;
    try {
      sail = channel();
    } catch {
      sail = null;
    }
    let water;
    return (t) => {
      if (!photo.naturalWidth) return;
      if (sail && sail(t) !== false) return;
      if (!water) {
        sail = null;
        aerial.querySelector(".flow")?.remove();
        aerial.classList.remove("underway");
        water = refract(photo, aerial, () => ({
          bounds: [0, 0.12, 1, 1],
          amount: 1.18,
          sun: 0.9,
          clip: "polygon(0 13%,43% 0,24% 66%,20% 78%,39% 80%,64% 68%,86% 43%,60% 0,100% 0,100% 100%,0 100%)",
        }));
      }
      water(t);
    };
  }
  observe(aerial, underSail);

  // The rail cuts diagonally across the sunset. Treat its three patches
  // independently so the stanchion, timber and stainless wire stay straight.
  const waters = {
    skyline: [
      {
        bounds: [0.031, 0.546, 1, 1],
        sun: 0.068,
        amount: 1.52,
        clip: "polygon(0 0,100% 0,100% 91%,22% 34%,20% 33%,0 19%)",
      },
      {
        bounds: [0.022, 0.65, 0.217, 0.868],
        sun: 0.37,
        amount: 1.21,
        clip: "polygon(0 5%,100% 33%,100% 100%,0 54%)",
      },
      { bounds: [0.25, 0.72, 0.94, 1], amount: 1.17, clip: "polygon(0 3%,100% 100%,22% 100%,0 72%)" },
    ],
    cape: [
      {
        bounds: [0, 0.529, 1, 1],
        sun: 0.736,
        amount: 1.64,
        clip: "polygon(0 3%,43% 6%,100% 23%,100% 100%,0 100%)",
      },
    ],
    stilts: [
      {
        bounds: [0, 0.549, 1, 1],
        sun: 0.641,
        amount: 1.82,
        clip: "polygon(0 0,38% 0,38% 20%,62% 23%,100% 25%,100% 100%,0 100%)",
      },
    ],
  };
  function strip(container, img, x, y, w, h) {
    const pane = document.createElement("canvas");
    pane.className = "sea-effect";
    pane.setAttribute("aria-hidden", "true");
    pane.width = w;
    pane.height = h;
    container.append(pane);
    register(img, (fit) => fit(pane, x / 960, y / 640, (x + w) / 960, (y + h) / 640));
    return pane.getContext("2d");
  }
  // Reuse the distant boat already on the Brickell horizon. The lower edge
  // of its hull follows the chop, leaving a tapering track behind.
  function crossing(frame, img) {
    const ctx = strip(frame, img, 0, 310, 960, 65);
    if (!ctx) return;
    const hull = new Path2D("M-14-3L-8-4L-1-32L9-4L13-4L9 0L-10 1Z");
    const trail = ctx.createLinearGradient(0, 0, 70, 0);
    trail.addColorStop(0, "#ffe2a4c2");
    trail.addColorStop(1, "#ffe1ac00");
    return (t) => {
      ctx.clearRect(0, 0, 960, 65);
      ctx.save();
      ctx.beginPath();
      ctx.rect(855, 9, 28, 37);
      ctx.clip();
      ctx.drawImage(img, 31, -310, 960, 640);
      ctx.restore();
      const x = 982 - ((113 + t * 7.6) % 968);
      ctx.save();
      ctx.translate(x, 43 + Math.sin(t * 1.35) * 0.55);
      ctx.globalAlpha = Math.min(1, (x - 14) / 64);
      ctx.strokeStyle = trail;
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(66, -1.6);
      ctx.moveTo(8, 0.6);
      ctx.quadraticCurveTo(33, Math.sin(t * 2.1), 72, 2.4);
      ctx.stroke();
      ctx.clip(hull);
      ctx.drawImage(img, -869, -353, 960, 640);
      ctx.restore();
    };
  }
  // Return three short bands of the photographed white water toward
  // the beach. The curve stops just before the first rocks.
  function shore(frame, img) {
    const ctx = strip(frame, img, 0, 337, 444, 49);
    if (!ctx) return;
    return (t) => {
      ctx.clearRect(0, 0, 444, 49);
      for (let i = 0; i < 3; i++) {
        const phase = (t * 0.24 + i / 3) % 1;
        const depth = (1 - phase) ** 1.3;
        ctx.globalAlpha = 0.53 * Math.sin(Math.PI * phase) ** 1.9;
        for (let x = 0; x < 444; x += 6) {
          const y = 343 + 10 * (x / 444) ** 2 + 0.5 * Math.sin(0.063 * x);
          const wave = depth * (10 + x * 0.035) + Math.sin(x * 0.067 + 4 * phase) * 1.25;
          ctx.drawImage(img, x, y - 2, 6, 5, x, y - 337 + wave, 6, 2.5);
        }
      }
    };
  }

  function landscape(frame) {
    const img = frame.querySelector("img"),
      id = frame.dataset.bay;
    const water = waters[id].map((area) => refract(img, frame, () => area));
    if (id === "skyline") water.push(crossing(frame, img));
    if (id === "cape") water.push(shore(frame, img));
    const cloud = document.createElement("i");
    cloud.className = "cloud";
    frame.append(cloud);
    register(img, (fit) => {
      cloud.style.backgroundImage = 'url("' + img.currentSrc + '")';
      fit(cloud);
    });
    return (t) => {
      if (!img.complete || !img.naturalWidth) return;
      for (const paint of water) paint?.(t);
    };
  }
  observe(gallery, () => {
    const plates = new Map(
      [...gallery.querySelectorAll("[data-bay]")].map((el) => [el.closest("article"), landscape(el)]),
    );
    const articles = [...plates.keys()];
    return (t) => {
      for (const article of articles)
        if (!article.inert || article.classList.contains("departing")) plates.get(article)(t);
    };
  });
})();
