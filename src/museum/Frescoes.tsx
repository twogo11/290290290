import { useLoader } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { MeshStandardMaterial, PlaneGeometry, SRGBColorSpace, TextureLoader } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { hall } from "./gallery";

export default function Frescoes() {
  const atlas = useLoader(TextureLoader, "/fresco.webp");
  const panel = useMemo(() => {
    const map = atlas.clone();
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    map.needsUpdate = true;
    const panels = [1,0,3,2,1,0,3,1].map((tile,i) => {
      const z = 7 + (i-1)*hall.pitch*2;
      const end = Math.min(hall.length,z+4.15);
      const g = new PlaneGeometry(4.99,end-z+4.15);
      const uv = g.attributes.uv;
      for(let j=0;j<4;j++) uv.setXY(j,
        (tile%2)*.5+.005+.49*uv.getX(j),
        (tile<2?.5:0)+.005+.49*uv.getY(j));
      return g.rotateX(Math.PI/2).translate(0,hall.height-.006,-(end+z-4.15)/2);
    });
    const geometry = mergeGeometries(panels);
    panels.forEach(g=>g.dispose());
    const material = new MeshStandardMaterial({map,roughness:.94});
    material.onBeforeCompile = shader => {
      shader.vertexShader = "varying vec3 p;\n"+shader.vertexShader.replace("#include <begin_vertex>",
        "#include <begin_vertex>\n p=position;");
      shader.fragmentShader = "varying vec3 p;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
        float z=abs(mod(-p.z-2.1,9.8)-4.9);
        float lip=min(2.49-abs(p.x),4.15-z);
        float shadow=(.38+.62*smoothstep(.0,.34,lip))*(.61+.39*smoothstep(.0,.12,abs(abs(p.x)-1.62)));
        float falloff=exp(-pow(length(cameraPosition-p)*.061,2.));
        outgoingLight=mix(vec3(.003,.005,.011),(.25*outgoingLight+.63*diffuseColor.rgb)
          *shadow*vec3(1.,.92,.81)*(.91-.27*z/4.15),falloff);
        #include <opaque_fragment>`);
    };
    return {geometry,material,map};
  },[atlas]);
  useEffect(()=>()=>{panel.geometry.dispose();panel.material.dispose();panel.map.dispose();},[panel]);
  return <mesh geometry={panel.geometry} material={panel.material} dispose={null}/>;
}
