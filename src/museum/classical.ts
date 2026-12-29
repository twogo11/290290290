import {
  BoxGeometry, BufferGeometry, Color, DataTexture, Float32BufferAttribute, InstancedMesh,
  LatheGeometry, Matrix4, MeshStandardMaterial, TorusGeometry, Vector2,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { divisions, hall } from "./gallery";

const H = hall.height;
const ivory = "#d0bda3", shadow = "#78624b", marble = "#cbbeae";
const gilt = "#b38a4e", bronze = "#634124", base = "#716156";

export function kit() {
  const parts: BufferGeometry[] = [];
  function part(g: BufferGeometry, tint: string) {
    const kind = tint === marble || tint === base ? 1 : tint === gilt || tint === bronze ? 2 : 0;
    const geo = g.index ? g.toNonIndexed() : g;
    if (geo!==g) g.dispose();
    const count = geo.attributes.position.count;
    const color = new Color(tint), rgb = new Float32Array(count*3);
    for (let i=0;i<count;i++) color.toArray(rgb,i*3);
    geo.setAttribute("color", new Float32BufferAttribute(rgb,3));
    geo.setAttribute("stonework",new Float32BufferAttribute(new Float32Array(count).fill(kind),1));
    geo.deleteAttribute("uv");
    parts.push(geo);
  }
  function block(w:number,h:number,d:number,x:number,y:number,z:number,tint:string) {
    part(new BoxGeometry(w,h,d).translate(x,y,z),tint);
  }
  function turned(section:number[][],tint:string) {
    part(new LatheGeometry(section.map(([r,y])=>new Vector2(r,y)),32),tint);
  }
  function finish() {
    const result = mergeGeometries(parts);
    for (const p of parts) p.dispose();
    return result;
  }
  return {part,block,turned,finish};
}

function column() {
  const {block,turned,part,finish}=kit();
  const cap=H-.91;
  block(.77,.19,.77,0,.095,0,base);
  block(.73,.05,.73,0,.215,0,marble);
  block(.68,.083,.68,0,.281,0,base);
  block(.72,.035,.72,0,.34,0,marble);
  turned([[.356,.35],[.356,.38],[.32,.395],[.333,.42],[.332,.45],[.316,.47],
    [.291,.473],[.272,.51],[.273,.54],[.307,.55],[.308,.57],[.283,.59]],marble);
  turned([[.282,.58],[.281,.64],[.263,1.94],[.234,cap-.15],[.235,cap],[.272,cap+.02]],marble);
  turned([[.278,cap-.058],[.279,cap-.038],[.26,cap-.025],[.26,cap+.03],[.286,cap+.05],
    [.282,cap+.11],[.31,cap+.26],[.361,cap+.326],[.364,cap+.355]],bronze);
  for(const [y,r] of [[.492,.297],[cap-.058,.264],[cap+.018,.272],[cap+.315,.357]]) {
    part(new TorusGeometry(r,.014,6,32).rotateX(Math.PI/2).translate(0,y,0),gilt);
  }
  // Two staggered orders of folded leaves, with a turned-out tip.
  for (let row=0;row<2;row++) for(let j=0;j<14;j++){
    const v:number[]=[];
    const point=(t:number,k:number)=>{
      const width=.19*Math.pow(Math.sin(Math.PI*t),.67)+.014;
      const a=(j+row*.5)*Math.PI/7+k*width;
      const radius=.265+row*.024+.025*t+.067*t**4+.026*(1-Math.abs(k))*Math.sin(t*Math.PI);
      return [Math.cos(a)*radius,cap+.08*row+t*(row ? .23 : .17)-.024*t**12,Math.sin(a)*radius];
    };
    for(let i=0;i<6;i++)for(let k=-2;k<2;k++){
      const a=point(i/6,k/2),b=point((i+1)/6,k/2),c=point((i+1)/6,(k+1)/2),d=point(i/6,(k+1)/2);
      v.push(...a,...b,...c,...a,...c,...d);
    }
    const shape=new BufferGeometry();
    shape.setAttribute("position",new Float32BufferAttribute(v,3));
    shape.computeVertexNormals();
    part(shape,gilt);
  }
  for(const x of [-.289,.289])for(const z of [-.29,.29]){
    part(new TorusGeometry(.067,.023,7,16).translate(x,cap+.279,z),gilt);
    part(new TorusGeometry(.034,.015,6,12).translate(x,cap+.279,z),gilt);
  }
  block(.764,.052,.764,0,cap+.367,0,gilt);
  block(.81,.064,.81,0,cap+.423,0,ivory);
  block(.845,.024,.845,0,cap+.465,0,shadow);
  block(.89,.066,.89,0,cap+.509,0,ivory);
  return finish();
}

// Each crossbeam has a deep fascia, stepped bed moulding and gilt fillets.
function beam() {
  const {block,finish}=kit();
  for(const [w,h,d,tint] of [
    [.54,.32,.16,ivory],[.59,.035,.308,shadow],[.564,.033,.338,ivory],
    [.48,.016,.359,gilt],[.39,.031,.382,ivory],[.27,.009,.4,bronze],
    [.19,.012,.407,ivory],[.65,.027,.08,gilt],[.729,.059,.034,ivory],
  ] as const)block(6.5,h,w,0,H-d,0,tint);
  for(const side of [-1,1]){
    block(.94,.117,.88,side*2.82,H-.351,0,ivory);
    block(1,.024,.935,side*2.82,H-.284,0,gilt);
    for(let k=0;k<4;k++)block(.08,.09+k*.057,.41,side*(2.12+k*.066),H-.405-k*.025,0,k===3?gilt:ivory);
  }
  return finish();
}

function coffers() {
  const {block,finish,part}=kit();
  const span=hall.pitch*2;
  for(const side of [-1,1]){
    for(const [w,h,d,tint] of [
      [.105,.41,.205,ivory],[.16,.032,.407,shadow],[.2,.029,.383,ivory],
      [.18,.029,.353,gilt],[.207,.08,.287,ivory],[.245,.038,.228,shadow],
      [.302,.03,.201,ivory],[.318,.043,.168,gilt],[.361,.04,.126,ivory],
      [.413,.043,.092,ivory],[.442,.018,.064,shadow],[.48,.057,.028,ivory]
    ] as const)block(w,h,span,side*(hall.halfWidth-w*.5),H-d,0,tint);
    for(let i=0;i<64;i++){
      block(.073,.062,.084,side*2.986,H-.264,(i-31.5)*span/64,ivory);
    }
    for(const [inset,width,drop,tint] of [[.59,.08,.052,ivory],[.65,.023,.041,gilt],[.698,.02,.026,bronze],[.76,.018,.015,gilt]] as const){
      const x=hall.halfWidth-inset, z=span*.5-inset;
      block(width,drop,z*2+width,side*x,H-drop*.5,0,tint);
      block(2*x-width,drop,width,0,H-drop*.5,side*z,tint);
    }
  }
  for (const a of [-1,1]) for (const b of [-1,1]) {
    for(const r of [.35,.395]) {
      part(new TorusGeometry(r,.017,6,16,Math.PI/2)
        .rotateZ(Math.atan2(-b,-a)-Math.PI/4).rotateX(Math.PI/2)
        .translate(a*2.48,H-.023,b*4.13),gilt);
    }
    for(let j=0;j<8;j++){
      const t=j*Math.PI/4;
      part(new BoxGeometry(.105,.027,.033).rotateY(-t)
        .translate(a*2.34+.068*Math.cos(t),H-.032,b*3.99+.068*Math.sin(t)),gilt);
    }
    block(.049,.059,.049,a*2.34,H-.031,b*3.99,bronze);
  }
  return finish();
}

export function classicalArchitecture(grain:DataTexture) {
  const material=new MeshStandardMaterial({vertexColors:true,roughness:.68,dithering:true});
  material.onBeforeCompile=(s)=>{
    s.uniforms.minerals={value:grain};
    s.vertexShader="attribute float stonework; varying float kind; varying vec3 Q;\n"+s.vertexShader.replace(
      "#include <begin_vertex>","#include <begin_vertex>\n Q=(instanceMatrix*vec4(position,1.)).xyz; kind=stonework;");
    s.fragmentShader="varying float kind; varying vec3 Q; uniform sampler2D minerals;\n"+s.fragmentShader.replace(
      "#include <opaque_fragment>",/* glsl */ `
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 V=normalize(cameraPosition-Q);
      vec2 uv=vec2(Q.z+Q.x*.83,Q.y+Q.x*.29);
      float a=texture2D(minerals,uv*.28).b-.5;
      float b=texture2D(minerals,uv*1.83).b-.5;
      float key=max(0.,dot(N,normalize(vec3(-sign(Q.x)*.54,.45,.68))));
      float fill=.24+.76*key;
      float depth=abs(mod(-Q.z-11.9+4.9,9.8)-4.9);
      float occlusion=.47+.53*smoothstep(.0,.38,Q.y);
      float uplight=exp(-pow(abs(Q.y-5.56)*1.84,2.));
      float fresnel=pow(max(0.,1.-abs(dot(N,V))),3.);
      vec3 warmFill=vec3(1.,.846,.69);
      if(kind>.5&&kind<1.5){
        float line=abs(sin(uv.y*2.34+uv.x*2.78+a*1.24+b*.28));
        float vein=(1.-smoothstep(.014,.15+fwidth(line),line))*(.10+.25*max(a,0.));
        float cut=.58+.42*smoothstep(.0,.13,min(abs(Q.y-.59),abs(Q.y-5.39)));
        outgoingLight=diffuseColor.rgb*warmFill*(.53*fill+.09*fresnel+.11*uplight)
          *(1.+a*.25+b*.12-vein)*occlusion*cut;
      } else if(kind>1.5){
        vec3 R=reflect(-V,N);
        float spec=exp(-pow(abs(abs(R.y)-.58)*7.,2.))+.58*pow(abs(R.z),9.);
        outgoingLight=diffuseColor.rgb*warmFill*(.075+.29*key+spec*.98+.2*fresnel)*(.59+.78*uplight);
      } else {
        float rim=.55+.45*smoothstep(0.,.37,depth);
        outgoingLight=diffuseColor.rgb*warmFill*(.185+.18*key+.065*uplight)*(.7+.3*rim)*(1.+a*.085);
      }
      outgoingLight*=1.-.48*smoothstep(37.,62.,-Q.z);
      outgoingLight=mix(vec3(.003,.005,.011),outgoingLight,exp(-pow(length(Q-cameraPosition)*.041,2.)));
      #include <opaque_fragment>`);
  };
  function repeat(geo:BufferGeometry,points:number[][]) {
    const mesh=new InstancedMesh(geo,material,points.length);
    points.forEach(([x,z],i)=>mesh.setMatrixAt(i,new Matrix4().makeTranslation(x,0,-z)));
    return mesh;
  }
  const meshes=[
    repeat(column(),divisions.flatMap(z=>[[-2.824,z],[2.824,z]])),
    repeat(beam(),divisions.map(z=>[0,z])),
    repeat(coffers(),Array.from({length:8},(_,i)=>[0,7+(i-1)*hall.pitch*2])),
  ];
  return {meshes,dispose(){
    for(const mesh of meshes){mesh.dispose();mesh.geometry.dispose();}
    material.dispose();
  }};
}
