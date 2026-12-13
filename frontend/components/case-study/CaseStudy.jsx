import Link from "next/link";
import { ViewTransition } from "react";
import ContentsRail from "./ContentsRail";
import styles from "./case-study.module.css";

// Sheet-morph name shared with the cover sheet in #submissions.
export const sheetName = slug => `sheet-${slug}`;

const has = value => (Array.isArray(value) ? value.length > 0 : Boolean(value && value !== "TODO"));
const bare = url => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

function ExternalField({ label, href }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <a href={href} target="_blank" rel="noopener noreferrer">
          {bare(href)} ↗<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </dd>
    </div>
  );
}

// Margin notes in red pen; at most two per page, wide screens only.
const notes = { solution: "best part ↓", learned: "note to self" };

function buildSections(project, figures) {
  const sections = [
    has(project.problem) && { id: "problem", title: "The problem", body: <p>{project.problem}</p> },
    has(project.goal) && { id: "goal", title: "Goal", body: <p>{project.goal}</p> },
    has(project.process) && {
      id: "process", title: "Process",
      body: (
        <ol className={styles.steps}>
          {project.process.map(({ step, text }, i) => (
            <li key={step}>
              <span className={styles.stepNo}>{String(i + 1).padStart(2, "0")}</span>
              <span className={styles.stepName}>{step}</span>
              {text && <span className={styles.stepText}>{text}</span>}
            </li>
          ))}
        </ol>
      ),
    },
    (has(project.solution) || figures.length > 0) && {
      id: "solution", title: "The solution",
      body: <>
        {has(project.solution) && <p>{project.solution}</p>}
        {figures.map(({ src, caption, alt }, i) => (
          <figure key={src} className={styles.figure}>
            <img src={src} alt={alt || caption || `${project.title}, screenshot ${i + 1}`} loading={i ? "lazy" : "eager"} decoding="async" />
            <figcaption>Fig. {i + 1} — {caption || project.title}</figcaption>
          </figure>
        ))}
      </>,
    },
    has(project.results) && {
      id: "results", title: "Results",
      body: <ul className={styles.results}>{project.results.map(item => <li key={item}>{item}</li>)}</ul>,
    },
    has(project.learned) && { id: "learned", title: "What I learned", body: <p>{project.learned}</p> },
  ];
  return sections.filter(Boolean).map((section, i) => ({ ...section, no: String(i + 1).padStart(2, "0") }));
}

export default function CaseStudy({ project, figures, next }) {
  const sections = buildSections(project, figures);
  const fields = [
    ["Role", project.role],
    ["Stack", has(project.stack) && project.stack.filter(has).join(", ")],
    ["Year", project.year],
  ].filter(([, value]) => has(value));

  return (
    <main className={styles.desk}>
      <div className={styles.layout}>
        {sections.length > 1 && <ContentsRail sections={sections.map(({ id, no, title }) => ({ id, no, title }))} />}

        <ViewTransition
          enter={{ "open-case": "paper-up", "next-case": "paper-up", default: "none" }}
          exit={{ "close-case": "paper-down", "next-case": "paper-fade", default: "none" }}
          default="none"
        >
          <article className={styles.paper} aria-labelledby="case-title">
            <ViewTransition name={sheetName(project.slug)} share="sheet-morph" default="none">
              <header className={styles.cover}>
                <p className={styles.kicker}>Assignment {project.no}</p>
                <h1 id="case-title" className={styles.title}>{project.title}</h1>
                {has(project.oneLiner) && <p className={styles.oneLiner}>{project.oneLiner}</p>}
                <dl className={styles.fields}>
                  {fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
                  {project.liveUrl && <ExternalField label="Live site" href={project.liveUrl} />}
                  {project.githubUrl && <ExternalField label="Code" href={project.githubUrl} />}
                </dl>
                <span className={styles.stamp} aria-hidden="true">Received</span>
              </header>
            </ViewTransition>

            {sections.map(({ id, no, title, body }) => (
              <section key={id} id={id} className={styles.section} aria-labelledby={`${id}-title`}>
                <h2 id={`${id}-title`} className={styles.heading}>
                  <span className={styles.headingNo}>{no}</span>{title}
                </h2>
                {notes[id] && <span className={styles.note} aria-hidden="true">{notes[id]}</span>}
                <div className={styles.body}>{body}</div>
              </section>
            ))}
          </article>
        </ViewTransition>
      </div>

      <nav className={styles.after} aria-label="More submissions">
        {next && (
          <Link href={`/work/${next.slug}`} transitionTypes={["next-case"]} className={styles.next}>
            <span className={styles.nextLabel}>Next submission →</span>
            <span className={styles.nextTitle}>{next.title}</span>
          </Link>
        )}
        <Link href={`/#project-${project.slug}`} transitionTypes={["close-case"]} className={styles.back}>← Back to the file</Link>
      </nav>
    </main>
  );
}
