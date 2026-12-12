// Modo demonstração (npm run demo): sem Firebase, tudo no localStorage.
// Gera ~10 semanas de treinos fictícios para as telas de evolução terem o que mostrar.
import type { Backend } from "./backend";
import { seedCatalog, seedPlans } from "./seed";
import type { DietLog, Session } from "./types";
import { addDays, isoDate, uid } from "./util";

const K = (s: string) => `physique-demo:${s}`;
const read = <T>(k: string, d: T): T => {
  try { return JSON.parse(localStorage.getItem(K(k)) ?? "null") ?? d; } catch { return d; }
};
const write = (k: string, v: unknown) => localStorage.setItem(K(k), JSON.stringify(v));

function fakeSessions(): Session[] {
  const out: Session[] = [];
  const today = isoDate();
  const name = (id: string) => seedCatalog.items.find((e) => e.id === id)?.name ?? id;
  for (let w = 10; w >= 0; w--) {
    for (const day of seedPlans.schedule) {
      if (!day.planId) continue;
      const base = addDays(today, -w * 7);
      const dow = new Date(base + "T00:00").getDay();
      const date = addDays(base, day.dow - dow);
      if (date >= today) continue;
      const plan = seedPlans.items.find((p) => p.id === day.planId)!;
      out.push({
        id: uid(), date, planId: plan.id, planName: plan.name, createdAt: Date.now(), updatedAt: Date.now(),
        exercises: plan.items.map((it, i) => ({
          exerciseId: it.exerciseId, name: name(it.exerciseId),
          sets: [
            { type: "warmup" as const, load: 20 + i * 2, reps: 15, done: true },
            ...Array.from({ length: it.sets }, (_, k) => ({
              type: "work" as const, load: 30 + i * 4 + (10 - w) * 1.25, reps: 10 - (k % 2) + ((w + i) % 3), done: true,
            })),
          ],
        })),
      });
    }
  }
  return out;
}

export function createDemoBackend(): Backend {
  const subs = new Set<() => void>();
  const notify = () => subs.forEach((f) => f());
  const sub = (fn: () => void) => { subs.add(fn); fn(); return () => void subs.delete(fn); };

  if (!localStorage.getItem(K("sessions"))) write("sessions", fakeSessions());

  return {
    onAuth: (cb) => { queueMicrotask(() => cb({ uid: "demo", email: "demo@local" })); return () => {}; },
    signIn: async () => {},
    signOut: async () => {},
    watchConfig: (key, cb) => sub(() => { const v = read<unknown>("cfg:" + key, undefined); cb(v as never, v === undefined); }),
    setConfig: async (key, v) => { write("cfg:" + key, v); notify(); },
    watchSessions: (cb) => sub(() => cb(read<Session[]>("sessions", []))),
    saveSession: async (s) => {
      const all = read<Session[]>("sessions", []);
      const i = all.findIndex((x) => x.id === s.id);
      if (i >= 0) all[i] = s; else all.push(s);
      write("sessions", all); notify();
    },
    watchDietLogs: (cb) => sub(() => cb(read<DietLog[]>("dietlogs", []))),
    saveDietLog: async (l) => {
      const all = read<DietLog[]>("dietlogs", []).filter((x) => x.date !== l.date);
      all.push(l); write("dietlogs", all); notify();
    },
    exportAll: async () => ({ demo: true, sessions: read("sessions", []) }),
  };
}
