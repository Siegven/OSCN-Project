function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

function formatDate(value) {
  if (!value) return 'Pending timestamp';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function ActivityList({ items, isLoading }) {
  if (isLoading) {
    return <p className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-10 text-center text-sm text-slate-300">Loading download history...</p>;
  }

  if (!items.length) {
    return <p className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-10 text-center text-sm text-slate-300">No downloads logged yet.</p>;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {items.map((item) => (
        <article key={item.id} className="rounded-3xl border border-white/10 bg-slate-950/60 p-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-base font-semibold text-white">{item.filename}</p>
              <p className="mt-1 text-sm text-slate-400">Downloaded {formatDate(item.downloaded_at)}</p>
            </div>
            <span className="rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200">
              Pulled
            </span>
          </div>
          <div className="mt-4 text-sm text-slate-300">
            <p><span className="text-slate-400">File size:</span> {formatBytes(item.size)}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

export default ActivityList;
