import { useEffect, useMemo, useState } from 'react';
import { fetchDownloadLink, fetchDownloads, fetchFiles, fetchMyFiles } from '../api';
import FileTable from '../components/FileTable';
import ActivityList from '../components/ActivityList';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

function Files({ refreshKey }) {
  const [sharedFiles, setSharedFiles] = useState([]);
  const [myFiles, setMyFiles] = useState([]);
  const [downloads, setDownloads] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeDownload, setActiveDownload] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const loadDashboard = async () => {
      setIsLoading(true);
      setError('');

      try {
        const [sharedFilesResponse, myFilesResponse, downloadsResponse] = await Promise.all([
          fetchFiles(),
          fetchMyFiles(),
          fetchDownloads(),
        ]);
        setSharedFiles(sharedFilesResponse.data.files || []);
        setMyFiles(myFilesResponse.data.files || []);
        setDownloads(downloadsResponse.data.downloads || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Unable to load your dashboard right now.');
      } finally {
        setIsLoading(false);
      }
    };

    loadDashboard();
  }, [refreshKey, reloadToken]);

  const handleDownload = async (fileId) => {
    setActiveDownload(fileId);
    setError('');

    try {
      const response = await fetchDownloadLink(fileId);
      window.open(response.data.download_url, '_blank', 'noopener,noreferrer');
      setReloadToken((current) => current + 1);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to generate a download link.');
    } finally {
      setActiveDownload('');
    }
  };

  const stats = useMemo(() => {
    const uploadedBytes = myFiles.reduce((total, file) => total + (file.size || 0), 0);
    return [
      { label: 'Files uploaded', value: String(myFiles.length) },
      { label: 'Shared library', value: String(sharedFiles.length) },
      { label: 'Downloads logged', value: String(downloads.length) },
      { label: 'Storage used', value: formatBytes(uploadedBytes) },
    ];
  }, [downloads.length, myFiles, sharedFiles.length]);

  return (
    <section className="space-y-6">
      <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-soft backdrop-blur">
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-semibold text-white">My dashboard</h2>
            <p className="mt-2 text-sm text-slate-300">
              Review the files you uploaded and every download you triggered from your account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReloadToken((current) => current + 1)}
            className="rounded-full border border-white/10 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-brand-400/40 hover:text-white"
          >
            Refresh
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-3xl border border-white/10 bg-slate-950/60 p-5">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-400">{stat.label}</p>
              <p className="mt-3 text-3xl font-bold text-white">{stat.value}</p>
            </div>
          ))}
        </div>
      </div>

      {error ? <p className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p> : null}

      <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-soft backdrop-blur">
        <div className="mb-4">
          <h3 className="text-xl font-semibold text-white">Shared file library</h3>
          <p className="mt-2 text-sm text-slate-300">Browse every file uploaded by signed-in users and download what you need.</p>
        </div>
        <FileTable
          files={sharedFiles}
          isLoading={isLoading}
          onDownload={handleDownload}
          activeDownload={activeDownload}
          showUploader
          emptyMessage="No files are available in the shared library yet."
        />
      </div>

      <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-soft backdrop-blur">
        <div className="mb-4">
          <h3 className="text-xl font-semibold text-white">My uploaded files</h3>
          <p className="mt-2 text-sm text-slate-300">Your personal upload record stays here with size and upload time details.</p>
        </div>
        <FileTable
          files={myFiles}
          isLoading={isLoading}
          onDownload={handleDownload}
          activeDownload={activeDownload}
          emptyMessage="You have not uploaded any files yet."
        />
      </div>

      <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-soft backdrop-blur">
        <div className="mb-4">
          <h3 className="text-xl font-semibold text-white">My download history</h3>
          <p className="mt-2 text-sm text-slate-300">Each download is recorded so you can track which files you have already pulled.</p>
        </div>
        <ActivityList items={downloads} isLoading={isLoading} />
      </div>
    </section>
  );
}

export default Files;
