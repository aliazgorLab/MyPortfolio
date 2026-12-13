"use client";

import { Component, useEffect, useMemo, useRef, useState } from "react";
import type { PointerEvent, ReactNode, RefObject } from "react";
import { preload } from "react-dom";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import {
  contentsRow, drawContents, drawCover, drawCoverBack, drawStamp,
  recipientLine, writeContents, writeNote, writeRecipient,
} from "./coverTexture";
import type { Contents, CoverProfile } from "./coverTexture";
import styles from "./hero.module.css";

const ratio = Math.SQRT2;
const fov = 36;
const rest = 4;
type Aim = { x: number; y: number };
type Motion = { open: number; impact: number; push: number; settled: boolean };
type ReaderProps = {
  reader: string; addressee: string; editing: boolean; stamped: boolean;
  motion: RefObject<Motion>;
  focusReader: () => void;
  contents: Contents;
  profile: CoverProfile;
};
type Prints = { cover: HTMLCanvasElement; inside: HTMLCanvasElement; back: HTMLCanvasElement; seal: HTMLCanvasElement };

function useCanvasTexture(canvas: HTMLCanvasElement, crisp = true) {
  const gl = useThree(state => state.gl);
  const map = useMemo(() => {
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    if (crisp) texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return texture;
  }, [canvas, gl, crisp]);
  useEffect(() => () => map.dispose(), [map]);
  return map;
}

function Sheet({ prints, onReady, aim, reduced, caretX, reader, addressee, hovered, editing, stamped, motion,
  focusReader, onHover, onPick, contents }: ReaderProps & {
  prints: Prints; onReady: () => void; aim: RefObject<Aim>; reduced: boolean; caretX: number;
  hovered: number; onHover: (row: number) => void; onPick: (row: number) => void;
}) {
  const hinge = useRef<THREE.Group>(null);
  const caret = useRef<THREE.Mesh>(null);
  const stamp = useRef<THREE.Mesh>(null);
  const group = useRef<THREE.Group>(null);
  const shadow = useRef<THREE.Mesh>(null);
  const startedAt = useRef<number | null>(null);
  const { size, invalidate } = useThree();
  // World-space viewport at the resting camera distance. The camera moves during the
  // opening, so R3F's own viewport would feed that zoom back into the sheet size.
  const view = useMemo(() => {
    const height = 2 * rest * Math.tan(THREE.MathUtils.degToRad(fov / 2));
    return { height, width: height * size.width / size.height };
  }, [size]);
  const wide = matchMedia("(min-width:768px)").matches;
  const stageFraction = wide ? 1 / 1.65 : 1;
  const scale = Math.min(view.width * stageFraction * .79, view.height * .84 / ratio);
  const texture = useCanvasTexture(prints.cover);
  const insideMap = useCanvasTexture(prints.inside);
  const backMap = useCanvasTexture(prints.back, false);
  const stampMap = useCanvasTexture(prints.seal, false);
  useEffect(() => { texture.needsUpdate = true; invalidate(); }, [reader, texture, invalidate]);
  useEffect(() => { insideMap.needsUpdate = true; invalidate(); }, [hovered, insideMap, invalidate]);
  useEffect(() => { backMap.needsUpdate = true; invalidate(); }, [addressee, backMap, invalidate]);
  const geometry = useMemo(() => {
    const box = new THREE.BoxGeometry(1, ratio, .003, 32, 40, 1);
    const pos = box.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const corner = Math.max(0, pos.getX(i) + pos.getY(i) - .98);
      pos.setZ(i, pos.getZ(i) + corner * corner * .8);
    }
    box.computeVertexNormals();
    return box;
  }, []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ camera }, delta) => {
    const sheet = group.current!;
    const now = performance.now();
    if (startedAt.current === null) { startedAt.current = now; onReady(); }
    const t = (now - startedAt.current) / 1000;
    // Once the pin has ended the open file is parked: it scrolls away like a
    // normal element instead of continuing to tilt, float or shake.
    const still = reduced || motion.current.settled;
    if (!still) {
      sheet.position.y = Math.sin(t * .8) * scale * .009;
      const blend = 1 - Math.exp(-8 * delta);
      sheet.rotation.x = THREE.MathUtils.lerp(sheet.rotation.x, -.07 - aim.current.y * .125, blend);
      sheet.rotation.y = THREE.MathUtils.lerp(sheet.rotation.y, .045 + aim.current.x * .155, blend);
      sheet.rotation.z = -.065 + Math.sin(t * .55) * .007;
      const impact = motion.current.impact;
      if (stamped) sheet.rotation.z += Math.sin(impact * 22) * (1 - impact) * .045;
    } else if (reduced) {
      sheet.position.y = 0;
      sheet.rotation.set(-.07, .045, -.065);
    }
    const progress = reduced ? 0 : motion.current.open;
    const push = reduced ? 0 : motion.current.push;
    const angle = progress * THREE.MathUtils.degToRad(160);
    const extension = Math.max(0, -Math.cos(angle));
    const fit = Math.min(scale, view.width * .85 / (1 + extension),
      view.height * .84 / (ratio + view.height * .84 * Math.sin(angle) / 4));
    sheet.scale.setScalar(fit);
    sheet.position.x = view.width * (1-stageFraction) * .5 * (1-progress) + extension * fit / 2;
    hinge.current!.rotation.y = -angle;
    // Close in until the Contents page is ~60% of the window height (never taller
    // than the canvas). The open spread is already centred at x=0, which keeps the
    // handwritten note in frame on wide screens; narrow ones centre on Contents.
    const pixelsPerUnit = size.height / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
    const target = Math.min(.6 * window.innerHeight, .9 * size.height);
    const close = THREE.MathUtils.clamp(fit * ratio * pixelsPerUnit / target, 1.2, rest);
    camera.position.set(wide ? 0 : sheet.position.x * push, 0, THREE.MathUtils.lerp(rest, close, push));
    stamp.current!.scale.setScalar(reduced ? 1 : 1 + .55 * (1 - motion.current.impact));
    caret.current!.visible = editing && (reduced || Math.floor(t * 2) % 2 === 0);
    const shadowWidth = Math.cos(angle);
    shadow.current!.scale.x = Math.max(.04, Math.abs(shadowWidth));
    shadow.current!.position.x = .026 + (shadowWidth - 1) / 2;
  });
  const row = (event: ThreeEvent<globalThis.PointerEvent | MouseEvent>) => {
    if (motion.current.open < .95 || !event.uv || event.face?.materialIndex !== 4) return -1;
    return contentsRow(contents, event.uv.x * 800, (1 - event.uv.y) * 800 * ratio);
  };
  const pixel = view.width / size.width / scale;
  return <>
    <ambientLight intensity={1.45} />
    <directionalLight position={[-3, 5, 7]} intensity={1.8} />
    <group ref={group} scale={scale}>
    <mesh position={[.025,-.031,-.038]}>
      <planeGeometry args={[1.25,ratio + .25]} />
      <PaperShadow />
    </mesh>
    <mesh ref={shadow} position={[.026,-.022,-.022]}>
      <planeGeometry args={[1.25,ratio + .25]} />
      <PaperShadow />
    </mesh>
    <mesh position={[2.5*pixel,-2.5*pixel,-.006]}
      onPointerMove={event => onHover(row(event))} onPointerOut={() => onHover(-1)}
      onClick={event => { const hit = row(event); if (hit >= 0 && event.delta <= 5) onPick(hit); }}>
      <boxGeometry args={[1,ratio,.003]} />
      {[0,1,2,3,4,5].map(face => <meshStandardMaterial key={face} attach={`material-${face}`}
        color={face === 4 ? "#ffffff" : "#ddd9ce"} map={face === 4 ? insideMap : null} roughness={.96} />)}
    </mesh>
      <group ref={hinge} position-x={-.5}><group position-x={.5}>
      <mesh geometry={geometry} onClick={event => {
        if (!event.uv || event.face?.materialIndex !== 4 || event.delta > 5) return;
        const x = event.uv.x * 800, y = (1 - event.uv.y) * 800 * ratio;
        if (x >= recipientLine.left && x <= 738 && y >= 689 && y <= 790) focusReader();
      }}>
        {[0,1,2,3,4,5].map(face => <meshStandardMaterial key={face} attach={`material-${face}`}
          color={face >= 4 ? "#ffffff" : "#ddd9ce"} map={face === 4 ? texture : face === 5 ? backMap : null} roughness={.96} />)}
      </mesh>
      <mesh ref={caret} position={[caretX/800 - .5, ratio/2 - 747/800, .003]}>
        <planeGeometry args={[.002, .045]} /><meshBasicMaterial color="#111111" />
      </mesh>
      <mesh ref={stamp} visible={stamped} rotation-z={.12} position={[.225, ratio/2 - 976/800, .004]}>
        <planeGeometry args={[.32, .0875]} /><meshBasicMaterial map={stampMap} transparent depthWrite={false} />
      </mesh>
      </group></group>
    </group>
  </>;
}

function PaperShadow() {
  return <shaderMaterial transparent depthWrite={false} vertexShader={`
    varying vec2 vUv;
    void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
  `} fragmentShader={`
    varying vec2 vUv;
    void main(){
      vec2 d=abs((vUv-.5)*vec2(1.25,1.664))-vec2(.5,.707);
      float edge=length(max(d,0.))+min(max(d.x,d.y),0.);
      gl_FragColor=vec4(0.,0.,0.,.58*(1.-smoothstep(-.045,.095,edge)));
    }
  `} />;
}

// Flat stand-in drawn in the 800-unit cover layout: shown instantly, and kept
// as the fallback if WebGL never comes up.
function Placeholder({ hidden, onLanded }: { hidden: boolean; onLanded: () => void }) {
  const bars = [[61, 152, 420, 58], [62, 245, 676, 2], [62, 1012, 200, 44], [618, 1052, 120, 12]];
  [0, 1, 2, 3, 4].forEach(i => {
    const y = 325 + i * 130;
    bars.push([62, y - 16, 150, 14], [62, y + 22, i === 3 ? 0 : 320, 24], [62, y + 64, 676, 2]);
  });
  return <div className={styles.placeholder} style={{ opacity: hidden ? 0 : 1 }} aria-hidden="true" onAnimationEnd={onLanded}>
    <svg viewBox="0 0 800 1132" preserveAspectRatio="none">
      <rect x="637" y="77" width="101" height="133" fill="rgba(17,17,17,.06)" stroke="rgba(17,17,17,.14)" strokeWidth="1.4" />
      {bars.map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx={h > 4 ? 3 : 0} fill="rgba(17,17,17,.08)" />)}
    </svg>
  </div>;
}

class FlatFallback extends Component<{children: ReactNode; onFailure: () => void}, {failed: boolean}> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailure(); }
  render() { return this.state.failed ? null : this.props.children; }
}

export default function CoverPaper(props: ReaderProps) {
  preload("/images/ali-photo.jpg", { as: "image" });
  const stage = useRef<HTMLDivElement>(null);
  const aim = useRef<Aim>({ x: 0, y: 0 });
  const drag = useRef<Aim | null>(null);
  const bases = useRef<{ cover: HTMLCanvasElement; inside: HTMLCanvasElement; back: HTMLCanvasElement } | null>(null);
  const [prints, setPrints] = useState<Prints>();
  const [caretX, setCaretX] = useState(65);
  const [hovered, setHovered] = useState(-1);
  const [ready, setReady] = useState(false);
  const [landed, setLanded] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(true);
  const [date, setDate] = useState("");
  useEffect(() => {
    let active = true;
    const today = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Asia/Dhaka" }).format(new Date());
    setDate(today);
    drawCover(today, props.profile).then(cover => {
      if (!active) return;
      bases.current = { cover, inside: drawContents(), back: drawCoverBack() };
      const copy = (canvas: HTMLCanvasElement) => {
        const print = canvas.cloneNode(false) as HTMLCanvasElement;
        print.getContext("2d")!.drawImage(canvas, 0, 0);
        return print;
      };
      setPrints({ cover: copy(cover), inside: copy(bases.current.inside), back: copy(bases.current.back), seal: drawStamp() });
    });
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(motion.matches);
    sync();
    motion.addEventListener("change", sync);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(stage.current!);
    return () => { active = false; observer.disconnect(); motion.removeEventListener("change", sync); };
  }, []);
  useEffect(() => {
    if (prints && bases.current) setCaretX(writeRecipient(prints.cover, bases.current.cover, props.reader));
  }, [prints, props.reader]);
  useEffect(() => {
    if (prints && bases.current) writeContents(prints.inside, bases.current.inside, hovered, props.contents);
  }, [prints, hovered, props.contents]);
  useEffect(() => {
    if (prints && bases.current) writeNote(prints.back, bases.current.back, props.addressee);
  }, [prints, props.addressee]);
  // Crossfade only once the paper has finished sliding into place.
  const shown = ready && (landed || reduced);
  function pick(row: number) {
    document.getElementById(props.contents[row][2])?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    if (reduced) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const touch = event.pointerType !== "mouse";
    if (touch && !drag.current) return;
    const origin = touch ? drag.current! : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    const limit = touch ? .55 : 1;
    aim.current = {
      x: THREE.MathUtils.clamp(2 * (event.clientX - origin.x) / rect.width, -limit, limit),
      y: THREE.MathUtils.clamp(2 * (event.clientY - origin.y) / rect.height, -limit, limit),
    };
  }
  function reset() { drag.current = null; aim.current = { x: 0, y: 0 }; }
  return <div className={styles.stage} ref={stage} role="img" style={{ cursor: hovered >= 0 ? "pointer" : undefined }}
    aria-label={`Portfolio cover. Submitted by ${props.profile.name}. Course: ${props.profile.course}. Department: ${props.profile.department}. Submitted to: ${props.reader || "blank"}. Date: ${date}. ${props.stamped ? "Received. " : ""}Signature: ${props.profile.signature}. Inside the cover: Dear ${props.addressee}, thanks for opening my file. Ali. Contents: ${props.contents.map(row => row.slice(0, 2).join(", ")).join("; ")}.`}
    onPointerDown={e => { if (e.pointerType !== "mouse") drag.current = { x: e.clientX, y: e.clientY }; }}
    onPointerMove={move} onPointerCancel={reset} onPointerUp={reset} onPointerLeave={reset}>
    <Placeholder hidden={shown} onLanded={() => setLanded(true)} />
    {prints && <FlatFallback onFailure={() => setReady(false)}><Canvas className={styles.fileCanvas} style={{opacity: shown ? 1 : 0}} dpr={[1,2]} camera={{ position: [0,0,rest], fov }}
      gl={{ alpha: true, antialias: true, toneMapping: THREE.NoToneMapping }}
      frameloop={visible && !reduced ? "always" : "demand"}
      fallback={null}>
      <Sheet {...props} prints={prints} onReady={() => setReady(true)} aim={aim} reduced={reduced} caretX={caretX}
        hovered={hovered} onHover={row => setHovered(current => current === row ? current : row)} onPick={pick} />
    </Canvas></FlatFallback>}
  </div>;
}
