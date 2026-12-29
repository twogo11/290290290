import { MathUtils } from "three";

export const route = {
  museum: { preload: 0, end: 65 },
  chamber: { preload: 38, start: 69, center: 79 },
  field: { preload: 80, start: 87, placeholder: true },
} as const;
export type Place = keyof typeof route;
export type Stage = "gallery" | "threshold" | "chamber" | "reveal" | "observe" | "field";
export type Journey = {
  depth: number;
  loaded: boolean;
  ready: (value:boolean)=>void;
  sky: number;
  preload: () => void;
};
export function opening(depth: number) {
  return MathUtils.smoothstep(depth,61,65)*(1-MathUtils.smoothstep(depth,70,74));
}

// Each stop may supply an approved, seamlessly looping audio file.
export const tracks: Partial<Record<Place,string>> = {};
export class Soundscape {
  private channels = new Map<Place, HTMLAudioElement>();
  private volume = 0;
  private mix = 0;
  private field = 0;
  private last = 0;
  private frame = 0;
  private depth = 0;
  setDepth(depth:number) {
    this.depth = depth;
    if (this.volume && !this.frame) this.frame = requestAnimationFrame(this.fade);
  }
  // Called directly by a volume gesture, including on first playback.
  setVolume(volume:number) {
    this.volume = volume;
    for (const place of Object.keys(tracks) as Place[]) {
      let track = this.channels.get(place);
      if (!track) {
        track = new Audio(tracks[place]);
        track.loop = true;
        track.volume = 0;
        this.channels.set(place,track);
      }
      if (volume && track.paused) void track.play().catch(()=>track?.pause());
      if (!volume) track.pause();
    }
    this.setDepth(this.depth);
  }
  private fade = (time:number) => {
    this.frame = 0;
    const dt = Math.min(.08,(time-this.last)/1000);
    this.last = time;
    const mix = MathUtils.smoothstep(this.depth,64,73);
    const field = route.field.placeholder ? 0 : MathUtils.smoothstep(this.depth,84,route.field.start);
    this.mix = MathUtils.damp(this.mix,mix,3,dt);
    this.field = MathUtils.damp(this.field,field,3,dt);
    const a = Math.PI*this.mix/2, b = Math.PI*this.field/2;
    const gains = {museum: Math.cos(a), chamber: Math.sin(a)*Math.cos(b), field: Math.sin(b)};
    this.channels.forEach((track,key)=>track.volume = this.volume*gains[key]);
    if (Math.abs(this.mix-mix)+Math.abs(this.field-field)>.0001) this.setDepth(this.depth);
  };
  dispose() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.channels.forEach(track=>{track.pause();track.removeAttribute("src");track.load();});
    this.channels.clear();
  }
}
