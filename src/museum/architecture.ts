import {
  BoxGeometry, BufferGeometry, Float32BufferAttribute, CylinderGeometry, InstancedMesh, LatheGeometry, Matrix4, MeshStandardMaterial, Vector2,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { type Exhibition, frames, hall, lighting, hangs, plaque, fixture } from "./gallery";

export type Finish = "housing" | "plate" | "skirting" | "wall" | "parquet" | "ceiling" | "trim" | "bronze" | "linen" | "lamp" | "recess";
type Point = [number, number, number];

// All architectural geometry is in metres and baked into world coordinates.
// A bay attribute locates the appropriate light and occluder without a light loop.
export function buildArchitecture() {
  const parts = new Map<Finish, BufferGeometry[]>();
  const W = hall.halfWidth, H = hall.height, L = hall.length, S = hall.start;
  const span = L - S, mid = -(L + S) / 2;

  function add(finish: Finish, mesh: BufferGeometry, frame?: Exhibition) {
    const geometry = mesh.index ? mesh.toNonIndexed() : mesh;
    if (geometry !== mesh) mesh.dispose();
    geometry.deleteAttribute("uv");
    const count = geometry.getAttribute("position").count;
    const data = new Float32Array(count * 4);
    if (frame) {
      const bay = [frame.depth, frame.width / 2, frame.height / 2, frame.side];
      for (let i = 0; i < count; i++) data.set(bay, i * 4);
    }
    geometry.setAttribute("bay", new Float32BufferAttribute(data, 4));
    if (!parts.has(finish)) parts.set(finish, []);
    parts.get(finish)!.push(geometry);
  }
  function box(finish: Finish, size: Point, centre: Point, frame?: Exhibition) {
    add(finish, new BoxGeometry(...size).translate(...centre), frame);
  }

  box("parquet", [W * 2, 0.2, span + 4], [0, -0.1, mid - 2]);
  box("ceiling", [W * 2, .12, span], [0, H + .06, mid]);
  box("trim", [W * 2, H, .1], [0, H / 2, -S]);
  for (const side of [-1, 1]) {
    box("housing",[.078,.043,span],[side*lighting.trackX,H-.022,mid]);
    box("skirting", [.052,.193,span], [side*(W-.026),.098,mid]);
    box("skirting", [.068,.023,span], [side*(W-.034),.017,mid]);
    box("skirting", [.059,.014,span], [side*(W-.029),.202,mid]);
    box("trim", [.041,.011,span], [side*(W-.021),.213,mid]);
  }

  // Mitered rails. A section is a list of (inset, projection from the plaster).
  // Sloping facets catch a narrow highlight even at grazing viewing angles.
  function profile(frame: Exhibition, finish: Finish, section: [number, number][]) {
    const vertices: number[] = [];
    function corners([inset, projection]: [number, number]): Point[] {
      const plate = finish === "plate";
      const a = (plate ? plaque.width : frame.width) / 2 - inset;
      const b = (plate ? plaque.height : frame.height) / 2 - inset;
      const y = hall.centre - (plate ? frame.height / 2 + plaque.drop : 0);
      const x = frame.side * (W - projection);
      return [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) =>
        [x, y + v, -frame.depth + frame.side * u]);
    }
    for (let j = 1; j < section.length; j++) {
      const outer = corners(section[j - 1]), inner = corners(section[j]);
      for (let i = 0; i < 4; i++) {
        const k = (i + 1) % 4;
        vertices.push(...outer[i], ...outer[k], ...inner[i], ...inner[i], ...outer[k], ...inner[k]);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(vertices, 3));
    g.computeVertexNormals();
    add(finish, g, frame);
  }

  function exhibitionFrame(f: Exhibition) {
    const lip = hall.projection;
    const deep = (frames.indexOf(f) % 5 === 1 || frames.indexOf(f) % 5 === 2);
    box("trim", [0.049, f.height - 0.07, f.width - 0.07], [f.side * (W - 0.041), hall.centre, -f.depth], f);
    // Stepped antique-gold ogee and a blackened rebate around the backing.
    profile(f, "trim", [[0, .023], [0, .077], [.003,.081], [.003,.086]]);
    profile(f, "bronze", [
      [.003,.086], [0,.09], [0,.112], [.003,.116], [.006,.116],
      [.006,.124], [.009,.13], [.014,lip], [.021,lip], [.024,.132],
      [.026,.128], [.026,.122], [.029,.122], [.032,.125], [.035,.125],
      [.041,deep ? .126:.119], [.05,deep ? .127:.115], [.06,deep ? .125:.114], [.064,.117], [.067,.124],
      [.073,.124], [.076,.12], [.079,.108],
    ]);
    profile(f, "trim", [[.079,.108],[.079,.093],[.089,.091],[.089,.076]]);
    profile(f, "bronze", [[.085,.092],[.088,.096],[.092,.096],[.097,.09],[.097,.076]]);
    profile(f, "plate", [[0,.001],[0,.009],[.002,.011],[.004,.011]]);
    // Close the central strip of the rectangular plaque at its front plane.
    box("plate", [.004, plaque.height-.005, plaque.width-.005],
      [f.side*(W-.0089), hall.centre-f.height/2-plaque.drop, -f.depth], f);
    box("linen", [0.012, f.height - 0.18, f.width - 0.18], [f.side * (W - 0.071), hall.centre, -f.depth], f);
  }

  for (const f of frames) {
    const near = f.depth === hall.first ? S : f.depth - hall.pitch / 2;
    const far = f.depth === hall.first + (hangs.length - 1) * hall.pitch ? L : f.depth + hall.pitch / 2;
    box("wall", [0.12, H, far - near], [f.side * (W + 0.06), H / 2, -(near + far) / 2], f);
    exhibitionFrame(f);
  }
  // The threshold has deep reveals, a second jamb and a moving pair of doors.
  const opening = 1.52, top = 3.58;
  for (const side of [-1, 1]) {
    box("recess", [W - opening, H, 0.58], [side * (W + opening) / 2, H / 2, -L - 0.29]);
    box("recess", [0.14, top, 0.78], [side * (opening - 0.068), top / 2, -L - 0.97]);
    box("recess", [0.82, H, 2.78], [side * 2.08, H / 2, -L - 2.6]);
    box("bronze", [0.018, top, 0.034], [side * (opening - 0.009), top / 2, -L - 0.045]);
  }
  box("recess", [opening * 2, H - top, 0.58], [0, (H + top) / 2, -L - 0.29]);
  box("recess", [opening * 2, 0.17, 0.78], [0, top - 0.084, -L - 0.97]);
  box("recess", [4, 0.16, 3.3], [0, top + 0.08, -L - 2.3]);

  return Array.from(parts, ([finish, pieces]) => {
    const geometry = mergeGeometries(pieces);
    for (const piece of pieces) piece.dispose();
    return { finish, geometry };
  });
}

// One shared housing assembly and one recessed optic, with the right bank
// rotated about the vertical so both banks point toward the hanging line.
export function fixtureBank(metal: MeshStandardMaterial, glass: MeshStandardMaterial) {
  const { pivot, lensOffset } = fixture;
  const tilt = Math.atan2(hall.halfWidth - hall.projection - lighting.trackX, pivot - hall.centre);
  const body = new LatheGeometry([
    [.001,-.14],[.077,-.14],[.094,-.127],[.094,-.105],
    [.099,-.1],[.099,-.089],[.095,-.085],[.095,-.079],[.1,-.075],
    [.1,.111],[.096,.115],[.096,.12],[.101,.122],[.101,.166],
    [.098,.17],[.082,.17],[.076,.163],[.059,.151],[.052,.148],
  ].map(([r,y])=>new Vector2(r,y)),20).rotateZ(tilt-Math.PI);
  const metalParts = [body,
    new BoxGeometry(.126,.067,.256).translate(0,.19,0),
    new CylinderGeometry(.037,.037,.226,16).rotateX(Math.PI/2),
    ...[-1,1].map(s=>new BoxGeometry(.041,.254,.014).translate(0,.125,s*.103))];
  const housing = mergeGeometries(metalParts);
  for (const g of metalParts) g.dispose();
  const lens = new CylinderGeometry(.063,.063,.009,20).translate(0,lensOffset,0).rotateZ(tilt-Math.PI);
  const meshes = [new InstancedMesh(housing,metal,frames.length), new InstancedMesh(lens,glass,frames.length)];
  const matrix=new Matrix4();
  frames.forEach((f,i)=>{
    matrix.makeRotationY(f.side<0 ? Math.PI : 0).setPosition(f.side*lighting.trackX,pivot,-f.depth);
    for(const mesh of meshes) mesh.setMatrixAt(i,matrix);
  });
  return {meshes,dispose(){
    for(const mesh of meshes) { mesh.dispose(); mesh.geometry.dispose(); mesh.material.dispose(); }
  }};
}
