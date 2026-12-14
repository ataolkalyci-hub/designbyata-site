// A spherical lens for the six panoramas, and a rectilinear lens for the construction plate.
// The two lenses share a continuous exposure while the camera travels through a threshold.
const shader = `
precision highp float;
varying vec2 xy;
uniform vec4 cameraA,cameraB;
uniform float aspect,clock,life,fade,stage;
uniform sampler2D sceneA,sceneB;
const float pi=3.14159265;
float interval(float a,float b,float x) { return smoothstep(a,a+.005,x)*(1.-smoothstep(b-.005,b,x)); }
float area(vec2 p,vec4 b) {return interval(b.x,b.z,p.x)*interval(b.y,b.w,p.y);}
vec3 shoot(sampler2D tex,vec4 cam){
 float id=cam.w;
 float t=clock,small=1.-smoothstep(.58,1.5,aspect);
 vec2 uv;
 if(id<.5){
  // On a portrait phone most of the extra height belongs to sky and foreground.
  float width=min(1.,max(.72,aspect*.622));
  float h=min(1.57,width*1.598/aspect);
  vec2 offset=xy*vec2(width,h)*.5/cam.z;
  float v=abs(offset.y);
  float knee=.185;
  if(v>knee&&h>1.) {
   float u=v-knee;
   float room=(offset.y>0.?1.-cam.y:cam.y)-knee;
   float limit=h*.5-knee;
   float slope=room/limit;
   v=knee+u*mix(1.,slope,1.-pow(max(0.,1.-u/limit),1.48));
  }
  uv=cam.xy+vec2(offset.x,sign(offset.y)*v);
 } else {
  // Stereographic horizontal mapping and perspective verticals keep jambs upright.
  float hspan=mix(1.33,.794,small);
  if(id==1.)hspan+=.121;
  float a=2.*atan(xy.x*hspan*.5/cam.z);
  float h=atan(xy.y*min(hspan/aspect,1.33)*(.5+.5*cos(a))/cam.z);
  uv=vec2(fract(cam.x+a/(2.*pi)),cam.y+h/pi);
 }
 float x=uv.x,y=uv.y;
 float water=0.,fire=0.,wind=0.,sky=0.,heat=0.;
 if(id<.5){
  float light=smoothstep(.81,.985,stage);
  float q=clamp((y-.654)/.12,0.,1.);
  float stones=interval(.435-q*.143,.505-q*.109,x)*interval(.648,.775,y);
  water=smoothstep(.632+.061*x,.64+.061*x,y)*(1.-smoothstep(.608-.643*(y-.67),.616-.643*(y-.67),x))*(1.-stones)*light;
  fire=(area(uv,vec4(.709,.648,.77,.696))+area(uv,vec4(.478,.531,.563,.565)))*light;
  wind=area(uv,vec4(.82,.258,.984,.498))+area(uv,vec4(.01,.36,.134,.506));
  sky=1.-smoothstep(.14,.225,y);
  heat=light*area(uv,vec4(.153,.29,.9,.649));
 } else if(id<1.5){
  float stones=.038+max(.0,y-.612)*.638;
  float rim=.556+.084*(1.-smoothstep(.02,.419,abs(x-.5)));
  water=smoothstep(min(.61,rim),min(.61,rim)+.008,y)*smoothstep(stones,stones+.012,abs(x-.5))*(1.-smoothstep(.8,.84,y));
  water*=1.-area(uv,vec4(.699,.53,.944,.654));
  fire=area(uv,vec4(.476,.495,.546,.529))+area(uv,vec4(.811,.53,.851,.569));
  sky=1.-smoothstep(.12,.229,y);
  heat=area(uv,vec4(.29,.31,.74,.557));
 } else if(id<2.5){
  fire=area(uv,vec4(.399,.531,.487,.578));
  wind=area(uv,vec4(.123,.315,.151,.627))+area(uv,vec4(.874,.336,.914,.63));
  water=area(uv,vec4(.0,.554,.058,.616));
  heat=area(uv,vec4(.37,.295,.712,.605));
 } else if(id<3.5){
  water=area(uv,vec4(.799,.539,.941,.61));
  fire=area(uv,vec4(.853,.584,.886,.613))+area(uv,vec4(.177,.505,.215,.524));
  wind=area(uv,vec4(.94,.24,.988,.692));
  heat=area(uv,vec4(.383,.363,.607,.529));
 } else if(id<4.5){
  wind=area(uv,vec4(.791,.274,.87,.641));
  water=area(uv,vec4(.867,.522,.998,.566));
  heat=area(uv,vec4(.325,.278,.622,.578));
 } else if(id<5.5){
  water=1.-smoothstep(.79,1.,length((uv-vec2(.477,.645))/vec2(.114,.019)));
  water+=area(uv,vec4(.467,.535,.575,.567));
  heat=area(uv,vec4(.078,.22,.232,.602));
 } else {
  water=area(uv,vec4(.4,.5,.711,.551));
  water+=area(uv,vec4(.329,.531,.53,.563));
  float low=.61+.121*smoothstep(.607,.813,x);
  water+=interval(.641,.9,x)*interval(.621,low,y);
  fire=area(uv,vec4(.384,.61,.478,.741))*smoothstep(.56,.7,y+(.041-abs(x-.437))*.87)*smoothstep(.0,.045,y-.615);
  wind=area(uv,vec4(.093,.12,.302,.426));
  sky=area(uv,vec4(.33,.009,.82,.413));
 }
 float wave=sin(490.*y+2.25*t+sin(x*90.-t*1.35))+.54*sin(807.*y-1.63*t+x*110.)+.21*cos(y*1275.+x*223.+t*3.5);
 float flick=sin(717.*x+8.2*t+sin(y*175.-t*5.))+.52*sin(1333.*x+12.2*t+y*135.)+.27*cos(t*17.+x*509.);
 if(fire>.0){
  vec3 base=texture2D(tex,uv).rgb;
  fire*=smoothstep(.035,.255,base.r-base.b)*smoothstep(.52,.92,base.r);
 }
 uv.y+=life*(.00144*wave*water+.0033*flick*fire);
 uv.x+=life*(.00139*wave*water+.00181*fire*sin(t*4.5+y*162.)+.0029*wind*sin(t*1.67+y*16.)+.0038*sin(t*.24)*sky);
 vec3 c=texture2D(tex,uv).rgb;
 if(id>.5){
  float edge=min(uv.x,1.-uv.x);
  if(edge<.024) {
   vec3 alt=texture2D(tex,vec2(1.-uv.x,uv.y)).rgb;
   c=mix(c,alt,.5*(1.-smoothstep(.0,.024,edge)));
  }
 }
 c*=1.+life*(.056*wave*water+.19*flick*fire+.046*heat*sin(t*1.47+x*23.)+.024*wind*sin(t*1.3+y*41.));
 c+=life*fire*vec3(.102,.044,.008)*max(.0,flick);
 c+=life*vec3(.145,.115,.064)*water*max(0.,wave-.43)*smoothstep(.33,.88,c.r);
 return c;
}
void main(){
 vec3 c;
 if(fade<.001)c=shoot(sceneA,cameraA);
 else {
  // Light spreads from the optical axis, avoiding a dark frame between exposures.
  float a=smoothstep(.0,1.,fade*1.85-.655*length(xy));
  c=mix(shoot(sceneA,cameraA),shoot(sceneB,cameraB),a);
 }
 gl_FragColor=vec4(c,1.);
}`;
export function optics(canvas) {
  const probe = document.createElement('canvas').getContext('webgl');
  const debug = probe?.getExtension('WEBGL_debug_renderer_info');
  const cpu =
    debug &&
    /swiftshader|llvmpipe|software rasterizer/i.test(probe.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  if (!probe || cpu) return strips(canvas);
  const gl = canvas.getContext('webgl', {
    preserveDrawingBuffer: true,
    antialias: false,
    alpha: false,
    depth: false,
    powerPreference: 'low-power',
  });
  if (!gl) return strips(canvas);
  const program = gl.createProgram();
  for (const [kind, code] of [
    [
      gl.VERTEX_SHADER,
      'attribute vec2 pos;varying vec2 xy;void main(){xy=pos*vec2(1.,-1.);gl_Position=vec4(pos,0.,1.);}',
    ],
    [gl.FRAGMENT_SHADER, shader],
  ]) {
    const s = gl.createShader(kind);
    gl.shaderSource(s, code);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const coord = gl.getAttribLocation(program, 'pos');
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.vertexAttribPointer(coord, 2, gl.FLOAT, false, 0, 0);
  gl.enableVertexAttribArray(coord);
  const u = Object.fromEntries(
    'cameraA cameraB aspect clock fade life stage sceneA sceneB'
      .split(' ')
      .map((k) => [k, gl.getUniformLocation(program, k)]),
  );
  gl.uniform1i(u.sceneA, 0);
  gl.uniform1i(u.sceneB, 1);
  const textures = new Map();
  function bind(i, img) {
    gl.activeTexture(gl.TEXTURE0 + i);
    let tex = textures.get(img);
    if (!tex) {
      tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      textures.set(img, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    } else {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (img instanceof HTMLCanvasElement)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, img);
    }
  }
  return (a, b, mix, time, life, stage) => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    bind(0, a.image);
    if (a.image === b.image) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures.get(a.image));
    } else bind(1, b.image);
    for (const [key, value] of Object.entries({
      aspect: canvas.width / canvas.height,
      clock: time,
      fade: mix,
      life,
      stage,
    }))
      gl.uniform1f(u[key], value);
    gl.uniform4fv(u.cameraA, a.pose);
    gl.uniform4fv(u.cameraB, b.pose);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (textures.size > 3)
      for (const [img, texture] of textures)
        if (img !== a.image && img !== b.image) {
          gl.deleteTexture(texture);
          textures.delete(img);
          break;
        }
  };
}
// Longitude strips keep the same yaw, pitch and route on devices without WebGL.
function strips(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const moving = document.createElement('canvas');
  const aux = moving.getContext('2d', { alpha: false });
  const flames = [
    [
      [768, 528, 120, 29],
      [1118, 642, 104, 45],
    ],
    [
      [851, 442, 106, 29],
      [1449, 469, 48, 32],
    ],
    [[709, 472, 157, 39]],
    [
      [311, 441, 68, 24],
      [1522, 515, 48, 24],
    ],
    [],
    [],
    [[679, 530, 179, 130]],
  ];
  // Refraction is limited to horizontal bands inside each basin.
  const ripples = [
    [[0, 662, 939, 330, -0.56, 482, 786]],
    [[0, 548, 1774, 150, 0, 807, 964]],
    [[0, 496, 105, 50, 0]],
    [[1440, 523, 256, 23, 0]],
    [[1564, 473, 200, 21, 0]],
    [[677, 562, 327, 19, 0]],
    [
      [1122, 552, 473, 77, -1.48],
      [712, 469, 512, 31, 0],
    ],
  ];
  function animate(im, id, t) {
    let w = im.naturalWidth,
      h = im.naturalHeight;
    if (!w) return im;
    if (moving.width !== w) {
      moving.width = w;
      moving.height = h;
    }
    aux.drawImage(im, 0, 0);
    for (const [x, y, width, height, taper, cut, end] of ripples[id]) {
      for (let i = 0; i < height - 3; i += 3) {
        const f = Math.sin(i * 0.167 + t * 2.55) + 0.47 * Math.sin(i * 0.293 - t * 2);
        const a = x + Math.max(0, -i * taper),
          s = width + taper * i;
        const line = (start, n) => {
          if (n > 2) aux.drawImage(im, start, y + i + f * 1.45, n, 3, start, y + i, n, 3);
        };
        if (cut && i < (id === 0 ? 101 : 150)) {
          line(a, cut - a - i * (id ? 1.6 : 0));
          line(end + i * (id ? 1.6 : 0), a + s - end - i * (id ? 1.6 : 0));
        } else line(a, s);
      }
    }
    for (const [x, y, width, height] of flames[id]) {
      for (let i = 0; i < width; i += 4) {
        const u = Math.sin(t * 8.7 + i * 0.19) * 0.12 + Math.cos(i * 0.32 - t * 4.1) * 0.081;
        aux.drawImage(im, x + i, y, 4, height, x + i, y + height * u, 4, height * (1 - u));
      }
    }
    return moving;
  }
  return (a, b, mix, time, life) => {
    const W = canvas.width,
      H = canvas.height;
    function draw({ image, pose: [x, y, z, id] }, opacity) {
      const w = image.naturalWidth || image.width,
        h = image.naturalHeight || image.height;
      const im = life ? animate(image, id, time) : image;
      ctx.globalAlpha = opacity;
      const ratio = W / H;
      if (!id) {
        const width = Math.min(1, Math.max(0.72, ratio * 0.622)),
          height = Math.min(1.57, (width * 1.598) / ratio);
        const dx = (x - (width * 0.5) / z) * w;
        if (height <= 1) {
          ctx.drawImage(
            im,
            dx,
            (y - (height * 0.5) / z) * h,
            (w * width) / z,
            (h * height) / z,
            0,
            0,
            W,
            H,
          );
          return;
        }
        function map(q) {
          const v = (Math.abs(q) * height) / z,
            limit = height * 0.5 - 0.185,
            k = Math.max(0, v - 0.185);
          const slope = ((q > 0 ? 1 - y : y) - 0.185) / limit;
          return (
            (y +
              Math.sign(q) * (v + k * (slope - 1) * (1 - Math.pow(Math.max(0, 1 - k / limit), 1.48)))) *
            h
          );
        }
        for (let i = 0; i < H; i += 7) {
          const u = map(i / H - 0.5),
            v = map((i + 7) / H - 0.5);
          ctx.drawImage(im, dx, u, (width * w) / z, v - u, 0, i, W, 7.05);
        }
        return;
      }
      const f = Math.max(0, Math.min(1, (ratio - 0.58) / 0.92));
      const span = 0.794 + 0.536 * f * f * (3 - 2 * f) + (id === 1 ? 0.121 : 0);
      const elev = Math.min(span / ratio, 1.33) / z;
      const step = Math.max(2, Math.floor(W / 410));
      const lon = (i) => Math.atan(((i / W - 0.5) * span) / z);
      for (let i = 0; i < W; i += step) {
        const u = lon(i),
          left = (x + u / Math.PI + 10) % 1;
        const height = Math.atan(elev * (0.5 + 0.5 * Math.cos(u * 2))) / Math.PI;
        const sw = ((lon(i + step) - u) * w) / Math.PI;
        ctx.drawImage(
          im,
          Math.min(left * w, w - sw),
          Math.max(0, Math.min(1 - 2 * height, y - height)) * h,
          sw,
          height * 2 * h,
          i,
          0,
          step + 0.09,
          H,
        );
      }
    }
    draw(a, 1);
    if (mix > 0) draw(b, mix * mix * (3 - 2 * mix));
  };
}
