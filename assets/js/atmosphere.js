import * as T from "../vendor/three.module.min.js";

// Reflect the same horizon in the curtain wall and both moving water surfaces.
// Lighting here is in linear space. Three applies ACES and sRGB exactly once.
const world = `
uniform float clockTime, dusk;
uniform vec3 sun;
uniform sampler2D tide,wind,mist,curtain,skyPhoto;
varying vec3 p,n;
varying vec2 tex;
varying float id;
float hash(float x){return fract(sin(x*253.49)*47853.23);}
vec3 sky(vec3 ray){
 float alt=max(0.,ray.y);
 float theta=length(ray-sun);
 float direction=atan(ray.x,-ray.z)-atan(sun.x,-sun.z);
 float longitude=acos(cos(direction));
 vec2 uv=vec2(.626-longitude*.177,.770-alt*1.21);
 vec3 photo=texture2D(skyPhoto,vec2(uv.x,clamp(uv.y,.002,.756))).rgb;
 float disc=length(uv-vec2(.626,.734));
 photo=mix(vec3(1.,.745,.433),photo,smoothstep(.015,.05,disc));
 vec3 col=pow(photo,vec3(2.5))*vec3(1.15,.92,.88);
 col=mix(col,vec3(.072,.134,.21),smoothstep(.53,1.,alt));
 float haze=exp(-theta*4.);
 vec3 twilight=mix(vec3(.008,.017,.042),vec3(.35,.093,.031),exp(-alt*7.5));
 col=mix(col,twilight*(.52+photo.r*.92),dusk);
 vec2 cloud=ray.xz/(.15+alt)*vec2(.23,.43);
 float fine=texture2D(mist,cloud+vec2(clockTime*.0016,0.)).r;
 col*=1.+.24*(fine-.5);
 col+=haze*mix(vec3(.72,.29,.053),vec3(.24,.056,.004),dusk);
 col+=vec3(1.,.51,.115)*(5.*exp(-theta*41.)+48.*(1.-smoothstep(.015,.017,theta)))*(1.-dusk);
 vec3 veil=mix(vec3(.84,.53,.38),vec3(.084,.041,.037),dusk);
 return mix(col,veil,1.-smoothstep(-.037,.038,ray.y));
}
vec3 horizon(vec3 r){
 float az=atan(r.z,r.x);
 float block=floor(az*27.);
 float edge=.014+.11*pow(hash(block),2.);
 float land=1.-smoothstep(edge-.018,edge+.018,abs(r.y));
 return mix(sky(vec3(r.x,abs(r.y),r.z)),mix(vec3(.092,.115,.137),vec3(.024,.019,.026),dusk)*(.45+hash(block)),land*.81);
}
`;
const vertexShader = `
varying vec3 p,n;
varying vec2 tex;
varying float id;
void main(){
 vec4 q=vec4(position,1.);
 vec3 norm=normal;
 id=0.;
 #ifdef USE_INSTANCING
 q=instanceMatrix*q;
 norm=mat3(instanceMatrix)*norm;
 id=float(gl_InstanceID);
 #endif
 p=(modelMatrix*q).xyz;
 n=normalize(mat3(modelMatrix)*norm);
 tex=uv;
 #ifdef USE_INSTANCING
 tex=vec2(mod(id,56.)*2.+uv.x*2.,floor(id/56.)+uv.y);
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
const programs = {
  dome: `col=sky(-eye);`,
  water: `
  vec2 uv=p.xz;
  vec3 a=texture2D(tide,uv*.021+clockTime*vec2(.005,.009)).xyz*2.-1.;
  vec3 b=texture2D(wind,uv*.057-clockTime*vec2(.007,.013)).xyz*2.-1.;
  bool pool=p.y>3.;
  vec2 wave=(a.xy+b.yx*.52)*(pool?.105:.28);
  vec3 normalW=normalize(vec3(wave.x,1.,wave.y));
  vec3 refl=reflect(-eye,normalW);
  float fresnel=pow(1.-clamp(dot(eye,normalW),0.,1.),3.);
  vec3 deep=pool?vec3(.022,.385,.41):vec3(.012,.064,.086);
  vec3 mirror=sky(vec3(refl.x,abs(refl.y),refl.z));
  float shade=1.-smoothstep(.03,.155,abs(refl.y));
  mirror*=1.-shade*(.46+.19*texture2D(mist,refl.xz*2.).r);
  mirror=min(mirror,vec3(2.3,1.47,.93));
  float pier=1.-smoothstep(40.,150.,length(p.xz));
  mirror*=1.-pier*.34;
  float sunbeam=pow(max(0.,dot(refl,sun)),470.);
  col=mix(deep*(1.-.88*dusk),mirror,.095+fresnel*.34);
  col+=vec3(6.,2.94,.78)*sunbeam*(1.-dusk);
  col*=1.+wave.x*.62+wave.y*.48;
  if(!pool){
   float d=length(p.xz);
   col*=.51+.49*smoothstep(45.,127.,d);
   col=mix(col,mix(vec3(.84,.53,.38),vec3(.084,.041,.037),dusk),smoothstep(640.,1340.,d));
  }`,
  glass: `
  vec2 panes=tex;
  vec3 room=texture2D(curtain,panes/16.).rgb;
  vec3 N=normalize(n);
  vec3 r=reflect(-eye,N);
  r.y+=.026*(room.x-.45);
  vec3 reflection=horizon(r);
  float gloss=pow(1.-abs(dot(eye,N)),3.);
  float facing=max(0.,dot(N,sun));
  vec3 cool=mix(vec3(.023,.062,.093),vec3(.012,.018,.03),dusk);
  float shade=room.b;
  col=cool*(.52+room.r*.82);
  col+=reflection*vec3(.35,.58,.74)*(.25+.93*gloss)*(.16+room.r)*shade;
  col+=vec3(1.,.71,.36)*pow(facing,8.)*.34*(1.-dusk);
  float seed=hash(dot(floor(panes),vec2(3.,71.)));
  col*=.54+.71*seed;
  float lit=smoothstep(.12,.58,room.g)*smoothstep(.34,.64,seed);
  col+=vec3(1.55,.78,.29)*lit*(.14+dusk*1.6)*room.g;
  col*=.42+.58*shade;
  float rim=pow(max(0.,dot(normalize(r.xz),normalize(sun.xz))),128.);
  col+=vec3(2.4,1.21,.39)*rim*(1.-dusk)*shade*(.28+room.r);
  if(id<.5&&tex.y>1.){
    col=mix(col,vec3(.75,.66,.57)*(1.-.7*dusk),1.-smoothstep(.1,.16,fract(tex.y)));
  }`,
  city: `
  vec2 uv=vec2(dot(p.xz,vec2(.18)),p.y*.282);
  float rnd=hash(id+.02),wall=step(.1,fract(uv.x))*step(.25,fract(uv.y));
  float sunlight=dot(n,sun)*.5+.5;
  float windows=hash(floor(uv.x)*74.24+floor(uv.y)*41.88+id);
  col=mix(vec3(.025,.041,.06),vec3(.32,.247,.21),rnd*sunlight);
  col*=.71+sunlight*.66-wall*(.55-.21*windows);
  col*=1.-dusk*.86;
  col+=vec3(1.,.58,.27)*wall*step(.82,windows)*(.13+.79*dusk);
  col=mix(col,sky(-eye)*.51,clamp((distance(cameraPosition,p)-210.)*.00040,.15,.72));`,
};
export function atmosphere(textures) {
  const uniforms = { clockTime: { value: 0 }, dusk: { value: 0 }, sun: { value: new T.Vector3() } };
  for (const [name, t] of Object.entries(textures)) {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    uniforms[name] = { value: t };
  }
  const materials = {};
  for (const [name, program] of Object.entries(programs)) {
    materials[name] = new T.ShaderMaterial({
      uniforms,
      vertexShader,
      side: name === "dome" ? T.BackSide : T.DoubleSide,
      fragmentShader:
        world +
        `
   void main(){
     vec3 eye=normalize(cameraPosition-p);
     vec3 col;
     ${program}
     gl_FragColor=vec4(col,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
    });
  }
  return { uniforms, ...materials };
}
