import { frames, garden, hall } from "./gallery";

export function sequence(initial: number) {
  let seed = initial;
  return () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed / 4294967296;
  };
}

type Bloom = {
  depth: number; height: number; radius: number; offset: number;
  tilt: number; yaw: number; roll: number; stem: number; tint: number;
};

const reserved = frames.filter(f => f.side === -1 && f.depth > garden.start && f.depth < garden.end);
function clearance(depth:number, height:number) {
  let distance = Math.min(depth-garden.start,garden.end-depth,height-.3,garden.top-height);
  for (const f of reserved) {
    const x = Math.max(0,Math.abs(depth-f.depth)-f.width*.5-.12);
    const y = Math.max(0,Math.abs(height-hall.centre+.1)-f.height*.5-.22);
    distance = Math.min(distance,Math.hypot(x,y));
  }
  return distance;
}

// Poisson-like packing with a hand-placed central group. Work from the large
// flower heads down to the smaller accents. Leave the four hangings clear.
function arrange() {
  const blooms: Bloom[] = [];
  const random=sequence(29013);
  function place(depth:number,height:number,radius:number) {
    if (clearance(depth,height)<radius*1.06) return;
    if (blooms.some(b => Math.hypot(depth-b.depth,height-b.height)<(radius+b.radius)*.85)) return;
    const offset=.085+radius*(.43+random()*.37);
    let stem=Math.min(height-.24,radius*(1.25+random()*2.1));
    for(let d=.12;d<stem;d+=.075) {
      if (clearance(depth,height-d)<radius*.48){stem=d;break;}
    }
    blooms.push({depth,height,radius,offset,stem,
      tilt:-.24+random()*.38,yaw:1.24+random()*.48,roll:random()*6.28,tint:random()});
  }
  for (const [z,y,r] of [
    [31.35,2.12,.78],[30.9,3.48,.68],[32.38,3.04,.59],[31.94,.96,.49],
    [26.85,1.78,.69],[25.94,3.5,.56],[36.3,2.22,.74],[37.48,3.58,.55],
    [28.9,3.8,.58],[33.53,3.85,.61],[23.67,3.55,.54],[39.1,3.6,.54],
  ]) place(z,y,r);
  for (let i=0;i<4200;i++){
    const z=garden.start+random()*(garden.end-garden.start);
    const y=.35+random()*4.47;
    const ceiling=4.53+.22*Math.cos(z*2.04)+.21*Math.cos((z-31.5)*.62);
    const radius=i<250 ? .43+random()*.19:i<1300 ? .285+random()*.16:.159+random()*.15;
    if (y<ceiling && y>.49+Math.sin(z*1.43)*.23) place(z,y,radius);
  }
  return blooms;
}

export const blooms = arrange();
