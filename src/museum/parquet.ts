export const parquet = /* glsl */ `
    // Framed, diagonal parquet panels. Each plank owns its grain direction
    // and offset. Derivatives are taken before folding the board coordinates.
    vec2 coord=P.xz;
    vec2 q=mat2(.707107,.707107,-.707107,.707107)*coord;
    float size=1.54;
    vec2 panel=floor(q/size);
    vec2 local=q-size*(panel+.5);
    vec2 side=.5*size-abs(local);
    bool border=min(side.x,side.y)<.082;
    float weave=.344;
    vec2 grid=floor(local/weave);
    bool turn=border ? side.x<side.y : mod(grid.x+grid.y,2.)<.5;
    vec2 plank=turn?local.yx:local;
    vec2 aa=max(fwidth(q)*.55,vec2(.0001));
    aa=turn?aa.yx:aa;
    float edgeGap=min(side.x,side.y);
    vec2 gap=border ? vec2(abs(side.x-side.y)*.707,min(edgeGap,.082-edgeGap))
      : vec2(.172-abs(mod(plank.x,weave)-.172),.043-abs(mod(plank.y,.086)-.043));
    vec2 seam=(1.-smoothstep(.0019-aa,.0019+aa,gap))*min(vec2(1.),.0038/aa);
    float jointLine=max(seam.x,seam.y);
    float perimeter=1.-smoothstep(.0004,.004+aa.y,abs(edgeGap-.082));
    float grout=max(jointLine,perimeter*min(1.,.006/aa.y));
    vec2 id=panel*vec2(29.,37.)+floor(plank/vec2(border?1.54:weave,.086));
    float slab=texelFetch(grain,ivec2(mod(id,512.)),0).a-.5;
    vec2 wood=plank+vec2(slab*5.,slab*8.);
    vec2 dx=dFdx(q),dy=dFdy(q);
    if(turn){dx=dx.yx;dy=dy.yx;}
    vec2 scale=vec2(.16,2.7);
    float bedding=textureGrad(grain,wood*scale,dx*scale,dy*scale).b-.5;
    wood.y+=.003*bedding+.0035*sin(wood.x*7.+slab*17.);
    scale=vec2(.46,17.);
    float grainLine=textureGrad(grain,wood*scale,dx*scale,dy*scale).b-.5;
    float fadeWood=1.-smoothstep(.009,.063,aa.y);
    float tone=1.+.23*slab+.35*bedding+.08*detail.a+.46*grainLine;
    tone=mix(1.,tone*(border ? .86:1.),fadeWood);
    float x=abs(P.x);
    float dz=bayOffset(-P.z);
    float pool=exp(-sq(dz/1.71)-sq((W-.48-x)/1.33));
    float falloff=(.53+.47*smoothstep(.02,.24,W-x))*(.73+.27*smoothstep(.03,.88,W-x));
    vec3 base=vec3(.058,.024,.010)*(.8+.2*abs(dz)*.38)+outgoingLight*.18;
    base+=vec3(.195,.083,.029)*pool;
    base+=vec3(.01,.016,.023)*exp(-sq((W-x)/1.58));
    float pillar=division(-P.z);
    float foot=edge(vec2(x-2.824,pillar),vec2(.39));
    base*=.36+.64*smoothstep(-.03,.66,foot);
    float bevel=grout*.38;
`;
