"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./submissions.module.css";

// The screenshot paper-clipped to a cover. The grey box shows until the image has
// actually loaded, so a missing file never flashes a broken-image icon.
function Attachment({ src }) {
  const image = useRef(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    const img = image.current;
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
  }, []);
  return (
    <div className={styles.attachment}>
      {src && <img ref={image} src={src} alt="" loading="lazy" decoding="async"
        className={loaded ? styles.shown : undefined} onLoad={() => setLoaded(true)} />}
      <svg className={styles.clip} viewBox="0 0 22 50" aria-hidden="true">
        <path d="M7 34V9a5 5 0 0 1 10 0v29a8 8 0 0 1-16 0V13" />
      </svg>
    </div>
  );
}

export function CoverSheet({ project, profile }) {
  return (
    <div className={styles.sheet}><div className={styles.page}>
      <p className={styles.kicker}>Assignment {project.no}</p>
      <p className={styles.title}>{project.title}</p>
      <Attachment src={project.images[0]?.src} />
      <hr className={styles.rule} />
      <dl className={styles.fields}>
        {[["Submitted by", profile.name], ["Course", profile.course], ["Date", project.year]]
          .map(([label, value]) => <div key={label}><dt>{label}:</dt><dd>{value}</dd></div>)}
      </dl>
      <div className={styles.foot}>
        <span className={styles.signature}>{profile.signature}</span>
        <span>Page {project.no}</span>
      </div>
    </div></div>
  );
}

export function Envelope({ project }) {
  return (
    <div className={styles.envelope}>
      <span className={styles.stamp}>Confidential</span>
      <span className={styles.redact} />
      <span className={styles.redact} />
      <span className={styles.coming}>{project.status}</span>
    </div>
  );
}
