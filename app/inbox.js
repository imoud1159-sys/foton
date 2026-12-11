/* Mouad Vision — client requests from the «احكيلي فكرتك» form (Firestore `requests`), read by the owner only.
   Separate Firebase app instance: it does not touch the management app's own data or cloud sync. */
const V = '10.14.1', B = `https://www.gstatic.com/firebasejs/${V}/`;
export async function connect(cfg, on) {
  const [fa, au, fs] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-auth.js'), import(B + 'firebase-firestore.js')]);
  const app = fa.initializeApp(cfg, 'requests-inbox'), auth = au.getAuth(app), db = fs.getFirestore(app), prov = new au.GoogleAuthProvider();
  let unsub = null, unR = null, unN = null;
  const rv = d => { const x = d.data(); return { id: d.id, name: x.name || '', sv: x.sv || '', stars: x.stars | 0, text: x.text || '', like: x.like || [], likes: x.likes | 0, tr: x.tr || '', better: x.better || '', publish: x.publish !== false, at: x.at && x.at.toDate ? x.at.toDate().toISOString() : '' }; };
  au.getRedirectResult(auth).catch(on.error);
  au.onAuthStateChanged(auth, async u => {
    if (unsub) { unsub(); unsub = null; } if (unR) { unR(); unR = null; } if (unN) { unN(); unN = null; }
    if (!u) { on.user(null); return; }
    try {
      const ref = fs.doc(db, 'meta', 'owner'); let s = await fs.getDoc(ref);
      if (!s.exists()) { await fs.setDoc(ref, { uid: u.uid, at: fs.serverTimestamp() }); s = await fs.getDoc(ref); }
      if (s.data().uid !== u.uid) { on.error({ code: 'not-owner', email: u.email }); await au.signOut(auth); return; }
    } catch (e) { on.error(e); return; }
    on.user(u);
    const q = fs.query(fs.collection(db, 'requests'), fs.orderBy('at', 'desc'), fs.limit(300));
    // reviews (public) and notes (private) arrive live, like requests
    if (on.reviews) unR = fs.onSnapshot(fs.query(fs.collection(db, 'reviews'), fs.orderBy('at', 'desc'), fs.limit(300)), s => on.reviews(s.docs.map(rv)), e => on.reviewsErr && on.reviewsErr(e));
    if (on.notes) unN = fs.onSnapshot(fs.query(fs.collection(db, 'notes'), fs.orderBy('at', 'desc'), fs.limit(300)), s => on.notes(s.docs.map(rv)), e => on.notesErr && on.notesErr(e));
    unsub = fs.onSnapshot(q, s => on.list(s.docs.map(d => { const x = d.data(); return { id: d.id, ...x, at: x.at && x.at.toDate ? x.at.toDate().toISOString() : '' }; })), on.error);
  });
  return {
    signIn: () => au.signInWithPopup(auth, prov).catch(e => { if (e.code === 'auth/popup-blocked') return au.signInWithRedirect(auth, prov); throw e; }),
    signOut: () => au.signOut(auth),
    status: (id, st) => fs.updateDoc(fs.doc(db, 'requests', id), { status: st }),
    del: id => fs.deleteDoc(fs.doc(db, 'requests', id)),
    reviews: async () => { const q = fs.query(fs.collection(db, 'reviews'), fs.orderBy('at', 'desc'), fs.limit(300)); const s = await fs.getDocs(q);
      return s.docs.map(d => { const x = d.data(); return { id: d.id, name: x.name || '', sv: x.sv || '', stars: x.stars | 0, text: x.text || '', like: x.like || [], likes: x.likes | 0, at: x.at && x.at.toDate ? x.at.toDate().toISOString() : '' }; }); },
    notes: async () => { const q = fs.query(fs.collection(db, 'notes'), fs.orderBy('at', 'desc'), fs.limit(300)); const s = await fs.getDocs(q);
      return s.docs.map(d => { const x = d.data(); return { id: d.id, name: x.name || '', sv: x.sv || '', stars: x.stars | 0, text: x.text || '', better: x.better || '', publish: !!x.publish, at: x.at && x.at.toDate ? x.at.toDate().toISOString() : '' }; }); },
    setTr: (id, tr) => fs.updateDoc(fs.doc(db, 'reviews', id), { tr }),
    delReview: id => fs.deleteDoc(fs.doc(db, 'reviews', id)),
    delNote: id => fs.deleteDoc(fs.doc(db, 'notes', id)),
    publishNote: n => { const d = { stars: Math.max(1, n.stars | 0), text: n.text, at: fs.serverTimestamp() }; if (n.name) d.name = n.name.slice(0, 40); if (n.sv) d.sv = n.sv.slice(0, 30); return fs.addDoc(fs.collection(db, 'reviews'), d); },
    visits: async days => { const since = new Date(Date.now() - days * 864e5); const q = fs.query(fs.collection(db, 'visits'), fs.where('at', '>=', since), fs.orderBy('at', 'desc'), fs.limit(3000));
      const s = await fs.getDocs(q); return s.docs.map(d => { const x = d.data(); return { id: d.id, src: x.src || 'other', ig: x.ig || '', dev: x.dev || '', st: x.st | 0, at: x.at && x.at.toDate ? x.at.toDate().toISOString() : '' }; }); }
  };
}
