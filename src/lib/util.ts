import type { ExerciseLog, Group, Phase, Session, SetLog, Technique } from "./types";

const pad = (n: number) => String(n).padStart(2, "0");

export function isoDate(d = new Date()): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parseISO(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function diffDays(a: string, b: string): number {
  return Math.round((parseISO(b).getTime() - parseISO(a).getTime()) / 86_400_000);
}
export function addDays(s: string, n: number): string {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}
export const fmtDate = (s: string) => {
  const [y, m, d] = s.split("-");
  return `${d}/${m}/${y}`;
};
export const fmtShort = (s: string) => {
  const d = parseISO(s);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
};
export const DOW_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const DOW_LONG = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

/** Segunda-feira da semana de `date` (semana começa na segunda) */
export function weekStart(date: string): string {
  const dow = parseISO(date).getDay();
  return addDays(date, -((dow + 6) % 7));
}

export function phaseOn(phases: Phase[], date: string): Phase | null {
  return phases.find((p) => p.start <= date && (p.end === null || date <= p.end)) ?? null;
}
export function weekInPhase(phase: Phase | null, date: string): number | null {
  if (!phase) return null;
  return Math.floor(diffDays(phase.start, date) / 7) + 1;
}

export const uid = () =>
  (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`).replace(/-/g, "").slice(0, 20);

/** Epley, só faz sentido até ~12 reps */
export function e1rm(load: number, reps: number): number {
  return reps <= 1 ? load : load * (1 + reps / 30);
}

/** valor comparável de uma série: kg → e1RM; só placas → placas */
export function setScore(s: SetLog): { value: number; unit: "kg" | "pl" } | null {
  if (s.type !== "work" || !s.reps) return null;
  if (s.load) return { value: e1rm(s.load, s.reps), unit: "kg" };
  if (s.plates) return { value: s.plates, unit: "pl" };
  return null;
}

export function workSets(ex: ExerciseLog): SetLog[] {
  return ex.sets.filter((s) => s.type === "work" && s.reps);
}

/** séries válidas por grupo muscular numa janela [from, to] */
export function volumeByGroup(
  sessions: Session[],
  groupOf: (exerciseId: string) => Group | undefined,
  from: string,
  to: string,
): Partial<Record<Group, number>> {
  const out: Partial<Record<Group, number>> = {};
  for (const s of sessions) {
    if (s.deleted || s.date < from || s.date > to) continue;
    for (const ex of s.exercises) {
      const g = groupOf(ex.exerciseId);
      if (!g || g === "preparacao") continue;
      out[g] = (out[g] ?? 0) + workSets(ex).length;
    }
  }
  return out;
}

export const num = (v: unknown): number | null => {
  if (v === "" || v == null) return null;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

export const fmtNum = (n: number, d = 2) => String(Number(n.toFixed(d))).replace(".", ",");
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** "40 kg × 8", "6 pl × 10", "kg"... usado no histórico e nos resumos */
export const loadText = (x: { plates?: number | null; load?: number | null; reps?: number | null }) => {
  const c = x.load ? `${fmtNum(x.load)} kg` : x.plates ? `${fmtNum(x.plates)} pl` : "";
  return [c, x.reps ? `× ${x.reps}` : ""].filter(Boolean).join(" ") || "—";
};

export function techniqueText(t: Technique | undefined): string {
  if (!t) return "";
  if (t.kind === "restpause") return `Rest-pause · ${t.blocks.length} ${t.blocks.length === 1 ? "bloco" : "blocos"}: ${t.blocks.join(" + ")} reps`;
  if (t.kind === "biset") return `Bi-set com ${t.name} · ${loadText(t)}`;
  return `Drop set · ${t.drops.length} ${t.drops.length === 1 ? "drop" : "drops"}: ${t.drops.map(loadText).join(" → ")}`;
}
