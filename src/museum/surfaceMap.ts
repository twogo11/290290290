import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, RGBAFormat,
} from "three";

// RG stores tangent slopes, B the mineral field, A the finest pores. All
// four channels are linear data. Generate one tileable map for the gallery.
export function makeGrain() {
  const size = 512;
  let seed = 290;
  const cells = new Float32Array(size * size);
  for (let i = 0; i < cells.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    cells[i] = seed / 4294967296 - .5;
  }
  const index = (x: number, y: number) => (y & 511) * size + (x & 511);
  function field(x: number, y: number, step: number) {
    const i = x - x % step, j = y - y % step;
    const u = (x-i)/step, v = (y-j)/step;
    const a = u*u*(3-2*u), b = v*v*(3-2*v);
    return (1-b)*((1-a)*cells[index(i,j)]+a*cells[index(i+step,j)]) +
      b*((1-a)*cells[index(i,j+step)]+a*cells[index(i+step,j+step)]);
  }
  const height = new Float32Array(cells.length);
  const rgba = new Uint8ClampedArray(cells.length * 4);
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    const i = index(x,y);
    const medium = field(x,y,4)*.28+field(x,y,8)*.31+field(x,y,16)*.42;
    const strata = medium+field(x,y,32)*.37+field(x,y,64)*.43;
    height[i] = cells[i]*.43+field(x,y,2)*.45+medium*.8;
    rgba[i*4+2] = 127.5+strata*180;
    rgba[i*4+3] = 127.5+cells[i]*255;
  }
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    const offset = 4*index(x,y);
    rgba[offset] = 127.5+175*(height[index(x-1,y)]-height[index(x+1,y)]);
    rgba[offset+1] = 127.5+175*(height[index(x,y-1)]-height[index(x,y+1)]);
  }
  const map = new DataTexture(new Uint8Array(rgba.buffer), size, size, RGBAFormat);
  map.colorSpace = NoColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.generateMipmaps = true;
  map.minFilter = LinearMipmapLinearFilter;
  map.magFilter = LinearFilter;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}
