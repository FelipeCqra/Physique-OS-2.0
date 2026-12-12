// Conversor do backup do app antigo (coleção "treinos") para o modelo novo.
// Função pura: não toca no banco. A tela de Ajustes mostra o relatório antes de gravar.
import type { Exercise, ExerciseLog, Group, Phase, Session, SetLog, SetType } from "./types";
import { seedCatalog } from "./seed";
import { phaseOn, slug, weekInPhase } from "./util";

interface OldSet { tipo?: string; placas?: unknown; carga?: unknown; reps?: unknown }
interface OldEx { nome?: string; feedback?: string; series?: OldSet[] }
interface OldSession {
  id: string; semana?: number; semanaNum?: number; dataTreino?: string; treino?: string; faseDescricao?: string;
  notasGerais?: string; exercicios?: OldEx[]; deletado?: boolean; criadoEm?: { seconds?: number }; dataMilisegundos?: number;
}

export interface LegacyReport {
  sessions: Session[];
  newExercises: Exercise[];
  skipped: { id: string; date: string; reason: string }[];
  assumptions: string[];
  perPhase: [string, number][];
  withoutSets: number;
  weekRuleMismatches: string[];
  firstDate: string;
  lastDate: string;
}

const PLAN_NAME: Record<string, string> = {
  UPPER: "Upper", LOWER: "Lower", PULL_PEITO: "Pull + Peito", PUSH_COSTAS: "Push + Costas", LEGS1: "Legs 1", LEGS2: "Legs 2",
  PUSH: "Push", PULL: "Pull", ADICIONAL: "Adicional", COMPLEMENTO: "Complemento", DELOAD: "Deload",
};
const SET_TYPE: Record<string, SetType> = { Aquecimento: "warmup", Ajuste: "feeder", "Válida": "work" };

/** nomes antigos (livres) → nome canônico do catálogo. Chave = slug do nome sem o sufixo "(2)", "(3x30")" etc. */
const ALIAS: Record<string, string> = {
  "abdomen-supra-maquina": "Abdominal supra máquina",
  "abdomen-infra-maquina": "Abdominal infra máquina",
  "abdomen-canoinha": "Canoinha isometria",
  "abdomen-supra-corda": "Abdominal supra corda",
  manguito: "Aquecimento manguito",
  "elevacao-lateral-cabo-unilateral": "Elevação lateral unilateral cabo",
  "elevacao-lateral-maquina": "Elevação lateral máquina sentado",
  "extensao-lombar-paravertabral-posterior": "Extensão lombar no banco romano",
  "panturrilha-em-pe-unilateral": "Panturrilha em pé unilateral livre",
  "remada-baixa-cabo-apoio-de-peito": "Remada baixa máquina apoio de peito",
  "triceps-pulley-sem-apoio": "Tríceps pulley",
  "triceps-pulley-encostado": "Tríceps pulley",
  "remada-t-bar-aberta": "Remada T-Bar",
  "remada-t-bar-fechada": "Remada T-Bar",
  "mesa-flexora-unilateral": "Flexora Unilateral",
  "cadeira-flexora-unilateral": "Flexora Unilateral",
  "banco-romano-baixo": "Extensão lombar no banco romano",
  // registrado como "Flexor em pé" porque a ficha Lower antiga não tinha extensão lombar
  "flexor-em-pe-unilateral": "Extensão lombar no banco romano",
};
const ASSUMED = [
  "Elevação lateral máquina → Elevação lateral máquina sentado",
  "Extensão lombar (paravertabral + posterior) → Extensão lombar no banco romano",
  "Remada baixa cabo apoio de peito → Remada baixa máquina apoio de peito",
  "Panturrilha em pé unilateral → Panturrilha em pé unilateral livre",
  "Flexor em pé unilateral (dez/2026) → Extensão lombar no banco romano",
];

const stripSuffix = (n: string) => n.replace(/\s*\([^)]*\)\s*$/, "").trim();
const toNum = (v: unknown): number | null => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v !== "string") return null;
  const t = v.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null;
};
const groupOfLegacyWeek = (w: number) => (w <= 3 ? "Manutenção" : w <= 25 ? "Lean Bulk" : "Cutting");

export function convertLegacy(raw: unknown, catalog: Exercise[], phases: Phase[]): LegacyReport {
  if (!Array.isArray(raw)) throw new Error("Arquivo inválido: esperado a lista de treinos do backup antigo.");
  const byId = new Map(catalog.map((e) => [e.id, e]));
  const novos = new Map<string, Exercise>();
  const skipped: LegacyReport["skipped"] = [];
  const sessions: Session[] = [];
  const perPhase = new Map<string, number>();
  const mismatches: string[] = [];
  let withoutSets = 0;

  const seedById = new Map(seedCatalog.items.map((e) => [e.id, e]));
  const resolve = (nome: string): { id: string; name: string } => {
    const key = slug(stripSuffix(nome));
    const canon = ALIAS[key];
    const id = canon ? slug(canon) : key;
    const hit = byId.get(id);
    if (hit) return { id: hit.id, name: hit.name };
    const fromSeed = seedById.get(id); // catálogo ainda não reorganizado: cria o exercício final
    if (fromSeed) {
      if (!novos.has(fromSeed.id)) novos.set(fromSeed.id, { ...fromSeed });
      return { id: fromSeed.id, name: fromSeed.name };
    }
    throw new Error(`Exercício sem correspondência: "${nome}"`);
  };

  for (const o of raw as OldSession[]) {
    const date = o.dataTreino ?? "";
    if (o.deletado) { skipped.push({ id: o.id, date, reason: "marcado como excluído no app antigo" }); continue; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { skipped.push({ id: o.id, date, reason: "sem data válida" }); continue; }
    if (!o.exercicios?.length) { skipped.push({ id: o.id, date, reason: "sessão sem exercícios" }); continue; }

    const exercises: ExerciseLog[] = o.exercicios.map((e) => {
      const r = resolve(e.nome ?? "");
      const sets: SetLog[] = [];
      for (const s of e.series ?? []) {
        const reps = toNum(s.reps);
        if (reps === null || reps <= 0) continue; // ex.: "Histórico Adicionado" (sem cargas/reps)
        sets.push({ type: SET_TYPE[s.tipo ?? ""] ?? "work", plates: toNum(s.placas), load: toNum(s.carga), reps, done: true });
      }
      return { exerciseId: r.id, name: r.name, sets, ...(e.feedback?.trim() ? { note: e.feedback.trim() } : {}) };
    });
    if (exercises.every((e) => e.sets.length === 0)) withoutSets++;

    const phase = phaseOn(phases, date);
    const legacyWeek = o.semana ?? o.semanaNum ?? 0;
    if (phase && legacyWeek && phase.group !== groupOfLegacyWeek(legacyWeek) && !(phase.group === "Manutenção" && legacyWeek <= 3)) {
      mismatches.push(`${date}: semana ${legacyWeek} esperava ${groupOfLegacyWeek(legacyWeek)}, data cai em ${phase.group}`);
    }
    const label = phase ? `${phase.group} · ${phase.name}` : "Sem fase";
    perPhase.set(label, (perPhase.get(label) ?? 0) + 1);

    const origin = [`Importado do app antigo`, o.faseDescricao ? `fase "${o.faseDescricao}"` : "", legacyWeek ? `semana ${legacyWeek}` : ""].filter(Boolean).join(" · ");
    const note = [(o.notasGerais ?? "").trim(), origin].filter(Boolean).join("\n\n").slice(0, 3900);
    const created = o.criadoEm?.seconds ? o.criadoEm.seconds * 1000 : (o.dataMilisegundos ?? Date.parse(date));

    sessions.push({
      id: `legacy-${o.id}`, date, planId: null, planName: PLAN_NAME[o.treino ?? ""] ?? (o.treino ?? "Treino"),
      phaseId: phase?.id ?? null, weekInPhase: weekInPhase(phase, date), notes: note, exercises,
      createdAt: created, updatedAt: created,
    });
  }

  sessions.sort((a, b) => a.date.localeCompare(b.date));
  const order = new Map(phases.map((p, i) => [`${p.group} · ${p.name}`, i]));
  return {
    sessions,
    newExercises: [...novos.values()],
    skipped,
    assumptions: ASSUMED,
    perPhase: [...perPhase.entries()].sort((a, b) => (order.get(a[0]) ?? 99) - (order.get(b[0]) ?? 99)),
    withoutSets,
    weekRuleMismatches: mismatches,
    firstDate: sessions[0]?.date ?? "",
    lastDate: sessions[sessions.length - 1]?.date ?? "",
  };
}
