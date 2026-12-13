"use client";

import { useEffect, useId, useRef, useState } from "react";
import { gsap } from "@/lib/gsap";
import { contact } from "@/content/contact";
import { CONTACT_SUBJECTS, contactSchema, fieldErrors } from "@/lib/validations/contact";
import styles from "./submit.module.css";

const empty = { name: "", email: "", subject: "", message: "" };

function Field({ id, label, error, children }) {
  return (
    <div className={`${styles.field} ${error ? styles.invalid : ""}`}>
      <label htmlFor={id} className={styles.label}>{label}</label>
      <div className={styles.control}>
        {children}
        {error && <p id={`${id}-error`} className={styles.error}>{error}</p>}
      </div>
    </div>
  );
}

export default function Submit({ reader }) {
  const uid = useId();
  const ids = Object.fromEntries(Object.keys(empty).map(key => [key, `${uid}-${key}`]));
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent
  const nameEdited = useRef(false);
  const slipWrap = useRef(null);
  const slip = useRef(null);
  const box = useRef(null);
  const stamp = useRef(null);
  const receipt = useRef(null);

  // Prefill "From" with the name the visitor gave on the hero cover, unless they've typed their own.
  useEffect(() => {
    if (reader && !nameEdited.current) setValues(v => ({ ...v, name: reader }));
  }, [reader]);

  const validateField = (key, next = values) => {
    const result = contactSchema.safeParse(next);
    const message = result.success ? undefined : fieldErrors(result.error)[key];
    setErrors(e => ({ ...e, [key]: message }));
  };

  const update = key => event => {
    const next = { ...values, [key]: event.target.value };
    if (key === "name") nameEdited.current = true;
    setValues(next);
    if (errors[key]) validateField(key, next); // clear the error as soon as it's fixed
  };

  const invalidProps = key => ({
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `${ids[key]}-error` : undefined,
  });

  function playSent() {
    const done = () => { setStatus("sent"); receipt.current?.focus(); };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(slipWrap.current, { display: "none" });
      gsap.set([stamp.current, receipt.current], { autoAlpha: 1 });
      return done();
    }
    const slipBox = slip.current.getBoundingClientRect();
    const slotTop = box.current.getBoundingClientRect().top;
    gsap.timeline({ onComplete: done })
      // Fold in half: the lower half folds up behind the top (squash from the top edge, shade the crease).
      .to(slip.current, { scaleY: .5, transformOrigin: "50% 0%", duration: .3, ease: "power2.inOut" })
      .to(slip.current, { "--fold": 1, duration: .3, ease: "power2.inOut" }, 0)
      // Slide down into the slot; the box's front is stacked above the slip, so it disappears inside.
      .to(slip.current, { y: slotTop - slipBox.top + 12, scaleX: .46, scaleY: .18, duration: .5, ease: "power2.in" })
      .set(slip.current, { autoAlpha: 0 })
      // Close the gap the slip leaves so the box rises into its place.
      .to(slipWrap.current, { height: 0, marginBottom: 0, duration: .3, ease: "power2.inOut" })
      .fromTo(stamp.current, { autoAlpha: 0, scale: 2.2 }, { autoAlpha: 1, scale: 1, duration: .22, ease: "power3.in" }, "-=.15")
      .fromTo(receipt.current, { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: .3, ease: "power2.out" });
  }

  async function submit(event) {
    event.preventDefault();
    if (status !== "idle") return;
    setFormError("");
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      document.getElementById(ids[Object.keys(empty).find(key => found[key])])?.focus();
      return;
    }
    setStatus("sending");
    try {
      const website = new FormData(event.currentTarget).get("website") || "";
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...parsed.data, website }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (body.fields) setErrors(body.fields);
        setFormError(body.error || "Something went wrong. Please email me directly.");
        setStatus("idle");
        return;
      }
      setStatus("sent-animating");
      playSent();
    } catch {
      setFormError("Couldn't reach the server. Check your connection, or email me directly.");
      setStatus("idle");
    }
  }

  const sending = status === "sending";
  return (
    <section id="submit" aria-labelledby="submit-label" className={styles.section}>
      <div className={styles.layout}>
        <div className={styles.desk}>
          <div ref={slipWrap} className={styles.slipWrap}>
            <form ref={slip} className={styles.slip} onSubmit={submit} noValidate aria-busy={sending}>
              <p className={styles.kicker}>Submission slip</p>
              <h2 id="submit-label" className={styles.title}>Let&rsquo;s work together</h2>

              <Field id={ids.name} label="From" error={errors.name}>
                <input id={ids.name} name="name" required autoComplete="name" maxLength={80} className={styles.input}
                  value={values.name} onChange={update("name")} onBlur={() => validateField("name")} {...invalidProps("name")} />
              </Field>
              <Field id={ids.email} label="Email" error={errors.email}>
                <input id={ids.email} name="email" required type="email" autoComplete="email" maxLength={254} className={styles.input}
                  value={values.email} onChange={update("email")} onBlur={() => validateField("email")} {...invalidProps("email")} />
              </Field>
              <Field id={ids.subject} label="Subject" error={errors.subject}>
                <select id={ids.subject} name="subject" required className={`${styles.input} ${styles.select}`}
                  value={values.subject} onChange={update("subject")} onBlur={() => validateField("subject")} {...invalidProps("subject")}>
                  <option value="" disabled>Choose one…</option>
                  {CONTACT_SUBJECTS.map(subject => <option key={subject} value={subject}>{subject}</option>)}
                </select>
              </Field>
              <Field id={ids.message} label="Message" error={errors.message}>
                <textarea id={ids.message} name="message" required rows={5} maxLength={4000} className={`${styles.input} ${styles.textarea}`}
                  value={values.message} onChange={update("message")} onBlur={() => validateField("message")} {...invalidProps("message")} />
              </Field>

              {/* Honeypot: hidden from people and assistive tech; bots that fill it are silently dropped. */}
              <div className={styles.honeypot} aria-hidden="true">
                <label htmlFor={`${uid}-website`}>Website</label>
                <input id={`${uid}-website`} name="website" type="text" tabIndex={-1} autoComplete="off" />
              </div>

              {formError && <p role="alert" className={styles.formError}>{formError}</p>}
              <button type="submit" className={styles.button} disabled={sending}>
                {sending ? "Submitting…" : <>Submit assignment <span aria-hidden="true">→</span></>}
              </button>
            </form>
          </div>

          <div ref={box} className={styles.box}>
            <span className={styles.slot} aria-hidden="true" />
            <p className={styles.boxLabel}>Submission box</p>
            <span ref={stamp} className={styles.stamp} aria-hidden="true">Submitted</span>
          </div>
          <p ref={receipt} tabIndex={-1} role="status" className={styles.receipt}>
            {status === "sent" || status === "sent-animating" ? "Received. I usually reply within 1–2 days." : ""}
          </p>
        </div>

        <aside className={styles.direct} aria-labelledby={`${uid}-direct`}>
          <h3 id={`${uid}-direct`} className={styles.directTitle}>Or reach me directly</h3>
          <dl className={styles.directList}>
            <div><dt>Email</dt><dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd></div>
            <div><dt>Phone</dt><dd><a href={contact.phoneHref}>{contact.phone}</a></dd></div>
            <div><dt>LinkedIn</dt><dd>
              <a href={contact.linkedin} target="_blank" rel="noopener noreferrer">
                {contact.linkedin.replace(/^https?:\/\/(www\.)?/, "")}<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </dd></div>
            <div><dt>GitHub</dt><dd>
              <a href={contact.github} target="_blank" rel="noopener noreferrer">
                {contact.github.replace(/^https?:\/\/(www\.)?/, "")}<span className="sr-only"> (opens in a new tab)</span>
              </a>
            </dd></div>
          </dl>
        </aside>
      </div>
    </section>
  );
}
