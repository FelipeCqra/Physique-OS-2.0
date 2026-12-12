// Operações sobre o catálogo de exercícios (mesclar, mover de grupo, adicionar, remover).
// Funções puras: recebem o estado, devolvem o novo estado + o que mudou. Quem grava é o app.
import { GROUP_LABEL, type Exercise, type Group, type Plans, type Session } from "./types";
import { slug } from "./util";

export type NewEx = { name: string; group: Group; mode?: Exercise["mode"] };
export type CatalogOp =
  | { op: "merge"; from: string[]; into: NewEx & { id?: string } }
  | { op: "group"; ids: string[]; group: Group }
  | { op: "add"; ex: NewEx }
  | { op: "remove"; ids: string[]; replaceWith?: string };

export const CATALOG_VERSION = 2;

/** Organização combinada em 12/12/2026 */
export const CATALOG_V2: CatalogOp[] = [
  { op: "merge", from: ["remada-t-bar-aberta", "remada-t-bar-fechada"], into: { name: "Remada T-Bar", group: "costas" } },
  { op: "merge", from: ["triceps-pulley-encostado"], into: { id: "triceps-pulley", name: "Tríceps pulley", group: "triceps" } },
  { op: "merge", from: ["mesa-flexora-unilateral", "cadeira-flexora-unilateral"], into: { name: "Flexora Unilateral", group: "posterior" } },
  // "Flexor em pé unilateral" era, na verdade, extensão lombar (a ficha Lower antiga não tinha essa opção)
  { op: "merge", from: ["banco-romano-baixo", "flexor-em-pe-unilateral"], into: { id: "extensao-lombar-no-banco-romano", name: "Extensão lombar no banco romano", group: "lombar" } },
  { op: "group", ids: ["aquecimento-manguito", "abdominal-supra-maquina", "abdominal-infra-maquina", "abdominal-infra-livre", "abdominal-obliquo-livre", "abdominal-supra-corda"], group: "preparacao" },
  { op: "add", ex: { name: "Levantamento Terra", group: "posterior" } },
  { op: "remove", ids: ["flexao-de-punho-com-halter"], replaceWith: "flexao-de-punho-cabo" },
  { op: "remove", ids: ["extensao-de-punho-barra", "extensao-de-punho-cabo"] },
];

export interface CatalogChange {
  catalog: Exercise[];
  plans: Plans;
  sessions: Session[];      // só os que mudaram
  plansChanged: boolean;
  lines: string[];          // resumo legível
}

export function applyOps(ops: CatalogOp[], catalogIn: Exercise[], plansIn: Plans, sessionsIn: Session[]): CatalogChange {
  const catalog = structuredClone(catalogIn);
  const plans = structuredClone(plansIn);
  const sessions = structuredClone(sessionsIn);
  const changed = new Set<string>();
  let plansChanged = false;
  const lines: string[] = [];
  const has = (id: string) => catalog.some((e) => e.id === id);
  const usedIn = (ids: string[]) => sessions.filter((s) => s.exercises.some((e) => ids.includes(e.exerciseId)));
  const remapSessions = (from: string[], to: Exercise) => {
    for (const s of sessions) for (const e of s.exercises) {
      if (from.includes(e.exerciseId)) { e.exerciseId = to.id; e.name = to.name; changed.add(s.id); }
    }
  };
  const remapPlans = (from: string[], to: string | null) => {
    for (const p of plans.items) {
      const before = p.items.length;
      p.items = p.items.flatMap((it) => (from.includes(it.exerciseId) ? (to ? [{ ...it, exerciseId: to }] : []) : [it]));
      if (p.items.some((it) => it.exerciseId === to) || p.items.length !== before) plansChanged = true;
    }
  };
  const name = (id: string) => catalog.find((e) => e.id === id)?.name ?? id;

  for (const op of ops) {
    if (op.op === "merge") {
      const intoId = op.into.id ?? slug(op.into.name);
      const from = op.from.filter((id) => id !== intoId);
      const active = from.filter((id) => has(id) || usedIn([id]).length);
      if (!active.length) continue;
      const names = active.map(name);
      let target = catalog.find((e) => e.id === intoId);
      if (!target) {
        target = { id: intoId, name: op.into.name, group: op.into.group, mode: op.into.mode ?? "reps" };
        catalog.push(target);
      }
      const n = usedIn(active).length;
      remapSessions(active, target);
      const planHit = plans.items.some((p) => p.items.some((i) => active.includes(i.exerciseId)));
      remapPlans(active, target.id);
      if (planHit) plansChanged = true;
      for (const id of active) { const i = catalog.findIndex((e) => e.id === id); if (i >= 0) catalog.splice(i, 1); }
      lines.push(`Mesclar ${names.join(" + ")} → ${target.name}${n ? ` (${n} ${n === 1 ? "treino" : "treinos"})` : ""}`);
    } else if (op.op === "group") {
      const hit = catalog.filter((e) => op.ids.includes(e.id) && e.group !== op.group);
      if (!hit.length) continue;
      hit.forEach((e) => (e.group = op.group));
      lines.push(`Mover para "${GROUP_LABEL[op.group]}": ${hit.map((e) => e.name).join(", ")}`);
    } else if (op.op === "add") {
      const id = slug(op.ex.name);
      if (has(id)) continue;
      catalog.push({ id, name: op.ex.name, group: op.ex.group, mode: op.ex.mode ?? "reps" });
      lines.push(`Adicionar ${op.ex.name} (${GROUP_LABEL[op.ex.group]})`);
    } else {
      for (const id of op.ids) {
        if (!has(id)) continue;
        const n = usedIn([id]).length;
        if (n) { lines.push(`Manter ${name(id)} (usado em ${n} ${n === 1 ? "treino" : "treinos"})`); continue; }
        const rep = op.replaceWith && has(op.replaceWith) ? op.replaceWith : null;
        const inPlan = plans.items.some((p) => p.items.some((i) => i.exerciseId === id));
        remapPlans([id], rep);
        if (inPlan) plansChanged = true;
        lines.push(`Remover ${name(id)}${inPlan ? (rep ? ` (nas fichas, trocado por ${name(rep)})` : " (retirado das fichas)") : ""}`);
        catalog.splice(catalog.findIndex((e) => e.id === id), 1);
      }
    }
  }
  return { catalog, plans, sessions: sessions.filter((s) => changed.has(s.id)), plansChanged, lines };
}
