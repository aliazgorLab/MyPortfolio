"use client";

import { useState } from "react";
import { studioDefaults } from "@/data/studio";
import { updateSiteSettingAction } from "@/lib/actions/settings";

const inputClass = "w-full mt-1 rounded-lg bg-black/40 border border-white/20 p-3 text-sm";

export default function StudioSettings({ initial }) {
  const [studio, setStudio] = useState(() => ({ ...studioDefaults, ...initial }));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const update = (key, value) => setStudio(s => ({ ...s, [key]: value }));
  function editStage(index, key, value) {
    update("stages", studio.stages.map((s, i) => i === index ? { ...s, [key]: value } : s));
  }
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const result = await updateSiteSettingAction({ key: "landing_studio", value: studio, is_public: true });
      setMessage(result.success ? "Landing page updated." : result.error);
    } finally { setBusy(false); }
  }
  return <form onSubmit={save} className="grid gap-5 p-6 rounded-2xl border border-white/10">
    <h2 className="text-2xl font-bold">Landing page studio</h2>
    <p>Use a public image URL or a path from the media library.</p>
    {Object.entries({ heroImage: "Hero image", portrait: "Portrait", workflowTitle: "Workflow heading", workflowProject: "Workflow case study slug" }).map(([key, label]) =>
      <label key={key}>{label}<input className={inputClass} value={studio[key]} required={key !== "workflowProject"} onChange={e => update(key, e.target.value)} /></label>)}
    {studio.stages.map((stage, i) => <fieldset key={i} className="grid gap-3 border border-white/15 rounded-lg p-4">
      <legend>Stage {i + 1}</legend>
      {Object.entries({ title: "Stage name", detail: "Description", image: "Stage image (optional)" }).map(([key, label]) =>
        <label key={key}>{label}<input required={key !== "image"} className={inputClass} value={stage[key]} onChange={e => editStage(i, key, e.target.value)} /></label>)}
      <button type="button" onClick={() => update("stages", studio.stages.filter((_, index) => index !== i))}>Remove stage</button>
    </fieldset>)}
    <button type="button" onClick={() => update("stages", [...studio.stages, { title: "", detail: "", image: "" }])}>+ Add stage</button>
    <button disabled={busy} className="rounded-lg bg-orange text-black p-3 font-bold">{busy ? "Saving…" : "Save landing page"}</button>
    <p role="status">{message}</p>
  </form>;
}
