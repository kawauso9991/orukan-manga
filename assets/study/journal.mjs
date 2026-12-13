import { combineRecords, sameEntry } from "./records.mjs";
import { blank, decode, uid, sameNote } from "./model.mjs?v=5";
export const storageKey = "orukan-study-v1";
// Reapply only this tab's edits. Never discard a second writer's text on conflict.
export function reconcile(base, local, remote) {
  const before = new Map(base.notes.map((n) => [n.id, n])),
    now = new Map(local.notes.map((n) => [n.id, n]));
  const remaining = new Map(remote.notes.map((n) => [n.id, n]));
  const changed = [];
  for (const n of local.notes) {
    const a = before.get(n.id),
      b = remaining.get(n.id);
    if (sameNote(a, n) || sameNote(b, n)) continue;
    if (b && !sameNote(a, b)) changed.push({ ...n, id: uid() });
    else {
      changed.push(n);
      remaining.delete(n.id);
    }
  }
  for (const [id, old] of before)
    if (!now.has(id) && sameNote(old, remaining.get(id))) remaining.delete(id);
  const answers = { ...remote.answers };
  for (const [id, a] of Object.entries(local.answers))
    if (base.answers[id] !== a) answers[id] = a;
  return decode(
    JSON.stringify({
      v: 1,
      p: local.p,
      notes: [...changed, ...remaining.values()],
      records: combineRecords(base.records,local.records,remote.records,uid),
      answers,
      seen: [...new Set([...local.seen, ...remote.seen])],
      hints: local.hints === base.hints ? remote.hints : local.hints,
    }),
  );
}
// Only non-overlapping tab keys are written during pagehide. Keep just the
// affected notes to leave room for a rescue record even with a large notebook.
const rescuePrefix = storageKey + "-pending-";
export function changes(base, current) {
  const before = new Map(base.notes.map((n) => [n.id, n]));
  const after = new Map(current.notes.map((n) => [n.id, n]));
  const older = new Map((base.records || []).map(r=>[r.id,r]));
  const newer = new Map((current.records || []).map(r=>[r.id,r]));
  return JSON.stringify({
    base: {
      ...base,
      records: (base.records||[]).filter(r=>!sameEntry(newer.get(r.id),r)),
      notes: base.notes.filter((n) => !sameNote(n, after.get(n.id))),
    },
    current: {
      ...current,
      records: (current.records||[]).filter(r=>!sameEntry(older.get(r.id),r)),
      notes: current.notes.filter((n) => !sameNote(n, before.get(n.id))),
    },
  });
}
export function applyChanges(remote, raw) {
  const { base, current } = JSON.parse(raw);
  return reconcile(
    decode(JSON.stringify(base)),
    decode(JSON.stringify(current)),
    remote,
  );
}
// Browsers without Web Locks can serialize tabs with a read-write IndexedDB
// transaction. No note data is stored in IndexedDB.
function fallbackLock(fn) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(storageKey + "-mutex", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("writes");
    open.onerror = open.onblocked = () =>
      reject(Error("cannot open writer lock"));
    open.onsuccess = () => {
      const db = open.result;
      try {
        const tx = db.transaction("writes", "readwrite");
        let result = false;
        tx.onabort = tx.onerror = () =>
          reject(Error("writer lock interrupted"));
        tx.oncomplete = () => resolve(result);
        tx.objectStore("writes").get("lock").onsuccess = () => {
          result = fn();
        };
      } catch (e) {
        reject(e);
      } finally {
        db.close();
      }
    };
  });
}
// A malformed or oversized rescue must never hide a valid primary journal.
// Failed snapshots remain untouched in storage. Only applied snapshots may
// be removed after verifying a successful write. Try them again on every read.
export function recover(result,entries) {
  const snapshots=[],deferred=[];
  for(const [key,str] of entries) {
    if(str===null)continue;
    try {
      result=applyChanges(result,str);
      snapshots.push([key,str]);
    }catch{
      let data;
      try { data=decode(JSON.stringify(JSON.parse(str).current)); } catch {}
      deferred.push({data,raw:str});
    }
  }
  return {result,snapshots,deferred};
}
export function journal({ get, set, warn, repaint }) {
  let deferred=[];
  let base = blank(),
    blocked = false,
    dirty = false,
    pending = 0,
    suspended = false,
    rescued = false;
  const read = () => {
    const raw = localStorage.getItem(storageKey);
    let result = raw === null ? blank() : decode(raw);
    const keys = Object.keys(localStorage)
      .filter((k) => k.startsWith(rescuePrefix))
      .sort();
    const recovered=recover(result,keys.map(key=>[key,localStorage.getItem(key)]));
    deferred=recovered.deferred;
    return recovered;
  };
  const fail = () => {
    dirty = true;
    warn(
      "未保存の記録があります。付箋から書き出すか、空き容量を確保して保存を再試行してください。",
    );
  };
  try {
    base = read().result;
    set(structuredClone(base));
  } catch {
    blocked = true;
    warn(
      "元の記録を読み取れません。上書きを止めました。付箋から今の記録を書き出せます。",
    );
  }
  function write() {
    if (suspended) return false;
    try {
      const local = get(),
        { result, snapshots } = read(),
        merged = reconcile(base, local, result),
        str = JSON.stringify(merged);
      localStorage.setItem(storageKey, str);
      if (localStorage.getItem(storageKey) !== str)
        throw Error("storage changed");
      for (const [key, str] of snapshots)
        if (localStorage.getItem(key) === str) localStorage.removeItem(key);
      base = structuredClone(merged);
      dirty = false;
      set(merged);
      if (JSON.stringify(local) !== str) repaint();
      return true;
    } catch {
      fail();
      return false;
    }
  }
  function save() {
    if (blocked) {
      fail();
      return Promise.resolve(false);
    }
    dirty = true;
    pending++;
    const locked = navigator.locks?.request
      ? navigator.locks.request(storageKey, write)
      : fallbackLock(write);
    return locked
      .catch(() => {
        fail();
        return false;
      })
      .finally(() => pending--);
  }
  window.addEventListener("storage", (e) => {
    if (
      blocked ||
      pending ||
      dirty ||
      e.key !== storageKey ||
      e.storageArea !== localStorage
    )
      return;
    try {
      const remote = read().result;
      base = structuredClone(remote);
      set({ ...remote, p: get().p });
      repaint();
    } catch {
      blocked = true;
      fail();
    }
  });
  window.addEventListener("pagehide", () => {
    suspended = true;
    if (!dirty || blocked || rescued) return;
    try {
      const key = rescuePrefix + Date.now() + "-" + uid();
      localStorage.setItem(key, changes(base, get()));
      rescued = true;
    } catch {
      fail();
    }
  });
  window.addEventListener("pageshow", () => {
    if (!suspended) return;
    suspended = false;
    if (blocked) return;
    if (rescued || !dirty) {
      try {
        base = read().result;
        set({ ...structuredClone(base), p: get().p });
        repaint();
        rescued = false;
      } catch {
        blocked = true;
        fail();
        return;
      }
    }
    if (dirty) save();
  });
  function drafts() {
    if(!dirty)return [];
    const prior=new Map(base.records.map(r=>[r.id,r]));
    return get().records.filter(r=>!sameEntry(prior.get(r.id),r)).map(r=>r.id);
  }
  return { save, drafts, deferred:()=>deferred, unsaved: () => dirty && !pending, blocked: () => blocked };
}
