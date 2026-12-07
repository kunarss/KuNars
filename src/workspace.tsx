import KuMare from './kumare';
import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import { Appearance, type AppearanceSettings } from './appearance';
import { sections, Icon, subjects } from './navigation';
import { catalog, filterSubjects } from './subject-catalog.mjs';
import { kuTalkPreview } from './kutalk';
import { clearDiscussion, pendingDiscussion } from './discussion-link';
const Notes = lazy(() => import('./notes'));
const StudyStudio = lazy(() => import('./studio'));
const KuTalk = lazy(() => import('./kutalk'));
const avatars = [
  'clinical',
  'vitalis',
  'neuro',
  'scholar',
  'research',
  'academic',
  'care',
  'pulse',
  'genesis',
  'guardian',
];
const categories = [
  'General',
  'Anatomy & Physiology',
  'Study tips',
  'Nursing fundamentals',
  'Other subjects',
];
const reasons = [
  'Harassment',
  'Personal information',
  'Spam',
  'Unsafe or misleading content',
  'Other',
];
const roles = ['student', 'editor', 'moderator', 'admin', 'super_admin'];
type Profile = {
  id: string;
  display_name: string;
  username: string;
  avatar: string;
  created_at: string;
  username_changed_at: string;
};
type Post = {
  id: string;
  author_id: string;
  body: string;
  category: string;
  created_at: string;
  hidden: boolean;
  author: Profile | null;
  kn_reactions: { count: number }[];
  kn_comments: { count: number }[];
};
type Comment = {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  hidden: boolean;
  author: Profile | null;
};
type About = {
  title: string;
  description: string;
  mission: string;
  vision: string;
  news: string;
  updated_at: string;
};
type Report = {
  id: string;
  post_id: string | null;
  comment_id: string | null;
  reason: string;
  created_at: string;
  post: { body: string; hidden: boolean } | null;
  comment: { body: string; hidden: boolean } | null;
};
type Page =
  | 'Academic'
  | 'Subjects'
  | 'KuTalk'
  | 'Workspace'
  | 'Home'
  | 'Community'
  | 'My Profile'
  | 'Student Profile'
  | 'About'
  | 'Appearance'
  | 'Management';
const postFields =
  'id,author_id,body,category,created_at,hidden,author:kn_profiles!kn_posts_author_id_fkey(id,display_name,username,avatar,created_at,username_changed_at),kn_reactions(count),kn_comments(count)';
function fail(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}
function message(e: unknown) {
  return e instanceof Error
    ? e.message
    : 'Something went wrong. Please try again.';
}
function date(s: string) {
  return new Date(s).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
function Avatar({ name, size = 44 }: { name: string; size?: number }) {
  return (
    <img
      className="avatar"
      src={`/avatars/${avatars.includes(name) ? name : 'clinical'}.svg`}
      width={size}
      height={size}
      alt=""
    />
  );
}
function Heading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      {children && <p className="muted">{children}</p>}
    </div>
  );
}
function ErrorNote({ text }: { text: string }) {
  return text ? (
    <p className="notice error" role="alert">
      {text}
    </p>
  ) : null;
}
function ProfileEditor({
  db,
  profile,
  onSaved,
}: {
  db: SupabaseClient;
  profile: Profile | null;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(profile?.display_name || '');
  const [handle, setHandle] = useState(profile?.username || '');
  const [avatar, setAvatar] = useState(profile?.avatar || 'clinical');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const next = profile
    ? new Date(new Date(profile.username_changed_at).getTime() + 72 * 3600000)
    : null;
  const locked = next !== null && next.getTime() > Date.now();
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setOk('');
    try {
      const { error } = await db.rpc('kn_save_profile', {
        p_name: name,
        p_username: handle,
        p_avatar: avatar,
      });
      fail(error);
      await onSaved();
      setOk('Profile saved.');
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading
        eyebrow="YOUR ACCOUNT"
        title={profile ? 'My Profile' : 'Set up your profile'}
      >
        Choose a nickname and a unique username. Never share your real name,
        school details, contact information or patient information in the
        community.
      </Heading>
      <section className="sheet profile-hero">
        <Avatar name={avatar} size={86} />
        <h2>{name || 'Your display name'}</h2>
        <p className="muted">
          @{handle || 'username'}
          {profile ? ' · Member since ' + date(profile.created_at) : ''}
        </p>
      </section>
      <form className="sheet stack" onSubmit={save}>
        <h2>Edit profile</h2>
        <label>
          Display name
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            maxLength={40}
            required
            autoComplete="off"
          />
        </label>
        <label>
          Username
          <input
            value={handle}
            onChange={(e) => setHandle(e.target.value.toLowerCase())}
            pattern="[a-z0-9_]{3,24}"
            minLength={3}
            maxLength={24}
            required
            disabled={locked || busy}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </label>
        <p className="hint">
          {locked
            ? `Next username change: ${next?.toLocaleString()}`
            : '3–24 lowercase letters, numbers or underscores. Changes are allowed every 3 days.'}
        </p>
        <h3>Choose your profile icon</h3>
        <div className="avatar-grid">
          {avatars.map((a) => (
            <button
              type="button"
              className={'avatar-option ' + (avatar === a ? 'selected' : '')}
              key={a}
              aria-pressed={a === avatar}
              onClick={() => setAvatar(a)}
            >
              <Avatar name={a} size={48} />
              <span>{a}</span>
            </button>
          ))}
        </div>
        <button className="primary" disabled={busy}>
          {busy ? 'Saving…' : 'Save profile'}
        </button>
        <p className="hint">
          Your sign-in email is private. Profile details are visible only to
          signed-in students, except people you block.
        </p>
        <ErrorNote text={error} />
        {ok && (
          <p className="notice" role="status">
            {ok}
          </p>
        )}
      </form>
    </>
  );
}
function ReportForm({
  db,
  kind,
  id,
  close,
}: {
  db: SupabaseClient;
  kind: 'post' | 'comment';
  id: string;
  close: () => void;
}) {
  const [reason, setReason] = useState(reasons[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const { error } = await db
        .from('kn_reports')
        .insert({ [kind + '_id']: id, reason });
      fail(error);
      setSent(true);
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="report-box stack" onSubmit={submit}>
      {sent ? (
        <p role="status">Report submitted for review.</p>
      ) : (
        <>
          <label>
            Reason for reporting
            <select value={reason} onChange={(e) => setReason(e.target.value)}>
              {reasons.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <button className="secondary" disabled={busy}>
            Submit report
          </button>
        </>
      )}
      <ErrorNote text={error} />
      <button type="button" className="text-button" onClick={close}>
        Close
      </button>
    </form>
  );
}
function Feed({
  db,
  me,
  openProfile,
  authorId,
  revision,
  onBlocked,
  discussionId,
}: {
  discussionId?: string | null;
  db: SupabaseClient;
  me: Profile;
  openProfile: (id: string) => void;
  authorId?: string;
  revision: number;
  onBlocked: () => void;
}) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [limit, setLimit] = useState(15);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState(categories[0]);
  const [opened, setOpened] = useState<string | null>(discussionId || null);
  const [report, setReport] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const sequence = useRef(0);
  const [shared, setShared] = useState('');
  const [composing, setComposing] = useState(false);
  async function share(id: string) {
    const url = new URL('/', location.origin);
    url.searchParams.set('post', id);
    try {
      if (navigator.share)
        await navigator.share({ title: 'KuNars discussion', url: url.href });
      else {
        await navigator.clipboard.writeText(url.href);
        setShared('Discussion link copied.');
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError'))
        setShared(url.href);
    }
  }
  async function load() {
    const seq = ++sequence.current;
    setLoading(true);
    try {
      let q = db
        .from('kn_posts')
        .select(postFields)
        .eq('hidden', false)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(limit + 1);
      if (discussionId) q = q.eq('id', discussionId);
      if (authorId) q = q.eq('author_id', authorId);
      const { data, error } = await q;
      fail(error);
      const rows = (data || []) as unknown as Post[];
      const { data: blocks, error: be } = await db
        .from('kn_blocks')
        .select('blocked_id')
        .eq('owner_id', me.id);
      fail(be);
      const blocked = new Set((blocks || []).map((b) => b.blocked_id));
      const visible = rows
        .slice(0, limit)
        .filter((p) => p.author && !blocked.has(p.author_id));
      let reactions: string[] = [];
      if (visible.length) {
        const { data, error } = await db
          .from('kn_reactions')
          .select('post_id')
          .eq('user_id', me.id)
          .in(
            'post_id',
            visible.map((p) => p.id)
          );
        fail(error);
        reactions = (data || []).map((r) => r.post_id);
      }
      if (seq === sequence.current) {
        setPosts(visible);
        setMore(rows.length > limit);
        setLiked(new Set(reactions));
      }
    } catch (e) {
      if (seq === sequence.current) setError(message(e));
    } finally {
      if (seq === sequence.current) setLoading(false);
    }
  }
  useEffect(() => {
    void load();
    return () => {
      sequence.current++;
    };
  }, [authorId, limit, revision, discussionId]);
  async function action(fn: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await fn();
      await load();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  function publish(e: FormEvent) {
    e.preventDefault();
    void action(async () => {
      const { error } = await db
        .from('kn_posts')
        .insert({ body: body.trim(), category });
      fail(error);
      setBody('');
      setComposing(false);
    });
  }
  function toggle(post: Post) {
    void action(async () => {
      const result = liked.has(post.id)
        ? await db
            .from('kn_reactions')
            .delete()
            .eq('post_id', post.id)
            .eq('user_id', me.id)
        : await db.from('kn_reactions').insert({ post_id: post.id });
      fail(result.error);
    });
  }
  return (
    <div className="stack">
      {!authorId && !discussionId && (
        <button
          className="ask-question"
          aria-expanded={composing}
          onClick={() => setComposing((v) => !v)}
        >
          {composing ? 'Close question editor' : 'Ask a nursing question'}
          <span aria-hidden="true">{composing ? '−' : '＋'}</span>
        </button>
      )}
      {!authorId && !discussionId && composing && (
        <form className="sheet stack" onSubmit={publish}>
          <div className="person">
            <Avatar name={me.avatar} />
            <div>
              <strong>{me.display_name}</strong>
              <div className="muted small">@{me.username}</div>
            </div>
          </div>
          <label className="sr-only" htmlFor="new-post">
            Write a post
          </label>
          <textarea
            id="new-post"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Share a question or learning insight…"
            maxLength={2000}
            required
            rows={3}
          />
          <div className="form-row">
            <label>
              Subject
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <button className="primary compact" disabled={busy || !body.trim()}>
              Publish post
            </button>
          </div>
          <p className="hint">
            Text only · {body.length}/2000 · Keep it academic. No private
            details, patient cases with identifying information, or copyrighted
            exam questions.
          </p>
        </form>
      )}
      <p className="share-status" role="status">
        {shared}
      </p>
      <div className="section-row">
        <h2>{authorId ? 'Recent posts' : 'Recent discussions'}</h2>
        <button
          className="text-button"
          disabled={loading}
          onClick={() => void load()}
        >
          Refresh
        </button>
      </div>
      <ErrorNote text={error} />
      {loading && (
        <p role="status" className="muted">
          Loading discussions…
        </p>
      )}
      {!loading && !posts.length && (
        <p className="sheet muted">
          {discussionId
            ? 'This discussion is unavailable.'
            : 'No posts to show yet.'}
        </p>
      )}
      {posts.map((post) => (
        <article className="sheet stack post" key={post.id}>
          <button
            className="person person-button"
            onClick={() => openProfile(post.author_id)}
          >
            <Avatar name={post.author?.avatar || 'clinical'} />
            <span>
              <strong>{post.author?.display_name || 'Student'}</strong>
              <span className="muted small block">
                @{post.author?.username || 'student'} · {date(post.created_at)}
              </span>
            </span>
          </button>
          <span className="eyebrow">{post.category}</span>
          <p className="reading content-text">{post.body}</p>
          <div className="post-actions">
            <button
              className="secondary"
              disabled={busy}
              aria-pressed={liked.has(post.id)}
              onClick={() => toggle(post)}
            >
              <Icon name="Pulse" /> {liked.has(post.id) ? 'Pulsed' : 'Pulse'}{' '}
              {post.kn_reactions?.[0]?.count || 0}
            </button>
            <button
              className="secondary"
              onClick={() => setOpened(opened === post.id ? null : post.id)}
              aria-expanded={opened === post.id}
            >
              {post.kn_comments?.[0]?.count || 0} comments
            </button>
            <button className="text-button" onClick={() => void share(post.id)}>
              Share
            </button>
            {post.author_id === me.id ? (
              <button
                className="text-button danger"
                disabled={busy}
                onClick={() => {
                  if (confirm('Delete this post and its comments?'))
                    void action(async () =>
                      fail(
                        (await db.from('kn_posts').delete().eq('id', post.id))
                          .error
                      )
                    );
                }}
              >
                Delete
              </button>
            ) : (
              <>
                <button
                  className="text-button"
                  onClick={() => setReport(report === post.id ? null : post.id)}
                >
                  Report
                </button>
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        'Block this student? Their posts and profile will be hidden.'
                      )
                    )
                      void action(async () => {
                        fail(
                          (
                            await db
                              .from('kn_blocks')
                              .insert({
                                owner_id: me.id,
                                blocked_id: post.author_id,
                              })
                          ).error
                        );
                        onBlocked();
                      });
                  }}
                >
                  Block
                </button>
              </>
            )}
          </div>
          {report === post.id && (
            <ReportForm
              db={db}
              kind="post"
              id={post.id}
              close={() => setReport(null)}
            />
          )}
          {opened === post.id && (
            <Comments
              db={db}
              postId={post.id}
              me={me}
              openProfile={openProfile}
              onChanged={() => void load()}
              onBlocked={onBlocked}
            />
          )}
        </article>
      ))}
      {more && (
        <button
          className="secondary"
          disabled={loading || limit >= 150}
          onClick={() => setLimit((n) => Math.min(n + 15, 150))}
        >
          {limit >= 150 ? 'Showing latest 150 posts' : 'Load more'}
        </button>
      )}
    </div>
  );
}
function Comments({
  db,
  postId,
  me,
  openProfile,
  onChanged,
  onBlocked,
}: {
  db: SupabaseClient;
  postId: string;
  me: Profile;
  openProfile: (id: string) => void;
  onChanged: () => void;
  onBlocked: () => void;
}) {
  const [rows, setRows] = useState<Comment[]>([]);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<string | null>(null);
  const [limit, setLimit] = useState(20);
  const [more, setMore] = useState(false);
  async function load() {
    try {
      const { data, error } = await db
        .from('kn_comments')
        .select(
          'id,author_id,body,created_at,hidden,author:kn_profiles!kn_comments_author_id_fkey(id,display_name,username,avatar,created_at,username_changed_at)'
        )
        .eq('post_id', postId)
        .eq('hidden', false)
        .order('created_at', { ascending: true })
        .limit(limit + 1);
      fail(error);
      const list = (data || []) as unknown as Comment[];
      setRows(list.slice(0, limit).filter((c) => c.author));
      setMore(list.length > limit);
    } catch (e) {
      setError(message(e));
    }
  }
  useEffect(() => {
    void load();
  }, [postId, limit]);
  async function act(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await fn();
      await load();
      onChanged();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="comments stack">
      <h3>Discussion</h3>
      {rows.map((c) => (
        <div key={c.id} className="comment stack">
          <button
            className="person person-button"
            onClick={() => openProfile(c.author_id)}
          >
            <Avatar name={c.author?.avatar || 'clinical'} size={32} />
            <span>
              <strong>{c.author?.display_name}</strong>
              <span className="small muted block">
                @{c.author?.username} · {date(c.created_at)}
              </span>
            </span>
          </button>
          <p className="content-text reading">{c.body}</p>
          <div className="post-actions">
            {c.author_id === me.id ? (
              <button
                className="text-button danger"
                disabled={busy}
                onClick={() => {
                  if (confirm('Delete comment?'))
                    void act(async () =>
                      fail(
                        (await db.from('kn_comments').delete().eq('id', c.id))
                          .error
                      )
                    );
                }}
              >
                Delete
              </button>
            ) : (
              <>
                <button
                  className="text-button"
                  onClick={() => setReport(report === c.id ? null : c.id)}
                >
                  Report
                </button>
                <button
                  className="text-button"
                  disabled={busy}
                  onClick={() => {
                    if (confirm('Block this student?'))
                      void act(async () => {
                        fail(
                          (
                            await db
                              .from('kn_blocks')
                              .insert({
                                owner_id: me.id,
                                blocked_id: c.author_id,
                              })
                          ).error
                        );
                        onBlocked();
                      });
                  }}
                >
                  Block
                </button>
              </>
            )}
          </div>
          {report === c.id && (
            <ReportForm
              db={db}
              kind="comment"
              id={c.id}
              close={() => setReport(null)}
            />
          )}
        </div>
      ))}
      {more && (
        <button
          className="secondary"
          disabled={limit >= 100}
          onClick={() => setLimit((n) => Math.min(n + 20, 100))}
        >
          {limit >= 100 ? 'Showing first 100 comments' : 'More comments'}
        </button>
      )}
      <form
        className="stack"
        onSubmit={(e) => {
          e.preventDefault();
          void act(async () => {
            fail(
              (
                await db
                  .from('kn_comments')
                  .insert({ post_id: postId, body: body.trim() })
              ).error
            );
            setBody('');
          });
        }}
      >
        <label>
          Write a comment
          <textarea
            rows={2}
            value={body}
            maxLength={1000}
            required
            onChange={(e) => setBody(e.target.value)}
          />
        </label>
        <button className="secondary" disabled={busy || !body.trim()}>
          Post comment
        </button>
      </form>
      <ErrorNote text={error} />
    </section>
  );
}
function AboutPage({ db }: { db: SupabaseClient }) {
  const [about, setAbout] = useState<About | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    void (async () => {
      const { data, error } = await db
        .from('kn_about')
        .select('*')
        .eq('id', 1)
        .single();
      if (error) setError(error.message);
      else setAbout(data);
    })();
  }, [db]);
  return (
    <>
      <Heading
        eyebrow="OUR ORGANIZATION"
        title={about?.title || 'About KuNars'}
      />
      <div className="workspace-cover">
        <p className="eyebrow">EST. 2026 · PHILIPPINES</p>
        <h2>
          The nursing study <em>notebook.</em>
        </h2>
        <p>Built for Filipino nursing students.</p>
      </div>
      <ErrorNote text={error} />
      {about ? (
        <section className="sheet stack">
          <p className="reading content-text">{about.description}</p>
          <hr />
          <h2>Our mission</h2>
          <p className="reading content-text">{about.mission}</p>
          <h2>Our vision</h2>
          <p className="reading content-text">{about.vision}</p>
          <hr />
          <h2>What's new</h2>
          <p className="reading content-text">{about.news}</p>
          <p className="hint">
            Updated {date(about.updated_at)} · Managed by the KuNars team.
          </p>
        </section>
      ) : (
        !error && <p role="status">Loading…</p>
      )}
    </>
  );
}
function Management({
  db,
  role,
  me,
}: {
  db: SupabaseClient;
  role: string;
  me: Profile | null;
}) {
  const admin = ['admin', 'super_admin'].includes(role);
  const moderate = admin || role === 'moderator';
  const [about, setAbout] = useState<About | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [target, setTarget] = useState('');
  const [targetRole, setTargetRole] = useState('moderator');
  const [team, setTeam] = useState<{ user_id: string; role: string }[]>([]);
  const [audit, setAudit] = useState<
    { id: number; action: string; target: string; created_at: string }[]
  >([]);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() {
    try {
      if (admin) {
        const a = await db.from('kn_about').select('*').eq('id', 1).single();
        fail(a.error);
        setAbout(a.data);
        const log = await db
          .from('kn_audit')
          .select('id,action,target,created_at')
          .order('created_at', { ascending: false })
          .limit(20);
        fail(log.error);
        setAudit(log.data || []);
      }
      if (moderate) {
        const r = await db
          .from('kn_reports')
          .select(
            'id,post_id,comment_id,reason,created_at,post:kn_posts(body,hidden),comment:kn_comments(body,hidden)'
          )
          .eq('resolved', false)
          .order('created_at')
          .limit(50);
        fail(r.error);
        setReports((r.data || []) as unknown as Report[]);
      }
      if (role === 'super_admin') {
        const r = await db.from('kn_roles').select('user_id,role').limit(100);
        fail(r.error);
        setTeam(r.data || []);
      }
    } catch (e) {
      setError(message(e));
    }
  }
  useEffect(() => {
    void load();
  }, [role]);
  async function act(fn: () => Promise<void>, success: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      await fn();
      setStatus(success);
      await load();
    } catch (e) {
      setError(message(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading eyebrow="RESTRICTED MANAGEMENT AREA" title="Management">
        Your role: {role.replaceAll('_', ' ')}. These permissions are enforced
        in the database.
      </Heading>
      <ErrorNote text={error} />
      {status && (
        <p className="notice" role="status">
          {status}
        </p>
      )}
      {admin && about && (
        <form
          className="sheet stack"
          onSubmit={(e) => {
            e.preventDefault();
            void act(
              async () =>
                fail(
                  (
                    await db.rpc('kn_publish_about', {
                      p_title: about.title,
                      p_description: about.description,
                      p_mission: about.mission,
                      p_vision: about.vision,
                      p_news: about.news,
                    })
                  ).error
                ),
              'About page published.'
            );
          }}
        >
          <h2>About page editor</h2>
          {(['title', 'description', 'mission', 'vision', 'news'] as const).map(
            (key) => (
              <label key={key} className="capitalize">
                {key}
                {key === 'title' ? (
                  <input
                    value={about[key]}
                    maxLength={100}
                    required
                    onChange={(e) =>
                      setAbout({ ...about, [key]: e.target.value })
                    }
                  />
                ) : (
                  <textarea
                    rows={4}
                    value={about[key]}
                    required={key !== 'news'}
                    maxLength={
                      key === 'mission' || key === 'vision' ? 1500 : 3000
                    }
                    onChange={(e) =>
                      setAbout({ ...about, [key]: e.target.value })
                    }
                  />
                )}
              </label>
            )
          )}
          <button className="primary" disabled={busy}>
            Publish changes
          </button>
          <p className="hint">
            Publishing changes the live About page. Do not include personal
            founder information.
          </p>
        </form>
      )}
      {moderate && (
        <section className="sheet stack">
          <div className="section-row">
            <h2>Community reports</h2>
            <button
              className="text-button"
              onClick={() => void load()}
              disabled={busy}
            >
              Refresh
            </button>
          </div>
          <p className="hint">
            Oldest 50 unresolved reports. Review before taking action.
          </p>
          {!reports.length && <p>No open reports.</p>}
          {reports.map((r) => {
            const content = r.post || r.comment;
            const kind = r.post_id ? 'post' : 'comment';
            return (
              <article className="report-box stack" key={r.id}>
                <strong>
                  {r.reason} · {date(r.created_at)}
                </strong>
                <p className="content-text reading">
                  {content?.body || 'Content unavailable'}
                </p>
                <div className="post-actions">
                  {content && (
                    <button
                      className="secondary"
                      disabled={busy}
                      onClick={() =>
                        void act(
                          async () =>
                            fail(
                              (
                                await db.rpc('kn_moderate', {
                                  p_kind: kind,
                                  p_id: r.post_id || r.comment_id,
                                  p_hide: !content.hidden,
                                })
                              ).error
                            ),
                          content.hidden
                            ? 'Content restored.'
                            : 'Content hidden.'
                        )
                      }
                    >
                      {content.hidden ? 'Restore' : 'Hide content'}
                    </button>
                  )}
                  <button
                    className="secondary"
                    disabled={busy}
                    onClick={() =>
                      void act(
                        async () =>
                          fail(
                            (await db.rpc('kn_resolve_report', { p_id: r.id }))
                              .error
                          ),
                        'Report resolved.'
                      )
                    }
                  >
                    Resolve report
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}
      {role === 'super_admin' && (
        <section className="sheet stack">
          <h2>Team permissions</h2>
          <p className="hint">
            Assign roles by exact username after confirming the student’s
            identity privately. Never grant super admin casually.
          </p>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              void act(async () => {
                const p = await db
                  .from('kn_profiles')
                  .select('id')
                  .eq('username', target.trim().toLowerCase().replace(/^@/, ''))
                  .single();
                fail(p.error);
                fail(
                  (
                    await db.rpc('kn_set_role', {
                      p_user: p.data?.id,
                      p_role: targetRole,
                    })
                  ).error
                );
                setTarget('');
              }, 'Role updated.');
            }}
          >
            <label>
              Student username
              <input
                required
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            </label>
            <label>
              Role
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
              >
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {r.replaceAll('_', ' ')}
                  </option>
                ))}
              </select>
            </label>
            <button className="primary" disabled={busy}>
              Update role
            </button>
          </form>
          <h3>Assigned roles</h3>
          {team.map((t) => (
            <div key={t.user_id} className="team-line">
              <span>{t.user_id === me?.id ? 'Your account' : t.user_id}</span>
              <strong>{t.role.replaceAll('_', ' ')}</strong>
            </div>
          ))}
        </section>
      )}
      {admin && (
        <section className="sheet stack">
          <h2>Recent administrative actions</h2>
          {!audit.length && <p className="muted">No actions yet.</p>}
          {audit.map((a) => (
            <div className="team-line" key={a.id}>
              <span>{a.action}</span>
              <span className="muted small">{date(a.created_at)}</span>
            </div>
          ))}
        </section>
      )}
      {role === 'editor' && (
        <section className="sheet">
          <h2>Content editor</h2>
          <p>
            Learning resource editing will be added when the learning modules
            are implemented. This role cannot edit About or moderate community
            posts.
          </p>
        </section>
      )}
    </>
  );
}
function initialPage(): Page {
  const view = new URLSearchParams(location.search).get('view');
  return [...sections, 'Subjects', 'About', 'Appearance', 'Management', ...(kuTalkPreview ? ['KuTalk'] : [])].includes(
    view as Page
  )
    ? (view as Page)
    : 'Home';
}
export function Workspace({
  db,
  session,
  signOut,
  authBusy,
  authFeedback,
  appearance,
}: {
  db: SupabaseClient;
  session: Session;
  signOut: () => void;
  authBusy: boolean;
  authFeedback?: string;
  appearance: AppearanceSettings;
}) {
  const [page, setPage] = useState<Page>(() =>
    pendingDiscussion() ? 'Community' : initialPage()
  );
  const [profile, setProfile] = useState<Profile | null>(null);
  const [role, setRole] = useState('student');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [other, setOther] = useState<Profile | null>(null);
  const [revision, setRevision] = useState(0);
  const [blocks, setBlocks] = useState<{ blocked_id: string }[]>([]);
  const [privacyError, setPrivacyError] = useState('');
  const [privacyBusy, setPrivacyBusy] = useState(false);
  const uid = session.user.id;
  const guard = useRef<() => boolean>(() => true);
  const [seed, setSeed] = useState('');
  const [seedBody, setSeedBody] = useState('');
  const [returnMap, setReturnMap] = useState<string|undefined>();
  const [discussion, setDiscussion] = useState(pendingDiscussion);
  const [subject, setSubject] = useState('mc-1');
  const [subjectYear, setSubjectYear] = useState(0);
  const [subjectQuery, setSubjectQuery] = useState('');
  const filteredSubjects = filterSubjects(subjectYear, subjectQuery);
  const selectedSubject = filteredSubjects.find(s => s.id === subject) ?? filteredSubjects[0];
  const [previousProfile, setPreviousProfile] = useState<Page>('Community');
  useEffect(() => {
    const back = () => {
      if (!guard.current()) {
        const url = new URL(location.href);
        url.searchParams.set('view', page);
        history.pushState(null, '', url);
        return;
      }
      setSeed('');
      setSeedBody('');
      setReturnMap(undefined);
      setDiscussion(pendingDiscussion());
      setPage(pendingDiscussion() ? 'Community' : initialPage());
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [page]);
  async function refresh() {
    const p = await db
      .from('kn_profiles')
      .select('*')
      .eq('id', uid)
      .maybeSingle();
    fail(p.error);
    setProfile(p.data);
    const r = await db.rpc('kn_my_role');
    fail(r.error);
    setRole(r.data || 'student');
  }
  async function init() {
    setLoading(true);
    setError('');
    try {
      await refresh();
    } catch (e) {
      setError(message(e));
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void init();
  }, [uid]);
  useEffect(() => {
    if (page === 'My Profile') void loadBlocks();
    document.title = page + ' · KuNars';
  }, [page, revision]);
  async function loadBlocks() {
    try {
      const b = await db
        .from('kn_blocks')
        .select('blocked_id')
        .eq('owner_id', uid);
      fail(b.error);
      setBlocks(b.data || []);
    } catch (e) {
      setPrivacyError(message(e));
    }
  }
  function navigate(p: Page, template = '', body = '', mapId?: string) {
    if (!guard.current()) return;
    clearDiscussion();
    setDiscussion(null);
    setSeed(template);
    setSeedBody(body);
    setReturnMap(mapId);
    const url = new URL(location.href);
    url.searchParams.set('view', p);
    if (url.href !== location.href) history.pushState(null, '', url);
    setPage(p);
    setOther(null);
    setPrivacyError('');
    window.scrollTo({ top: 0 });
    if (p === 'Management') void refresh().catch((e) => setError(message(e)));
  }
  async function openProfile(id: string) {
    if (id === uid) {
      navigate('My Profile');
      return;
    }
    setPrivacyError('');
    setOther(null);
    setPreviousProfile(page);
    setPage('Student Profile');
    window.scrollTo({ top: 0 });
    try {
      const { data, error } = await db
        .from('kn_profiles')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      fail(error);
      setOther(data);
      if (!data) setPrivacyError('This profile is unavailable.');
    } catch (e) {
      setPrivacyError(message(e));
    }
  }
  async function block(id: string, remove = false) {
    if (privacyBusy) return;
    setPrivacyBusy(true);
    setPrivacyError('');
    try {
      const result = remove
        ? await db
            .from('kn_blocks')
            .delete()
            .eq('owner_id', uid)
            .eq('blocked_id', id)
        : await db.from('kn_blocks').insert({ owner_id: uid, blocked_id: id });
      fail(result.error);
      setRevision((n) => n + 1);
      if (!remove) navigate('Community');
      else await loadBlocks();
    } catch (e) {
      setPrivacyError(message(e));
    } finally {
      setPrivacyBusy(false);
    }
  }
  const available = page === 'KuTalk' && !kuTalkPreview ? 'Home' : page === 'Community' && !profile ? 'My Profile' : page;
  return (
    <div className="shell study-shell">
      <a className="skip" href="#workspace">
        Skip to content
      </a>
      <header className="masthead">
        <span className="wordmark">
          <span aria-hidden="true" className="mark" />
          KuNars
        </span>
        <div className="header-actions"><KuMare key={uid} token={session.access_token} greeting={appearance.prefs.greeting && !pendingDiscussion()} openStudio={()=>navigate('Academic')}/>
          <button className="secondary" onClick={() => navigate('Appearance')}>
            Settings
          </button>
          {profile && (
            <button
              className="icon-button"
              aria-label="My profile"
              onClick={() => navigate('My Profile')}
            >
              <Avatar name={profile.avatar} size={36} />
            </button>
          )}
          <button
            className="text-button"
            onClick={() => {
              if (guard.current()) {
                clearDiscussion();
                signOut();
              }
            }}
            disabled={authBusy}
          >
            Sign out
          </button>
        </div>
      </header>
      <nav className="workspace-nav" aria-label="Main navigation">
        {sections.map((n) => (
          <button
            key={n}
            className={page === n || (page === 'Subjects' && n === 'Academic') ? 'active' : ''}
            aria-current={page === n || (page === 'Subjects' && n === 'Academic') ? 'page' : undefined}
            onClick={() => navigate(n)}
          >
            <Icon name={n} />
            {n === 'My Profile' ? 'Profile' : n === 'Academic' ? 'Aral' : n === 'Workspace' ? 'Tala' : n === 'Community' ? 'Kapwa' : n}
          </button>
        ))}
      </nav>
      <main className="workspace stack" id="workspace" data-view={available} tabIndex={-1}>
        {authFeedback && <ErrorNote text={authFeedback} />}
        {loading ? (
          <p role="status">Opening your notebook…</p>
        ) : error ? (
          <section className="sheet stack">
            <h1>Workspace unavailable</h1>
            <p>
              Authentication is still active. The new database migration may not
              have been applied yet.
            </p>
            <ErrorNote text={error} />
            <button className="primary" onClick={() => void init()}>
              Retry
            </button>
          </section>
        ) : available === 'Home' ? (
          <div className="home-page">
            <Heading
              eyebrow="Aral. Kapwa. Tala."
              title={
                profile
                  ? 'Welcome, ' + profile.display_name
                  : 'Welcome to KuNars'
              }
            />
            <section className="home-notebook">
              <p className="eyebrow">Your learning space</p>
              <h2>Make learning stick.</h2>
              <p>
                Find your next review, create study materials, and make progress at your own pace.
              </p>
              <button
                className="secondary"
                onClick={() => navigate('Academic')}
              >
                Open Study Studio →
              </button>
            </section>
            <div className="home-links">
              <button onClick={() => navigate('Workspace')}><Icon name="Workspace"/><span>Private notes<small>Open your notebook</small></span></button>
              <button onClick={() => navigate('Academic')}>
                <Icon name="Academic" />
                <span>
                  Study Studio<small>Concept maps and printable reviewers</small>
                </span>
              </button>
              {kuTalkPreview && <button onClick={() => navigate('KuTalk')}><Icon name="Community"/><span>KuTalk<small>Foundation preview</small></span></button>}
              <button onClick={() => navigate('Community')}>
                <Icon name="Community" />
                <span>
                  Student discussions<small>Ask a question or reply</small>
                </span>
              </button>
            </div>
            {!profile && (
              <button
                className="text-button"
                onClick={() => navigate('My Profile')}
              >
                Choose your community name and avatar
              </button>
            )}
          </div>
        ) : available === 'Workspace' ? (
          <Suspense fallback={<p role="status">Opening notes…</p>}>
            <>{returnMap&&<button className="secondary" onClick={()=>navigate('Academic', '', '',returnMap)}>← Return to concept map</button>}<Notes db={db} owner={uid} seed={seed} seedBody={seedBody} guard={guard} /></>
          </Suspense>
        ) : available === 'Academic' ? (
          <Suspense fallback={<p role="status">Opening Study Studio…</p>}>
            <StudyStudio db={db} owner={uid} initialMapId={returnMap} guard={guard} openSubjects={() => navigate('Subjects')} onNote={(title, body, mapId) => navigate('Workspace', title, body, mapId)} />
          </Suspense>
        ) : available === 'KuTalk' && kuTalkPreview ? (
          <Suspense fallback={<p role="status">Opening KuTalk preview…</p>}><KuTalk back={() => navigate('Home')} /></Suspense>
        ) : available === 'Subjects' ? (
          <>
            <button className="text-button back" onClick={() => navigate('Academic')}>← Study Studio</button>
            <Heading eyebrow="BS Nursing · Years 1–4" title="Subjects" />
            <p className="small muted">Provisional CHED-based catalog ({catalog.length} subjects). Year placement and course codes are not verified against the current CvSU prospectus.</p>
            <div className="sheet stack subject-filters">
              <label>Year level<select value={subjectYear} onChange={e=>setSubjectYear(Number(e.target.value))}><option value={0}>All year levels</option>{[1,2,3,4].map(y=><option key={y} value={y}>Year {y}</option>)}</select></label>
              <label>Search subjects<input type="search" value={subjectQuery} onChange={e=>setSubjectQuery(e.target.value)} placeholder="e.g. Pharmacology"/></label>
              <p className="small muted" role="status">{filteredSubjects.length} subjects</p>
            </div>
            <div className="subject-layout">
              <nav className="subject-list" aria-label="Subjects">
                {filteredSubjects.map(s => (
                  <button className="note-row" aria-current={selectedSubject?.id === s.id ? 'page' : undefined} key={s.id} onClick={() => setSubject(s.id)}>{s.name}<small className="muted">Year {s.year} · Sem {s.semester}</small></button>
                ))}
                {!filteredSubjects.length && <p>No matching subjects.</p>}
              </nav>
              <section className="subject-sheet">
                {selectedSubject ? <>
                  <p className="eyebrow">Year {selectedSubject.year} · Semester {selectedSubject.semester}</p>
                  <h2>{selectedSubject.name}</h2>
                  <p>{subjects.find(([name])=>name===selectedSubject.name || (name==='Fundamentals of Nursing' && selectedSubject.id==='ncm-103'))?.[1] ?? 'Choose a concept from your course material, explain it from memory, and check your understanding against your assigned resources.'}</p>
                  <button className="secondary" onClick={() => navigate('Workspace', selectedSubject.name)}>Start a subject note</button>
                </> : <p>Try a different search or year level.</p>}
              </section>
            </div>
          </>
        ) : available === 'My Profile' ? (
          <>
            <ProfileEditor
              key={profile?.id || 'new'}
              db={db}
              profile={profile}
              onSaved={refresh}
            />
            {profile && (
              <section className="sheet stack">
                <h2>Private account</h2>
                <p className="small muted">
                  Signed in as {session.user.email || 'KuNars student'}. Only
                  you see this here.
                </p>
                <h3>Blocked accounts</h3>
                {!blocks.length && <p className="hint">No blocked accounts.</p>}
                {blocks.map((b) => (
                  <div className="team-line" key={b.blocked_id}>
                    <span>Account {b.blocked_id.slice(0, 8)}</span>
                    <button
                      className="secondary"
                      disabled={privacyBusy}
                      onClick={() => void block(b.blocked_id, true)}
                    >
                      Unblock
                    </button>
                  </div>
                ))}
                <ErrorNote text={privacyError} />
              </section>
            )}
          </>
        ) : available === 'Community' && profile ? (
          <>
            <Heading eyebrow="Student discussions" title="Community">
              Ask a study question or compare notes with another nursing
              student.
            </Heading>
            {discussion && (
              <button
                className="text-button back"
                onClick={() => navigate('Community')}
              >
                All discussions
              </button>
            )}
            <Feed
              key={discussion || 'community'}
              discussionId={discussion}
              db={db}
              me={profile}
              openProfile={openProfile}
              revision={revision}
              onBlocked={() => setRevision((n) => n + 1)}
            />
          </>
        ) : available === 'Student Profile' ? (
          <>
            <button
              className="text-button back"
              onClick={() => navigate(previousProfile)}
            >
              ← Back
            </button>
            <ErrorNote text={privacyError} />
            {other ? (
              <>
                <section className="sheet profile-hero">
                  <Avatar name={other.avatar} size={82} />
                  <h1>{other.display_name}</h1>
                  <p className="muted">
                    @{other.username} · Member since {date(other.created_at)}
                  </p>
                  <button
                    className="secondary"
                    disabled={privacyBusy}
                    onClick={() => {
                      if (confirm('Block this student?')) void block(other.id);
                    }}
                  >
                    Block student
                  </button>
                </section>
                {profile && (
                  <Feed
                    key={other.id}
                    db={db}
                    me={profile}
                    authorId={other.id}
                    openProfile={openProfile}
                    revision={revision}
                    onBlocked={() => {
                      setRevision((n) => n + 1);
                      navigate('Community');
                    }}
                  />
                )}
              </>
            ) : (
              !privacyError && <p role="status">Loading profile…</p>
            )}
          </>
        ) : available === 'About' ? (
          <AboutPage db={db} />
        ) : available === 'Appearance' ? (
          <><h1>Settings</h1><Appearance settings={appearance} /></>
        ) : available === 'Management' && role !== 'student' ? (
          <Management db={db} role={role} me={profile} />
        ) : (
          <p>Page unavailable.</p>
        )}
      </main>
      <footer className="workspace-footer">
        <button className="text-button" onClick={() => navigate('About')}>
          About KuNars
        </button>
        {role !== 'student' && (
          <button
            className="text-button"
            onClick={() => navigate('Management')}
          >
            Management
          </button>
        )}
        <span>KuNars · v1.0 alpha.2-kuMare</span>
      </footer>
    </div>
  );
}
