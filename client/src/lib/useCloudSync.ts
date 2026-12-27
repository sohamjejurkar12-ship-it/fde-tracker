import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut, type User } from "firebase/auth";
import { doc, getFirestore, onSnapshot, runTransaction } from "firebase/firestore";
import type { TrackerData } from "./tracker";
import { merge, stable } from "./merge";

const app = initializeApp({
  apiKey: "AIzaSyBQDbC-6lNWU-t1yNRcGAlB0YSngFj3N94",
  authDomain: "fde-tracker-3a623.firebaseapp.com",
  projectId: "fde-tracker-3a623",
  storageBucket: "fde-tracker-3a623.firebasestorage.app",
  messagingSenderId: "804085899510",
  appId: "1:804085899510:web:a4f612e2f6ab765c6a4cd7",
});
const auth = getAuth(app);
const db = getFirestore(app);
export const BASE_KEY = "fde-sync-base";

export function useCloudSync(data: TrackerData, setData: Dispatch<SetStateAction<TrackerData>>) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState("Not signed in");
  const [ready, setReady] = useState(false);
  const [tick, setTick] = useState(0);
  const latest = useRef(data);
  latest.current = data;
  const base = useRef<TrackerData | undefined>(undefined);
  const saveBase = (uid: string, v: TrackerData) => {
    base.current = v;
    try { localStorage.setItem(`${BASE_KEY}:${uid}`, JSON.stringify(v)); } catch { /* storage full */ }
  };

  useEffect(() => onAuthStateChanged(auth, (u) => { setReady(false); setUser(u); if (!u) setStatus("Not signed in"); }), []);

  // Cloud -> this device
  useEffect(() => {
    if (!user) return;
    try { base.current = JSON.parse(localStorage.getItem(`${BASE_KEY}:${user.uid}`) ?? "null") ?? undefined; } catch { base.current = undefined; }
    setStatus("Connecting…");
    return onSnapshot(doc(db, "users", user.uid), { includeMetadataChanges: true }, (snap) => {
      if (snap.metadata.fromCache) return; // wait for the server
      if (snap.exists()) {
        const remote = JSON.parse(snap.data().json) as TrackerData;
        const next = merge(base.current, latest.current, remote) as TrackerData;
        saveBase(user.uid, remote);
        latest.current = next;
        setData(next);
      }
      setReady(true);
      setTick((t) => t + 1);
    }, (e) => setStatus(`Sync error: ${e.code}`));
  }, [user]);

  // This device -> cloud
  useEffect(() => {
    if (!user || !ready) return;
    if (base.current && stable(base.current) === stable(data)) { setStatus("Synced"); return; }
    setStatus("Saving…");
    let retry: number | undefined;
    const timer = window.setTimeout(async () => {
      const sent = latest.current;
      try {
        const ref = doc(db, "users", user.uid);
        const saved = await runTransaction(db, async (tx) => {
          const snap = await tx.get(ref);
          const next = (snap.exists() ? merge(base.current, sent, JSON.parse(snap.data().json)) : sent) as TrackerData;
          tx.set(ref, { json: JSON.stringify(next), updatedAt: Date.now() });
          return next;
        });
        saveBase(user.uid, saved);
        setData((cur) => merge(sent, cur, saved) as TrackerData);
        setStatus("Synced");
      } catch {
        setStatus("Offline. Will retry.");
        retry = window.setTimeout(() => setTick((t) => t + 1), 15000);
      }
    }, 800);
    return () => { clearTimeout(timer); clearTimeout(retry); };
  }, [data, user, ready, tick]);

  return {
    user, status,
    signIn: () => signInWithPopup(auth, new GoogleAuthProvider()).catch((e) => setStatus(`Sign-in failed: ${e.code}`)),
    signOut: () => signOut(auth),
  };
}
