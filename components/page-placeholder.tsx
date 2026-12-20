export function PagePlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <section className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="mt-1 text-muted">{description}</p>
      <div className="mt-8 rounded-2xl border border-dashed border-border bg-surface p-10 text-center text-sm text-muted">
        Bu bölüm yakında burada olacak.
      </div>
    </section>
  );
}
