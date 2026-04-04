import { useEffect, useState } from 'react';
import { fetchDownloadLink, fetchFiles } from '../api';
import FileTable from '../components/FileTable';

function Files({ refreshKey }) {
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeDownload, setActiveDownload] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const loadFiles = async () => {
      setIsLoading(true);
      setError('');

      try {
        const response = await fetchFiles();
        setFiles(response.data.files || []);
      } catch (err) {
        setError(err.response?.data?.error || 'Unable to load files right now.');
      } finally {
        setIsLoading(false);
      }
    };

    loadFiles();
  }, [refreshKey, reloadToken]);

  const handleDownload = async (fileId) => {
    setActiveDownload(fileId);
    setError('');

    try {
      const response = await fetchDownloadLink(fileId);
      window.open(response.data.download_url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to generate a download link.');
    } finally {
      setActiveDownload('');
    }
  };

  return (
    <section className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-soft backdrop-blur">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-white">Stored files</h2>
          <p className="mt-2 text-sm text-slate-300">
            Every row is backed by Firestore metadata and a Firebase Storage object.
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

      {error ? <p className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p> : null}

      <FileTable files={files} isLoading={isLoading} onDownload={handleDownload} activeDownload={activeDownload} />
    </section>
  );
}

export default Files;
