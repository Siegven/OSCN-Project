import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import Upload from './pages/Upload';
import Files from './pages/Files';
import { auth, googleProvider } from './firebase';

const tabs = [
  { id: 'upload', label: 'Upload Files' },
  { id: 'dashboard', label: 'My Dashboard' },
];

function LoginScreen({ onSignIn, authError, isSigningIn }) {
  return (
    <div className="min-h-screen px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-5xl flex-col gap-8 lg:flex-row lg:items-stretch">
        <section className="flex-1 rounded-[2rem] border border-white/10 bg-white/5 p-8 shadow-soft backdrop-blur sm:p-10">
          <p className="inline-flex rounded-full border border-brand-400/30 bg-brand-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-brand-100">
            Cloud File Transfer System
          </p>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl">
            Private cloud transfers with your Google identity built in.
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-300">
            Sign in once to upload files, generate secure download links, and keep a personal timeline of everything you have uploaded or downloaded.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 text-sm text-slate-300">
            <span className="rounded-full border border-white/10 bg-slate-900/70 px-4 py-2">Google Sign-In</span>
            <span className="rounded-full border border-white/10 bg-slate-900/70 px-4 py-2">Firebase Storage</span>
            <span className="rounded-full border border-white/10 bg-slate-900/70 px-4 py-2">Per-user dashboard</span>
          </div>
        </section>

        <aside className="w-full rounded-[2rem] border border-white/10 bg-slate-900/70 p-8 shadow-soft backdrop-blur lg:max-w-md">
          <h2 className="text-2xl font-semibold text-white">Sign in to continue</h2>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Use your Google account to unlock your personal workspace. Only your own files and download history will appear in the dashboard.
          </p>
          <button
            type="button"
            onClick={onSignIn}
            disabled={isSigningIn}
            className="mt-8 inline-flex w-full items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-900 shadow-lg hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSigningIn ? 'Connecting...' : 'Sign in with Google'}
          </button>
          {authError ? <p className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{authError}</p> : null}
        </aside>
      </div>
    </div>
  );
}

function App() {
  const [activeTab, setActiveTab] = useState('upload');
  const [refreshKey, setRefreshKey] = useState(0);
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthLoading(false);
      setAuthError('');
      if (nextUser) {
        await nextUser.getIdToken();
      }
    });

    return () => unsubscribe(); // Cleanup function to unsubscribe from the auth state change listener
  }, []);

  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError('');

    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(error.message || 'Unable to sign in with Google right now.');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setActiveTab('upload');
  };

  const page = useMemo(() => {
    if (activeTab === 'dashboard') {
      return <Files refreshKey={refreshKey} />;
    }

    return (
      <Upload
        onUploadSuccess={() => {
          setRefreshKey((current) => current + 1);
          setActiveTab('dashboard');
        }}
      />
    );
  }, [activeTab, refreshKey]);

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 text-slate-200">
        <div className="rounded-3xl border border-white/10 bg-slate-900/70 px-6 py-5 text-sm shadow-soft backdrop-blur">
          Checking your Google session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onSignIn={handleGoogleSignIn} authError={authError} isSigningIn={isSigningIn} />;
  }

  return (
    <div className="min-h-screen px-4 py-8 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-10 rounded-3xl border border-white/10 bg-white/5 p-6 shadow-soft backdrop-blur sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="mb-3 inline-flex rounded-full border border-brand-400/30 bg-brand-500/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-brand-100">
                Cloud File Transfer System
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-white sm:text-5xl">
                Hi, {user.displayName?.split(' ')[0] || 'there'}.
              </h1>
              <p className="mt-4 max-w-2xl text-sm text-slate-300 sm:text-base">
                This is your secure transfer dashboard. Upload files, revisit your personal file library, and review your download activity anytime.
              </p>
            </div>

            <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-slate-950/60 p-4 sm:flex-row sm:items-center sm:justify-between lg:min-w-[320px]">
              <div className="flex items-center gap-3">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'Profile'} className="h-14 w-14 rounded-2xl border border-white/10 object-cover" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-brand-500/20 text-lg font-bold text-white">
                    {(user.displayName || user.email || 'U').slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-sm text-slate-400">Signed in as</p>
                  <p className="text-base font-semibold text-white">{user.displayName}</p>
                  <p className="text-sm text-slate-300">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-full border border-white/10 bg-slate-900/70 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-brand-400/40 hover:text-white"
              >
                Sign out
              </button>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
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
        </header>

        {page}
      </div>
    </div>
  );
}

export default App;