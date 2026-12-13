"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { personalInfo } from "@/data/portfolioData";
import { subjects } from "@/content/labReport";
import styles from "./labReport.module.css";

const EXPLORING = /explor/i;
const LEARNING_3D = /3d|three|webgl|shader|blender|spline/i;
const pad = n => String(n).padStart(2, "0");

// Hand-drawn red-pen strokes. pathLength="1" lets GSAP draw them by tweening stroke-dashoffset 1 → 0.
function Tick() {
  return (
    <svg data-tick className={styles.tick} viewBox="0 0 40 32" aria-hidden="true">
      <path pathLength="1" d="M4 17.5c2.6 1.6 5.6 5.2 8.6 10.3C16.4 18.6 24.8 8.7 37 3.2" />
    </svg>
  );
}

function Arrow() {
  return (
    <svg data-arrow className={styles.arrow} viewBox="0 0 48 24" aria-hidden="true">
      <path pathLength="1" d="M3 13.5c8.5-3.4 18.6 1.8 35.5-1.6M29.6 5.2c2.8 2.9 5.6 5 9 6.8-3.9 1.7-6.9 4-9.4 7" />
    </svg>
  );
}

function Part({ no, title, children }) {
  const id = `lab-${title.toLowerCase()}`;
  return (
    <section data-part className={styles.part} aria-labelledby={id}>
      <h3 id={id} className={styles.partHeading}>
        <span className={styles.partNo}>{no}</span> {title}
        <Tick />
      </h3>
      {children}
    </section>
  );
}

/** Puts the 3D-ish skill first in the Exploring group so the margin note's arrow lands on it. */
function withTarget(group) {
  if (!EXPLORING.test(group.category)) return group;
  const index = Math.max(0, group.skills.findIndex(skill => LEARNING_3D.test(skill)));
  return { ...group, target: group.skills[index], skills: [group.skills[index], ...group.skills.filter((_, i) => i !== index)] };
}

export default function LabReport({ profile, report }) {
  const sheet = useRef(null);
  const about = profile.about?.filter(Boolean).length ? profile.about.filter(Boolean) : personalInfo.aboutParagraphs.slice(0, 2);
  const groups = report.skills.map(withTarget);

  useEffect(() => {
    const media = gsap.matchMedia();
    // Reduced motion never enters this block: every stroke and step stays fully drawn and visible.
    media.add("(prefers-reduced-motion: no-preference)", () => {
      sheet.current.querySelectorAll("[data-part]").forEach(part => {
        const timeline = gsap.timeline({ scrollTrigger: { trigger: part, start: "top 78%", once: true } });
        timeline.fromTo(part.querySelector("[data-tick] path"),
          { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .6, ease: "power2.inOut" });

        const steps = part.querySelectorAll("[data-step]");
        if (steps.length) {
          timeline.from(steps, { autoAlpha: 0, y: 14, duration: .45, ease: "power2.out", stagger: .08 }, .1);
          timeline.fromTo(part.querySelectorAll("[data-arrow] path"),
            { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .35, ease: "power1.inOut", stagger: .08 }, .22);
        }
        const note = part.querySelector("[data-note]");
        if (note) timeline.from(note, { autoAlpha: 0, x: -8, duration: .4, ease: "power2.out" }, .45);
      });
    });
    return () => media.revert();
  }, []);

  return (
    <section id="lab-report" aria-labelledby="lab-report-label" className={styles.section}>
      <article ref={sheet} className={styles.sheet}>
        <header className={styles.header}>
          <p className={styles.kicker}>Lab Report — 01</p>
          <h2 id="lab-report-label" className={styles.title}>About the student</h2>
          <dl className={styles.fields}>
            <div><dt>Name</dt><dd>{profile.name}</dd></div>
            <div><dt>Department</dt><dd>{profile.department}</dd></div>
            <div><dt>Subjects</dt><dd>{subjects.join(" · ")}</dd></div>
          </dl>
        </header>

        <Part no="01" title="Aim">
          {about.map((text, i) => <p key={i} className={styles.prose}>{text}</p>)}
        </Part>

        <Part no="02" title="Apparatus">
          <dl className={styles.apparatus}>
            {groups.map(group => (
              <div key={group.category} className={styles.group}>
                <dt>{group.category}</dt>
                <dd>
                  {group.target && (
                    <span data-note className={styles.note}>
                      still learning<br /> 3D <span className={styles.noteArrow} aria-hidden="true">→</span>
                    </span>
                  )}
                  <ul className={styles.chips}>
                    {group.skills.map(skill => (
                      <li key={skill} className={skill === group.target ? styles.target : undefined}>{skill}</li>
                    ))}
                  </ul>
                </dd>
              </div>
            ))}
          </dl>
        </Part>

        <Part no="03" title="Procedure">
          <p className={styles.lead}>Method</p>
          <ol className={styles.steps}>
            {report.method.map((item, i) => (
              <li key={i} data-step className={styles.step}>
                <span className={styles.stepNo}>{pad(i + 1)}</span>
                <strong className={styles.stepName}>{item.step}</strong>
                <span className={styles.stepText}>{item.text}</span>
                {i < report.method.length - 1 && <Arrow />}
              </li>
            ))}
          </ol>
        </Part>

        <Part no="04" title="Conclusion">
          <ol className={styles.principles}>
            {report.principles.map((item, i) => (
              <li key={i}>
                <span className={styles.stepNo}>{pad(i + 1)}</span>
                <strong>{item.title}</strong>
                <span>{item.text}</span>
              </li>
            ))}
          </ol>
        </Part>
      </article>
    </section>
  );
}
