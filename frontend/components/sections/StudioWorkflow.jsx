"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

export default function StudioWorkflow({ studio, project }) {
  const { stages } = studio;
  const [stage, setStage] = useState(0);
  const rail = useRef(null);
  useEffect(() => {
    const section = rail.current;
    function updateStage() {
      if (getComputedStyle(section.firstElementChild).position !== "sticky") return;
      const bounds = section.getBoundingClientRect();
      const distance = section.offsetHeight - window.innerHeight;
      if (distance > 0 && bounds.top <= 0 && bounds.bottom >= window.innerHeight) {
        setStage(Math.min(stages.length - 1, Math.floor((-bounds.top / distance) * stages.length)));
      }
    }
    updateStage();
    window.addEventListener("scroll", updateStage, { passive: true });
    return () => window.removeEventListener("scroll", updateStage);
  }, [stages.length]);
  function selectStage(index) {
    const section = rail.current;
    const distance = section.offsetHeight - window.innerHeight;
    if (distance > 0 && getComputedStyle(section.firstElementChild).position === "sticky") {
      const top = window.scrollY + section.getBoundingClientRect().top;
      window.scrollTo({ top: top + distance * ((index + 0.5) / stages.length), behavior: "instant" });
    }
    setStage(index);
  }
  return <section id="process" ref={rail} className="studio-process">
    <div className="process-desk studio-pad">
      <div className="process-copy"><p className="studio-label">{project?.title || "Studio"} · Process study</p>
        <h2>{studio.workflowTitle}</h2>
        <div className="process-switch" aria-label="Design stages">{stages.map((item, i) => <button key={i} aria-pressed={stage === i} onClick={() => selectStage(i)}>{item.title}</button>)}</div>
        <p>{stages[stage].detail}</p>{project && <Link href={`/work/${project.slug}`}>View case study ↗</Link>}
      </div>
      <div className="cover-mat">{stages[stage].image ? <img src={stages[stage].image} alt={stages[stage].title} /> : studio.workflowProject === "iiuc-cover-generator" ? <div aria-hidden="true" className={`cover-sheet step-${stage}`}>
        <small>International Islamic University Chittagong</small>
        <div className="cover-rule"/><b>Assignment<br/><i>Cover.</i></b>
        <div className="cover-fields">Computer Science &amp; Engineering<br/>Course · Assignment · Semester</div>
        <footer>Submitted by <span>Submitted to</span></footer>
      </div> : <strong className="process-letter">{stages[stage].title}</strong>}</div>
    </div>
  </section>;
}
