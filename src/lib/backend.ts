import type { DietLog, Session } from "./types";

export interface AuthUser { uid: string; email: string | null }

/** Contrato único de dados. Há duas implementações: Firestore (produção) e demo (localStorage). */
export interface Backend {
  onAuth(cb: (u: AuthUser | null) => void): () => void;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  /** `confirmedMissing` = o servidor confirmou que o documento não existe (hora de semear). */
  watchConfig<T>(key: string, cb: (v: T | undefined, confirmedMissing: boolean) => void): () => void;
  setConfig(key: string, value: unknown): Promise<void>;
  watchSessions(cb: (s: Session[]) => void, onError: (e: Error) => void): () => void;
  saveSession(s: Session): Promise<void>;
  watchDietLogs(cb: (l: DietLog[]) => void): () => void;
  saveDietLog(l: DietLog): Promise<void>;
  exportAll(): Promise<unknown>;
}

export async function createBackend(): Promise<Backend> {
  if (import.meta.env.VITE_DEMO) return (await import("./backend-demo")).createDemoBackend();
  return (await import("./backend-firebase")).createFirebaseBackend();
}

/** Firestore rejeita `undefined`; isto remove e devolve um objeto simples. */
export const clean = <T>(v: T): T => JSON.parse(JSON.stringify(v));
