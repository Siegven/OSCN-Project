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

function FileTable({ files, isLoading, onDownload, activeDownload, showUploader = false, emptyMessage = 'No files uploaded yet.' }) {
  if (isLoading) {
    return <p className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-10 text-center text-sm text-slate-300">Loading files...</p>;
  }

  if (!files.length) {
    return <p className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-10 text-center text-sm text-slate-300">{emptyMessage}</p>;
  }

  return (
    <div className="space-y-4">
      <div className="hidden overflow-hidden rounded-3xl border border-white/10 md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-white/10 bg-slate-950/50">
            <thead className="bg-white/5 text-left text-xs uppercase tracking-[0.25em] text-slate-400">
              <tr>
                <th className="px-6 py-4">Filename</th>
                {showUploader ? <th className="px-6 py-4">Uploaded by</th> : null}
                <th className="px-6 py-4">Size</th>
                <th className="px-6 py-4">Upload time</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10 text-sm text-slate-200">
              {files.map((file) => (
                <tr key={file.id} className="hover:bg-white/5">
                  <td className="px-6 py-4 font-medium text-white">{file.filename}</td>
                  {showUploader ? <td className="px-6 py-4">{file.uploaded_by?.name || file.uploaded_by?.email || 'Unknown user'}</td> : null}
                  <td className="px-6 py-4">{formatBytes(file.size)}</td>
                  <td className="px-6 py-4">{formatDate(file.uploaded_at)}</td>
                  <td className="px-6 py-4 text-right">
                    <button
                      type="button"
                      onClick={() => onDownload(file.id)}
                      disabled={activeDownload === file.id}
                      className="rounded-full bg-brand-500 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                      {activeDownload === file.id ? 'Preparing...' : 'Download'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 md:hidden">
        {files.map((file) => (
          <article key={file.id} className="rounded-3xl border border-white/10 bg-slate-950/60 p-4">
            <p className="text-base font-semibold text-white">{file.filename}</p>
            <div className="mt-3 grid gap-2 text-sm text-slate-300">
              {showUploader ? <p><span className="text-slate-400">Uploaded by:</span> {file.uploaded_by?.name || file.uploaded_by?.email || 'Unknown user'}</p> : null}
              <p><span className="text-slate-400">Size:</span> {formatBytes(file.size)}</p>
              <p><span className="text-slate-400">Uploaded:</span> {formatDate(file.uploaded_at)}</p>
            </div>
            <button
              type="button"
              onClick={() => onDownload(file.id)}
              disabled={activeDownload === file.id}
              className="mt-4 w-full rounded-full bg-brand-500 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-600 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {activeDownload === file.id ? 'Preparing...' : 'Download'}
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}

export default FileTable;
