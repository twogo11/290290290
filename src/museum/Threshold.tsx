import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { BoxGeometry, Mesh, MeshStandardMaterial, TorusGeometry } from "three";
import { makeGrain } from "./surfaceMap";
import { kit } from "./classical";
import { type Journey, opening } from "./journey";

const gold="#e2ab56", brass="#926130", iron="#24314a", shade="#121b2c";
const pi=Math.PI;
function surround() {
  const {block,part,finish}=kit();
  for(const [span,w,d,y,c] of [
    [1.71,.42,.12,3.78,iron],[1.52,.05,.19,3.585,gold],[1.58,.045,.21,3.65,brass],
    [1.67,.08,.19,3.74,brass],[1.735,.025,.21,3.81,gold],[1.84,.12,.23,3.92,iron],
    [1.91,.04,.25,3.99,gold],[1.98,.034,.14,4.07,brass],
  ] as const) {
    for(const side of [-1,1]) block(w,y,d,side*span,y/2,0,c);
    block(2*span+w,w,d,0,y,0,c);
  }
  for(const side of [-1,1]) {
    for(const [y,h,w,d,tint] of [[.2,.4,.59,.41,iron],[.39,.048,.59,.46,brass],[.445,.042,.48,.39,gold],
      [3.44,.05,.51,.35,gold],[3.51,.1,.57,.42,brass],[3.58,.052,.64,.45,gold]] as const)
      block(w,h,d,side*1.76,y,0,tint);
    for(let j=0;j<5;j++)block(.023,2.89,.255,side*(1.77+j*.042),1.94,0,brass);
    for(const z of [-.6,-1.27,-2.05,-3.64]){
      block(.05,3.45,.036,side*(z< -1.3?1.66:1.38),1.72,z,gold);
      if(side===1) block(z< -1.3?3.33:2.77,.06,.036,0,z< -1.3?3.56:3.4,z,gold);
    }
  }
  for(let j=-17;j<=17;j++)block(.055,.092,.211,j*.105,3.86,0,brass);
  for(const r of [.195,.242,.5,.511]) part(new TorusGeometry(r,.015,6,64).translate(0,4.82,.03),gold);
  for(let j=0;j<40;j++)part(new BoxGeometry(.021,j%5?.12:.21,.052)
    .translate(0,.365,0).rotateZ(j*pi/20).translate(0,4.82,.035),gold);
  for(const s of [-1,1]) block(.07,3.62,1.28,s*1.71,1.81,-3.49,iron);
  block(3.43,.1,1.28,0,3.64,-3.49,iron);
  return finish().translate(0,0,-65);
}

function leaf(sign:number) {
  const {part,block,finish}=kit();
  block(1.68,3.61,.12,.84*sign,1.805,0,shade);
  for(const [y,h] of [[.48,.62],[1.78,1.84],[3.09,.62]]){
    block(1.39,h,.16,.84*sign,y,0,iron);
    for(const a of [-1,1]) for(const t of [0,.065]){
      block(.024,h-2*t,.195,sign*(.84+a*(.69-t)),y,0,t?brass:gold);
      block(1.39-2*t,.023,.195,.84*sign,y+a*(h/2-t),0,t?brass:gold);
    }
  }
  for (const r of [.28,.305,.52,.66,.68])
    part(new TorusGeometry(r,.013,6,42,pi).rotateZ(-sign*pi/2).translate(0,1.78,.119),gold);
  for (let j=0;j<36;j++)
    part(new BoxGeometry(.013,j%3?.14:.28,.026).translate(0,.478,0)
      .rotateZ(-sign*(j+.5)*pi/36).translate(0,1.78,.125),gold);
  block(.021,3.54,.209,.014*sign,1.78,0,brass);
  return finish().translate(0,0,-67.92);
}

export default function Threshold({journeyRef}:{journeyRef:Journey}) {
  const assembly=useMemo(()=>{
    const grain=makeGrain();
    const material=new MeshStandardMaterial({vertexColors:true,metalness:.25,roughness:.42});
    material.onBeforeCompile=s=>{
      s.uniforms.patina={value:grain};
      s.vertexShader="varying vec3 Q;\n"+s.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\n Q=(modelMatrix*vec4(position,1.)).xyz;");
      s.fragmentShader="uniform sampler2D patina; varying vec3 Q;\n"+s.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 V=normalize(cameraPosition-Q);
        float edge=exp(-pow(abs(abs(Q.x)-1.58)*2.9,2.));
        float fall=exp(-pow(abs(Q.y-1.78)*.56,2.));
        float hot=edge*fall;
        vec3 base=diffuseColor.rgb;
        float gold=step(.08,base.r);
        float spec=pow(abs(dot(reflect(-V,inverseTransformDirection(normal,viewMatrix)),normalize(vec3(.2,.42,.91)))),13.);
        vec2 uv=Q.xy+Q.zz*.7;
        float grain=texture2D(patina,uv*3.).b-.5;
        float strata=texture2D(patina,uv*.47).b-.5;
        float gleam=pow(.5+.5*sin(Q.y*3.9+abs(Q.x)*1.97+V.y*4.+.29*strata),5.);
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        float facing=.48+.52*abs(dot(N,normalize(vec3(-sign(Q.x),.7,.62))));
        outgoingLight=base*(.09+.28*fall+.13*spec+gold*(.19+.71*gleam+spec))*facing
          *(1.+.44*grain+.52*strata)*vec3(1.,.85,.64)+
          vec3(1.,.47,.12)*hot*(Q.z< -67.5?.28:.081);
        outgoingLight*=exp(-pow(length(Q-cameraPosition)*.049,2.));
        #include <opaque_fragment>`);
    };
    material.addEventListener("dispose",()=>grain.dispose());
    return [surround(),leaf(-1),leaf(1)].map(g=>new Mesh(g,material));
  },[]);
  useFrame(()=>{
    const gap=opening(journeyRef.depth)*1.76;
    assembly[1].position.setX(-gap);
    assembly[2].position.setX(gap);
  });
  useEffect(()=>()=>{assembly.forEach(mesh=>mesh.geometry.dispose());assembly[0].material.dispose();},[assembly]);
  return <group dispose={null}>{assembly.map(m=><primitive object={m} key={m.uuid}/>)}</group>;
}
