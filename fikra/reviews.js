/* Mouad Vision — public reviews stored in Firestore (lite SDK, no sign-in). */
const V = '10.14.1', B = `https://www.gstatic.com/firebasejs/${V}/`;
let P = null;
export function connect(cfg) { return P || (P = open(cfg).catch(e => { P = null; throw e; })); }
async function open(cfg) {
  const [fa, fs] = await Promise.all([import(B + 'firebase-app.js'), import(B + 'firebase-firestore-lite.js')]);
  const app = fa.getApps().find(a => a.name === 'reviews') || fa.initializeApp(cfg, 'reviews');
  const db = fs.getFirestore(app);
  return {
    async list(n = 60) {
      const q = fs.query(fs.collection(db, 'reviews'), fs.orderBy('at', 'desc'), fs.limit(n));
      const snap = await fs.getDocs(q);
      return snap.docs.map(d => { const x = d.data(); return { id: d.id, likes: Math.max(0, x.likes | 0), tr: typeof x.tr === 'string' ? x.tr : '', name: x.name || '', sv: x.sv || '', stars: x.stars | 0, like: x.like || [], text: x.text || '', at: x.at && x.at.toDate ? x.at.toDate() : null }; });
    },
    async add(r) {
      const doc = { stars: r.stars, text: r.text, at: fs.serverTimestamp() };
      if (r.name) doc.name = r.name; if (r.sv) doc.sv = r.sv; if (r.like && r.like.length) doc.like = r.like;
      const ref = await fs.addDoc(fs.collection(db, 'reviews'), doc); return ref.id;
    },
    async like(id, d) { await fs.updateDoc(fs.doc(db, 'reviews', id), { likes: fs.increment(d > 0 ? 1 : -1) }); },
    async count() { const s = await fs.getDoc(fs.doc(db, 'stats', 'visits')); return s.exists() ? (s.data().n | 0) : 0; },
    async bump() { await fs.setDoc(fs.doc(db, 'stats', 'visits'), { n: fs.increment(1) }, { merge: true }); },
    async visit(v) { const r = await fs.addDoc(fs.collection(db, 'visits'), { ...v, at: fs.serverTimestamp() }); return r.id; },
    async visitStep(id, st) { await fs.updateDoc(fs.doc(db, 'visits', id), { st }); },
    async request(d) { await fs.addDoc(fs.collection(db, 'requests'), { ...d, status: 'new', at: fs.serverTimestamp() }); },
    async note(n) { await fs.addDoc(fs.collection(db, 'notes'), { name: n.name || '', sv: n.sv || '', stars: n.stars | 0, text: n.text || '', better: n.better || '', publish: !!n.publish, at: fs.serverTimestamp() }); }
  };
}
