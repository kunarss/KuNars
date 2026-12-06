const key = 'kunars-discussion';
const valid = (s: string | null): s is string =>
  !!s && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(s);
export function rememberDiscussion() {
  const id = new URLSearchParams(location.search).get('post');
  try {
    if (valid(id)) sessionStorage.setItem(key, id);
  } catch {
    /* still available in URL */
  }
}
export function pendingDiscussion() {
  let id = new URLSearchParams(location.search).get('post');
  try {
    id = id || sessionStorage.getItem(key);
  } catch {
    /* optional storage */
  }
  return valid(id) ? id : null;
}
export function clearDiscussion() {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* optional storage */
  }
  const url = new URL(location.href);
  if (url.searchParams.has('post')) {
    url.searchParams.delete('post');
    history.replaceState(history.state, '', url);
  }
}
