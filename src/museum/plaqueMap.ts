import { CanvasTexture, NoColorSpace } from "three";
import { frames, plaque } from "./gallery";

// One mask atlas shared by all the solid, beveled brass plates. The hanging
// order alternates left/right and is independent of the permanent IDs.
export function makeNumbers() {
  const c = document.createElement("canvas");
  const w = 192, h = 84;
  c.width = plaque.columns*w;
  c.height = plaque.rows*h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "48px Georgia, 'Times New Roman', serif";
  frames.forEach((_, i) => {
    const label = String(i+1).padStart(2,"0");
    const x = (i%plaque.columns+.5)*w;
    const y = (Math.floor(i/plaque.columns)+.52)*h;
    ctx.fillText(label[0],x-14,y);
    ctx.fillText(label[1],x+14,y);
  });
  const map = new CanvasTexture(c);
  map.colorSpace = NoColorSpace;
  map.anisotropy = 4;
  return map;
}
