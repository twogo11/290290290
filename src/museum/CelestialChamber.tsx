import { useEffect, useMemo } from "react";
import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { Group, InstancedMesh, Mesh, TextureLoader } from "three";
import { type Journey, route } from "./journey";
import { makeGrain } from "./surfaceMap";
import { observatory } from "./observatory";
import { firmament } from "./firmament";

export default function CelestialChamber({journeyRef}:{journeyRef:Journey}) {
  const dust=useLoader(TextureLoader,"/dust.webp");
  const invalidate=useThree(s=>s.invalidate);
  const resources=useMemo(()=>{
    const root=new Group();
    root.position.z=-route.chamber.center;
    const grain=makeGrain(), clouds=dust.clone();
    clouds.needsUpdate=true;
    const space=firmament(clouds,grain);
    root.add(...observatory(grain),space.sky);
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    const clock={seconds:0};
    return {
      root,
      tick(dt:number,depth:number,sky:number){
        root.visible=depth>61;
        if (!root.visible) return;
        space.sky.visible=depth>68;
        if (!reduced.matches && space.sky.visible) {
          clock.seconds+=Math.min(.08,dt);
          invalidate();
        }
        space.update(clock.seconds,sky);
      },
      dispose(){
        const assets=new Set<{dispose:()=>void}>([clouds,grain]);
        root.traverse(mesh=>{
          if(mesh instanceof Mesh) {
            assets.add(mesh.geometry);
            assets.add(mesh.material);
            if(mesh instanceof InstancedMesh) assets.add(mesh);
          }
        });
        assets.forEach(resource=>resource.dispose());
      }
    };
  },[dust,invalidate]);
  useEffect(()=>{
    journeyRef.ready(true);
    invalidate();
    return ()=>{journeyRef.ready(false);resources.dispose();};
  },[journeyRef,resources,invalidate]);
  useFrame((_,dt)=>resources.tick(dt,journeyRef.depth,journeyRef.sky));
  return <primitive object={resources.root} dispose={null}/>;
}
