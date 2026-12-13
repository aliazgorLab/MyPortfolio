export default function SubmissionNav({ sections, openedFor }) {
  const linkClass = "inline-flex min-h-11 items-center hover:text-white focus-visible:text-white";
  return (
    <nav aria-label="Main navigation" className="fixed inset-x-0 top-0 z-40 flex flex-wrap items-center justify-between gap-x-6 border-b border-line bg-desk px-4 py-1 font-mono text-[13px] text-muted sm:px-8 sm:py-2">
      <div className="flex min-w-0 max-w-full items-center gap-3">
        <a href="#hero" className={`${linkClass} shrink-0`}>Ali Azgor</a>
        <span aria-live="polite" className="truncate text-[10px]">{openedFor && `File opened for: ${openedFor}`}</span>
      </div>
      <ul className="ml-auto flex flex-wrap justify-end gap-x-3 sm:gap-x-6">
        {sections.map(({ id, name }) => (
          <li key={id}><a className={linkClass} href={`#${id}`}>{name}</a></li>
        ))}
      </ul>
    </nav>
  );
}
