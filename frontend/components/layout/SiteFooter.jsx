"use client";

import { useEffect, useState } from "react";

const clockFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

/** Live HH:MM in Asia/Dhaka. Empty until mounted so server and client markup match. */
function DhakaClock() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, 10_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <time dateTime={now?.toISOString()} className="tabular-nums" suppressHydrationWarning>
      {now ? clockFormat.format(now) : "--:--"}
    </time>
  );
}

const links = [
  ["Submissions", "#submissions"],
  ["Lab Report", "#lab-report"],
  ["Lab Index", "#lab-index"],
  ["Submit", "#submit"],
];

export default function SiteFooter({ profile }) {
  const linkClass = "inline-flex min-h-11 items-center underline-offset-4 hover:text-paper hover:underline focus-visible:text-paper";
  return (
    <footer className="bg-desk px-4 pb-6 font-mono text-[12px] text-muted sm:px-8">
      <div className="mx-auto max-w-[1320px] border-t border-white/15 pt-5">
        <div className="grid gap-2 sm:grid-cols-3 sm:items-center">
          <p className="m-0 text-paper">{profile.signature} — Portfolio {profile.portfolioYear}</p>
          <p className="m-0 sm:text-center">{profile.location} — <DhakaClock /></p>
          <p className="m-0 uppercase tracking-[0.14em] sm:text-right">Page 05 of 05</p>
        </div>
        <nav aria-label="Footer" className="mt-3">
          <ul className="flex flex-wrap gap-x-5">
            {links.map(([name, href]) => (
              <li key={href}><a className={linkClass} href={href}>{name}</a></li>
            ))}
            <li>
              <span className="inline-flex min-h-11 cursor-not-allowed items-center gap-1.5 text-muted" aria-disabled="true">
                Exhibition <span className="text-[10px] uppercase tracking-[0.14em]">(coming soon)</span>
              </span>
            </li>
          </ul>
        </nav>
      </div>
    </footer>
  );
}
