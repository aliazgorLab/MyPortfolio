export const sections = [
  { id: "hero", name: "Hero" },
  { id: "submissions", name: "Submissions" },
  { id: "lab-report", name: "Lab Report" },
  { id: "lab-index", name: "Lab Index" },
  { id: "submit", name: "Submit" },
];

export function PlaceholderSection({ id, name }) {
  const Heading = id === "hero" ? "h1" : "h2";
  return (
    <section id={id} aria-labelledby={`${id}-label`} className="grid min-h-svh w-full place-items-center border-b border-line">
      <Heading id={`${id}-label`} className="font-mono text-xs uppercase tracking-widest text-muted">
        {name}
      </Heading>
    </section>
  );
}
