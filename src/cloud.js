// Google sign-in + Firestore. Loaded only when a Firebase project has been set up.
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithCredential, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, onSnapshot, query, where, writeBatch, serverTimestamp, Timestamp } from 'firebase/firestore';

export function connect(config, onUser) {
  const app = initializeApp(config);
  const auth = getAuth(app), db = getFirestore(app);
  onAuthStateChanged(auth, onUser);
  return {
    async signIn() {
      if (window.lifedeck?.googleSignIn) { // desktop: happens in the normal browser
        const t = await window.lifedeck.googleSignIn(config);
        await signInWithCredential(auth, GoogleAuthProvider.credential(t.idToken || null, t.accessToken || null));
      } else await signInWithPopup(auth, new GoogleAuthProvider());
    },
    signOut: () => signOut(auth),
    backend(uid) {
      const col = collection(db, 'users', uid, 'items');
      return {
        listen: (cursor, onDocs, onError) => onSnapshot(
          query(col, where('s', '>', Timestamp.fromMillis(Math.max(0, cursor - 10000)))), { includeMetadataChanges: true },
          (snap) => {
            let max = cursor; const out = [];
            for (const c of snap.docChanges({ includeMetadataChanges: true })) {
              if (c.type === 'removed' || c.doc.metadata.hasPendingWrites) continue;
              const v = c.doc.data();
              try { out.push(JSON.parse(v.j)); } catch { continue; }
              if (v.s) max = Math.max(max, v.s.toMillis());
            }
            onDocs(out, max, !snap.metadata.fromCache);
          }, onError),
        write(items) {
          const b = writeBatch(db);
          for (const i of items) b.set(doc(col, i.id), { u: i.u, j: JSON.stringify(i), s: serverTimestamp() });
          return b.commit();
        },
      };
    },
  };
}
// Accepts the snippet exactly as the Firebase console shows it, or plain JSON
export function parseConfig(text) {
  const out = {};
  for (const k of ['apiKey', 'authDomain', 'projectId', 'storageBucket', 'messagingSenderId', 'appId'])
    out[k] = text.match(new RegExp(`["']?${k}["']?\\s*:\\s*["']([^"']+)["']`))?.[1];
  if (!out.apiKey || !out.projectId || !out.appId) return null;
  out.authDomain ||= `${out.projectId}.firebaseapp.com`;
  return JSON.parse(JSON.stringify(out));
}
