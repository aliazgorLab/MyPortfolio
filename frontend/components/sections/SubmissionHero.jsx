import CoverPaper from "@/components/hero/CoverPaper";
import styles from "@/components/hero/hero.module.css";
import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { ANONYMOUS_READER } from "@/content/contact";

const storageKey = "submission.reader";

export default function SubmissionHero({ onOpened, profile, contents }) {
  const [reader, setReader] = useState("");
  const [editing, setEditing] = useState(false);
  const [stamped, setStamped] = useState(false);
  const [busy, setBusy] = useState(false);
  const [addressee, setAddressee] = useState("");
  const input = useRef(null);
  const sequence = useRef(null);
  const motion = useRef({ open: 0, push: 0, impact: 1, settled: false });
  const opening = useRef(null);
  const scrub = useRef(null);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey)?.slice(0, 28);
      if (saved) { setReader(saved); setAddressee(saved); onOpened(saved); }
    } catch { /* Storage can be disabled by the browser. */ }
    const state = motion.current;
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const story = gsap.timeline({ paused: true })
        .to([`.${styles.intro}`, `.${styles.hint}`], { autoAlpha: 0, x: -24, duration: .15 }, 0)
        .to(state, { open: 1, duration: .6, ease: "power1.inOut" }, .15)
        .to(state, { push: 1, duration: .25, ease: "sine.inOut" }, .75);
      const stage = document.querySelector(`.${styles.stage}`);
      story.to(stage, { y: () => window.innerWidth >= 768 ? 0 :
        Math.min(0, (window.innerHeight + 64 - stage.offsetHeight) / 2 - stage.offsetTop),
        duration: .15 }, 0);
      opening.current = story;
      const driver = { progress: 0 };
      scrub.current = gsap.to(driver, { progress: 1, ease: "none",
        onUpdate: () => { if (!sequence.current) story.progress(driver.progress); },
        scrollTrigger: { trigger: "#hero", start: "top top", end: () => "+=" + window.innerHeight * 1.2,
          pin: true, scrub: 1, invalidateOnRefresh: true,
          // Finish the scrub the moment the pin releases, so the file leaves fully
          // open and parked instead of mid-turn (edge-on) while it scrolls away.
          onLeave: self => { self.getTween()?.progress(1); state.settled = true; },
          onEnterBack: () => { state.settled = false; } },
      });
      return () => { opening.current = null; scrub.current = null; state.settled = false; };
    });
    return () => { sequence.current?.kill(); media.revert(); };
  }, [onOpened]);
  function submit(event) {
    event.preventDefault();
    if (sequence.current) return;
    const name = reader.trim() || ANONYMOUS_READER;
    const target = document.getElementById("submissions");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReader(name); setAddressee(name); setEditing(false); setStamped(true); setBusy(true);
    input.current?.blur();
    try { localStorage.setItem(storageKey, name); } catch { /* Optional persistence. */ }
    const state = motion.current;
    state.impact = reduced ? 1 : 0;
    const finish = () => {
      // Skip the scrub's catch-up lag so it can't drag the opened cover back.
      const trigger = scrub.current?.scrollTrigger;
      trigger?.update();
      trigger?.getTween()?.progress(1);
      onOpened(name); sequence.current = null; setBusy(false);
    };
    const timeline = gsap.timeline({ onComplete: finish });
    sequence.current = timeline;
    if (reduced) {
      timeline.call(() => target.scrollIntoView({ behavior: "instant" }), [], .08);
    } else {
      const scroll = { y: window.scrollY };
      timeline.to(state, { impact: 1, duration: .35, ease: "power2.out" })
        .to(opening.current, { progress: 1, duration: 1.35, ease: "none" })
        .to(scroll, { y: () => target.getBoundingClientRect().top + window.scrollY, duration: .6, ease: "power2.inOut",
          onUpdate: () => window.scrollTo({ top: scroll.y, behavior: "instant" }) });
    }
  }
  return (
    <section id="hero" aria-labelledby="hero-heading" className={styles.hero}>
      <div className={styles.container}><div className={styles.intro}>
        <p className={styles.label}>Portfolio — {profile.portfolioYear}</p>
        <h1 id="hero-heading">{profile.name}</h1>
        <p className={styles.role}>{profile.role}</p>
        {profile.openForProjects && <p className={styles.status}>{[profile.statusText, profile.location].filter(Boolean).join(" — ")}</p>}
        <form className={styles.form} onSubmit={submit}>
          <label htmlFor="file-reader">WHO IS READING THIS?</label>
          <div><input ref={input} id="file-reader" value={reader} maxLength={28} readOnly={busy}
            placeholder="Your name or company" onFocus={() => setEditing(true)} onBlur={() => setEditing(false)}
            onChange={e => { setReader(e.target.value.slice(0, 28)); setStamped(false); }} />
            <button disabled={busy}>Submit ↵</button></div>
        </form>
      </div>
      <CoverPaper contents={contents} profile={profile} reader={reader} addressee={addressee || "Curious Visitor"} editing={editing} stamped={stamped} motion={motion} focusReader={() => input.current?.focus({ preventScroll: true })} />
      <nav aria-label="File contents" className="sr-only">
        <ol>{contents.map(([title, , id]) => <li key={id}><a href={`#${id}`}>{title}</a></li>)}</ol>
      </nav>
      <a href="#submissions" className={styles.hint}>Scroll to open the file ↓</a>
      </div>
    </section>
  );
}
