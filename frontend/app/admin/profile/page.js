"use client";

import { useEffect, useState } from "react";
import { getProfileAction, saveProfileAction, getLabReportAction, saveLabReportAction } from "@/lib/actions/submissions";

const input = "w-full mt-1 rounded-lg bg-black/40 border border-white/20 px-3 py-2.5 text-sm focus:border-orange focus:outline-none";
const labelText = "block text-xs font-mono uppercase tracking-wider text-muted";
const fields = {
  name: "Name (hero heading, “Submitted by”)",
  role: "Role line",
  portfolioYear: "Portfolio year (“Portfolio — 2026”)",
  statusText: "Status text (“Open for projects”)",
  location: "Location",
  course: "Cover: Course",
  department: "Cover: Department (also on the Lab Report)",
  signature: "Cover: Signature",
};

/** Fixed-length list of {nameKey, text} rows: method steps or principles. */
function RowList({ legend, hint, rows, nameKey, nameLabel, onChange }) {
  const update = (index, key, value) => onChange(rows.map((row, i) => (i === index ? { ...row, [key]: value } : row)));
  return (
    <fieldset className="grid gap-3 rounded-lg border border-white/10 p-4">
      <legend className="px-1 text-sm font-bold">{legend}</legend>
      <p className="-mt-1 text-xs text-muted">{hint}</p>
      {rows.map((row, i) => (
        <div key={i} className="grid gap-2 sm:grid-cols-[11rem_1fr]">
          <label className="block">
            <span className={labelText}>{String(i + 1).padStart(2, "0")} {nameLabel}</span>
            <input className={input} required maxLength={40} value={row[nameKey]}
              onChange={e => update(i, nameKey, e.target.value)} />
          </label>
          <label className="block">
            <span className={labelText}>One line</span>
            <input className={input} required maxLength={200} value={row.text}
              onChange={e => update(i, "text", e.target.value)} />
          </label>
        </div>
      ))}
    </fieldset>
  );
}

export default function AdminProfilePage() {
  const [profile, setProfile] = useState(null);
  const [report, setReport] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getProfileAction().then(res => (res.success ? setProfile(res.data) : setError(res.error)));
    getLabReportAction().then(res => (res.success ? setReport(res.data) : setError(res.error)));
  }, []);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setError("");
    const [profileRes, reportRes] = await Promise.all([saveProfileAction(profile), saveLabReportAction(report)]);
    setBusy(false);
    const failed = [profileRes, reportRes].find(res => !res.success);
    if (failed) setError(failed.error);
    else setMessage("Profile and Lab Report saved. The home page has been revalidated.");
  }

  const about = [0, 1].map(i => profile?.about?.[i] ?? "");
  const setAbout = (index, value) =>
    setProfile(p => ({ ...p, about: about.map((text, i) => (i === index ? value : text)) }));

  if (!profile || !report) return <p className="text-muted">{error || "Loading…"}</p>;
  return (
    <form onSubmit={save} className="mx-auto grid max-w-2xl gap-5">
      <div>
        <h1 className="text-3xl font-bold">Profile</h1>
        <p className="mt-1 text-sm text-muted">The hero text, the printed fields on the portfolio cover, and the Lab Report sheet.</p>
      </div>
      {Object.entries(fields).map(([key, label]) => (
        <label key={key} className="block">
          <span className={labelText}>{label}</span>
          <input className={input} required={key === "name"} value={profile[key] ?? ""}
            onChange={e => setProfile(p => ({ ...p, [key]: e.target.value }))} />
        </label>
      ))}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={profile.openForProjects}
          onChange={e => setProfile(p => ({ ...p, openForProjects: e.target.checked }))} />
        Open for projects (shows the status line in the hero)
      </label>

      <fieldset className="grid gap-3 rounded-lg border border-white/10 p-4">
        <legend className="px-1 text-sm font-bold">Lab Report · 01 Aim (about me)</legend>
        <p className="-mt-1 text-xs text-muted">Two short paragraphs. Leave both empty to use the default text.</p>
        {about.map((text, i) => (
          <label key={i} className="block">
            <span className={labelText}>Paragraph {i + 1}</span>
            <textarea className={`${input} min-h-28`} maxLength={700} value={text}
              onChange={e => setAbout(i, e.target.value)} />
          </label>
        ))}
      </fieldset>

      <RowList legend="Lab Report · 03 Procedure (method)" hint="Five steps, shown in order with arrows between them."
        rows={report.method} nameKey="step" nameLabel="Step"
        onChange={method => setReport(r => ({ ...r, method }))} />
      <RowList legend="Lab Report · 04 Conclusion (principles)" hint="Three principles, one line each."
        rows={report.principles} nameKey="title" nameLabel="Principle"
        onChange={principles => setReport(r => ({ ...r, principles }))} />

      {message && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">{message}</p>}
      {error && <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      <button disabled={busy} className="justify-self-start rounded-lg bg-orange px-5 py-3 font-bold text-black disabled:opacity-50">{busy ? "Saving…" : "Save profile"}</button>
    </form>
  );
}
