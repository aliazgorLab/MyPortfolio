"use client";

import { useEffect, useState } from "react";
import { listMessagesAction, setMessageReadAction } from "@/lib/actions/messages";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka",
});

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);

  async function load() {
    setError("");
    const res = await listMessagesAction();
    if (res.success) setMessages(res.data);
    else setError(res.error);
  }
  useEffect(() => { load(); }, []);

  async function toggleRead(message) {
    setPending(message.id);
    const res = await setMessageReadAction(message.id, !message.read);
    setPending(null);
    if (!res.success) return setError(res.error);
    setMessages(list => list.map(m => (m.id === message.id ? { ...m, read: !m.read } : m)));
  }

  if (!messages) return <p className="text-muted">{error || "Loading…"}</p>;
  const unread = messages.filter(m => !m.read).length;
  const shown = filter === "unread" ? messages.filter(m => !m.read) : messages;

  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Messages</h1>
          <p className="mt-1 text-sm text-muted">From the Submission slip on the home page. {unread} unread of {messages.length}.</p>
        </div>
        <div className="flex gap-2 text-sm">
          {["all", "unread"].map(value => (
            <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
              className={`rounded-lg border px-3 py-2 capitalize ${filter === value ? "border-orange text-orange" : "border-white/20 text-muted"}`}>
              {value}
            </button>
          ))}
          <button type="button" onClick={load} className="rounded-lg border border-white/20 px-3 py-2 text-muted hover:text-white">Refresh</button>
        </div>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
      {shown.length === 0 && <p className="rounded-lg border border-white/10 p-6 text-center text-sm text-muted">No {filter === "unread" ? "unread " : ""}messages.</p>}

      <ul className="grid gap-3">
        {shown.map(message => (
          <li key={message.id} className={`rounded-lg border p-4 ${message.read ? "border-white/10" : "border-orange/50 bg-orange/5"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-bold">
                  {!message.read && <span className="mr-2 inline-block h-2 w-2 rounded-full bg-orange align-middle" aria-label="Unread" />}
                  {message.name} <span className="font-normal text-muted">· {message.subject}</span>
                </p>
                <a href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}`}
                  className="break-all text-sm text-orange underline-offset-2 hover:underline">{message.email}</a>
                <p className="mt-0.5 font-mono text-xs text-muted">{dateFormat.format(new Date(message.created_at))}</p>
              </div>
              <button type="button" disabled={pending === message.id} onClick={() => toggleRead(message)}
                className="shrink-0 rounded-lg border border-white/20 px-3 py-1.5 text-xs disabled:opacity-50">
                {message.read ? "Mark unread" : "Mark as read"}
              </button>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{message.message}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
