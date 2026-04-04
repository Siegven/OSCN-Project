import FileUpload from '../components/FileUpload';

function Upload({ onUploadSuccess }) {
  return (
    <section className="grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
      <FileUpload onUploadSuccess={onUploadSuccess} />

      <aside className="rounded-3xl border border-white/10 bg-slate-900/60 p-6 shadow-soft backdrop-blur">
        <h2 className="text-xl font-semibold text-white">How it works</h2>
        <div className="mt-5 space-y-4 text-sm leading-6 text-slate-300">
          <p>1. Choose any file from your device.</p>
          <p>2. The backend streams it to Firebase Storage.</p>
          <p>3. Metadata is stored in Firestore for quick listing.</p>
          <p>4. Download buttons generate fresh signed links on demand.</p>
        </div>
      </aside>
    </section>
  );
}

export default Upload;
