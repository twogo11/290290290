import {
  AdditiveBlending, BoxGeometry, CircleGeometry, ShaderMaterial, CylinderGeometry, DoubleSide, InstancedMesh, LatheGeometry,
  Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry, TorusGeometry,
  Vector2, type DataTexture,
} from "three";
import { kit } from "./classical";

const gold="#e1ad5e", brass="#906436", pale="#ffdc91";
const slate="#172e53", blue="#345385", onyx="#0d1830", lamp="#ffffff";
const pi=Math.PI;
function arcade() {
  const {block,part,finish}=kit();
  // Coordinates are local to one of eight radial bays, facing the centre.
  for(const s of [-1,1]) {
    block(2.5,8.6,.46,2.92*s,4.3,.13,slate);
    for(const [w,h,d,y,c] of [[2.46,.26,.84,.13,onyx],[2.46,.065,.91,.29,brass],
      [2.46,.065,.79,.43,gold],[2.46,.06,.66,1.03,brass],[2.46,.025,.75,1.1,gold],
      [2.46,.14,.7,4.84,blue],[2.46,.048,.84,4.95,brass]] as const)
      block(w,h,d,s*2.9,y,.18,c);
    for(const [r,w,z,c] of [[1.69,.14,.27,onyx],[1.79,.07,.36,gold],[1.87,.095,.35,brass],
      [1.94,.045,.33,gold],[2.09,.24,.25,blue],[2.24,.048,.4,gold],[2.32,.036,.32,brass]] as const){
      block(w,4.84,w*1.5,s*r,2.42,z,c);
      if(s===1)part(new TorusGeometry(r,w*.51,7,56,pi).translate(0,4.84,z),c);
    }
    for(const h of [.24,.42,4.72,4.88])block(.87,.075,.58,s*1.99,h,.27,gold);
    const x=3.33*s;
    block(.82,7.5,.62,x,3.75,.23,onyx);
    block(.94,.59,1.04,x,.295,.48,blue);
    const column=(shape:number[][],c:string)=>part(new LatheGeometry(shape.map(([r,y])=>new Vector2(r,y)),24).translate(x,0,.64),c);
    column([[.49,.56],[.49,.67],[.36,.73],[.41,.78],[.41,.84],[.36,.87],[.32,.98]],brass);
    column([[.33,.91],[.34,1.09],[.286,6.81],[.35,6.85]],blue);
    column([[.35,6.79],[.36,6.88],[.31,6.92],[.42,7.2],[.48,7.29],[.46,7.4]],gold);
    for(const h of [.58,.82,1.05,6.72,7.26,7.42])
      part(new TorusGeometry(h<.7||h>7?.47:.35,.033,6,24).rotateX(pi/2).translate(x,h,.64),gold);
    for(let j=-4;j<=4;j++){
      const a=j*.35;
      part(new BoxGeometry(.065,.42,.09).rotateX(.29).translate(0,7.075,.39)
        .rotateY(a).translate(x,0,.64),brass);
    }
    // Brass cups with frosted glass centres.
    const sx=s*2.59;
    block(.09,.8,.15,sx,1.79,.41,brass);
    block(.09,.063,.58,sx,1.62,.68,gold);
    part(new CylinderGeometry(.18,.04,.23,16).translate(sx,1.72,.9),gold);
    part(new SphereGeometry(.124,14,10).scale(1,1.72,1).translate(sx,2.01,.9),lamp);
    for(const y of [1.83,2.18])part(new CylinderGeometry(.14,.14,.036,16).translate(sx,y,.9),brass);
  }
  block(3.34,5.08,.4,0,6.06,.08,slate);
  for(const [y,h,d,c] of [[7.47,.19,.89,blue],[7.62,.07,1.15,gold],[7.86,.42,.86,slate],
    [8.09,.09,1.05,gold],[8.2,.14,1.22,brass],[8.34,.12,1.43,blue],[8.48,.08,1.6,gold]] as const)
    block(8.3,h,d,0,y,.14,c);
  for(let i=-17;i<=17;i++)block(.114,.17,.12,i*.224,7.88,.59,brass);
  for(let i=0;i<35;i++)part(new BoxGeometry(.068,.16,.111).translate(0,2.08,0)
    .rotateZ(pi*(i-17)/36).translate(0,4.84,.37),i%3===2?gold:brass);
  return finish().translate(0,0,-10);
}

function instrument() {
  const {block,part,finish}=kit();
  block(3.45,4,.28,0,1.98,-10.06,slate);
  for(const r of [.18,.26,.92,1.29,1.38])part(new TorusGeometry(r,.021,6,68).translate(0,3.84,-9.57),gold);
  for(let j=0;j<3;j++)part(new TorusGeometry(1.17,.016,6,64).scale(.4,1,1).rotateZ(j*pi/3)
    .translate(0,3.84,-9.52),brass);
  for(let j=0;j<60;j++)part(new BoxGeometry(.024,j%5?.076:.24,.048).translate(0,1.16,0)
    .rotateZ(j*pi/30).translate(0,3.84,-9.54),gold);
  part(new SphereGeometry(.155,22,14).translate(0,3.84,-9.46),pale);
  for(const y of [.18,.38,1.31])block(3.41,.042,.12,0,y,-9.89,brass);
  return finish();
}

function exit() {
  const {block,part,finish}=kit();
  block(3.45,3.8,.24,0,1.87,-10.03,onyx);
  for(const s of [-1,1]){
    block(1.39,4.2,.31,.702*s,2.1,-9.71,slate);
    for(const x of [.09,1.21,1.3,1.41,1.5])block(.033,4.18,.139,x*s,2.09,-9.565,gold);
    block(.065,4.14,.055,1.48*s,2.07,-9.61,lamp);
    for(const h of [.18,.28,3.92,4.06])block(1.33,.029,.122,.68*s,h,-9.562,gold);
  }
  for(const r of [.47,.55,.947,1.04])part(new TorusGeometry(r,.024,7,64).translate(0,2.14,-9.46),gold);
  part(new CircleGeometry(.445,56).translate(0,2.14,-9.468),brass);
  for(let i=0;i<48;i++)part(new BoxGeometry(.032,i%2?.22:.36,.053).translate(0,.749,0)
    .rotateZ(i*pi/24).translate(0,2.14,-9.45),gold);
  for(const r of [.39,.42,.82,1.16])part(new TorusGeometry(r,.022,6,60).translate(0,5.35,-9.56),brass);
  for(let i=0;i<16;i++)part(new TorusGeometry(.335,.013,5,32).scale(.38,1,1)
    .translate(0,.738,0).rotateZ(i*pi/8).translate(0,5.35,-9.53),gold);
  return finish();
}

function vault() {
  const {part,finish}=kit();
  const path=[[11,8.58],[9.55,8.58],[9.32,8.82],[9.2,9.13],[8.74,9.94],
    [8.09,10.72],[7.36,11.36],[6.44,11.94],[5.67,12.24],[5.46,12.26]];
  part(new LatheGeometry(path.map(([x,y])=>new Vector2(x,y)),128),blue);
  for(const [r,y,t] of [[9.48,8.53,.09],[9.25,8.79,.135],[9.13,9.1,.048],[8.07,10.63,.046],
    [6.41,11.89,.056],[5.89,12.08,.087],[5.62,12.11,.154],[5.41,12.18,.067],[5.33,12.31,.038]])
    part(new TorusGeometry(r,t,8,128).rotateX(pi/2).translate(0,y,0),gold);
  for(let j=0;j<48;j++){
    const a=j*pi/24;
    for(let k=3;k<path.length;k++){
      const [r,y]=path[k], [q,h]=path[k-1];
      part(new BoxGeometry(j%3?.036:.117,Math.hypot(q-r,h-y)+.04,.09)
        .rotateX(Math.atan2(r-q,y-h)).translate(0,(y+h)/2-.057,(r+q)/2-.032)
        .rotateY(a),j%3?brass:gold);
    }
    part(new BoxGeometry(.085,.16,.186).translate(0,12.03,5.64).rotateY(a),pale);
  }
  return finish();
}

export function observatory(grain:DataTexture) {
  const material=new MeshStandardMaterial({vertexColors:true,side:DoubleSide});
  material.onBeforeCompile=s=>{
    s.uniforms.minerals={value:grain};
    s.vertexShader="varying vec3 P;\n"+s.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      P=position;
      #ifdef USE_INSTANCING
        P=(instanceMatrix*vec4(P,1.)).xyz;
      #endif`);
    s.fragmentShader="varying vec3 P; uniform sampler2D minerals;\n"+s.fragmentShader.replace("#include <opaque_fragment>",`
      vec3 base=diffuseColor.rgb;
      vec3 V=normalize(cameraPosition-vec3(0.,0.,-79.)-P);
      vec3 N=inverseTransformDirection(normal,viewMatrix);
      vec3 R=reflect(-V,N);
      float r=length(P.xz);
      float phi=mod(atan(P.x,-P.z)+.392699,.785398)-.392699;
      float x=abs(sin(phi)*r);
      float y=P.y;
      float d=length(vec2(x-2.59,y-2.01));
      float marble=texture2D(minerals,vec2(P.x+P.z,y+P.x*.4)*.42).b-.5;
      float patina=texture2D(minerals,(P.xy+P.z)*3.).b-.5;
      float ao=(.31+.69*smoothstep(.0,.55,y))*(1.-.63*smoothstep(9.6,10.15,r*cos(phi)));
      float up=max(.0,dot(N,normalize(vec3(-P.x,14.-y,-P.z))));
      float sun=exp(-abs(P.x)*.68-abs(P.z+9.5)*.82-abs(y-2.)*.4);
      float sconce=1./(.24+3.4*d*d);
      float beam=exp(-pow(abs(x-3.33)*2.15,2.)-y*.84);
      vec3 warm=vec3(1.,.475,.14);
      float spec=pow(abs(R.y),12.)+.57*pow(abs(R.z),16.);
      vec3 tint=vec3(.6,.74,.93)*(.076+.44*up+.26*exp(-abs(y-7.)*.8));
      outgoingLight=base*tint*ao*(.81+.29*marble+.125*patina);
      outgoingLight+=warm*(.32*sconce+.13*beam+.048*sun)*(.32+up)*(.89+.22*marble+.13*patina);
      if(base.r>.12){
        float light=.37+.69*pow(.5+.5*sin(4.*y+3.*x+V.y*6.+marble*.29),3.);
        outgoingLight=base*(.065+.19*up+.71*spec+.45*sun+sconce+.48*beam)*light
          *vec3(1.,.88,.72)*(1.+.29*patina+.31*marble);
      }
      if(base.b>.99) outgoingLight=warm*6.;
      float skylight=exp(-abs(y-10.)*.46);
      outgoingLight+=vec3(.013,.054,.126)*skylight*(.24+.76*up);
      float fog=exp(-.0017*dot(cameraPosition-vec3(0.,0.,-79.)-P,cameraPosition-vec3(0.,0.,-79.)-P));
      outgoingLight=mix(vec3(.002,.007,.024),outgoingLight,fog);
      #include <opaque_fragment>`);
  };
  const bays=new InstancedMesh(arcade(),material,8);
  const charts=new InstancedMesh(instrument(),material,6);
  let n=0;
  for(let i=0;i<8;i++){
    const m=new Matrix4().makeRotationY(i*pi/4);
    bays.setMatrixAt(i,m);
    if(i%4)charts.setMatrixAt(n++,m);
  }
  return [bays,charts,new Mesh(exit(),material),new Mesh(vault(),material),
    shafts(),new Mesh(new PlaneGeometry(22,22).rotateX(-pi/2).translate(0,-.004,0),stone(grain))];
}

// A high, open frustum catches raking light from the oculus. Its lower
// edge dissolves above eye level so it never intersects the visitor.
function shafts() {
  return new Mesh(new CylinderGeometry(5.33,6.34,9.7,128,1,true).translate(0,7.39,0),
    new ShaderMaterial({
      transparent:true,side:DoubleSide,depthWrite:false,blending:AdditiveBlending,
      vertexShader:`
        varying vec3 P;
        void main(){
          P=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
        }`,
      fragmentShader:`
        varying vec3 P;
        void main(){
          float a=atan(P.z,P.x);
          float beam=.6+.22*cos(a*16.)+.24*sin(a*47.)+.1*cos(a*61.);
          float elevation=clamp((P.y-2.55)/9.68,0.,1.);
          float strength=pow(elevation,1.9)*(.13+.24*pow(beam,3.));
          gl_FragColor=vec4(.31,.64,1.,strength);
        }`,
    }));
}

function stone(grain:DataTexture) {
  const mat=new MeshStandardMaterial();
  mat.onBeforeCompile=s=>{
    s.uniforms.minerals={value:grain};
    s.vertexShader="varying vec3 P;\n"+s.vertexShader.replace("#include <begin_vertex>",
      "#include <begin_vertex>\n P=position;");
    s.fragmentShader="varying vec3 P; uniform sampler2D minerals;\n"+s.fragmentShader.replace(
      "#include <opaque_fragment>",floorShader);
  };
  return mat;
}

const floorShader=/* glsl */`
  vec2 p=P.xz;
  vec3 view=normalize(P-cameraPosition-vec3(0.,0.,79.));
  vec3 grit=texture2D(minerals,p*.65).rgb-.5;
  float ripple=texture2D(minerals,p*3.).b-.5;
  float r=length(p);
  float a=atan(p.y,p.x);
  float aa=clamp(fwidth(r),.002,.12);
  float ticks=abs(sin(a*72.))*r/72.;
  float d=min(abs(r-2.89),abs(r-3.32));
  d=min(d,min(abs(r-3.41),abs(r-2.79)));
  d=min(d,min(abs(r-5.48),abs(r-5.55)));
  d=min(d,min(abs(r-7.87),abs(r-8.05)));
  d=min(d,max(ticks,abs(r-3.1)-.128));
  d=min(d,abs(r-1.33-.92*pow(abs(cos(4.*a)),7.))*.29);
  d=min(d,min(abs(r-.66),abs(r-1.03)));
  d=min(d,max(abs(sin(8.*a))*r*.125,abs(r-5.63)-2.21));
  float line=(1.-smoothstep(.008-aa,.008+aa,d))*min(1.,.025/aa);
  vec2 coord=abs(fract(p*.62)-.5);
  float joint=1.-smoothstep(.0,.005+aa,min(coord.x,coord.y));
  vec2 q=p+view.xz*(-2./view.y)+grit.rg*.35+grit.b*.16;
  float b=mod(atan(q.x,-q.y)+.392699,.785398)-.392699;
  float dx=abs(sin(b)*length(q))-2.59;
  float dz=cos(b)*length(q)-9.1;
  float glint=exp(-abs(dx)*4.2-abs(dz)*.55);
  float ambient=.079*exp(-abs(r-9.)*.88)*pow(abs(sin(4.*a)),3.);
  vec3 amber=vec3(1.,.48,.16);
  vec3 reflected=amber*(ambient+.51*glint+.14*exp(-abs(abs(q.x)-1.48)*4.-abs(q.y+9.)*.27));
  float vein=1.-smoothstep(.0,.08,abs(sin(p.x*3.+p.y*2.+grit.b*1.6+ripple*.22)));
  outgoingLight=(vec3(.004,.011,.027)*(.83+.58*grit.b+.23*vein)+reflected+
    vec3(.011,.031,.072)*exp(-r*.44))*(1.+grit.b*.55+ripple*.27-.41*joint);
  outgoingLight+=line*vec3(.52,.291,.082)*(.59+.38*sin(a*3.+r*.24)+ripple);
  #include <opaque_fragment>`;
