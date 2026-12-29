import { useRef, Suspense, lazy, useEffect, useMemo, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { AdaptiveDpr } from "@react-three/drei";
import { ACESFilmicToneMapping, Group, SRGBColorSpace, Uniform } from "three";
import { sunflowerWall, gardenShade } from "./sunflowers";
import { classicalArchitecture } from "./classical";
import { buildArchitecture, fixtureBank } from "./architecture";
import { hall, lighting } from "./gallery";
import { makeNumbers } from "./plaqueMap";
import { makeGrain } from "./surfaceMap";
import { galleryMaterial } from "./MuseumLighting";
import FixtureLights from "./FixtureLights";
import CameraRig, { type RigProps } from "./CameraRig";

import Frescoes from "./Frescoes";
import Threshold from "./Threshold";
import { type Journey } from "./journey";

const CelestialChamber=lazy(()=>import("./CelestialChamber"));

function MuseumArchitecture({ reveal }: { reveal: Uniform<number> }) {
  const gallery=useRef<Group>(null);
  const resources = useMemo(() => {
    const grain = makeGrain();
    const numbers = makeNumbers();
    const shade = gardenShade();
    const batches = buildArchitecture().map(({ finish, geometry }) => ({
      geometry, material: galleryMaterial(finish, grain, reveal, numbers, shade),
    }));
    const fixtures=fixtureBank(
      galleryMaterial("housing",grain,reveal,numbers,shade),
      galleryMaterial("lamp",grain,reveal,numbers,shade),
    );
    return { grain, numbers, shade, fixtures, flowers: sunflowerWall(), batches, classical: classicalArchitecture(grain) };
  }, [reveal]);

  useFrame(({ camera }) => {
    const depth=-camera.position.z;
    if(!gallery.current) return;
    gallery.current.visible=depth<69 || (depth<74 && Math.cos(camera.rotation.y)<.95);
    if(gallery.current.visible) resources.flowers.update(depth);
  });

  useEffect(() => () => {
    resources.fixtures.dispose();
    resources.shade.dispose();
    resources.flowers.dispose();
    resources.classical.dispose();
    resources.grain.dispose();
    resources.numbers.dispose();
    for (const { geometry, material } of resources.batches) {
      geometry.dispose();
      material.dispose();
    }
  }, [resources]);

  return (
    <group ref={gallery} dispose={null}>
      <Frescoes />
      <FixtureLights />
      {resources.fixtures.meshes.map(mesh => <primitive key={mesh.uuid} object={mesh} />)}
      {resources.flowers.meshes.map(mesh => <primitive key={mesh.uuid} object={mesh} />)}
      {resources.classical.meshes.map(mesh => <primitive key={mesh.uuid} object={mesh} />)}
      {resources.batches.map(({ geometry, material }) => (
        <mesh key={material.name} geometry={geometry} material={material} />
      ))}
    </group>
  );
}

export default function MuseumScene({ onFailure, ...rig }: RigProps & { onFailure: () => void }) {
  const [prepare,setPrepare]=useState(false);
  const [journey]=useState<Journey>(()=>({
    depth:0,sky:0,loaded:false,ready(value){ this.loaded=value; },preload:()=>setPrepare(true),
  }));
  const [reveal] = useState(() => new Uniform(0));

  return (
    <Canvas
      frameloop="demand"
      performance={{ min: 0.8, debounce: 1050 }}
      dpr={[1, 1.7]}
      camera={{ fov: hall.lens, near: 0.032, far: 95, position: [0, hall.eye, 0] }}
      gl={{ antialias: true, alpha: false, powerPreference: "high-performance",
        outputColorSpace: SRGBColorSpace, toneMapping: ACESFilmicToneMapping, toneMappingExposure: lighting.exposure }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", onFailure, { once: true });
      }}
    >
      <color attach="background" args={["#050812"]} />
      <hemisphereLight args={["#e0eaff", "#dac0a4", 0.91]} />
      <directionalLight position={[0, 5, 1]} intensity={0.17} color="#fce4c5" />
      <MuseumArchitecture reveal={reveal} />
      <Threshold journeyRef={journey} />
      {prepare && <Suspense fallback={null}><CelestialChamber journeyRef={journey}/></Suspense>}
      <CameraRig {...rig} reveal={reveal} journeyRef={journey} />
      <AdaptiveDpr />
    </Canvas>
  );
}
