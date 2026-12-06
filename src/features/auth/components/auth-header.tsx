export function AuthHeader({ title, subtitle }: { title: string; subtitle?: React.ReactNode }) {
  return (
    <header className="mb-8">
      <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900 dark:text-white">{title}</h1>
      {subtitle && <p className="mt-2 text-ink-600 dark:text-ink-300">{subtitle}</p>}
    </header>
  );
}
