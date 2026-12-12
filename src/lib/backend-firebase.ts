import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaV3Provider } from "firebase/app-check";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "firebase/auth";
import {
  collection, doc, getDocs, initializeFirestore, onSnapshot, orderBy, persistentLocalCache,
  persistentMultipleTabManager, query, setDoc,
} from "firebase/firestore";
import { clean, type Backend } from "./backend";
import type { DietLog, Session } from "./types";

export function createFirebaseBackend(): Backend {
    // Tolerante a variáveis coladas com aspas ou quebra de linha no fim (erro comum ao copiar do .env).
  const v = (x: unknown) => String(x ?? "").trim().replace(/^["']+|["']+$/g, "").trim();
  const env = {
    VITE_FIREBASE_API_KEY: v(import.meta.env.VITE_FIREBASE_API_KEY),
    VITE_FIREBASE_AUTH_DOMAIN: v(import.meta.env.VITE_FIREBASE_AUTH_DOMAIN),
    VITE_FIREBASE_PROJECT_ID: v(import.meta.env.VITE_FIREBASE_PROJECT_ID),
    VITE_FIREBASE_APP_ID: v(import.meta.env.VITE_FIREBASE_APP_ID),
    VITE_APPCHECK_SITE_KEY: v(import.meta.env.VITE_APPCHECK_SITE_KEY),
  };
  if (!env.VITE_FIREBASE_API_KEY || !env.VITE_FIREBASE_PROJECT_ID) {
    throw new Error("Configuração do Firebase ausente. Copie .env.example para .env.local e preencha.");
  }
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
  });

  // App Check: só aceita chamadas vindas deste site (ative a imposição no console).
  if (env.VITE_APPCHECK_SITE_KEY) {
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(env.VITE_APPCHECK_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
  }

  const auth = getAuth(app);
  // Cache offline: escritas gravam local na hora e sincronizam quando houver sinal (academia sem Wi-Fi).
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    ignoreUndefinedProperties: true,
  });

  const uid = () => {
    const u = auth.currentUser;
    if (!u) throw new Error("Sessão expirada. Entre novamente.");
    return u.uid;
  };
  const userCol = (name: string) => collection(db, "users", uid(), name);

  return {
    onAuth: (cb) =>
      onAuthStateChanged(auth, (u) => cb(u ? { uid: u.uid, email: u.email } : null)),
    signIn: async (email, password) => void (await signInWithEmailAndPassword(auth, email, password)),
    signOut: () => signOut(auth),

    watchConfig: (key, cb) =>
      onSnapshot(doc(userCol("config"), key), (snap) => {
        cb(snap.exists() ? (snap.data() as never) : undefined, !snap.exists() && !snap.metadata.fromCache);
      }),
    setConfig: (key, value) => setDoc(doc(userCol("config"), key), clean(value) as object),

    watchSessions: (cb, onError) =>
      onSnapshot(
        query(userCol("sessions"), orderBy("date", "asc")),
        (snap) => cb(snap.docs.map((d) => ({ ...(d.data() as Session), id: d.id }))),
        onError,
      ),
    // Com cache offline a promessa só resolve após o servidor confirmar; quem chama não precisa esperar.
    saveSession: (s) => setDoc(doc(userCol("sessions"), s.id), clean(s)),

    watchDietLogs: (cb) =>
      onSnapshot(userCol("dietLog"), (snap) => cb(snap.docs.map((d) => d.data() as DietLog))),
    saveDietLog: (l) => setDoc(doc(userCol("dietLog"), l.date), clean(l)),

    async exportAll() {
      const out: Record<string, unknown> = { exportedAt: new Date().toISOString(), version: 2 };
      for (const name of ["config", "sessions", "dietLog"]) {
        const snap = await getDocs(userCol(name));
        out[name] = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
      }
      return out;
    },
  };
}
