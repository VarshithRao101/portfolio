import * as THREE from './vendor/three.module.js';

// These custom materials work directly in display colours. Surface, cut faces
// and hairs share a tile pivot, so a patch of fur travels with its shell.
const shellVertex = `
  attribute vec4 pivot;
  attribute vec3 coat;
  uniform vec3 cursor;
  uniform float strength;
  varying vec3 vColor;
  void main(){
    vec3 center = (modelViewMatrix * vec4(pivot.xyz, 1.)).xyz;
    vec2 delta = center.xy * (-10. / center.z) - cursor.xy;
    float d = length(delta) / cursor.z;
    float k = (1. - smoothstep(.12, 1.29, d)) * strength * pivot.w;
    float seed = fract(sin(dot(pivot.xyz, vec3(15.12, 51.3, 9.732))) * 473.23);
    float turn = (seed-.5)*k*3.;
    mat2 spin = mat2(cos(turn),sin(turn),-sin(turn),cos(turn));
    vec3 p = (modelViewMatrix * vec4(position,1.)).xyz - center;
    p.xy = spin * p.xy;
    p.yz = spin * p.yz;
    vec3 n = normalize(normalMatrix * normal);
    n.xy = spin * n.xy;
    n.yz = spin * n.yz;
    vec2 dir = normalize(delta + .0001);
    vec3 shift = vec3(.55 * dir + vec2(.245*sin(seed*36.), .24+seed*.29), seed*.77);
    p += center + shift * k * length(modelViewMatrix[0].xyz) * (.4 + .58 * seed);
    gl_Position = projectionMatrix * vec4(p,1.);
    float key = max(0.,dot(n,normalize(vec3(-.44,.88,.57))));
    float rim = pow(1. - abs(n.z),2.4);
    float gleam = pow(max(0.,dot(n,normalize(vec3(-.25,.55,1.)))),12.);
    vec3 black = vec3(.035,.027,.021) + key*vec3(.096,.084,.079) + gleam*.093;
    vec3 honey = vec3(.48,.196,.015) + key*vec3(.71,.575,.079) + gleam*vec3(.09,.09,.135);
    vec3 base = mix(black,honey,coat.x);
    base += rim * vec3(.86,.435,.066) * (.4 + .6*key);
    vColor = base * coat.y + vec3(1.,.61,.085)*max(0.,coat.z)*(.22+.45*rim+.32*coat.x);
    if(coat.z < -.5) vColor = mix(vec3(.105,.041,.004),vec3(1.,.56,.06), k*(.28+.64*key));
  }`;

const eyeFragment = `
  varying vec3 vLocal;
  varying vec3 vNormal;
  varying vec3 vView;
  uniform float macro;
  uniform vec3 iris;
  vec2 hexagon(vec2 p) {
    vec2 scale = vec2(1., 1.73205);
    vec2 a = mod(p + scale*.5,scale) - scale*.5;
    vec2 b = mod(p,scale) - scale*.5;
    return dot(a,a) < dot(b,b) ? a : b;
  }
  void main(){
    vec2 uv = vLocal.xy * vec2(17.,25.);
    vec2 h = hexagon(uv);
    vec2 u = abs(h);
    float border = max(u.x, dot(u,vec2(.5,.866025)));
    vec2 id = floor((uv-h)*vec2(2.,1.1547)+.5);
    float grain = fract(43.72*sin(dot(id,vec2(41.23,63.55))));
    float resolution = 1.-smoothstep(.21,.74,length(fwidth(uv)));
    vec3 view = normalize(vView);
    vec3 n = normalize(vNormal);
    vec3 lens = normalize(n + resolution*(vec3(h*.62,0.) + vec3(grain*.047)));
    float fresnel = pow(1. - max(0.,dot(n,view)), 2.5);
    vec3 r = reflect(-view,lens);
    float box = exp(-pow(abs((r.x+.44)*2.75),2.)-pow(abs((r.y-.65)*4.2),2.)) * smoothstep(.0,.3,r.z);
    float flash = pow(max(dot(r,normalize(vec3(.44,.69,.35))),0.),34.);
    float bevel = smoothstep(.35,.49,border) * resolution;
    vec3 c = vec3(.04,.034,.03) + vec3(.08,.074,.068)*max(0.,n.y);
    c += vec3(.9,.92,1.) * (box*.86 + flash*.85) + vec3(.96,.51,.11)*fresnel;
    c += vec3(.98,.59,.14) * pow(max(0., -r.x),10.)*.38;
    c += resolution * (.15+macro*.31) * (grain*.32+max(0.,h.y)) * vec3(1.,.87,.75);
    c *= 1.-bevel*.73;
    c += vec3(1.,.55,.1) * macro * (.07+grain*.36) * smoothstep(.425,.5,border);
    // The camera enters the central lens. Its amber rim expands past the
    // frame while the interior merges with the dark studio beyond the hero.
    float opening=smoothstep(.69,.97,macro);
    float dist=length(uv);
    float radius=opening*.42;
    c+=vec3(1.,.5,.055)*opening*exp(-abs(dist-radius)*39.);
    c=mix(c,vec3(.037,.036,.035),opening*(1.-smoothstep(radius-.084,radius,dist)));
    // The lens already fills the canvas here. Open it in drawing-buffer
    // pixels, avoiding a screen-size CSS mask rasterized on every scroll.
    float alpha=1.;
    if(iris.z>0.){
      float d=length(gl_FragCoord.xy-iris.xy)/max(iris.x,iris.y);
      alpha=smoothstep(max(0.,iris.z-.02),iris.z,d);
    }
    gl_FragColor=vec4(c*alpha,alpha);
  }`;

export function beeMaterials() {
  const cursor = { value: new THREE.Vector3(0, 0, 1) };
  const strength = { value: 0 };
  const macro = { value: 0 };
  const shell = new THREE.ShaderMaterial({
    uniforms: { cursor, strength },
    side: THREE.DoubleSide,
    vertexShader: shellVertex,
    fragmentShader: 'varying vec3 vColor; void main(){ gl_FragColor=vec4(vColor,1.); }',
  });
  const eye = new THREE.ShaderMaterial({
    uniforms: { macro, iris: { value: new THREE.Vector3() } },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vLocal;
      varying vec3 vView;
      void main(){
        vLocal = position;
        vNormal = normalMatrix * normal;
        vec4 p = modelViewMatrix * vec4(position,1.);
        vView = -p.xyz;
        gl_Position = projectionMatrix*p;
      }`,
    fragmentShader: eyeFragment,
  });
  const gold = new THREE.MeshPhongMaterial({
    color: 0xe89719,
    specular: 0xffdd88,
    shininess: 45,
    emissive: 0x5c2800,
  });
  const chitin = new THREE.MeshPhongMaterial({ color: 0x211810, specular: 0x94775a, shininess: 36 });
  const glass = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      void main(){
        vNormal=normalize(normalMatrix * normal);
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      void main(){
        float ribbon = sin((vUv.x + .32*vUv.y)*14. + vNormal.x*5.);
        float flash = pow(abs(ribbon),10.);
        float thread = pow(abs(sin(vUv.y*94.+sin(vUv.x*15.))),24.);
        float grain = fract(sin(dot(floor(vUv*512.), vec2(82.,15.)))*3264.1);
        vec3 color = mix(vec3(.91,.51,.07),vec3(1.,.96,.83),.38+.2*ribbon+.38*flash);
        gl_FragColor=vec4(color,.11+.24*flash+.06*thread+.06*grain+.18*(1.-abs(vNormal.z)));
      }`,
  });
  return { cursor, strength, macro, shell, eye, gold, chitin, glass };
}
