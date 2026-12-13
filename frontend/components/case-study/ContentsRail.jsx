"use client";

import { useEffect, useState } from "react";
import styles from "./case-study.module.css";

// Sticky mini contents beside the paper (≥1200px). The section whose heading has
// passed the upper third of the viewport gets the red tick.
export default function ContentsRail({ sections }) {
  const [current, setCurrent] = useState(sections[0]?.id);
  const ids = sections.map(section => section.id).join(" ");

  useEffect(() => {
    const elements = ids.split(" ").map(id => document.getElementById(id)).filter(Boolean);
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * .35;
      let id = elements[0]?.id;
      for (const el of elements) if (el.getBoundingClientRect().top <= line) id = el.id;
      setCurrent(id);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [ids]);

  return (
    <nav className={styles.rail} aria-label="Report contents">
      <p className={styles.railLabel}>Contents</p>
      <ol>
        {sections.map(({ id, no, title }) => (
          <li key={id}>
            <a href={`#${id}`} aria-current={id === current ? "location" : undefined}>
              <svg className={styles.tick} viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8.8l3.4 3.4L13.6 3.6" /></svg>
              <span className={styles.railNo}>{no}</span>{title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
