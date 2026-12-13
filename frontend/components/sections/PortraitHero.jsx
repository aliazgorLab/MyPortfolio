"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUpRight } from "lucide-react";

export default function PortraitHero({ info, portrait, alternatePortrait, projects }) {
  const [frame, setFrame] = useState(0);
  const stage = useRef(null);
  const names = info.name.trim().split(/\s+/);
  const surname = names.pop();
  const frames = [
    { title: "Studio portrait", image: portrait },
    { title: "Low light", image: alternatePortrait },
    ...projects,
  ];
  const selected = frames[frame];
  const project = selected.slug ? selected : null;

  function moveLight(event) {
    if (event.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = stage.current.getBoundingClientRect();
    const dx = (event.clientX - rect.left) / rect.width - .5;
    const dy = (event.clientY - rect.top) / rect.height - .5;
    stage.current.style.setProperty("--pan-x", dx * 20 + "px");
    stage.current.style.setProperty("--pan-y", dy * 12 + "px");
  }
  function resetLight() {
    stage.current.style.removeProperty("--pan-x");
    stage.current.style.removeProperty("--pan-y");
  }
  return <section id="hero" className="portrait-hero" aria-label={info.name}>
    <div className={`portrait-stage${frame === 1 ? " low-light" : ""}`} ref={stage} onPointerMove={moveLight} onPointerLeave={resetLight}>
      <div className="stage-disc" aria-hidden="true" />
      <div className="stage-grid" aria-hidden="true" />
      <div key={frame} className={project ? "frame-art project-frame" : "frame-art portrait-frame"}>
        <img src={selected.image} fetchPriority={frame === 0 ? "high" : "auto"} alt={project?.title || info.name} />
      </div>
      <div className="stage-copy" key={project?.slug || "intro"}>
        <p className="scene-location"><span />{project?.category || info.location}</p>
        {project ? <h2>{project.title}</h2> : <h1><span>{names.join(" ")}</span><strong>{surname}<em>.</em></strong></h1>}
        <p className="stage-description">{project?.tagline || info.title}</p>
        {project ? <Link className="stage-cta" href={`/work/${project.slug}`}>View project <ArrowUpRight size={18} /></Link>
          : <a className="stage-cta" href="#projects">Explore my work <ArrowDown size={18} /></a>}
      </div>
    </div>
    <div className="scene-selector" aria-label="Choose opening scene">
      <span className="scene-count" aria-hidden="true"><b>{String(frame + 1).padStart(2,"0")}</b> / {String(frames.length).padStart(2,"0")}</span>
      {frames.map((item, index) => <button key={item.slug || item.title} type="button" aria-pressed={frame === index} onClick={() => setFrame(index)}>
        <img src={item.image} alt="" /><span>{item.title}</span>
      </button>)}
    </div>
  </section>;
}
