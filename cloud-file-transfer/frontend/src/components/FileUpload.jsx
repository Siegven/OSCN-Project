import { useState } from 'react';
import { uploadFile } from '../api';

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / 1024 ** exponent;
  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

function FileUpload({ onUploadSuccess }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleFileChange = (event) => {
    const [file] = event.target.files || [];
    setSelectedFile(file || null);
    setProgress(0);
    setMessage('');
    setError('');
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Select a file before uploading.');
      return;
    }

    setIsUploading(true);
    setProgress(0);
    setMessage('');
    setError('');

    try {
      const response = await uploadFile(selectedFile, (event) => {
        if (!event.total) return;
        setProgress(Math.round((event.loaded * 100) / event.total));
      });

      setMessage(response.data.message || 'Upload complete.');
      setSelectedFile(null);
      setProgress(100);
      const input = document.getElementById('file-input');
      if (input) input.value = '';
      onUploadSuccess?.(response.data.file);
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-soft backdrop-blur">
      <h2 className="text-2xl font-semibold text-white">Upload a new file</h2>
      <p className="mt-2 text-sm text-slate-300">
        Your file will be saved to Firebase Storage and linked to your Google account in Firestore.
      </p>

      <div className="mt-8 rounded-3xl border border-dashed border-brand-400/40 bg-brand-500/5 p-6">
        <label htmlFor="file-input" className="mb-3 block text-sm font-medium text-slate-200">
          Choose file
        </label>
        <input
          id="file-input"
          type="file"
          onChange={handleFileChange}
          className="block w-full rounded-2xl border border-white/10 bg-slate-950/70 px-4 py-3 text-sm text-slate-200 file:mr-4 file:rounded-full file:border-0 file:bg-brand-500 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-brand-600"
        />

        {selectedFile ? (
          <div className="mt-4 rounded-2xl border border-white/10 bg-slate-950/60 p-4 text-sm text-slate-300">
            <p className="font-medium text-white">{selectedFile.name}</p>
            <p className="mt-1">{formatBytes(selectedFile.size)}</p>
          </div>
        ) : null}

        <button
          type="button"
          onClick={handleUpload}
          disabled={isUploading}
          className="mt-6 inline-flex items-center justify-center rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isUploading ? 'Uploading...' : 'Upload file'}
        </button>
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between text-xs uppercase tracking-[0.25em] text-slate-400">
          <span>Upload progress</span>
          <span>{progress}%</span>
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-800">
          <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-emerald-400" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {message ? <p className="mt-4 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{message}</p> : null}
      {error ? <p className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</p> : null}
    </div>
  );
}

export default FileUpload;
