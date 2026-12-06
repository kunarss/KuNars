import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { createClient, type Session } from '@supabase/supabase-js';
import googleMark from './google-g.png';
import './styles.css';
import { Appearance, useAppearance } from './appearance';
import { lazy, Suspense } from 'react';
import { rememberDiscussion } from './discussion-link';
const Workspace=lazy(()=>import('./workspace').then(m=>({default:m.Workspace})));
rememberDiscussion();

type Mode = 'signup' | 'login' | 'forgot' | 'recovery';
type Feedback = { kind: 'info' | 'error'; text: string };

const home = window.location.origin + '/';
const projectUrl = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const callbackError = [window.location.search.slice(1), window.location.hash.slice(1)]
  .some(part => new URLSearchParams(part).has('error'));

function connect() {
  if (!projectUrl || !publishableKey) return null;
  try {
    // The default client settings keep v0.1's persisted sessions and callback handling.
    return createClient(projectUrl, publishableKey);
  } catch {
    return null;
  }
}
const db = connect();

const screens: Record<Mode, { title: string; intro: string; submit: string }> = {
  signup: {
    title: 'Create an account',
    intro: 'Open your study notebook and join nursing discussions.',
    submit: 'Create account',
  },
  login: {
    title: 'Welcome back',
    intro: 'Log in to your KuNars account.',
    submit: 'Log in',
  },
  forgot: {
    title: 'Reset your password',
    intro: 'Enter your account email to request a reset link.',
    submit: 'Send reset link',
  },
  recovery: {
    title: 'Choose a new password',
    intro: 'Use at least 8 characters for your new password.',
    submit: 'Save password',
  },
};

function NotebookCover() {
  return (
    <aside className="notebook" aria-label="KuNars study notebook">
      <span className="cover-brand">KuNars</span>
      <p className="cover-title">The nursing<br />study <em>notebook.</em></p>
      <p className="cover-caption">For nursing students in the Philippines</p>
    </aside>
  );
}

function App() {
  const appearance = useAppearance();
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const [mode, setMode] = useState<Mode>('signup');
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!db);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(
    callbackError ? { kind: 'error', text: 'That sign-in link could not be completed. Try signing in again or request a fresh reset link.' } : null
  );
  const pending = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const previousScreen = useRef<string | null>(null);
  const welcome = Boolean(session) && mode !== 'recovery';
  const screen = screens[mode];
  const currentScreen = ready ? (welcome ? 'welcome' : mode) : 'loading';
  const title = ready ? (welcome ? 'Welcome to KuNars' : screen.title) : 'Opening KuNars';
  const standard = mode === 'signup' || mode === 'login';

  useEffect(() => {
    if (!db) return;
    const { data: { subscription } } = db.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      setReady(true);
      if (event === 'PASSWORD_RECOVERY') {
        setMode('recovery');
        setFeedback(null);
        setShow(false);
      } else if (event === 'SIGNED_OUT') {
        setMode('login');
        setFeedback(null);
        setShow(false);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    document.title = title + ' · KuNars';
    if (previousScreen.current && previousScreen.current !== 'loading' && previousScreen.current !== currentScreen) {
      heading.current?.focus({ preventScroll: true });
    }
    previousScreen.current = currentScreen;
  }, [currentScreen, title]);

  function change(nextMode: Mode) {
    setMode(nextMode);
    setFeedback(null);
    setShow(false);
  }

  async function run(action: () => Promise<void>) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setFeedback(null);
    try {
      await action();
    } catch (error) {
      setFeedback({ kind: 'error', text: error instanceof Error ? error.message : 'Something went wrong. Please try again.' });
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db) return;
    const client = db;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get('email') ?? '').trim();
    const password = String(fields.get('password') ?? '');

    void run(async () => {
      switch (mode) {
        case 'signup': {
          const { data, error } = await client.auth.signUp({
            email, password,
            options: { emailRedirectTo: home, data: { full_name: String(fields.get('name') ?? '').trim() } },
          });
          if (error) throw error;
          if (!data.session) setFeedback({ kind: 'info', text: 'Check your email to confirm your account.' });
          break;
        }
        case 'login': {
          const { error } = await client.auth.signInWithPassword({ email, password });
          if (error) throw error;
          break;
        }
        case 'forgot': {
          const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: home });
          if (error) throw error;
          setFeedback({ kind: 'info', text: 'If the account exists, check your email for a reset link.' });
          break;
        }
        case 'recovery': {
          const { error } = await client.auth.updateUser({ password });
          if (error) throw error;
          change('login');
          setFeedback({ kind: 'info', text: 'Your password has been updated.' });
          break;
        }
      }
    });
  }

  function googleSignIn() {
    if (!db) return;
    const client = db;
    void run(async () => {
      const { error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: home } });
      if (error) throw error;
    });
  }

  function signOut() {
    if (!db) return;
    const client = db;
    void run(async () => {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      change('login');
    });
  }

  if (ready && welcome && db && session) return <Suspense fallback={<main className="loading-screen" role="status"><img src="/brand/loading-mark.svg" width="38" alt=""/>Opening KuNars…</main>}><Workspace key={session.user.id} db={db} session={session} signOut={signOut} authBusy={busy} authFeedback={feedback?.text} appearance={appearance}/></Suspense>;

  return (
    <div className="shell">
      <a className="skip" href="#account">Skip to account</a>
      <header className="masthead">
        <span className="wordmark"><span aria-hidden="true" className="mark" />KuNars</span>
        <button className="secondary" onClick={() => setAppearanceOpen(v => !v)} aria-expanded={appearanceOpen}>Appearance</button>
      </header>
      {appearanceOpen && <div className="auth-appearance"><Appearance settings={appearance}/></div>}
      <main className="spread">
        <NotebookCover />
        <section id="account" className="panel" aria-labelledby="account-title" tabIndex={-1}>
          <h1 ref={heading} tabIndex={-1} id="account-title">{title}</h1>
          {!ready ? <p className="intro" role="status">Checking your session…</p> : welcome ? (
            <>
              <p className="intro">Your learning dashboard is coming soon.</p>
              <div className="identity">
                <span className="identity-label">Signed in as</span>
                <span className="identity-value">{session?.user.email || 'KuNars student'}</span>
              </div>
              <button className="primary" disabled={busy} onClick={signOut}>{busy ? 'Signing out…' : 'Sign out'}</button>
            </>
          ) : (
            <>
              <p className="intro">{screen.intro}</p>
              {standard && (
                <>
                  <button className="google" onClick={googleSignIn} disabled={busy || !db}>
                    <img src={googleMark} alt="" width="20" height="20" />
                    Continue with Google
                  </button>
                  <p className="divider">or use email</p>
                </>
              )}
              <form key={mode} onSubmit={submit}>
                {mode === 'signup' && <div className="field">
                  <label htmlFor="name">Full name</label>
                  <input id="name" name="name" autoComplete="name" required />
                </div>}
                {mode !== 'recovery' && <div className="field">
                  <label htmlFor="email">Email address</label>
                  <input id="email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required />
                </div>}
                {mode !== 'forgot' && <div className="field">
                  <label htmlFor="password">{mode === 'recovery' ? 'New password' : 'Password'}</label>
                  <div className="password">
                    <input id="password" name="password" type={show ? 'text' : 'password'}
                      minLength={mode === 'login' ? undefined : 8}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      aria-describedby={mode === 'signup' ? 'password-hint' : undefined} required />
                    <button className="reveal" type="button" aria-controls="password"
                      aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(!show)}>
                      {show ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {mode === 'signup' && <p className="hint" id="password-hint">At least 8 characters.</p>}
                </div>}
                {mode === 'login' && <button className="text-button forgot" type="button" disabled={busy} onClick={() => change('forgot')}>Forgot password?</button>}
                <button className="primary" disabled={busy || !db}>{busy ? 'Please wait…' : screen.submit}</button>
              </form>
            </>
          )}
          {!db && <p className="notice error" role="alert">Sign-in is unavailable. Please try again later.</p>}
          {feedback && <p className={'notice ' + feedback.kind} role={feedback.kind === 'error' ? 'alert' : 'status'}>{feedback.text}</p>}
          {ready && !welcome && standard && <p className="switch">
            {mode === 'signup' ? 'Already have an account?' : 'New to KuNars?'}{' '}
            <button className="text-button" type="button" disabled={busy} onClick={() => change(mode === 'signup' ? 'login' : 'signup')}>
              {mode === 'signup' ? 'Log in' : 'Create an account'}
            </button>
          </p>}
          {ready && !welcome && mode === 'forgot' && <p className="switch"><button className="text-button" type="button" disabled={busy} onClick={() => change('login')}>Back to login</button></p>}
        </section>
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
