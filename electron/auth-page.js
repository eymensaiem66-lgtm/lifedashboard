import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, inMemoryPersistence, setPersistence } from 'firebase/auth';
const { config, state } = window.LD, msg = document.getElementById('msg'), btn = document.getElementById('go');
const auth = getAuth(initializeApp(config)); setPersistence(auth, inMemoryPersistence);
btn.onclick = async () => {
  btn.disabled = true;
  try {
    const c = GoogleAuthProvider.credentialFromResult(await signInWithPopup(auth, new GoogleAuthProvider()));
    const r = await fetch('/done', { method: 'POST', body: JSON.stringify({ state, idToken: c.idToken, accessToken: c.accessToken }) });
    if (!r.ok) throw new Error('ACRION OS did not accept the sign-in.');
    await signOut(auth); btn.remove(); msg.textContent = 'You’re signed in. You can close this tab and go back to ACRION OS.';
  } catch (e) {
    btn.disabled = false;
    msg.textContent = e.code === 'auth/unauthorized-domain' ? 'In Firebase, open Authentication, Settings, Authorized domains and add “localhost”. Then try again.' : e.code === 'auth/operation-not-allowed' ? 'In Firebase, open Authentication, Sign-in method and turn on Google. Then try again.' : /popup-closed|cancelled/.test(e.code) ? 'The Google window was closed. Try again when you’re ready.' : `That didn’t work: ${e.message}`;
  }
};
