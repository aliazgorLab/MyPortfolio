"use client";

import Link from "next/link";
import { useEffect, useRef, useState, ViewTransition } from "react";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { CoverSheet, Envelope } from "./CoverSheet";
import styles from "./submissions.module.css";

const tilts = [-1.4, 1.1, -.7, 1.5, -1.2];
const tilt = i => tilts[i % tilts.length];

function Details({ project }) {
  if (project.confidential) {
    return <p className={styles.classified}>Classified. Opening in 2027.</p>;
  }
  return <>
    <p className={styles.label}>Submission {project.no}</p>
    <h3 className={styles.heading}>{project.title}</h3>
    <p className={styles.oneLiner}>{project.oneLiner}</p>
    <dl className={styles.meta}>
      <div><dt>Role</dt><dd>{project.role}</dd></div>
      <div><dt>Stack</dt><dd><ul className={styles.chips}>{project.stack.map(item => <li key={item}>{item}</li>)}</ul></dd></div>
      <div><dt>Year</dt><dd>{project.year}</dd></div>
    </dl>
    <div className={styles.links}>
      <Link href={`/work/${project.slug}`} transitionTypes={["open-case"]}>Open case study →</Link>
      {project.liveUrl && <a href={project.liveUrl} target="_blank" rel="noopener noreferrer">
        Live site ↗<span className="sr-only"> (opens in a new tab)</span></a>}
      {project.githubUrl && <a href={project.githubUrl} target="_blank" rel="noopener noreferrer">
        Code ↗<span className="sr-only"> (opens in a new tab)</span></a>}
    </div>
  </>;
}

export default function Submissions({ projects, profile }) {
  const last = projects.length - 1;
  const track = useRef(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    let current = 0;
    const slots = [...track.current.querySelectorAll("[data-slot]")];
    const show = index => { if (index !== current) { current = index; setActive(index); } };
    const media = gsap.matchMedia();
    // Desktop: pull the top sheet off the pile as the sticky stage scrolls.
    media.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
      const render = p => slots.forEach((el, i) => {
        const pulled = Math.min(1, Math.max(0, p - i)) ** 1.5;
        const depth = Math.max(0, i - p);
        el.style.transform = `translate(${-pulled * 9}%, ${-pulled * 125}%) ` +
          `translate3d(${depth * 14}px, ${depth * 12}px, ${-depth * 34}px) rotate(${tilt(i) - pulled * 8}deg)`;
        el.style.opacity = String(Math.min(1, Math.max(0, 3.6 - depth)));
        el.style.pointerEvents = pulled > .2 ? "none" : "";
      });
      const state = { p: 0 };
      render(0);
      gsap.to(state, { p: last, ease: "none",
        onUpdate: () => { render(state.p); show(Math.round(state.p)); },
        scrollTrigger: { trigger: track.current, start: "top top", end: "bottom bottom", scrub: .5, invalidateOnRefresh: true },
      });
      return () => slots.forEach(el => { el.style.transform = el.style.opacity = el.style.pointerEvents = ""; });
    });
    // Reduced motion: same pinned stage, but pages only crossfade (see CSS).
    media.add("(min-width: 768px) and (prefers-reduced-motion: reduce)", () => {
      ScrollTrigger.create({ trigger: track.current, start: "top top", end: "bottom bottom",
        onUpdate: self => show(Math.round(self.progress * last)) });
    });
    return () => media.revert();
  }, [last]);
  return (
    <section id="submissions" aria-labelledby="submissions-label" className={styles.section}>
      <div ref={track} className={styles.track} style={{ "--count": projects.length }}>
        {projects.map((project, i) => (
          <span key={project.slug} id={`project-${project.slug}`} className={styles.anchor} style={{ "--i": i }} />
        ))}
        <div className={styles.sticky}>
          <header className={styles.header}>
            <h2 id="submissions-label">Submissions</h2>
            <p>{String(projects.length).padStart(2, "0")} files</p>
          </header>
          <div className={styles.stage}>
            {projects.map((project, i) => (
              <div key={project.slug} className={styles.item} style={{ "--i": i, "--tilt": `${tilt(i)}deg` }}>
                <div data-slot aria-hidden="true"
                  className={`${styles.slot} ${i < active ? styles.gone : ""}`}>
                  {project.confidential ? <Envelope project={project} /> : (
                    // Shares a name with the case study cover header, so opening a case study morphs this sheet into it.
                    <ViewTransition name={`sheet-${project.slug}`} share="sheet-morph" default="none">
                      <CoverSheet project={project} profile={profile} />
                    </ViewTransition>
                  )}
                </div>
                <div className={`${styles.details} ${i === active ? styles.current : ""}`}>
                  <Details project={project} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
