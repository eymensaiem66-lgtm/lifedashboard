// Saved data: a flat map of items { id, k: kind, u: updated-at, d?: deleted }.
// Newest edit wins per item, which is what makes merging two devices safe.
const mem = {};
const disk = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return mem[k] ?? null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch { mem[k] = v; return false; } },
  del: (k) => { try { localStorage.removeItem(k); } catch { /* memory only */ } delete mem[k]; },
};
// The app used to be called LifeDeck: move anything saved under the old name across, once.
try {
  for (const k of Object.keys(localStorage)) if (k.startsWith('lifedeck.')) { const n = 'acrion.' + k.slice(9); if (localStorage.getItem(n) == null) localStorage.setItem(n, localStorage.getItem(k)); localStorage.removeItem(k); }
} catch { /* storage blocked or full: the old copy stays where it is */ }
export const pref = {
  get: (k, d = null) => { const v = disk.get('acrion.pref.' + k); try { return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => disk.set('acrion.pref.' + k, JSON.stringify(v)),
};
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const read = (scope) => { try { return JSON.parse(disk.get('acrion.data.' + scope)) || {}; } catch { return {}; } };

export class Store {
  constructor(scope = 'guest') { this.subs = new Set(); this.onDirty = null; this.saveFailed = false; this.open(scope); }
  open(scope) {
    const s = read(scope);
    this.scope = scope; this.items = s.items || {}; this.dirty = new Set(s.dirty || []); this.cursor = s.cursor || 0;
    this.changed();
  }
  save() {
    this.saveFailed = !disk.set('acrion.data.' + this.scope, JSON.stringify({ items: this.items, dirty: [...this.dirty], cursor: this.cursor }));
  }
  changed() { this.v = (this.v || 0) + 1; this.subs.forEach((f) => f()); }
  subscribe(f) { this.subs.add(f); return () => this.subs.delete(f); }
  commit() { this.save(); this.changed(); this.onDirty?.(); }
  write(it) {
    const old = this.items[it.id];
    this.items = { ...this.items, [it.id]: { ...it, u: Math.max(Date.now(), (old?.u || 0) + 1) } };
    this.dirty.add(it.id);
  }
  put(...list) { list.forEach((i) => this.write(i)); this.commit(); }
  patch(id, f) { if (this.items[id]) this.put({ ...this.items[id], ...f }); }
  del(id) { const o = this.items[id]; if (o) this.put({ id, k: o.k, d: 1 }); }
  // Items arriving from the cloud
  merge(remote, cursor) {
    let hit = false, requeue = false;
    const next = { ...this.items };
    for (const r of remote) {
      const l = next[r.id];
      if (!l || r.u > l.u) { next[r.id] = r; this.dirty.delete(r.id); hit = true; }
      else if (r.u < l.u && !this.dirty.has(r.id)) { this.dirty.add(r.id); requeue = true; } // cloud holds an older copy: resend ours
    }
    this.items = next;
    if (cursor > this.cursor) this.cursor = cursor;
    this.save(); if (hit) this.changed(); if (requeue) this.onDirty?.();
  }
  sent(list) { for (const i of list) if (this.items[i.id]?.u === i.u) this.dirty.delete(i.id); this.save(); }
  pending() { return [...this.dirty].map((id) => this.items[id]).filter(Boolean); }
  // First sign-in: move what was made without an account into the account, never overwriting it
  adoptGuest() {
    const g = read('guest').items || {};
    const list = Object.values(g).filter((i) => !i.d && !this.items[i.id]);
    list.forEach((i) => this.write(i));
    disk.del('acrion.data.guest');
    if (list.length) this.commit();
    return list.length;
  }
  forget(scope) { disk.del('acrion.data.' + scope); }
  export() { return JSON.stringify({ app: 'acrion-os', version: 2, saved: new Date().toISOString(), items: Object.values(this.items).filter((i) => !i.d) }, null, 1); }
  import(text) {
    const o = JSON.parse(text);
    if (!['acrion-os', 'lifedeck'].includes(o?.app) || !Array.isArray(o.items)) throw new Error('That isn’t an ACRION OS backup file.');
    const ok = o.items.filter((i) => i && typeof i.id === 'string' && typeof i.k === 'string' && !i.id.includes('/'));
    this.put(...ok);
    return ok.length;
  }
}
