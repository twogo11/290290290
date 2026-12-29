import { Box3, PerspectiveCamera, Raycaster, Sphere, Vector2, Vector3 } from "three";
import { blooms } from "./bloomLayout";
import { type Inspection, divisions, frames, garden, hall } from "./gallery";

export type Mode = "browsing" | "entering" | "viewing" | "returning";
export type Controls = {
  mode: Mode;
  look: (dx:number,dy:number) => void;
  move: (metres: number) => void;
  select: (frame: Inspection) => void;
  back: () => void;
};

const pickBoxes = frames.map((frame) => ({
  frame,
  bounds: new Box3().setFromCenterAndSize(
    new Vector3(...frame.position).addScaledVector(new Vector3(...frame.normal), -0.054),
    new Vector3(0.108, frame.height, frame.width),
  ),
}));

const flowerTargets = blooms.map(b=>{
  const position: [number,number,number] = [-hall.halfWidth+b.offset,b.height,-b.depth];
  const target: Inspection = { side:-1, normal:[1,0,0], position,
    depth:b.depth, width:4.9, height:2.75 };
  return { bounds:new Sphere(new Vector3(...position),b.radius*.9), target };
});
const columns=divisions.flatMap(depth=>[-1,1].map(side=>new Box3().setFromCenterAndSize(
  new Vector3(2.824*side, hall.height/2,-depth), new Vector3(.49,hall.height,.49))));

// Test simple envelopes only on pointer input. The flowers share the camera
// rig with the exhibitions, but have no exhibition number or plaque.
export function listen(canvas: HTMLCanvasElement, camera: PerspectiveCamera, controls: Controls) {
  const ray = new Raycaster();
  const point = new Vector2(), hit = new Vector3();
  function pick(x: number, y: number) {
    if (-camera.position.z>hall.length) return;
    const rect = canvas.getBoundingClientRect();
    point.set((x-rect.left)/rect.width*2-1, 1-(y-rect.top)/rect.height*2);
    ray.setFromCamera(point, camera);
    let nearest = Infinity;
    let selected: Inspection | undefined;
    for (const { frame, bounds } of pickBoxes) {
      if (ray.ray.intersectBox(bounds, hit)) {
        const distance = hit.distanceTo(camera.position);
        if (distance < nearest) {
          selected = frame;
          nearest = distance;
        }
      }
    }
    if (ray.ray.direction.x<0 && -camera.position.z>garden.start-12 && -camera.position.z<garden.end) {
      for(const {bounds,target} of flowerTargets) {
        if(ray.ray.intersectSphere(bounds,hit)){
          const distance=hit.distanceTo(camera.position);
          if(distance<nearest) {selected=target;nearest=distance;}
        }
      }
    }
    if (selected) for(const column of columns) {
      if(ray.ray.intersectBox(column,hit) && hit.distanceTo(camera.position)<nearest) return;
    }
    return selected;
  }

  let press: { id: number; x: number; y: number; lastX: number; last: number; drag: boolean } | undefined;
  function down(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || controls.mode !== "browsing") return;
    canvas.setPointerCapture(e.pointerId);
    press = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, last: e.clientY, drag: false };
  }
  function move(e: PointerEvent) {
    if (controls.mode !== "browsing" || !e.isPrimary) return;
    if (press && press.id === e.pointerId) {
      if (Math.hypot(e.clientX-press.x, e.clientY-press.y) > 7) press.drag = true;
      if (press.drag && e.pointerType === "mouse") {
        controls.look((press.lastX-e.clientX)/canvas.clientHeight,(press.last-e.clientY)/canvas.clientHeight);
        canvas.style.cursor = "grabbing";
      } else if (press.drag) {
        controls.move((press.last-e.clientY)*8.2 / canvas.clientHeight);
      }
      press.lastX = e.clientX;
      press.last = e.clientY;
    } else if (e.pointerType === "mouse") {
      canvas.style.cursor = pick(e.clientX, e.clientY) ? "pointer" : "";
    }
  }
  function cancel() { if (press) canvas.style.cursor = ""; press = undefined; }
  function up(e: PointerEvent) {
    if (!press || press.id !== e.pointerId) return;
    const tap = !press.drag && Math.hypot(e.clientX-press.x, e.clientY-press.y) <= 7;
    cancel();
    if (tap && controls.mode === "browsing") {
      const frame = pick(e.clientX, e.clientY);
      if (frame) controls.select(frame);
    }
  }
  function wheel(e: WheelEvent) {
    if (e.ctrlKey) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
    controls.move(e.deltaY * unit / hall.pixelsPerMetre);
  }
  function key(e: KeyboardEvent) {
    if (e.target instanceof HTMLInputElement) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === " " && e.target instanceof HTMLButtonElement) return;
    if (e.key === "Escape") { controls.back(); return; }
    if (controls.mode !== "browsing") return;
    const steps: Record<string, number> = {
      ArrowUp: -0.85, ArrowDown: 0.85, PageUp: -hall.pitch, PageDown: hall.pitch,
      Home: -Infinity, End: Infinity, " ": e.shiftKey ? -hall.pitch : hall.pitch,
    };
    if (Object.hasOwn(steps, e.key)) {
      e.preventDefault();
      controls.move(steps[e.key]);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      if (e.repeat || -camera.position.z>hall.length) return;
      const side = e.key === "ArrowLeft" ? -1 : 1;
      const row = frames.filter(f => f.side === side);
      const minDepth = -camera.position.z + 2.55 / (Math.tan(camera.fov*Math.PI/360)*camera.aspect);
      controls.select(row.find(f => f.depth + f.width/2 > minDepth) ?? row[row.length-1]);
    }
  }
  const controller = new AbortController();
  const { signal } = controller;
  canvas.addEventListener("wheel", wheel, { passive: false, signal });
  canvas.addEventListener("pointerdown", down, { signal });
  canvas.addEventListener("pointermove", move, { signal });
  canvas.addEventListener("pointerup", up, { signal });
  canvas.addEventListener("pointercancel", cancel, { signal });
  canvas.addEventListener("lostpointercapture", cancel, { signal });
  window.addEventListener("keydown", key, { signal });
  return () => controller.abort();
}
