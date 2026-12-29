import {
  AdditiveBlending, BackSide, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry,
  Mesh, PlaneGeometry, RingGeometry, ShaderMaterial, SphereGeometry, Uniform,
  type Texture,
} from "three";
import { sequence } from "./bloomLayout";

const surface = /* glsl */`
  varying vec3 p;
  varying vec3 n;
  void main(){
    p=position;
    n=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const finish = /* glsl */`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  }`;

export function firmament(dust:Texture,grain:Texture) {
  const time=new Uniform(0), exposure=new Uniform(0);
  const uniforms={time,exposure,dust:new Uniform(dust),grain:new Uniform(grain)};
  const random=sequence(2905);
  const sky=new Group();
  const sphere=new SphereGeometry(1,80,48);
  const nebula=new Mesh(sphere,new ShaderMaterial({
    uniforms,side:BackSide,vertexShader:surface,fragmentShader:`
      varying vec3 p;
      uniform sampler2D dust;
      uniform float time,exposure;
      void main(){
        vec3 ray=normalize(p);
        vec2 uv=ray.xz/(1.+max(0.,ray.y))*1.22;
        vec3 mist=texture2D(dust,.5+uv+vec2(.006*sin(time*.032),0.)).rgb;
        float fade=1.-smoothstep(.4,.5,max(abs(uv.x),abs(uv.y)));
        vec3 c=mix(vec3(.006,.023,.083),pow(mist,vec3(2.12)),fade);
        gl_FragColor=vec4(mix(vec3(.002,.006,.023),c,exposure),1.);
      `+finish,
  }));
  nebula.scale.setScalar(62);
  sky.add(nebula);

  const count=11800;
  const stars=new InstancedBufferGeometry();
  const quad=new PlaneGeometry(2,2);
  stars.setIndex(quad.index);
  stars.setAttribute("position",quad.attributes.position);
  const offsets=new Float32Array(count*4);
  for(let i=0;i<count;i++){
    const a=random()*Math.PI*2;
    const t=Math.sqrt(random())*1.03;
    const r=31+random()*27;
    offsets.set([r*Math.sin(t)*Math.cos(a),r*Math.cos(t),r*Math.sin(t)*Math.sin(a),random()],i*4);
  }
  stars.instanceCount=count;
  stars.setAttribute("star",new InstancedBufferAttribute(offsets,4));
  const lights=new Mesh(stars,new ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:AdditiveBlending,
    vertexShader:`
      attribute vec4 star;
      varying vec2 q;
      varying float hue,energy;
      uniform float time, exposure;
      void main(){
        vec4 v=modelViewMatrix*vec4(star.xyz,1.);
        hue=fract(star.w*714.13);
        float hot=pow(star.w,28.);
        energy=exposure*(.28+star.w*.56+hot)*(.86+.14*sin(hue*123.+time*(.31+.61*hue)));
        q=position.xy;
        v.xy+=q*(.085+.093*star.w+.66*hot);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec2 q;
      varying float hue,energy;
      void main(){
        float r=length(q);
        float flare=exp(-r*5.)*(.26+.65*exp(-min(abs(q.x),abs(q.y))*66.));
        float glow=exp(-r*r*72.)+flare;
        vec3 color=mix(vec3(.57,.77,1.),vec3(1.,.78,.46),pow(hue,2.6));
        gl_FragColor=vec4(color,energy*glow);
      }`,
  }));
  lights.frustumCulled=false;
  sky.add(lights);

  const bodies=[
    [-2.38,16.4,1.13,1.19],
    [3.78,19.2,-2.38,1.03],
    [1.49,14.9,3.78,.41],
    [-4.63,21.3,-4.47,.62],
  ].map(([x,y,z,r],i)=>{
    const planet=new Mesh(sphere,new ShaderMaterial({
      uniforms:{...uniforms,id:new Uniform(i)},
      vertexShader:surface,fragmentShader:planetShader+finish,
    }));
    const orbit=new Group();
    orbit.position.set(x,y,z);
    orbit.scale.setScalar(r);
    orbit.rotation.order="YXZ";
    orbit.rotation.set(i===0?1.21:.76,-.39,.06);
    orbit.add(planet);
    if(!i) {
      const ring=new Mesh(new RingGeometry(1.23,2.17,160),new ShaderMaterial({
        uniforms,transparent:true,depthWrite:false,side:DoubleSide,vertexShader:surface,
        fragmentShader:`
          varying vec3 p;
          uniform float exposure;
          void main(){
            float r=length(p.xy);
            float density=.59+.048*sin(r*173.)+.062*cos(r*113.)+.141*sin(r*18.);
            density*=.23+.77*smoothstep(.016,.027,abs(r-1.85));
            density*=.45+.55*smoothstep(.002,.01,abs(r-2.06));
            vec2 axis=normalize(vec2(.79,-.62));
            float along=dot(p.xy,axis);
            float dist=length(p.xy-axis*min(0.,along));
            float shadow=.17+.83*smoothstep(.64,1.06,dist);
            vec3 c=mix(vec3(.019,.026,.049),vec3(.74,.519,.288)*(.61+density),shadow);
            gl_FragColor=vec4(c,density*exposure);
          `+finish,
      }));
      ring.rotation.x=Math.PI/2;
      orbit.add(ring);
    }
    sky.add(orbit);
    return planet;
  });
  return {sky,update(seconds:number,strength:number){
    time.value=seconds;
    exposure.value=strength;
    sky.rotation.y=.015*Math.sin(seconds*.015);
    bodies.forEach((body,i)=>body.rotation.y=seconds*(.014+i*.003));
  }};
}

const planetShader=/* glsl */`
  uniform mat4 modelMatrix;
  varying vec3 p,n;
  uniform float id, exposure;
  uniform sampler2D grain;
  float sampleRock(vec2 uv){
    return texture2D(grain,uv).b-.5;
  }
  void main(){
    vec3 normal=normalize(n);
    vec3 v=normalize(p);
    vec2 uv=vec2(v.x+v.y*.31,v.z+v.y*.27)*.47;
    float relief=sampleRock(uv*2.)+.49*sampleRock(uv*5.)+.19*sampleRock(uv*19.);
    float f=v.y+.014*relief;
    vec3 tint;
    vec3 rim=vec3(.41,.64,1.);
    if(id<.5){
      float bands=.46+.13*sin(f*104.)+.086*sin(f*194.)+.24*cos(f*17.)+.16*sin(f*39.);
      tint=mix(vec3(.33,.143,.052),vec3(1.,.83,.58),bands+.08*relief);
      rim=vec3(1.,.67,.34);
    }else if(id<1.5){
      tint=mix(vec3(.008,.093,.211),vec3(.213,.5,.72),.43+relief+.19*sin(f*25.));
      tint+=vec3(.41,.49,.61)*smoothstep(.23,.52,relief+.14*sin(48.*f));
    }else{
      tint=(id<2.5?vec3(.6,.52,.42):vec3(.68,.231,.11))*(.59+relief);
    }
    vec3 L=normalize(vec3(.85,-.27,.57));
    float key=dot(normal,L);
    key=smoothstep(-.18,1.06,key);
    vec3 V=normalize(cameraPosition-(modelMatrix[3].xyz));
    float edge=pow(1.-clamp(dot(normal,V),0.,1.),3.);
    vec3 col=tint*(.033+1.24*pow(max(.0,key),.76))+rim*edge*(.076+.47*max(.0,key+.25));
    gl_FragColor=vec4(mix(vec3(.002,.005,.022),col,exposure),1.);
  `;
