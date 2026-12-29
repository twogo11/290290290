"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Soundscape, tracks, type Stage } from "./journey";
import type { Mode } from "./NavigationController";

const MuseumScene = dynamic(() => import("./MuseumScene"), { ssr: false });

function Fallback() {
  return (
    <div className="fallback" role="alert">
      <p>The 3D gallery needs WebGL 2. Enable hardware acceleration in your browser or try another device, then reload this page.</p>
    </div>
  );
}

class RenderBoundary extends Component<{children: ReactNode}> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <Fallback /> : this.props.children; }
}

function FullscreenControl() {
  const [active, setActive] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    const sync = () => setActive(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  async function toggle() {
    try {
      setError(false);
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      setError(true);
    }
  }
  if (!document.fullscreenEnabled) return null;
  const label = active ? "Exit fullscreen" : "Enter fullscreen";
  return (
    <>
      <button type="button" className="fullscreen" aria-label={label} title={label} onClick={toggle}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" aria-hidden="true">
          <path d={active ? "M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6" : "M9 4H4v5m16 0V4h-5M4 15v5h5m6 0h5v-5"} />
        </svg>
      </button>
      {error && <p className="notice" role="status">Use your browser’s fullscreen command.</p>}
    </>
  );
}

export default function MuseumExperience() {
  const [stage,setStage] = useState<Stage>("gallery");
  const [sound] = useState(()=>new Soundscape());
  useEffect(()=>()=>sound.dispose(),[sound]);
  const [mode, setMode] = useState<Mode>("browsing");
  const [ready, setReady] = useState(false);
  const [access, setAccess] = useState<"checking" | "desktop" | "mobile" | "unsupported">("checking");
  const exit = useRef<(() => void) | null>(null);
  const onReady = useCallback(() => setReady(true), []);
  const onFailure = useCallback(() => setAccess("unsupported"), []);
  const checkSupport = useCallback((element: HTMLElement | null) => {
    if (!element) return;
    // Device capability, not viewport width. Resizing a laptop window must
    // never unmount the scene or discard the selected exhibition.
    const handheld = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
    const touchOnly = matchMedia("(pointer: coarse) and (hover: none)").matches &&
      !matchMedia("(any-pointer: fine)").matches;
    if (handheld || touchOnly) {
      setAccess("mobile");
      return;
    }
    const gl = document.createElement("canvas").getContext("webgl2");
    if (!gl) onFailure();
    else {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      setAccess("desktop");
    }
  }, [onFailure]);

  return (
    <main ref={checkSupport} aria-label="290 Archive" aria-describedby="instructions" data-mode={mode} data-stage={stage}>
      <div id="instructions" className="sr">
        Scroll or use the up and down arrows to move. Drag to look around. Escape resets your view or stops the celestial introduction.
        Use the left or right arrow to view a frame on that wall. Press Escape to return.
      </div>
      {access === "mobile" && (
        <div className="fallback" role="status">
          <p>Open 290 Archive on a laptop or desktop to explore the gallery.</p>
        </div>
      )}
      {access === "unsupported" && <Fallback />}
      {access === "desktop" && (
        <RenderBoundary>
          <MuseumScene sound={sound} onStage={setStage} onMode={setMode} exitRef={exit} onReady={onReady} onFailure={onFailure} />
          <div className={ready ? "loading ready" : "loading"} role="status">
            {!ready && <span className="sr">Loading gallery</span>}
          </div>
          {ready && <FullscreenControl />}
          {ready && Object.keys(tracks).length>0 && (
            <input className="volume" type="range" aria-label="Volume" min="0" max="1" step=".01" defaultValue="0"
              onChange={e=>sound.setVolume(e.currentTarget.valueAsNumber)} />
          )}
          {ready && stage==="gallery" && <p className="guide" aria-hidden="true">Scroll to move <span>·</span> Drag to look <span>·</span> Click a frame to inspect</p>}
          {stage==="reveal" && <button className="skip" onClick={()=>exit.current?.()}>Skip introduction</button>}
          {stage==="observe" && <p className="guide">Drag to look around <span>·</span> Scroll to continue</p>}
          {stage==="field" && <p className="notice" role="status">Sunflower field · In development<br/>Scroll back to return</p>}
          {mode === "viewing" && (
            <button type="button" className="back" aria-label="Return to corridor" onClick={() => exit.current?.()}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M20 12H4m7-7-7 7 7 7" />
              </svg>
            </button>
          )}
        </RenderBoundary>
      )}
    </main>
  );
}
