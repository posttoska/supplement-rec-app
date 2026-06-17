type Props = {
  title: string;
  path: string;
  hour: string;
  description?: string;
};

/**
 * Placeholder rendered by every not-yet-built route. Lets us click through the
 * full sitemap on Hour 2 and see which hour will fill each page in.
 */
export function RouteStub({ title, path, hour, description }: Props) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
        {hour}
      </span>
      <h1 className="mt-4 text-3xl font-semibold text-slate-900">{title}</h1>
      <p className="mt-1 font-mono text-sm text-slate-500">{path}</p>
      {description && (
        <p className="mt-6 text-slate-700 leading-relaxed">{description}</p>
      )}
      <p className="mt-10 text-sm text-slate-400">
        This page is a stub. Real implementation lands in {hour}.
      </p>
    </div>
  );
}
