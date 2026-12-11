/* Mouad Vision — client requests from the «احكيلي فكرتك» form (Firestore `requests`), read by the owner only.
   Separate Firebase app instance: it does not touch the management app's own data or cloud sync. */
const V = '10.14.1', B = `https://www.gstatic.com/firebasejs/${V}/`;
export async function connect(cfg, on) {
  const [fa, au, fs] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]);
  const app = fa.initializeApp(cfg, 'requests-inbox'), auth = au.getAuth(app), db = fs.getFirestore(app), prov = new au.GoogleAuthProvider();
  let unsub = null;
  au.getRedirectResult(auth).catch(on.error);
  au.onAuthStateChanged(auth, async u => {
    if (unsub) { unsub(); unsub = null; }
    if (!u) { on.user(null); return; }
    try {
      const ref = fs.doc(db, 'meta', 'owner'); let s = await fs.getDoc(ref);
      if (!s.exists()) { await fs.setDoc(ref, { uid: u.uid, at: fs.serverTimestamp() }); s = await fs.getDoc(ref); }
      if (s.data().uid !== u.uid) { on.error({ code: 'not-owner', email: u.email }); await au.signOut(auth); return; }
    } catch (e) { on.error(e); return; }
    on.user(u);
    const q = fs.query(fs.collection(db, 'requests'), fs.orderBy('at', 'desc'), fs.limit(300));
    unsub = fs.onSnapshot(q, s => on.list(s.docs.map(d => { const x = d.data(); return { id: d.id, ...x, at: x.at && x.at.toDate ? x.at.toDate().toISOString() : '' }; })), on.error);
  });
  return {
    signIn: () => au.signInWithPopup(auth, prov).catch(e => { if (e.code === 'auth/popup-blocked') return au.signInWithRedirect(auth, prov); throw e; }),
    signOut: () => au.signOut(auth),
    status: (id, st) => fs.updateDoc(fs.doc(db, 'requests', id), { status: st }),
    del: id => fs.deleteDoc(fs.doc(db, 'requests', id))
  };
}
