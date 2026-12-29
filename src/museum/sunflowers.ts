import {
  BufferGeometry, CanvasTexture, Color, DoubleSide, Euler, Float32BufferAttribute,
  InstancedMesh, Matrix4, ShaderMaterial, SRGBColorSpace, Vector3,
} from "three";
import { blooms, sequence } from "./bloomLayout";
import { garden, hall } from "./gallery";

// The floret colour map is shared by the domed receptacles. Two interleaved
// spirals of florets and pollen follow the golden angle.
function florets(){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=512;
  const c=canvas.getContext("2d")!, random=sequence(317);
  c.fillStyle="#301508";c.fillRect(0,0,512,512);
  for(let i=0;i<2640;i++){
    const r=Math.sqrt(i/2640),theta=i*2.399963;
    const x=256+255*r*Math.cos(theta),y=256+255*r*Math.sin(theta);
    const size=3.8+random()*1.62;
    c.fillStyle=r>.91?"#844117":r>.58?"#48240e":"#251509";
    c.beginPath();c.arc(x,y,size,0,Math.PI*2);c.fill();
    c.fillStyle=r>.91?"#df8f2e":r>.63?"#925224":"#5a3618";
    c.beginPath();c.arc(x-1,y-1,size*.62,0,Math.PI*2);c.fill();
    c.fillStyle=random()>.84?"#e99b3c":"#201005";
    c.fillRect(x-.4,y-1,2.8,2.6);
  }
  const tex=new CanvasTexture(canvas);
  tex.colorSpace=SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

type Vertex = [number,number,number,number,number,number,number?,number?];

function plant(variant:number, fine:boolean) {
  const positions:number[]=[], colors:number[]=[], params:number[]=[], indices:number[]=[];
  const random=sequence(419+variant*83);
  function surface(cols:number,rows:number,kind:number,fn:(x:number,y:number)=>Vertex) {
    const first=positions.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const [x,y,z,r,g,b,u=0,v=0]=fn(i/cols,j/rows);
      positions.push(x,y,z);colors.push(r,g,b);params.push(u,v,kind);
      if(i<cols&&j<rows){
        const a=first+i+j*(cols+1),d=a+cols+1;
        indices.push(a,a+1,d,d,a+1,d+1);
      }
    }
  }
  const pi=Math.PI;
  const disc=.397+.026*variant;
  // Two ranks of individually cupped ray florets. Vary the shoulder,
  // curl, torsion and notch at each tip while keeping a coherent silhouette.
  const count=variant===1?28:24;
  for(let layer=0;layer<2;layer++) for(let i=0;i<count;i++){
    const theta=(i+.49*layer+random()*.22)*pi*2/count;
    const reach=.97+random()*.14-layer*.126;
    const width=(.091+random()*.033)*(layer?1.04:1);
    const bend=(random()-.5)*.28, curl=(random()-.62)*.34;
    const hue=.74+random()*.23, twist=random()-.5;
    surface(fine?5:2,fine?7:3,1,(u,t)=>{
      const k=u*2-1;
      const a=theta+bend*t*t;
      const l=disc*.73+(reach-disc*.73)*t-.032*k*k*t;
      const w=k*width*(.052+Math.pow(Math.sin(t*pi),.62))*(.74+t*.56);
      const x=l*Math.cos(a)-w*Math.sin(a),y=l*Math.sin(a)+w*Math.cos(a);
      const z=.004+layer*.066+.068*Math.sin(t*pi)+curl*t*t*t+.051*k*k*Math.sin(t*pi)+twist*w*t;
      const ao=(.37+.63*Math.min(1,t*2.3))*(layer?1:.78);
      return [x,y,z,ao*hue,ao*(.155+.34*t+.016*variant)*hue,ao*(.003+.023*t),u,t];
    });
  }
  // Convex seed disc, raised outer rim and floret tips.
  surface(fine?48:20,fine?10:4,2,(u,t)=>{
    const a=u*pi*2, s=t*.998;
    return [disc*s*Math.cos(a),disc*s*Math.sin(a),.167-.055*t*t+.036*Math.sin(t*3.7),
      1,1,1,.5+.495*s*Math.cos(a),.5+.495*s*Math.sin(a)];
  });
  if(fine) for(let i=0;i<176;i++){
    const a=i*2.399963, r=.77+.226*random(), l=disc*r;
    const amber=.085+random()*.29;
    const height=.166-.055*r*r+.036*Math.sin(r*3.7);
    surface(1,1,3,(u,v)=>{
      const w=(u-.5)*(.009-.007*v);
      return [l*Math.cos(a)+w*Math.sin(a)+v*.008*Math.cos(a),
        l*Math.sin(a)-w*Math.cos(a)+v*.008*Math.sin(a),
        height+.016*v,amber,amber*.38,.006];
    });
  }
  surface(13,3,3,(u,t)=>{
    const a=u*pi*2, r=.07+Math.sin(t*pi*.56)*disc*.9;
    return [r*Math.cos(a),r*Math.sin(a),-.22+.28*t,.043,.081,.012];
  });
  // The shader scales the stem independently of the bloom.
  surface(fine?8:5,6,4,(u,t)=>{
    const a=u*pi*2;
    return [.029*Math.cos(a)+.064*Math.sin(t*pi),-t,-.093+.029*Math.sin(a)-t*.23,.061,.082,.014,u,t];
  });
  for(let j=0;j<3;j++){
    const side=(j+variant)%2?1:-1;
    const length=.67+.3*random(),slope=random()*.83-.44, at=.19+.215*j;
    surface(fine?6:2,fine?7:3,5,(u,t)=>{
      const k=u*2-1,w=.293*k*Math.pow(Math.sin(pi*t),.72)*(1.3-t*.6);
      const vein=1-.21*Math.abs(k)+.15*Math.cos(t*30+Math.abs(k)*4);
      return [side*length*t+.05,w+t*slope-.16*t*t,-.13-at*.19+.19*Math.sin(t*pi)-.16*Math.abs(w)+.09*t,
        .056*vein,.106*vein,.014*vein,u,at];
    });
  }
  const g=new BufferGeometry();
  g.setAttribute("position",new Float32BufferAttribute(positions,3));
  g.setAttribute("color",new Float32BufferAttribute(colors,3));
  g.setAttribute("flower",new Float32BufferAttribute(params,3));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

// A single non-colour light map anchors flowers and leaves to the plaster.
export function gardenShade(){
  const c=document.createElement("canvas");
  c.width=1536;c.height=448;
  const ctx=c.getContext("2d")!;
  ctx.fillStyle="#fff";ctx.fillRect(0,0,c.width,c.height);
  for(const b of blooms) {
    const x=(b.depth-garden.start)*c.width/(garden.end-garden.start);
    const y=(1-(b.height-b.offset*.68)/garden.top)*c.height;
    const r=b.radius*116;
    ctx.strokeStyle="rgba(0,0,0,.24)";ctx.lineWidth=Math.max(2,r*.086);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+b.stem*83);ctx.stroke();
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,"rgba(0,0,0,.85)");g.addColorStop(.53,"rgba(0,0,0,.7)");g.addColorStop(1,"rgba(0,0,0,0)");
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  return new CanvasTexture(c);
}

export function sunflowerWall() {
  const seeds=florets();
  const mat=new ShaderMaterial({
    side:DoubleSide,vertexColors:true,
    uniforms:{seeds:{value:seeds}},
    vertexShader:`
      attribute vec3 flower;
      varying vec3 pigment, q, N, st;
      void main(){
        st=flower;
        pigment=color*vec3(1.,instanceColor.g,1.);
        vec3 p=position;
        if(st.z>3.5) p.y-=st.y*(instanceColor.r-(st.z<4.5?1.:0.));
        vec4 point=instanceMatrix*vec4(p,1.);
        if(st.z>3.5) point.x=mix(point.x,-3.27,smoothstep(.32,1.,st.y));
        q=point.xyz;
        N=normalize(mat3(instanceMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*point;
      }`,
    fragmentShader:`
      uniform sampler2D seeds;
      varying vec3 pigment,q,N,st;
      void main(){
        vec3 n=normalize(N);
        vec3 V=normalize(cameraPosition-q);
        vec3 L=normalize(vec3(.52,.93,.38));
        float nl=dot(n,L);
        float exposure=.28+.65*abs(nl)+.12*max(0.,dot(n,V));
        float light=.7+.3*pow(abs(cos((q.z+31.5)*.64114)),2.);
        vec3 base=pigment;
        if(st.z<1.5){
          float ribs=cos(st.x*49.+sin(st.y*4.))*.047+cos(st.x*21.)*.051;
          float filaments=sin(st.x*137.+sin(st.y*6.)*1.7);
          ribs+=.037*filaments*(1.-smoothstep(.004,.022,fwidth(st.x)));
          base*=1.+ribs+.12*pow(abs(st.x*2.-1.),3.);
          exposure+=.095*max(-nl,0.);
          base.g*=1.095;
          base*=.61+.39*smoothstep(.07,.47,st.y);
        } else if(st.z<2.5){
          base=texture2D(seeds,st.xy).rgb;
        } else if(st.z>4.5){
          float vein=abs(sin((q.z+q.y*.57)*54.+abs(st.x-.5)*7.));
          base*=1.+.53*exp(-abs(st.x-.5)*35.)+.18*exp(-vein*9.);
        }
        float distanceToEye=length(cameraPosition-q);
        vec3 result=base*light*exposure*(.53+.47*smoothstep(-3.2,-2.77,q.x));
        result=mix(vec3(.003,.005,.011),result,exp(-pow(distanceToEye*.061,2.)));
        gl_FragColor=vec4(result,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const sets: { high: InstancedMesh; low: InstancedMesh; z: number }[]=[];
  const meshes:InstancedMesh[]=[];
  const models:BufferGeometry[]=[];
  const span=(garden.end-garden.start)/3;
  for(let variant=0;variant<3;variant++){
    const geometry=[plant(variant,true),plant(variant,false)];
    models.push(...geometry);
    // Group by depth so passing the installation culls the section behind
    // the visitor. Both levels reuse the same transforms and pigment values.
    for(let k=0;k<3;k++){
      const list=blooms.filter((b,i)=>i%3===variant && Math.floor((b.depth-garden.start)/span)===k);
      const pair=geometry.map(g=>{
        const mesh=new InstancedMesh(g,mat,list.length);
        list.forEach((b,i)=>{
          const matrix=new Matrix4().makeRotationFromEuler(new Euler(b.tilt,b.yaw,.13*Math.sin(b.roll),"YXZ"));
          matrix.scale(new Vector3(b.radius,b.radius,b.radius));
          matrix.setPosition(-hall.halfWidth+b.offset,b.height,-b.depth);
          mesh.setMatrixAt(i,matrix);
          mesh.setColorAt(i,new Color(b.stem/b.radius,.73+b.tint*.36,1));
        });
        mesh.computeBoundingSphere();
        meshes.push(mesh);
        return mesh;
      });
      sets.push({high:pair[0],low:pair[1],z:garden.start+span*(k+.5)});
    }
  }
  function update(depth:number){
    for(const {high,low,z} of sets) {
      const distance=Math.abs(depth-z);
      high.visible=distance<10;
      low.visible=!high.visible && z>depth;
    }
  }
  return {meshes,update,dispose(){
    for(const mesh of meshes) mesh.dispose();
    for(const geo of models) geo.dispose();
    mat.dispose();seeds.dispose();
  }};
}
