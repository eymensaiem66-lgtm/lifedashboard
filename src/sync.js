// Keeps a Store and a cloud backend in step. The backend is injected so this can be tested offline.
// backend: { listen(cursor, onDocs(items, cursor, fromServer), onError) -> stop, write(items) -> Promise }
export function startSync(store, backend, onStatus, { delay = 700, retry = 20000 } = {}) {
  let live = true, ready = false, busy = false, timer = null, failed = false;
  const tell = (s, m) => live && onStatus(s, m);
  const later = (ms) => { clearTimeout(timer); if (live) timer = setTimeout(flush, ms); };
  async function flush() {
    if (!live || !ready || busy) return;
    const list = store.pending().slice(0, 100);
    if (!list.length) return tell('synced');
    busy = true; tell('saving');
    try { await backend.write(list); if (!live) return; store.sent(list); busy = false; failed = false; later(0); }
    catch (e) { busy = false; failed = true; tell('error', e?.message || String(e)); later(retry); }
  }
  store.onDirty = () => { if (!failed) later(delay); };
  tell('connecting');
  const stop = backend.listen(store.cursor, (docs, cursor, fromServer) => {
    if (!live) return;
    store.merge(docs, cursor);
    if (fromServer && !ready) { ready = true; store.adoptGuest(); later(0); }
    else if (!fromServer) tell('offline');
    else if (!store.dirty.size) tell('synced');
  }, (e) => tell('error', e?.message || String(e)));
  return () => { live = false; clearTimeout(timer); store.onDirty = null; stop?.(); };
}
