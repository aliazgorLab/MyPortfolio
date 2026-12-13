"use client";

import { useEffect, useId, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import styles from "./labIndex.module.css";

const pad = n => String(n).padStart(2, "0");

function Tick() {
  return (
    <svg data-tick className={styles.tick} viewBox="0 0 40 32" role="img" aria-label="Completed">
      <path pathLength="1" d="M4 17.5c2.6 1.6 5.6 5.2 8.6 10.3C16.4 18.6 24.8 8.7 37 3.2" />
    </svg>
  );
}

const Stamp = () => <span data-stamp className={styles.stamp}>Ongoing</span>;
const Remark = ({ current }) => (current ? <Stamp /> : <Tick />);

/** The five ruled cells. Labels are visually hidden on desktop (the column header names them) and shown on mobile cards. */
function Cells({ no, period, role, organization, current }) {
  return <>
    <span className={styles.no}><span className={styles.cellLabel}>No. </span>{no}</span>
    <span className={styles.period}><span className={styles.cellLabel}>Period </span>{period}</span>
    <span className={styles.role}><span className={styles.cellLabel}>Experiment </span>{role}</span>
    <span className={styles.org}><span className={styles.cellLabel}>Organization </span>{organization}</span>
    <span className={styles.remarks}><span className={styles.cellLabel}>Remarks </span><Remark current={current} /></span>
  </>;
}

function Row({ item, no, open, onToggle }) {
  const panelId = useId();
  return (
    <li data-row className={`${styles.row} ${open ? styles.open : ""}`}>
      <h3 className={styles.rowHeading}>
        <button type="button" className={`${styles.grid} ${styles.rowButton}`}
          aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
          <Cells no={no} {...item} />
          <span className={styles.chevron} aria-hidden="true">+</span>
        </button>
      </h3>
      {/* grid-template-rows 0fr → 1fr animates to the content's natural height; inert keeps the closed panel out of tab order. */}
      <div id={panelId} role="region" aria-label={`${item.role}, details`} className={styles.panel} inert={!open}>
        <div className={styles.panelInner}>
          <div className={styles.panelBody}>
            {item.description && <p className={styles.description}>{item.description}</p>}
            {item.points.length > 0 && (
              <ul className={styles.points}>{item.points.map((point, i) => <li key={i}>{point}</li>)}</ul>
            )}
            {item.skills.length > 0 && (
              <ul className={styles.chips} aria-label="Skills">{item.skills.map(skill => <li key={skill}>{skill}</li>)}</ul>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

export default function LabIndex({ profile, experiences, education, reader }) {
  const sheet = useRef(null);
  const [openId, setOpenId] = useState(null);
  const educationPeriod = `${education.startYear ?? ""} — ${education.endYear ?? "Present"}`;

  useEffect(() => {
    const media = gsap.matchMedia();
    // Reduced motion never enters this block, so rows, ticks, stamps and the signature are all simply visible.
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const root = sheet.current;
      const rows = [...root.querySelectorAll("[data-row]")];
      const timeline = gsap.timeline({ scrollTrigger: { trigger: root, start: "top 72%", once: true } });
      rows.forEach((row, i) => {
        const at = i * .06;
        timeline.from(row, { autoAlpha: 0, y: 6, duration: .4, ease: "power2.out" }, at);
        const tick = row.querySelector("[data-tick] path");
        if (tick) timeline.fromTo(tick, { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: .45, ease: "power2.inOut" }, at + .3);
        const stamp = row.querySelector("[data-stamp]");
        if (stamp) timeline.fromTo(stamp, { autoAlpha: 0, scale: 1.6 }, { autoAlpha: 1, scale: 1, duration: .22, ease: "power3.in" }, at + .3);
      });
    });
    return () => media.revert();
  }, []);

  // The signature is the visitor's hero name, which arrives after mount (and can change),
  // so it writes itself in on its own trigger whenever a name is present.
  useEffect(() => {
    if (!reader) return;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(sheet.current.querySelector("[data-signature]"),
        { clipPath: "inset(0 100% 0 0)" },
        { clipPath: "inset(0 0% 0 0)", duration: .7, delay: .2, ease: "power1.inOut",
          scrollTrigger: { trigger: sheet.current.querySelector("[data-signature]"), start: "top 92%", once: true } });
    });
    return () => media.revert();
  }, [reader]);

  return (
    <section id="lab-index" aria-labelledby="lab-index-label" className={styles.section}>
      <article ref={sheet} className={styles.sheet}>
        <header>
          <p className={styles.kicker}>Lab Index</p>
          <h2 id="lab-index-label" className={styles.title}>Experience</h2>
          <dl className={styles.fields}>
            <div><dt>Name</dt><dd>{profile.name}</dd></div>
            <div><dt>Department</dt><dd>{profile.department}</dd></div>
          </dl>
        </header>

        <div className={styles.table}>
          <div className={`${styles.grid} ${styles.columns}`} aria-hidden="true">
            <span>No.</span><span>Period</span><span>Experiment (role)</span><span>Organization</span><span>Remarks</span>
          </div>
          <ol className={styles.rows}>
            {experiences.map((item, i) => (
              <Row key={item.id} item={item} no={pad(i + 1)} open={openId === item.id}
                onToggle={() => setOpenId(id => (id === item.id ? null : item.id))} />
            ))}
          </ol>

          <h3 className={styles.subhead}>Education</h3>
          <div data-row className={`${styles.grid} ${styles.row} ${styles.educationRow}`}>
            <Cells no="E1" period={educationPeriod} role={education.degree}
              organization={education.institution} current={education.endYear == null} />
          </div>
        </div>

        <footer className={styles.checked}>
          <span>Checked by:</span>
          {/* Signed by the visitor: the name they filed on the hero cover. Blank line if they haven't. */}
          <span className={styles.signLine}>
            {reader ? <span data-signature className={styles.signature}>{reader}</span>
              : <span className="sr-only">not signed yet</span>}
          </span>
        </footer>
      </article>
    </section>
  );
}
