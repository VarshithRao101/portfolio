import * as THREE from './vendor/three.module.js';

const vertexShader = `
  attribute vec3 spherePosition;
  attribute vec3 sphereNormal;
  uniform float morph;
  varying vec3 eye;
  varying vec3 norm;
  varying vec3 local;
  void main() {
    vec4 view = modelViewMatrix * vec4(mix(spherePosition,position,morph),1.);
    eye = -view.xyz;
    norm = normalMatrix*normalize(mix(sphereNormal,normal,morph));
    local = position;
    gl_Position = projectionMatrix*view;
  }
`;
const fragmentShader = `
  varying vec3 eye;
  varying vec3 norm;
  varying vec3 local;
  uniform float amber, morph;
  float line(float x,float spread) {return exp(-x*x/spread);}
  void main() {
    vec3 N=normalize(norm), V=normalize(eye);
    vec3 R=reflect(-V,N);
    float fresnel=pow(1.-max(0.,dot(N,V)),3.);
    float key=dot(N,normalize(vec3(-.53,.88,.5)))*.5+.5;
    float roll=R.x-.28*R.y+.13*R.z;
    float strip=line(roll+.58,.045)+.6*line(roll-.72,.016);
    float sheen=.35*line(R.y-.7,.065)+.18*line(R.y+.55,.24);
    float sharp=line(roll+.48,.0009)+line(roll-.75,.0005)+line(R.y-.81,.001);
    float face=smoothstep(.026,.046,abs(local.y));
    float cavity=smoothstep(.55,.9,length(local.xz));
    float light=.16+.68*key+.17*R.x+.14*sin(R.x*6.+R.y*2.);
    vec3 gold=mix(vec3(.43,.145,.008),vec3(1.06,.695,.045),clamp(light,0.,1.));
    gold+=vec3(.24,.21,.11)*(strip+sheen)+vec3(.56,.51,.31)*sharp;
    gold+=vec3(.09,.056,.025)*face;
    vec3 carbon=vec3(.029,.029,.03)+vec3(.14,.145,.158)*light+
      vec3(.22,.21,.20)*strip+vec3(.27)*sheen+vec3(.33)*sharp;
    carbon+=vec3(.19,.11,.01)*(1.-key)*face;
    vec3 color=mix(carbon,gold,amber);
    float brush=sin(630.*length(local.xz)+11.*sin(56.*local.x))*.013;
    float sweep=.76+.18*cos(local.x*4.+local.z*2.+R.y*2.+R.x*8.);
    color*=.66+.34*cavity;
    color*=mix(1.,sweep,face);
    color+=brush*face+vec3(.22,.19,.115)*line(local.x*.55+local.z*.39+R.x+.43,.055)*face;
    color+=vec3(.22,.17,.042)*line(abs(local.y)-.035,.000003);
    color+=fresnel*vec3(.33,.24,.09);
    float grain=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
    vec3 graphite=vec3(.018,.016,.012)+vec3(.125,.123,.12)*key*key+.045*strip+fresnel*vec3(.3,.22,.07);
    color=mix(graphite,color,smoothstep(.08,.88,morph));
    gl_FragColor=vec4(color+.021*(grain-.5),1.);
  }
`;


export function createHive({mobile, geometries, materials}) {
  const group=new THREE.Group(), R=1.35;
    const coreColors=['#734a09','#ffd02d','#fff1ad'];
    const coreMaterial=new THREE.ShaderMaterial({uniforms:{time:{value:0},deep:{value:new THREE.Color(coreColors[0])},bright:{value:new THREE.Color(coreColors[1])},hot:{value:new THREE.Color(coreColors[2])}},vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 p;uniform float time;uniform vec3 deep,bright,hot;
      float hash(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}
      float noise(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
      void main(){vec3 q=p*1.6+vec3(0,time*.06,time*.04);float m=clamp(noise(q)*.65+noise(q*2.3)*.3+noise(q*5.)*.1+p.y*.22+.05,0.,1.);vec3 c=mix(deep,bright,smoothstep(.28,.5,m));c=mix(c,hot,smoothstep(.72,.9,m));c*=.88+.22*step(.6,hash(floor(p*320.)));c*=mix(.6,1.2,smoothstep(.2,.75,noise(p*3.+time*.05)));gl_FragColor=vec4(c*1.15,1.);}`});materials.push(coreMaterial);
    const coreGeometry=new THREE.SphereGeometry(R*.96,mobile?32:64,mobile?24:40);geometries.push(coreGeometry);const core=new THREE.Mesh(coreGeometry,coreMaterial); group.add(core);
  // Parameterize both surfaces by azimuth and cross-section. Each band
  // keeps the same vertex indices throughout the entire reversible shot.
  const around=mobile?96:168, cross=mobile?12:20;
  const span=.9*Math.PI/13;
  const rounded=x=>Math.sign(x)*Math.pow(Math.abs(x),.35);
  const layers=Array.from({length:13},(_,i)=>{
    const start=[],end=[],indices=[],level=6-i;
    const size=1-.18*Math.cos(level*Math.PI/6);
    for(let u=0;u<=around;u++){
      const phi=u/around*Math.PI*2, x=Math.cos(phi), z=Math.sin(phi);
      const latitude=.06*Math.PI+span*(i+.5)+.2*Math.sin(2*phi+.22*i)+.08*Math.sin(3*phi+.15*i);
      const half=span*.5*(.8+.12*Math.sin(2*phi+.5*i));
      // Smooth maximum of the three face normals gives rounded hex corners.
      let sum=0;
      for(let j=0;j<3;j++)sum+=Math.cos(phi-Math.PI*(j+.5)/3)**24;
      const hex=.8660254/Math.pow(sum,1/24);
      for(let v=0;v<=cross;v++){
        const a=v/cross*Math.PI*2,c=Math.cos(a),s=Math.sin(a);
        const theta=latitude+half*c,r=R+.055+.027*s+.03*Math.sin(3*phi+.4*i);
        start.push(r*Math.sin(theta)*x,r*Math.cos(theta),r*Math.sin(theta)*z);
        const radius=size*hex*(1.005+.247*rounded(s));
        end.push(radius*x,-.054*rounded(c),radius*z);
        if(u<around&&v<cross){
          const k=u*(cross+1)+v;
          indices.push(k,k+1,k+cross+1,k+1,k+cross+2,k+cross+1);
        }
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setIndex(indices);
    geo.setAttribute('position',new THREE.Float32BufferAttribute(start,3));
    geo.computeVertexNormals();
    geo.setAttribute('spherePosition',geo.attributes.position);
    geo.setAttribute('sphereNormal',geo.attributes.normal.clone());
    geo.setAttribute('position',new THREE.Float32BufferAttribute(end,3));
    geo.computeVertexNormals();
    geometries.push(geo);
    const mat=new THREE.ShaderMaterial({vertexShader,fragmentShader,side:THREE.DoubleSide,
      uniforms:{amber:{value:Number(i%4<2)},morph:{value:0}}});
    materials.push(mat);
    const mesh=new THREE.Mesh(geo,mat);
    mesh.frustumCulled=false;
    group.add(mesh);
    return mesh;
  });
  function update(time,spread,progress){
    const twist=.157+.042*Math.sin(time*.62)+.15*spread;
    coreMaterial.uniforms.time.value=time;
    core.visible=progress<.82;
    core.scale.setScalar(Math.max(.001,1-(progress/.82)**2));
    layers.forEach((mesh,i)=>{
      const level=6-i;
      const t=THREE.MathUtils.smootherstep(progress,.13*i/12,.87+.13*i/12);
      const bloom=Math.sin(t*Math.PI);
      mesh.material.uniforms.morph.value=t;
      mesh.rotation.y=level*(twist*t+.095*bloom);
      mesh.position.set(
        Math.sin(level*.54+time*.34)*(.074+.31*spread)*t,
        level*((.165+.011*Math.sin(time*.68)+spread*.21)*t+.044*bloom),
        Math.sin(level*.28+time*.52)*.08*t);
    });
  }
  return {group,update};
}
