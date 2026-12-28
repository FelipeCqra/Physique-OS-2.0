// Conteúdo inicial (migrado do app antigo). É gravado no Firestore no 1º login
// e, a partir daí, a fonte da verdade é o banco — não este arquivo.
import type { Catalog, Diet, Exercise, Group, Phases, Plans, Settings } from "./types";
import { slug } from "./util";

const byGroup: Record<Group, string[]> = {
  peito: ["Supino inclinado articulado", "Supino inclinado halter", "Supino reto máquina", "Supino reto halter", "Fly máquina", "Peck deck", "Crossover"],
  costas: [
    "Remada T-Bar", "Puxador bilateral", "Puxador aberto romano", "Puxador fechado romano", "Puxador aberto pronado",
    "Remada baixa máquina apoio de peito", "Remada baixa romano fechado", "Remada curvada halter", "Remada curvada máquina bilateral",
  ],
  lombar: ["Extensão lombar no banco romano"],
  ombro: [
    "Elevação lateral máquina sentado", "Elevação lateral unilateral cabo", "Elevação lateral em pé máquina", "Elevação lateral halter",
    "Desenvolvimento máquina", "Desenvolvimento halter", "Desenvolvimento smith",
  ],
  biceps: ["Rosca unilateral cabo", "Rosca Scott", "Rosca Scott unilateral", "Rosca martelo corda", "Rosca martelo halter", "Rosca direta halter", "Rosca direta cabo"],
  triceps: ["Tríceps pulley", "Tríceps testa unilateral cabo", "Tríceps corda"],
  antebraco: ["Rosca inversa barra", "Rosca inversa cabo", "Flexão de punho cabo"],
  quadriceps: [
    "Cadeira extensora", "Leg horizontal unilateral", "Leg horizontal", "Hack machine", "Leg 45", "Agachamento smith",
    "Afundo máquina", "Agachamento máquina", "Belt squat", "Cadeira adutora",
  ],
  posterior: ["Flexora Unilateral", "Mesa flexora", "Cadeira flexora", "Stiff", "Levantamento Terra", "Cadeira abdutora"],
  panturrilha: ["Panturrilha leg horizontal", "Panturrilha sentado", "Panturrilha em pé unilateral livre"],
  abdomen: ["Canoinha isometria"],
  preparacao: [
    "Aquecimento manguito", "Abdominal supra máquina", "Abdominal infra máquina", "Abdominal infra livre",
    "Abdominal oblíquo livre", "Abdominal supra corda",
  ],
};

export const seedCatalog: Catalog = {
  items: (Object.entries(byGroup) as [Group, string[]][]).flatMap(([group, names]) =>
    names.map<Exercise>((name) => ({
      id: slug(name),
      name,
      group,
      mode: name === "Canoinha isometria" ? "tempo" : "reps",
    })),
  ),
};

const it = (name: string, sets: number) => ({ exerciseId: slug(name), sets });

export const seedPlans: Plans = {
  items: [
    {
      id: "upper-a", name: "Upper A", kind: "upper",
      items: [
        it("Remada T-Bar", 2), it("Supino inclinado articulado", 3), it("Peck deck", 2),
        it("Elevação lateral máquina sentado", 3), it("Rosca unilateral cabo", 2), it("Tríceps pulley", 3),
        it("Flexão de punho cabo", 2),
      ],
    },
    {
      id: "lower-a", name: "Lower A", kind: "lower",
      items: [
        it("Cadeira adutora", 1), it("Cadeira flexora", 2), it("Belt squat", 3), it("Panturrilha sentado", 2),
        it("Panturrilha em pé unilateral livre", 1), it("Extensão lombar no banco romano", 2),
      ],
    },
    {
      id: "upper-b", name: "Upper B", kind: "upper",
      items: [
        it("Remada baixa máquina apoio de peito", 2), it("Puxador fechado romano", 3), it("Supino reto máquina", 3),
        it("Rosca Scott", 3), it("Tríceps corda", 2), it("Desenvolvimento halter", 2), it("Rosca inversa barra", 2),
      ],
    },
    {
      id: "lower-b", name: "Lower B", kind: "lower",
      items: [
        it("Flexora Unilateral", 2), it("Belt squat", 2), it("Cadeira abdutora", 1), it("Stiff", 2),
        it("Panturrilha sentado", 2), it("Extensão lombar no banco romano", 2),
      ],
    },
  ],
  // 0 = domingo
  schedule: [
    { dow: 0, planId: null },
    { dow: 1, planId: "upper-a", cardioMin: 30 },
    { dow: 2, planId: "lower-a" },
    { dow: 3, planId: null, cardioMin: 30 },
    { dow: 4, planId: "upper-b", cardioMin: 30 },
    { dow: 5, planId: "lower-b" },
    { dow: 6, planId: null, cardioMin: 30 },
  ],
};

export const seedPhases: Phases = {
  items: [
    { id: "p01", group: "Manutenção", name: "Deload inicial", kind: "deload", start: "2026-05-04", end: "2026-05-10", kcal: "2400 kcal", note: "Volume −50%, sem falha." },
    { id: "p02", group: "Manutenção", name: "Manutenção", kind: "manutencao", start: "2026-05-11", end: "2026-05-31", kcal: "2400 → 2600 kcal" },
    { id: "p03", group: "Lean Bulk", name: "Bloco 1", kind: "bloco", start: "2026-06-01", end: "2026-07-05", kcal: "2700 → 2850 kcal" },
    { id: "p04", group: "Lean Bulk", name: "Deload 1", kind: "deload", start: "2026-07-06", end: "2026-07-12", kcal: "2600 kcal" },
    { id: "p05", group: "Lean Bulk", name: "Bloco 2", kind: "bloco", start: "2026-07-13", end: "2026-09-27", kcal: "2800 → 3200 kcal" },
    { id: "p06", group: "Lean Bulk", name: "Deload 2", kind: "deload", start: "2026-09-28", end: "2026-10-04", kcal: "2900 kcal" },
    { id: "p07", group: "Lean Bulk", name: "Bloco 3", kind: "bloco", start: "2026-10-05", end: "2026-11-01", kcal: "3000 → 3100 kcal" },
    { id: "p08", group: "Cutting", name: "Bloco 1", kind: "bloco", start: "2026-11-02", end: "2026-11-22", kcal: "2800 → 2600 kcal" },
    { id: "p09", group: "Cutting", name: "Deload 1", kind: "deload", start: "2026-11-23", end: "2026-11-29", kcal: "2800 kcal" },
    { id: "p10", group: "Cutting", name: "Bloco 2", kind: "bloco", start: "2026-11-30", end: "2026-12-27", kcal: "2400 kcal" },
    { id: "p11", group: "Cutting", name: "Deload 2", kind: "deload", start: "2026-12-28", end: "2027-01-03", kcal: "2600 kcal" },
    { id: "p12", group: "Cutting", name: "Bloco 3", kind: "bloco", start: "2027-01-04", end: "2027-01-31", kcal: "2100 – 2200 kcal" },
    { id: "p13", group: "Cutting", name: "Lapidação final", kind: "bloco", start: "2027-02-01", end: null, kcal: "a definir", note: "Ajustes finais pós-cutting." },
  ],
};

const REF4 = { title: "Refeição 4", time: "22h", desc: "80g cuscuz cru + 5 ovos", kcal: 656, carb: 69, prot: 36, fat: 26 };

export const seedDiet: Diet = {
  plans: [
    {
      id: "cut-b2", name: "Cutting · Bloco 2", start: "2026-11-30", end: "2026-12-27",
      targets: { kcal: 2420, carb: 296, prot: 167, fat: 64 },
      meals: [
        { title: "Refeição 1", time: "10h", desc: "5 ovos + 120g tapioca + 30g aveia + 1 banana prata", kcal: 829, carb: 109, prot: 35, fat: 28 },
        { title: "Refeição 2", time: "14h", desc: "170g filé de peito cru + 50g macarrão cru + 100g batata inglesa crua", kcal: 427, carb: 49, prot: 47, fat: 5 },
        { title: "Refeição 3", time: "18h", desc: "170g filé de peito cru + 50g macarrão cru + 100g batata inglesa crua + 1 banana", kcal: 509, carb: 68, prot: 48, fat: 5 },
        { ...REF4 },
      ],
    },
    {
      id: "cut-b3", name: "Cutting · Bloco 3", start: "2027-01-04", end: "2027-01-31",
      targets: { kcal: 2307, carb: 268, prot: 165, fat: 64 },
      meals: [
        { title: "Refeição 1", time: "10h", desc: "5 ovos + 100g tapioca + 30g aveia + 1 banana prata", kcal: 782, carb: 98, prot: 35, fat: 28 },
        { title: "Refeição 2", time: "14h", desc: "170g filé de peito cru + 70g macarrão cru", kcal: 428, carb: 48, prot: 48, fat: 5 },
        { title: "Refeição 3", time: "18h", desc: "170g filé de peito cru + 50g macarrão cru + 1 banana", kcal: 442, carb: 53, prot: 46, fat: 5 },
        { ...REF4 },
      ],
    },
  ],
};

export const seedSettings: Settings = {
  restSeconds: 90,
  theme: "auto",
  catalogVersion: 2,
  volumeTargets: {
    costas: 7, peito: 8, ombro: 5, biceps: 5, triceps: 5, antebraco: 4,
    quadriceps: 7, posterior: 6, panturrilha: 5, lombar: 4,
  },
};

/** Textos de apoio (migrados do protocolo antigo) */
export const RITUAIS = {
  upper: {
    titulo: "Dia de superior (Upper A e B)",
    mobilidade: "2 exercícios do fisio (1 no solo, 1 em pé). Alongue o peitoral, solte o rotador externo e passe o rolo no redondo maior. Aqueça o manguito (2×15 supinado).",
    abdominal: "Canoinha isometria 1×30″ e oblíquo no chão 1×15 + abdominal supra máquina 2×12.",
  },
  lower: {
    titulo: "Dia de inferior (Lower A e B)",
    mobilidade: "Alongue o posterior em pé e com a perna à frente. Solte o adutor em borboleta e depois unilateral. Mobilize extensores de quadril e tornozelo. Solte o glúteo deitado, alongue o quadríceps (sentado nos calcanhares e unilateral no espaldar) e a panturrilha no espaldar.",
    abdominal: "Canoinha isometria 1×30″ + abdominal infra livre 2×10.",
  },
};

export const GUIA_SERIES = [
  { titulo: "Primeiro exercício (padrão)", itens: ["1×15 aquecimento", "1×10 e 1×6 feeders", "1–3×8–12 válidas"], nota: "Carga alta ou aquecimento lento: some 1×3 (feeder) antes das válidas. Aquecimento rápido: 1×12, 1×6 e 1×3 antes das válidas." },
  { titulo: "Músculo pré-aquecido", itens: ["1×8 e 1×4 feeders antes das válidas", "Só 1×8 se já estiver bem aquecido"], nota: "" },
];
