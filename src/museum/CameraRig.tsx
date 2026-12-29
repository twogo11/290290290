import { useEffect, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, PerspectiveCamera, type Uniform } from "three";
import { gsap } from "gsap";
import { type Inspection, focusPose, hall, lens, lighting } from "./gallery";
import { type Controls, listen, type Mode } from "./NavigationController";

import { route, type Journey, type Soundscape, type Stage } from "./journey";

export type RigProps = {
  onStage: (stage:Stage) => void;
  sound: Soundscape;
  onMode: (value: Mode) => void;
  onReady: () => void;
  exitRef: RefObject<(() => void) | null>;
};

export default function CameraRig({ onMode, onReady, onStage, sound, exitRef, reveal, journeyRef }: RigProps & { journeyRef: Journey; reveal: Uniform<number> }) {
  const camera = useThree(s => s.camera) as PerspectiveCamera;
  const canvas = useThree(s => s.gl.domElement);
  const invalidate = useThree(s => s.invalidate);
  const regress = useThree(s => s.performance.regress);
  const update = useRef<(dt: number) => void>(() => {});

  useEffect(() => {
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const blend = { progress: 0 };
    let tween: gsap.core.Tween | undefined;
    let selected: Inspection | undefined;
    let depth = lens(camera.aspect).start;
    let target = depth;
    let inputStart = 0;
    let yaw = 0, pitch = 0, aimX = 0, aimY = 0;
    let watched = false, intro = -1, stage:Stage = "gallery";
    const { center } = route.chamber;
    function interrupt() {
      if (intro>=0 || depth>=center-.1) watched = true;
      intro = -1;
      aimX = yaw;
      aimY = pitch;
    }
    function straighten() {
      interrupt();
      yaw = MathUtils.euclideanModulo(yaw+Math.PI,2*Math.PI)-Math.PI;
      aimX = aimY = 0;
    }
    let previousAspect = camera.aspect;
    let view = lens(previousAspect);
    let inspection: ReturnType<typeof focusPose> | undefined;
    let reducedQuality = false;
    let ready = false, raf = 0, slowFrames = 0;

    function change(mode: Mode) {
      controls.mode = mode;
      canvas.style.cursor = "";
      onMode(mode);
    }
    function animate(enter: boolean) {
      change(enter ? "entering" : "returning");
      tween = gsap.to(blend, {
        progress: enter ? 1 : 0, duration: reduced.matches ? 0.18 : hall.seconds,
        ease: "power2.inOut", onUpdate: () => invalidate(),
        onComplete() {
          if (!enter) selected = undefined;
          change(enter ? "viewing" : "browsing");
          invalidate();
        },
      });
    }
    const controls: Controls = {
      mode: "browsing",
      look(dx,dy) {
        if (intro>=0) interrupt();
        const span = depth>=69 ? Infinity : 1.48;
        aimX = MathUtils.clamp(aimX+dx*2.45,-span,span);
        aimY = MathUtils.clamp(aimY+dy*3.42,-1.23,Math.PI/2);
        invalidate();
      },
      move(metres) {
        if (controls.mode !== "browsing") return;
        if (!metres) return;
        straighten();
        const start = view.start, finish = watched ? route.field.start : center;
        if (target === depth) inputStart = performance.now();
        target = MathUtils.clamp(target + metres, start, finish);
        if (target>route.chamber.preload) journeyRef.preload();
        canvas.style.cursor = "";
        invalidate();
      },
      select(frame) {
        if (controls.mode !== "browsing") return;
        target = depth; // Freeze the rendered position, including mid-scroll picks.
        aimX = yaw;
        aimY = pitch;
        selected = frame;
        inspection = focusPose(frame, camera.aspect);
        animate(true);
      },
      back() {
        if (controls.mode === "viewing") animate(false);
        else if (controls.mode === "browsing") {
          if (intro>=0) interrupt();
          else straighten();
          invalidate();
        }
      },
    };
    exitRef.current = controls.back;
    const unlisten = listen(canvas, camera, controls);

    update.current = (dt) => {
      if (previousAspect !== camera.aspect) {
        const old = view;
        view = lens(camera.aspect);
        if (selected) inspection = focusPose(selected, camera.aspect);
        const remap = (value: number) => value>=hall.length ? value : MathUtils.mapLinear(value, old.start, hall.length, view.start, hall.length);
        depth = remap(depth);
        target = remap(target);
        previousAspect = camera.aspect;
      }
      if (controls.mode === "browsing" && target !== depth) {
        // A demand-driven canvas can sleep for minutes between wheel events.
        const step = Math.min(dt, (performance.now()-inputStart)/1000, .1);
        const limit = journeyRef.loaded ? target : Math.min(61,target);
        const next = MathUtils.damp(depth, limit, reduced.matches ? 32 : hall.damping, step);
        // Keep long keyboard jumps continuous through the narrow vestibule.
        const speed = (reduced.matches ? 30 : 7.4)*step;
        depth = next>depth ? Math.min(next,Math.max(59,depth)+speed)
          : depth>59 ? Math.max(next,depth-speed) : next;
        if (Math.abs(target - depth) < 0.0001) depth = target;
        else invalidate();
      }
      if (depth<65) watched=false;
      if (depth===center && target===center && !watched && intro<0) {
        if (reduced.matches || Math.abs(aimX)+Math.abs(aimY)>.04) watched = true;
        else intro = 0;
      }
      if (intro>=0) {
        intro += Math.min(.06,dt);
        aimY = Math.PI*.5*MathUtils.smootherstep(intro,.85,5.35);
        if (intro>=5.55) {watched=true;intro=-1;}
        invalidate();
      }
      function ease(from:number,to:number) {
        if (Math.abs(to-from)<.00005) return to;
        invalidate();
        return MathUtils.damp(from,to,reduced.matches?36:12,Math.min(dt,.05));
      }
      yaw = ease(yaw,aimX);
      pitch = ease(pitch,aimY);
      journeyRef.depth = depth;
      const sky = depth<68 ? 0 : watched || reduced.matches ? 1 :
        .24+.76*Math.max(MathUtils.smoothstep(pitch,.08,1.26),MathUtils.smoothstep(intro,.5,4));
      journeyRef.sky = ease(journeyRef.sky,sky);
      sound.setDepth(depth);
      const nextStage:Stage = depth<60.9 ? "gallery" : depth<69 ? "threshold"
        : depth>86.6 ? "field" : intro>=0 ? "reveal" : watched ? "observe" : "chamber";
      if (stage!==nextStage) {stage=nextStage;onStage(stage);}
      // Dropped frames during sustained movement lower resolution temporarily.
      slowFrames = dt > 1/44 && dt < .25 ? slowFrames + 1 : 0;
      if (slowFrames >= 7) reducedQuality = true;
      if (reducedQuality) {
        if (target === depth && (controls.mode === "browsing" || controls.mode === "viewing")) {
          reducedQuality = false;
          slowFrames = 0;
        } else regress();
      }
      const p = (depth-view.start)/(view.finish-view.start);
      reveal.value = lighting.reveal(p);
      let fov = view.fov;
      camera.position.set(0, hall.eye, -depth);
      camera.rotation.set(pitch, yaw, 0, "YXZ");
      if (selected && inspection) {
        const pose = inspection;
        const u = blend.progress;
        // Both endpoints are in the walkable volume. Convex interpolation
        // keeps the lens inside that volume even for very wide frames.
        camera.position.set(pose.x*u, MathUtils.lerp(hall.eye,pose.y,u), MathUtils.lerp(-depth,pose.z,u));
        camera.rotation.x = pitch*(1-u);
        camera.rotation.y = MathUtils.lerp(yaw,pose.yaw,u);
        fov = MathUtils.lerp(fov, pose.fov, u);
      }
      if (camera.fov !== fov) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      if (!ready) {
        ready = true;
        raf = requestAnimationFrame(onReady);
      }
    };
    invalidate();
    return () => {
      cancelAnimationFrame(raf);
      tween?.kill();
      unlisten();
      exitRef.current = null;
      update.current = () => {};
    };
  }, [camera, canvas, exitRef, invalidate, onMode, onReady, onStage, regress, reveal, sound, journeyRef]);

  useFrame((_, dt) => update.current(dt), -2);
  return null;
}
