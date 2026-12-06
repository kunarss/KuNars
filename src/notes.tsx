import { useEffect, useRef, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';

type Summary = {
  id: string;
  title: string;
  revision: number;
  updated_at: string;
};
type Note = Summary & { body: string };
type Status = 'idle' | 'loading' | 'saving' | 'error' | 'conflict';
type Props = {
  db: SupabaseClient;
  owner: string;
  seed: string;
  seedBody?: string;
  guard: { current: () => boolean };
};
class NoteError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}
async function request<T>(
  db: SupabaseClient,
  owner: string,
  path: string,
  method = 'GET',
  data?: unknown
): Promise<T> {
  const {
    data: { session },
  } = await db.auth.getSession();
  if (!session || session.user.id !== owner)
    throw new Error('Your session changed. Reopen your workspace.');
  const response = await fetch('/api/workspace/notes' + path, {
    method,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(18000),
    headers: {
      Authorization: 'Bearer ' + session.access_token,
      ...(data ? { 'Content-Type': 'application/json' } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
  });
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw new Error('The Notes service is unavailable on this deployment.');
  const result = await response.json();
  if (!response.ok)
    throw new NoteError(
      response.status,
      result.error || 'Could not complete this request.'
    );
  return result;
}
function blank(title = ''): Note {
  return {
    id: crypto.randomUUID(),
    title,
    body: '',
    revision: 0,
    updated_at: '',
  };
}
export default function Notes({ db, owner, seed, seedBody = '', guard }: Props) {
  const [list, setList] = useState<Summary[]>([]);
  const [ready, setReady] = useState(false);
  const [filter, setFilter] = useState('');
  const [draft, setDraft] = useState<Note | null>(() =>
    seed ? { ...blank(seed), body: seedBody } : null
  );
  const [dirty, setDirty] = useState(Boolean(seedBody));
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');
  const lock = useRef(false);
  const [switching, setSwitching] = useState(false);
  const alive = useRef(true);
  const generation = useRef(0);
  const saveAction = useRef<() => void>(() => {});
  function leave() {
    if (lock.current) return false;
    return (
      !dirty ||
      window.confirm('Leave this note and discard your unsaved changes?')
    );
  }
  useEffect(() => {
    guard.current = leave;
    const preventLoss = (event: BeforeUnloadEvent) => {
      if (dirty || lock.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', preventLoss);
    return () => {
      guard.current = () => true;
      window.removeEventListener('beforeunload', preventLoss);
    };
  }, [dirty, status, guard]);
  function failure(e: unknown) {
    setError(e instanceof Error ? e.message : 'Could not reach your notebook.');
    setStatus(
      e instanceof NoteError && [404, 409].includes(e.status)
        ? 'conflict'
        : 'error'
    );
  }
  async function loadList() {
    try {
      setError('');
      setStatus('loading');
      const data = await request<{ notes: Summary[] }>(db, owner, '');
      if (alive.current) {
        setList(data.notes);
        setReady(true);
        setStatus('idle');
      }
    } catch (e) {
      if (alive.current) failure(e);
    }
  }
  useEffect(() => {
    alive.current = true;
    void loadList();
    return () => {
      alive.current = false;
    };
  }, [db, owner]);
  async function open(id: string) {
    if (!leave()) return;
    lock.current = true;
    setSwitching(true);
    setStatus('loading');
    setError('');
    try {
      const n = await request<Note>(db, owner, '/' + id);
      if (alive.current) {
        setDraft(n);
        setDirty(false);
        setStatus('idle');
      }
    } catch (e) {
      if (alive.current) failure(e);
    } finally {
      lock.current = false;
      if (alive.current) setSwitching(false);
    }
  }
  function change(key: 'title' | 'body', value: string) {
    if (!draft) return;
    generation.current++;
    setDraft({ ...draft, [key]: value });
    setDirty(true);
  }
  async function save(copy = false) {
    if (!draft || lock.current || !ready) return;
    const current = copy
      ? { ...draft, id: crypto.randomUUID(), revision: 0 }
      : draft;
    const title = current.title.trim() || 'Untitled note';
    if (copy) setDraft(current);
    lock.current = true;
    setStatus('saving');
    setError('');
    const version = generation.current;
    try {
      const saved = await request<Note>(
        db,
        owner,
        current.revision ? '/' + current.id : '',
        current.revision ? 'PATCH' : 'POST',
        {
          id: current.id,
          title,
          body: current.body,
          revision: current.revision,
        }
      );
      if (!alive.current) return;
      const edited = generation.current !== version;
      setDraft((d) =>
        edited && d
          ? {
              ...d,
              id: saved.id,
              revision: saved.revision,
              updated_at: saved.updated_at,
            }
          : saved
      );
      setList((rows) => [saved, ...rows.filter((x) => x.id !== saved.id)]);
      setDirty(edited);
      setStatus('idle');
    } catch (e) {
      if (alive.current) failure(e);
    } finally {
      lock.current = false;
      if (alive.current) setSwitching(false);
    }
  }
  saveAction.current = () => {
    void save();
  };
  useEffect(() => {
    if (!dirty || status !== 'idle' || !ready) return;
    const timer = window.setTimeout(() => saveAction.current(), 1600);
    return () => clearTimeout(timer);
  }, [draft, dirty, status, ready]);
  async function remove() {
    if (
      !draft ||
      lock.current ||
      !window.confirm('Delete this note and its text?')
    )
      return;
    lock.current = true;
    setStatus('saving');
    setError('');
    try {
      setSwitching(true);
      if (draft.revision)
        await request(db, owner, '/' + draft.id, 'DELETE', {
          revision: draft.revision,
        });
      if (alive.current) {
        setList((rows) => rows.filter((x) => x.id !== draft.id));
        setDraft(null);
        setDirty(false);
        setStatus('idle');
      }
    } catch (e) {
      if (alive.current) failure(e);
    } finally {
      lock.current = false;
      if (alive.current) setSwitching(false);
    }
  }
  function exportText() {
    if (!draft) return;
    const url = URL.createObjectURL(
      new Blob([draft.title + '\n\n' + draft.body], {
        type: 'text/plain;charset=utf-8',
      })
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'KuNars-note.txt';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  const busy = status === 'saving' || status === 'loading';
  return (
    <div className="notes-area">
      <div className="page-heading">
        <p className="eyebrow">Workspace</p>
        <h1>Private notes</h1>
      </div>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {!ready ? (
        <div>
          {status === 'loading' ? (
            <p role="status">Opening notebook…</p>
          ) : (
            <button className="secondary" onClick={() => void loadList()}>
              Retry notebook
            </button>
          )}
        </div>
      ) : (
        <div className={'notebook-grid ' + (draft ? 'editing' : '')}>
          <aside className="notes-index" aria-label="Note list">
            <button
              className="primary"
              disabled={busy}
              onClick={() => {
                if (leave()) {
                  setDraft(blank());
                  setDirty(false);
                  setStatus('idle');
                  setError('');
                }
              }}
            >
              ＋ New note
            </button>
            <label>
              Find a note
              <input
                type="search"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Search titles"
              />
            </label>
            {!list.length && (
              <p className="muted">Your saved notes will appear here.</p>
            )}
            {list.length > 0 &&
              !list.some((n) =>
                n.title.toLowerCase().includes(filter.toLowerCase())
              ) && <p>No matching titles.</p>}
            {list
              .filter((n) =>
                n.title.toLowerCase().includes(filter.toLowerCase())
              )
              .map((n) => (
                <button
                  key={n.id}
                  disabled={busy}
                  className="note-row"
                  aria-current={draft?.id === n.id ? 'page' : undefined}
                  onClick={() => void open(n.id)}
                >
                  {n.title}
                  <small>{new Date(n.updated_at).toLocaleDateString()}</small>
                </button>
              ))}
          </aside>
          {draft ? (
            <section className="note-editor" aria-label="Note editor">
              <div className="editor-tools">
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() => {
                    if (leave()) {
                      setDraft(null);
                      setDirty(false);
                      setStatus('idle');
                      setError('');
                    }
                  }}
                >
                  All notes
                </button>
                <span role="status">
                  {status === 'saving'
                    ? 'Saving…'
                    : status === 'conflict'
                      ? 'Conflict'
                      : dirty
                        ? 'Unsaved changes'
                        : draft.revision
                          ? 'Saved'
                          : 'New note'}
                </span>
              </div>
              <label className="sr-only" htmlFor="note-title">
                Note title
              </label>
              <input
                id="note-title"
                disabled={switching}
                className="note-title"
                maxLength={120}
                value={draft.title}
                placeholder="Untitled note"
                onChange={(e) => change('title', e.target.value)}
              />
              <label className="sr-only" htmlFor="note-body">
                Note text
              </label>
              <textarea
                id="note-body"
                disabled={switching}
                maxLength={16000}
                className="note-body"
                value={draft.body}
                placeholder="Start writing…"
                onChange={(e) => change('body', e.target.value)}
              />
              <div className="note-format" aria-label="Plain text formatting">
                {[["Heading", "\n## "], ["Bullet", "\n• "], ["Checklist", "\n[ ] "], ["Divider", "\n────────\n"]].map(([label, insert]) => (
                  <button type="button" className="secondary" key={label} disabled={switching || draft.body.length + insert.length > 16000} onClick={() => change('body', draft.body + insert)}>{label}</button>
                ))}
                <small className="muted">{draft.body.length.toLocaleString()} / 16,000</small>
              </div>
              <div className="editor-tools">
                {status === 'conflict' ? (
                  <>
                    <button
                      className="secondary"
                      onClick={() => void save(true)}
                    >
                      Save draft as a copy
                    </button>
                    <button
                      className="text-button"
                      onClick={() => void open(draft.id)}
                    >
                      Reload saved version
                    </button>
                  </>
                ) : (
                  <button
                    className="secondary"
                    disabled={busy || (!dirty && !!draft.revision)}
                    onClick={() => void save()}
                  >
                    Save note
                  </button>
                )}
                <button className="text-button" onClick={exportText}>
                  Export text
                </button>
                <button
                  className="text-button danger"
                  disabled={busy}
                  onClick={() => void remove()}
                >
                  Delete
                </button>
              </div>
            </section>
          ) : (
            <section className="notebook-empty">
              <h2>{list.length ? 'Open a note' : 'Your first page'}</h2>
              <p>
                {list.length
                  ? 'Choose a title to read or edit.'
                  : 'Choose New note to start your private notebook.'}
              </p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
