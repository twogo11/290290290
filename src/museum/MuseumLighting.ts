import {
  CanvasTexture, DataTexture, MeshStandardMaterial, Uniform, Vector3,
} from "three";
import { hall, lighting, hangs, plaque, optic, garden } from "./gallery";
import { parquet } from "./parquet";
import type { Finish } from "./architecture";

const finishes: Record<Finish, [string, number, number]> = {
  wall: ["#194878", 0.88, 0],
  ceiling: ["#353741", 0.8, 0.04],
  skirting: ["#74665b", .5, .06],
  parquet: ["#724328", 0.49, 0.04],
  plate: ["#99764c", 0.44, 0.82],
  bronze: ["#c7a273", 0.35, 0.89],
  trim: ["#242229", 0.51, 0.53],
  linen: ["#535355", 0.89, 0],
  housing: ["#323032", 0.44, 0.57],
  lamp: ["#ffedcc", 0.4, 0.15],
  recess: ["#19274a", 0.8, 0.06],
};

const shared = /* glsl */ `
  varying vec3 P;
  varying vec4 B;
  uniform float reveal;
  uniform sampler2D gardenShade;
  uniform sampler2D numbers;
  const vec2 plateSize = vec2(${plaque.width},${plaque.height});
  const float plateDrop = ${plaque.drop};
  uniform sampler2D grain;
  uniform vec3 warmth;
  uniform vec3 haze;
  const float W = ${hall.halfWidth.toFixed(3)};
  const float H = ${hall.height.toFixed(3)};
  const float L = ${hall.length.toFixed(3)};
  const float rail = ${lighting.trackX.toFixed(3)};
  const float pitch = ${hall.pitch.toFixed(3)};
  const float first = ${hall.first.toFixed(3)};
  const float centre = ${hall.centre.toFixed(3)};
  float sq(float x) { return x*x; }
  float n(vec2 p) { return texture2D(grain,p/512.).a - 0.5; }
  float joint(float d, float radius) {
    float aa = max(fwidth(d), 0.0001);
    return (1. - smoothstep(radius - aa, radius + aa, d)) * min(1., 2.*radius/aa);
  }
  float edge(vec2 delta, vec2 size) {
    vec2 q = abs(delta) - size;
    return length(max(q,0.)) + min(max(q.x,q.y),0.);
  }
  float division(float z) {
    return min(min(abs(z-11.9),abs(z-21.7)),min(abs(z-41.3),min(abs(z-51.1),abs(z-60.9))));
  }
  float bayOffset(float z) {
    return z - first - pitch * clamp(floor((z-first)/pitch + .5),0.,${(hangs.length - 1).toFixed(1)});
  }
`;

// The direct term goes through Three's GGX / Lambert equations. Geometry
// identifies its own fixture, so each fragment evaluates just one spotlight.
const spot = /* glsl */ `
  vec3 lamp = vec3(B.w*${optic.x.toFixed(5)}, ${optic.y.toFixed(5)}, -B.x);
  vec3 path = lamp-P;
  float range2 = dot(path,path);
  vec2 local = vec2(P.z+B.x, P.y-centre);
  // An oval wall-washer lens shapes the beam to each hanging. Compensate
  // for the steeper incident flux near the top of the plaster.
  vec2 radii = vec2(.83+B.y*.58,.84+B.z*.75);
  float v = local.y / radii.y;
  float h = local.x / (radii.x * clamp(1.-v*.135,.72,1.17));
  float beam = exp(-1.12*sq(h)-.96*sq(v)-.42*sq(sq(v)));
  beam *= 1.-smoothstep(1.85,pitch*.5,abs(local.x));
  beam *= clamp(1.-.24*local.y,.24,1.07);
  float shadow = 1.;
  #ifdef FINISH_WALL
    float contact = max(0.,edge(local,B.yz));
    float castEdge = edge(local+vec2(0.,.09),B.yz+vec2(.032,.045));
    float penumbra = .045+.085*smoothstep(.0,.21,contact);
    shadow = (.09+.91*smoothstep(-penumbra,penumbra,castEdge));
  #endif
  #ifdef FINISH_LINEN
    float inner = min(B.y-abs(local.x),B.z-abs(local.y));
    shadow = (.35+.65*smoothstep(.091,.13,inner))*(.46+.54*smoothstep(.138,.205,B.z-local.y));
  #endif
  directLight.direction = normalize(mat3(viewMatrix)*path);
  directLight.color = warmth * ${lighting.intensity.toFixed(1)} * beam * shadow / max(range2,1.8);
  directLight.visible = true;
  RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
`;

// Perturb in world metres before Three evaluates the direct and indirect BRDF.
const relief: Partial<Record<Finish,string>> = {
  bronze: `
    vec2 railGap = B.yz - abs(vec2(P.z+B.x,P.y-centre));
    vec2 brushUV = railGap.x < railGap.y ? P.yz : P.zy;
    float brushed = n(brushUV*vec2(42.,510.));
    roughnessFactor += .16*brushed;
    normal = normalize(normal + mat3(viewMatrix)*(railGap.x < railGap.y ? vec3(0.,0.,1.) : vec3(0.,1.,0.))*.086*brushed);
  `,
  wall: `
    vec4 detail = texture2D(grain,P.zy*.69)-.5;
    normal = normalize(normal + mat3(viewMatrix)*vec3(0.,detail.g,detail.r)*.083);
    roughnessFactor += .14*detail.b;
  `,
  parquet: `
    vec4 detail = texture2D(grain,P.xz*.56)-.5;
    normal = normalize(normal + mat3(viewMatrix)*vec3(detail.r,0.,detail.g)*.044);
    roughnessFactor += .19*detail.b;
  `,
};

const finishLight: Record<Finish, string> = {
  wall: /* glsl */ `
    float foot = smoothstep(.09,.42,P.y);
    float crown = smoothstep(.015,.43,H-P.y);
    float surround = exp(-.53*sq(local.x/1.38)-.45*sq(local.y/1.6));
    // Broad second bounce is shared by adjoining bays. The paired
    // distances keep the value and slope continuous at the join.
    float sideSpill = surround + exp(-.53*sq((pitch-abs(local.x))/1.38)-.45*sq(local.y/1.6))
      * (1.-smoothstep(2.5,3.6,abs(local.x)));
    outgoingLight += vec3(.004,.011,.025) + vec3(.012,.027,.038)*sideSpill;
    outgoingLight += (vec3(.045,.033,.018)*beam + vec3(.019,.012,.006)*exp(-contact*6.))*shadow;
    outgoingLight += vec3(.026,.018,.009)*sideSpill*exp(-P.y*1.6);
    if(P.x<0. && -P.z>${garden.start} && -P.z<${garden.end} && P.y<${garden.top}) {
      vec2 st=vec2((-P.z-${garden.start})/${(garden.end-garden.start).toFixed(2)}, P.y/${garden.top});
      float mask=texture2D(gardenShade,st).r;
      outgoingLight*=.24+.76*mask;
      outgoingLight+=vec3(.028,.013,.002)*(1.-mask);
    }
    float plateShadow = edge(local+vec2(0.,B.z+plateDrop+.011),plateSize*.5);
    outgoingLight *= .37+.63*smoothstep(-.012,.022,plateShadow);
    outgoingLight *= (.43+.57*foot)*(.54+.46*crown);
    outgoingLight *= (1.-.37*exp(-contact*15.))*(.79+.21*shadow);
    outgoingLight *= 1.+.085*detail.a+.085*detail.b+.062*(texture2D(grain,P.zy*.096).b-.5);
    outgoingLight += reveal*vec3(.102,.054,.024)*exp(-.41*(L+P.z)-sq((P.y-1.28)*.65));
    outgoingLight *= .64+.36*smoothstep(.0,1.15,L+P.z);
    outgoingLight *= (.28+.72*smoothstep(.17,1.02,division(-P.z)))*(.54+.46*smoothstep(.34,1.6,H-P.y));
    outgoingLight += vec3(.009,.021,.032)*exp(-sq((P.y-3.46)/1.3)-sq(local.x/1.35));
  `,
  linen: /* glsl */ `
    outgoingLight += vec3(.012,.013,.015)+vec3(.016,.022,.03)*beam;
    outgoingLight *= (.63+.37*smoothstep(.09,.115,inner))*(1.+.19*n(P.zy*390.)+.036*n(P.zy*37.));
  `,
  plate: /* glsl */ `
    vec2 cell = vec2(local.x*B.w,local.y+B.z+plateDrop)/plateSize+.5;
    vec2 atlas = vec2(${plaque.columns.toFixed(1)},${plaque.rows.toFixed(1)});
    float index = 2.*floor((B.x-first)/pitch+.5)+step(0.,B.w);
    vec2 origin = vec2(mod(index,atlas.x),atlas.y-1.-floor(index/atlas.x));
    float ink = texture2D(numbers,(origin+cell)/atlas).a;
    vec3 N = inverseTransformDirection(normal,viewMatrix);
    float glint = .54+.26*cell.y+.12*n(P.zy*vec2(17.,540.))+.08*cell.x+.55*N.y;
    outgoingLight += vec3(.193,.122,.057)*glint;
    outgoingLight = mix(outgoingLight, vec3(.008,.005,.003),ink);
  `,
  bronze: /* glsl */ `
    vec3 N = inverseTransformDirection(normal,viewMatrix);
    vec3 reflected = reflect(normalize(P-cameraPosition),N);
    // Soft local environment lobes for the lit plaster, ceiling strip
    // and darker floor. The stepped profile samples them at different angles.
    float r = material.roughness;
    float lit = clamp(.46+.48*N.y+.12*N.z,0.,1.);
    float key = exp(-sq((reflected.y-.69)/(.09+.36*r)));
    float strip = exp(-sq((abs(reflected.z)-.78)/(.075+.21*r)));
    float rim = pow(1.-abs(dot(geometryNormal,geometryViewDir)),3.);
    float inset = min(railGap.x,railGap.y);
    float cavity = 1.-.65*exp(-sq((inset-.027)/.0026))-.4*exp(-sq((inset-.055)/.005));
    float join = 1.-.57*joint(abs(railGap.x-railGap.y),.00062);
    float variation = 1.+.14*brushed+.058*n(P.zy*34.)+.04*n(P.zy*86.);
    float sky = .12+.52*lit+.12*rim+.17*strip+1.55*key;
    float flux = .48+.78*beam+.45*smoothstep(.32,1.,local.y/B.z);
    if (B.x==0.) flux = .12+.25*exp(-sq(bayOffset(-P.z)/1.48))+.26*reveal*exp(-abs(L+P.z));
    outgoingLight += vec3(.225,.143,.062)*sky*flux;
    float side = abs(N.z);
    outgoingLight *= cavity*join*variation*(1.-.62*side);
    outgoingLight += vec3(.06,.034,.014)*side*beam;
    float style=mod(2.*floor((B.x-first)/pitch+.5)+step(0.,B.w),5.);
    if(B.x>0. && inset<.083) {
      if(style==1.||style==2.) {
        float wood=texture2D(grain,brushUV*vec2(.25,9.)).b-.5;
        outgoingLight*=vec3(.128,.093,.082)*(1.+wood*.34);
        outgoingLight+=vec3(.016,.008,.005)*key;
      } else if(style==3.) outgoingLight*=vec3(.39,.31,.22);
    }
  `,
  trim: /* glsl */ `
    outgoingLight += vec3(.024,.018,.014)*(.39+beam);
    if (B.x==0.) outgoingLight *= .53;
  `,
  housing: /* glsl */ `
    vec3 N = inverseTransformDirection(normal,viewMatrix);
    float rim = pow(1.-abs(dot(geometryNormal,geometryViewDir)),3.);
    vec3 R = reflect(normalize(P-cameraPosition),N);
    float band = exp(-sq((R.y+.45)*6.));
    float dz = bayOffset(-P.z);
    float fade = .55+.45*exp(-sq(dz/1.5));
    outgoingLight += vec3(.013,.012,.011)*(.42+.37*N.y+rim);
    outgoingLight += vec3(.052,.042,.029)*(.32*rim+.68*band)*fade;
    if (P.y<.2) {
      outgoingLight += vec3(.013,.011,.01)*fade;
      outgoingLight *= (.42+.58*smoothstep(.01,.065,P.y))*(.48+.52*fade)*(1.+.18*n(P.zy*123.));
    }
    if (B.x>0.) outgoingLight *= .54+.46*smoothstep(.0,.15,H-P.y);
  `,
  lamp: /* glsl */ `
    outgoingLight = vec3(4.8,2.86,1.29);
  `,
  skirting: /* glsl */ `
    float v=texture2D(grain,P.zy*.7).b-.5;
    float vein=smoothstep(.05,.24,abs(sin(P.z*5.+P.y*22.+v*4.)));
    outgoingLight+=vec3(.086,.06,.04)*(.5+.5*exp(-sq(bayOffset(-P.z)/1.55)));
    outgoingLight*=(.88+v*.17+.12*vein)*(.34+.66*smoothstep(.0,.11,P.y));
  `,
  ceiling: /* glsl */ `
    float x=abs(P.x);
    float jointDistance=division(-P.z);
    float shadow=(.28+.72*smoothstep(.24,.86,jointDistance))*(.45+.55*smoothstep(.23,.87,W-x));
    float lamp=exp(-sq(bayOffset(-P.z)/1.23)-sq((x-rail)/.94));
    float channel=smoothstep(.014,.112,abs(x-rail));
    outgoingLight=vec3(.158,.114,.085)*(.76+.26*lamp+.18*x/W)*shadow*(.66+.34*channel);
    outgoingLight*=1.+.074*(texture2D(grain,P.xz*.139).b-.5);
  `,
  parquet: /* glsl */ `
    ${parquet}

    // Integrate wall and ceiling radiance around a rough reflected sightline.
    // The footprint broadens with path length, avoiding stretched reflections.
    vec3 N = inverseTransformDirection(normal, viewMatrix);
    vec3 R = reflect(normalize(P-cameraPosition),N);
    float dist = length(P-cameraPosition);
    float rough = material.roughness+.09*bedding+.08*grainLine;
    float t = min(85.,(W-P.x*sign(R.x))/max(abs(R.x),.001));
    vec3 hit = P+t*R;
    float spread = .97+.18*t*rough;
    float wash = exp(-sq((hit.y-1.81)/spread)-sq(bayOffset(-hit.z)/spread));
    float fresnel = .32+.68*pow(1.-abs(R.y),2.);
    vec3 glint = (vec3(.063,.05,.031)*wash+vec3(.012,.022,.048))*exp(-t*.10);
    vec3 track = P+R*(H/max(R.y,.01));
    float radius = .4+rough*(1.34+.11*dist);
    glint += vec3(.086,.059,.031)*exp(-sq((abs(track.x)-rail)/radius)-sq(bayOffset(-track.z)/radius));
    glint *= fresnel*exp(-dist*.067)*clamp(2.86-rough*3.1,.31,1.52);
    float end = L+P.z;
    float spill = exp(-.41*max(end,0.)-sq(P.x/1.67));
    float stripe = exp(-sq((x-.83)/(.38+.16*max(0.,end))));
    glint += reveal*vec3(.262,.126,.039)*spill*(.32+.68*stripe)*(1.+.28*bedding+.36*detail.b);
    vec3 threshold = P+R*((-L-2.6-P.z)/min(R.z,-.001));
    float reflectedDoor = exp(-sq((abs(threshold.x)-1.19)/(.64+.083*abs(end)))-sq((threshold.y-1.5)/2.2));
    glint += vec3(.106,.055,.019)*reveal*reflectedDoor*exp(-.22*abs(end));
    float jambAO = exp(-sq(end/.38))*smoothstep(1.35,1.74,x);
    float shade = 1.-.58*jambAO;
    outgoingLight = (base*tone+glint)*shade*falloff*(1.-.83*grout+.21*bevel);
  `,
  recess: /* glsl */ `
    float depth = -P.z-L;
    float x = abs(P.x);
    vec2 uvStone = vec2(P.x+P.z,P.y+P.z);
    float stone = 1.+.18*n(uvStone*152.)+.12*n(uvStone*16.)+.11*n(uvStone*3.);
    vec3 N = inverseTransformDirection(normal,viewMatrix);
    float sides = abs(N.x);
    float inside = smoothstep(.0,.8,depth);
    float glow = (.013+.49*sides)*(.05+.95*inside)*(.14+.86*sin(.85*P.y));
    glow += .056*abs(N.y)*(.2+inside);
    glow += .056*exp(-sq((x-1.54)/.41)-sq((P.y-1.42)/1.88));
    glow += .078*exp(-sq(P.y/1.95)-sq(x/2.45));
    glow *= 1.-.925*smoothstep(2.4,4.,depth);
    float joints = max(joint(abs(mod(P.y+.74,1.48)-.74),.003),joint(abs(x-2.39),.003));
    stone *= 1.-.41*joints*float(depth<.1);
    float occlusion = .39+.61*smoothstep(.0,.31,min(P.y,H-P.y));
    outgoingLight = (vec3(.008,.019,.044)+reveal*vec3(1.,.52,.175)*glow)*stone*occlusion;
    outgoingLight *= .73+.27*smoothstep(.0,.6,W-x);
  `,
};

export function galleryMaterial(finish: Finish, grain: DataTexture, reveal: Uniform<number>, numbers: CanvasTexture, shade: CanvasTexture) {
  const [color, roughness, metalness] = finishes[finish];
  const material = new MeshStandardMaterial({ color, roughness, metalness, dithering: true });
  material.name = finish;
  material.customProgramCacheKey = () => finish;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      reveal, grain: new Uniform(grain), numbers: new Uniform(numbers), gardenShade: new Uniform(shade),
      warmth: new Uniform(new Vector3().fromArray(lighting.warm)),
      haze: new Uniform(new Vector3().fromArray(lighting.haze)),
    });
    shader.vertexShader = "attribute vec4 bay; varying vec3 P; varying vec4 B;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\n P=(instanceMatrix*vec4(position,1.)).xyz; B=vec4(1.);\n#else\n P=position; B=bay;\n#endif");
    const direct = ["wall", "plate", "bronze", "trim", "linen"].includes(finish);
    shader.fragmentShader = "#define FINISH_" + finish.toUpperCase() + "\n" + shared +
      shader.fragmentShader
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n" + (relief[finish] ?? ""))
        .replace("#include <lights_fragment_begin>", "#include <lights_fragment_begin>\n" + (direct ? spot : ""))
        .replace("#include <opaque_fragment>", finishLight[finish] + /* glsl */ `
          if(P.z<-37.) outgoingLight*=1.-.46*smoothstep(37.,61.,-P.z)*smoothstep(-65.,-63.5,P.z)*(1.-reveal*.72);
          float distanceToEye = length(P-cameraPosition);
          float transmission = exp(-sq(distanceToEye*.0375));
          outgoingLight = mix(haze,outgoingLight,transmission);
          #include <opaque_fragment>
        `);
  };
  return material;
}
