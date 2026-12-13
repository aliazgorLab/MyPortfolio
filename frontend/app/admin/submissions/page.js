"use client";

import { useEffect, useState } from "react";
import {
  listSubmissionsAction, saveSubmissionAction, setSubmissionPublishedAction,
  reorderSubmissionsAction, deleteSubmissionAction,
} from "@/lib/actions/submissions";
import { createUploadIntentAction, confirmUploadAction } from "@/lib/actions/media";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus, Trash2, Upload, X } from "lucide-react";

const input = "w-full mt-1 rounded-lg bg-black/40 border border-white/20 px-3 py-2.5 text-sm focus:border-orange focus:outline-none";
const label = "block text-xs font-mono uppercase tracking-wider text-muted";
const button = "inline-flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm hover:border-orange hover:text-orange disabled:opacity-40";

const empty = {
  slug: "", no: "", title: "", oneLiner: "", role: "", stack: [], year: "", liveUrl: "", githubUrl: "",
  status: "", confidential: false, images: [], problem: "", goal: "", process: [], solution: "",
  results: [], learned: "", published: false,
};

// Only the fields the form edits (drops id/sortOrder before saving).
const editable = project => Object.fromEntries(Object.keys(empty).map(key => [key, project[key] ?? empty[key]]));
const move = (list, from, to) => {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  next.splice(to, 0, next.splice(from, 1)[0]);
  return next;
};

function Field({ name, children, hint }) {
  return <label className="block"><span className={label}>{name}</span>{children}{hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}</label>;
}

function Editor({ initial, onCancel, onSaved }) {
  const [form, setForm] = useState(() => editable(initial));
  const [stackText, setStackText] = useState(() => form.stack.join(", "));
  const [resultsText, setResultsText] = useState(() => form.results.join("\n"));
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [newImage, setNewImage] = useState("");
  const set = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const setItem = (key, index, patch) => set(key, form[key].map((item, i) => (i === index ? { ...item, ...patch } : item)));

  async function upload(files) {
    setUploading(true);
    setError("");
    try {
      for (const file of files) {
        // Same signed-upload flow as the media library: portfolio-media/projects/…
        const intent = await createUploadIntentAction({
          filename: file.name, size_bytes: file.size, mime_type: file.type, folder: "projects", is_draft: false,
        });
        if (!intent.success) throw new Error(intent.error);
        const put = await fetch(intent.data.signedUrl, { method: "PUT", headers: { "Content-Type": file.type }, body: file });
        if (!put.ok) throw new Error(`Upload failed (HTTP ${put.status})`);
        const confirmed = await confirmUploadAction({
          storage_path: intent.data.storagePath, bucket: intent.data.bucket, folder: "projects",
          file_name: file.name, size_bytes: file.size, mime_type: file.type,
        });
        if (!confirmed.success) throw new Error(confirmed.error);
        setForm(current => ({ ...current, images: [...current.images, { src: confirmed.data.public_url, caption: "", alt: "" }] }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const payload = {
      ...form,
      stack: stackText.split(",").map(s => s.trim()).filter(Boolean),
      results: resultsText.split("\n").map(s => s.trim()).filter(Boolean),
    };
    const res = await saveSubmissionAction(initial.id || null, payload);
    setBusy(false);
    if (res.success) onSaved(res.message);
    else setError(res.error);
  }

  return (
    <form onSubmit={save} className="grid gap-8 rounded-2xl border border-white/10 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">{initial.id ? `Edit: ${initial.title}` : "New submission"}</h2>
        <button type="button" onClick={onCancel} className={button}><X className="h-4 w-4" />Close</button>
      </div>

      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 font-mono text-xs uppercase tracking-widest text-orange">Cover sheet</legend>
        <Field name="Title"><input required className={input} value={form.title} onChange={e => set("title", e.target.value)} /></Field>
        <Field name="Slug" hint="URL: /work/slug"><input required className={input} value={form.slug} onChange={e => set("slug", e.target.value.toLowerCase())} /></Field>
        <Field name="Assignment no." hint="e.g. 02 (██ for confidential)"><input required className={input} value={form.no} onChange={e => set("no", e.target.value)} /></Field>
        <Field name="Year"><input className={input} inputMode="numeric" placeholder="2025" value={form.year} onChange={e => set("year", e.target.value)} /></Field>
        <div className="sm:col-span-2"><Field name="One-liner"><input className={input} value={form.oneLiner} onChange={e => set("oneLiner", e.target.value)} /></Field></div>
        <Field name="Role"><input className={input} value={form.role} onChange={e => set("role", e.target.value)} /></Field>
        <Field name="Stack" hint="Comma-separated"><input className={input} value={stackText} onChange={e => setStackText(e.target.value)} /></Field>
        <Field name="Live site URL"><input type="url" className={input} value={form.liveUrl} onChange={e => set("liveUrl", e.target.value)} /></Field>
        <Field name="Code (GitHub) URL"><input type="url" className={input} value={form.githubUrl} onChange={e => set("githubUrl", e.target.value)} /></Field>
        <Field name="Status label" hint='Shown on confidential envelopes, e.g. "Coming 2027"'><input className={input} value={form.status} onChange={e => set("status", e.target.value)} /></Field>
        <div className="flex flex-wrap items-end gap-6 pb-2">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={e => set("published", e.target.checked)} />Published</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.confidential} onChange={e => set("confidential", e.target.checked)} />Confidential (envelope, no case study)</label>
        </div>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-3 font-mono text-xs uppercase tracking-widest text-orange">Screenshots (Fig. 1, 2…)</legend>
        {form.images.map((image, i) => (
          <div key={`${image.src}-${i}`} className="grid gap-3 rounded-lg border border-white/10 p-3 sm:grid-cols-[120px_1fr_auto]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image.src} alt="" className="aspect-[4/3] w-full rounded bg-white/5 object-cover" />
            <div className="grid gap-2">
              <p className="truncate font-mono text-xs text-muted">{image.src}</p>
              <Field name={`Caption (Fig. ${i + 1} — …)`}><input className={input} value={image.caption} onChange={e => setItem("images", i, { caption: e.target.value })} /></Field>
              <Field name="Alt text"><input className={input} value={image.alt} onChange={e => setItem("images", i, { alt: e.target.value })} /></Field>
            </div>
            <div className="flex gap-1 sm:flex-col">
              <button type="button" aria-label="Move up" className={button} disabled={i === 0} onClick={() => set("images", move(form.images, i, i - 1))}><ArrowUp className="h-4 w-4" /></button>
              <button type="button" aria-label="Move down" className={button} disabled={i === form.images.length - 1} onClick={() => set("images", move(form.images, i, i + 1))}><ArrowDown className="h-4 w-4" /></button>
              <button type="button" aria-label="Remove" className={button} onClick={() => set("images", form.images.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
        <div className="flex flex-wrap items-end gap-3">
          <label className={`${button} cursor-pointer`}>
            <Upload className="h-4 w-4" />{uploading ? "Uploading…" : "Upload images"}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple className="sr-only" disabled={uploading}
              onChange={e => { upload([...e.target.files]); e.target.value = ""; }} />
          </label>
          <div className="flex min-w-64 flex-1 gap-2">
            <input className={input} placeholder="/images/projects/slug-2.jpg or https://…" value={newImage} onChange={e => setNewImage(e.target.value)} />
            <button type="button" className={button} disabled={!newImage.trim()}
              onClick={() => { set("images", [...form.images, { src: newImage.trim(), caption: "", alt: "" }]); setNewImage(""); }}>Add</button>
          </div>
        </div>
      </fieldset>

      <fieldset className="grid gap-4">
        <legend className="mb-3 font-mono text-xs uppercase tracking-widest text-orange">Case study (empty sections are hidden)</legend>
        <Field name="1. The problem"><textarea rows={4} className={input} value={form.problem} onChange={e => set("problem", e.target.value)} /></Field>
        <Field name="2. Goal"><textarea rows={3} className={input} value={form.goal} onChange={e => set("goal", e.target.value)} /></Field>
        <div>
          <span className={label}>3. Process steps</span>
          <div className="mt-1 grid gap-2">
            {form.process.map((item, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[180px_1fr_auto]">
                <input required className={input} placeholder="Research" value={item.step} onChange={e => setItem("process", i, { step: e.target.value })} />
                <input className={input} placeholder="What happened in this step (optional)" value={item.text} onChange={e => setItem("process", i, { text: e.target.value })} />
                <div className="flex gap-1">
                  <button type="button" aria-label="Move up" className={button} disabled={i === 0} onClick={() => set("process", move(form.process, i, i - 1))}><ArrowUp className="h-4 w-4" /></button>
                  <button type="button" aria-label="Remove step" className={button} onClick={() => set("process", form.process.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <button type="button" className={button} onClick={() => set("process", [...form.process, { step: "", text: "" }])}><Plus className="h-4 w-4" />Add step</button>
              {!form.process.length && (
                <button type="button" className={button}
                  onClick={() => set("process", ["Research", "Wireframes", "UI design", "Build", "Launch"].map(step => ({ step, text: "" })))}>
                  Use Research → Launch
                </button>
              )}
            </div>
          </div>
        </div>
        <Field name="4. The solution"><textarea rows={5} className={input} value={form.solution} onChange={e => set("solution", e.target.value)} /></Field>
        <Field name="5. Results" hint="One result per line. Only real, verifiable results."><textarea rows={4} className={input} value={resultsText} onChange={e => setResultsText(e.target.value)} /></Field>
        <Field name="6. What I learned"><textarea rows={4} className={input} value={form.learned} onChange={e => set("learned", e.target.value)} /></Field>
      </fieldset>

      {error && <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      <div className="flex gap-3">
        <button disabled={busy || uploading} className="rounded-lg bg-orange px-5 py-3 font-bold text-black disabled:opacity-50">{busy ? "Saving…" : "Save submission"}</button>
        <button type="button" onClick={onCancel} className={button}>Cancel</button>
      </div>
    </form>
  );
}

export default function AdminSubmissionsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function load() {
    const res = await listSubmissionsAction();
    if (res.success) setItems(res.data);
    else setError(res.error);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);

  async function run(action, done) {
    setError("");
    setMessage("");
    const res = await action();
    if (res.success) { setMessage(done || res.message); await load(); }
    else setError(res.error);
  }

  async function reorder(from, to) {
    const next = move(items, from, to);
    setItems(next);
    await run(() => reorderSubmissionsAction(next.map(item => item.id)));
  }

  if (editing) {
    return (
      <div className="mx-auto max-w-4xl">
        <Editor initial={editing} onCancel={() => setEditing(null)}
          onSaved={async msg => { setEditing(null); setMessage(`${msg} The site has been revalidated.`); await load(); }} />
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Submissions</h1>
          <p className="mt-1 text-sm text-muted">The projects in the #submissions file and on /work/[slug], in this order.</p>
        </div>
        <button onClick={() => setEditing({ ...empty, no: String(items.length + 2).padStart(2, "0") })} className={button}><Plus className="h-4 w-4" />New submission</button>
      </div>
      {message && <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-300">{message}</p>}
      {error && <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {loading ? <p className="text-muted">Loading…</p> : !items.length ? (
        <p className="rounded-lg border border-white/10 p-6 text-sm text-muted">
          No submissions in the database yet. Run migration 06 and <code>npm run seed:content</code>. Until then the site shows content/projects.js.
        </p>
      ) : (
        <ol className="grid gap-2">
          {items.map((item, i) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-white/[.02] p-3">
              <div className="flex flex-col">
                <button aria-label={`Move ${item.title} up`} className="p-1 text-muted hover:text-orange disabled:opacity-30" disabled={i === 0} onClick={() => reorder(i, i - 1)}><ArrowUp className="h-4 w-4" /></button>
                <button aria-label={`Move ${item.title} down`} className="p-1 text-muted hover:text-orange disabled:opacity-30" disabled={i === items.length - 1} onClick={() => reorder(i, i + 1)}><ArrowDown className="h-4 w-4" /></button>
              </div>
              <span className="w-8 font-mono text-sm text-muted">{item.no}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{item.title}</p>
                <p className="truncate font-mono text-xs text-muted">/work/{item.slug}{item.confidential ? " · confidential" : ""}</p>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={item.published}
                  onChange={e => run(() => setSubmissionPublishedAction(item.id, e.target.checked))} />
                {item.published ? "Published" : "Draft"}
              </label>
              {!item.confidential && item.published && (
                <a href={`/work/${item.slug}`} target="_blank" rel="noopener noreferrer" className={button} aria-label={`View ${item.title}`}><ExternalLink className="h-4 w-4" /></a>
              )}
              <button className={button} onClick={() => setEditing(item)}><Pencil className="h-4 w-4" />Edit</button>
              <button className={button} aria-label={`Delete ${item.title}`}
                onClick={() => confirm(`Delete "${item.title}"? This cannot be undone.`) && run(() => deleteSubmissionAction(item.id))}>
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
