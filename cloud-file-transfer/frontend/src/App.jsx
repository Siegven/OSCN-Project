import { useMemo, useState } from 'react';
import Upload from './pages/Upload';
import Files from './pages/Files';

const tabs = [
  { id: 'upload', label: 'Upload Files' },
  { id: 'files', label: 'Browse Files' },
];

function App() {
  const [activeTab, setActiveTab] = useState('upload');
  const [refreshKey, setRefreshKey] = useState(0);

  const page = useMemo(() => {
    if (activeTab === 'files') {
      return <Files refreshKey={refreshKey} />;
    }

    return (
      <Upload
        onUploadSuccess={() => {
          setRefreshKey((current) => current + 1);
          setActiveTab('files');
        }}
      />
    );
  }, [activeTab, refreshKey]);

  return (
    <div className="min-h-screen px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 rounded-3xl border border-white/10 bg-white/5 p-8 shadow-soft backdrop-blur">
          <p className="mb-3 inline-flex rounded-full border border-brand-400/30 bg-brand-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-brand-100">
            Cloud File Transfer System
          </p>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl">
                Secure file uploads with Firebase-backed delivery.
              </h1>
              <p className="mt-4 max-w-2xl text-sm text-slate-300 sm:text-base">
                Upload files to Firebase Storage, track metadata in Firestore, and share time-limited download links from one clean interface.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              {tabs.map((tab) => {
                const isActive = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-full px-5 py-3 text-sm font-semibold ${
                      isActive
                        ? 'bg-brand-500 text-white shadow-lg shadow-brand-500/30'
                        : 'border border-white/10 bg-slate-900/70 text-slate-300 hover:border-brand-400/40 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </header>

        {page}
      </div>
    </div>
  );
}

export default App;
