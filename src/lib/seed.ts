// Conteúdo inicial (migrado do app antigo). É gravado no Firestore no 1º login
// e, a partir daí, a fonte da verdade é o banco — não este arquivo.
import type { Catalog, Diet, Exercise, Group, Phases, Plans, Settings } from "./types";

const slug = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

const byGroup: Record<Group, string[]> = {
  peito: ["Supino inclinado articulado", "Supino inclinado halter", "Supino reto máquina", "Supino reto halter", "Fly máquina", "Peck deck"],
  costas: [
    "Remada T-bar aberta", "Remada T-bar fechada", "Puxador bilateral", "Puxador aberto romano", "Puxador fechado romano",
    "Puxador aberto pronado", "Remada baixa máquina apoio de peito", "Remada baixa romano fechado", "Remada curvada halter",
  ],
  lombar: ["Extensão lombar no banco romano"],
  ombro: [
    "Elevação lateral máquina sentado", "Elevação lateral unilateral cabo", "Elevação lateral em pé máquina", "Elevação lateral halter",
    "Desenvolvimento máquina", "Desenvolvimento halter", "Desenvolvimento smith",
  ],
  biceps: ["Rosca unilateral cabo", "Rosca Scott", "Rosca Scott unilateral", "Rosca martelo corda", "Rosca martelo halter", "Rosca direta halter", "Rosca direta cabo"],
  triceps: ["Tríceps pulley", "Tríceps pulley encostado", "Tríceps testa unilateral cabo", "Tríceps corda"],
  antebraco: ["Rosca inversa barra", "Rosca inversa cabo", "Flexão de punho com halter", "Flexão de punho cabo", "Extensão de punho barra", "Extensão de punho cabo"],
  quadriceps: [
    "Cadeira extensora", "Leg horizontal unilateral", "Leg horizontal", "Hack machine", "Leg 45", "Agachamento smith",
    "Afundo máquina", "Agachamento máquina", "Belt squat", "Cadeira adutora",
  ],
  posterior: [
    "Mesa flexora unilateral", "Cadeira flexora unilateral", "Mesa flexora", "Cadeira flexora", "Stiff",
    "Flexor em pé unilateral", "Cadeira abdutora",
  ],
  panturrilha: ["Panturrilha leg horizontal", "Panturrilha sentado", "Panturrilha em pé unilateral livre"],
  abdomen: [
    "Abdominal supra máquina", "Abdominal infra máquina", "Abdominal infra livre", "Abdominal oblíquo livre",
    "Canoinha isometria", "Aquecimento manguito",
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
        it("Remada T-bar aberta", 2), it("Supino inclinado articulado", 3), it("Peck deck", 2),
        it("Elevação lateral máquina sentado", 3), it("Rosca unilateral cabo", 2), it("Tríceps pulley", 3),
        it("Flexão de punho com halter", 2),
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
        it("Cadeira flexora unilateral", 2), it("Belt squat", 2), it("Cadeira abdutora", 1), it("Stiff", 2),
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

export const seedDiet: Diet = {
  title: "Cutting Bloco 2 · Ciclo de carbo",
  validUntil: "2026-12-27",
  weekly: ["medio_alto", "alto", "medio", "baixo", "alto", "medio", "medio_alto"],
  profiles: [
    {
      id: "baixo", name: "Carbo baixo", tone: "info",
      targets: { kcal: 2049, carb: 214, prot: 160, fat: 62 },
      meals: [
        { title: "Refeição 1", time: "10h", desc: "70g tapioca + 5 ovos + 20g aveia em flocos finos + 1 banana", kcal: 673, carb: 75, prot: 34, fat: 28 },
        { title: "Refeição 2", time: "14h", desc: "170g filé de frango (cru) + 40g macarrão (cru) + 50g batata (crua)", kcal: 360, carb: 35, prot: 45, fat: 4 },
        { title: "Refeição 3", time: "18h", desc: "170g filé de frango (cru) + 40g macarrão (cru) + 50g batata (crua)", kcal: 360, carb: 35, prot: 45, fat: 4 },
        { title: "Refeição 4", time: "22h", desc: "80g cuscuz (cru) + 5 ovos", kcal: 656, carb: 69, prot: 36, fat: 26 },
      ],
    },
    {
      id: "medio", name: "Carbo médio", tone: "ok",
      targets: { kcal: 2371, carb: 283, prot: 167, fat: 63 },
      meals: [
        { title: "Refeição 1", time: "10h", desc: "120g tapioca + 5 ovos + 30g aveia em flocos finos + 1 banana", kcal: 829, carb: 109, prot: 35, fat: 28 },
        { title: "Refeição 2", time: "14h", desc: "170g filé de frango (cru) + 70g macarrão (cru) + 100g batata (crua)", kcal: 495, carb: 63, prot: 50, fat: 5 },
        { title: "Refeição 3", time: "18h", desc: "170g filé de frango (cru) + 40g macarrão (cru) + 100g batata (crua)", kcal: 392, carb: 42, prot: 46, fat: 4 },
        { title: "Refeição 4", time: "22h", desc: "80g cuscuz (cru) + 5 ovos", kcal: 655, carb: 69, prot: 36, fat: 26 },
      ],
    },
    {
      id: "medio_alto", name: "Carbo médio-alto", tone: "warn",
      targets: { kcal: 2452, carb: 302, prot: 168, fat: 64 },
      meals: [
        { title: "Refeição 1", time: "10h", desc: "120g tapioca + 5 ovos + 30g aveia em flocos finos + 1 banana", kcal: 829, carb: 109, prot: 35, fat: 28 },
        { title: "Refeição 2", time: "14h", desc: "170g filé de frango (cru) + 70g macarrão (cru) + 100g batata (crua)", kcal: 495, carb: 63, prot: 50, fat: 5 },
        { title: "Refeição 3", time: "18h", desc: "170g filé de frango (cru) + 40g macarrão (cru) + 100g batata (crua) + 1 banana", kcal: 473, carb: 61, prot: 47, fat: 5 },
        { title: "Refeição 4", time: "22h", desc: "80g cuscuz (cru) + 5 ovos", kcal: 655, carb: 69, prot: 36, fat: 26 },
      ],
    },
    {
      id: "alto", name: "Carbo alto", tone: "accent",
      targets: { kcal: 2721, carb: 359, prot: 175, fat: 65 },
      meals: [
        { title: "Refeição 1", time: "10h", desc: "130g tapioca + 5 ovos + 30g aveia em flocos finos + 1 banana", kcal: 854, carb: 115, prot: 35, fat: 28 },
        { title: "Refeição 2", time: "14h", desc: "170g filé de frango (cru) + 80g macarrão (cru) + 100g batata (crua)", kcal: 529, carb: 70, prot: 51, fat: 5 },
        { title: "Refeição 3", time: "18h", desc: "170g filé de frango (cru) + 80g macarrão (cru) + 100g batata (crua) + 1 banana", kcal: 610, carb: 89, prot: 52, fat: 6 },
        { title: "Refeição 4", time: "22h", desc: "100g cuscuz (cru) + 5 ovos", kcal: 728, carb: 85, prot: 37, fat: 26 },
      ],
    },
  ],
};

export const seedSettings: Settings = {
  restSeconds: 90,
  theme: "auto",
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
