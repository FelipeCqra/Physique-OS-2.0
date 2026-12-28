export type Group =
  | "peito" | "costas" | "ombro" | "biceps" | "triceps" | "antebraco"
  | "quadriceps" | "posterior" | "panturrilha" | "lombar" | "abdomen"
  /** aquecimento/abdominais de apoio: aparece no catálogo e nos treinos, mas NÃO soma no volume semanal */
  | "preparacao";

export const GROUP_LABEL: Record<Group, string> = {
  peito: "Peito", costas: "Costas", ombro: "Ombro", biceps: "Bíceps", triceps: "Tríceps",
  antebraco: "Antebraço", quadriceps: "Quadríceps/Adutor", posterior: "Posterior/Glúteo",
  panturrilha: "Panturrilha", lombar: "Lombar", abdomen: "Abdômen", preparacao: "Preparação",
};

export interface Exercise {
  id: string;
  name: string;
  group: Group;
  /** "tempo" = isometria (sem carga, mede segundos) */
  mode: "reps" | "tempo";
}

export interface PlanItem { exerciseId: string; sets: number }
export interface Plan { id: string; name: string; kind: "upper" | "lower"; items: PlanItem[] }
export interface ScheduleDay { dow: number; planId: string | null; cardioMin?: number }

export type SetType = "warmup" | "feeder" | "work";
export const SET_LABEL: Record<SetType, string> = { warmup: "Aquec.", feeder: "Feeder", work: "Válida" };

/** Técnica avançada aplicada a uma série. A carga/reps da própria linha é a série principal. */
export interface DropStep { plates?: number | null; load?: number | null; reps?: number | null }
export type Technique =
  /** blocks = repetições de cada bloco de rest-pause feito DEPOIS da série principal */
  | { kind: "restpause"; blocks: number[] }
  /** exercício conjugado + carga/placas (e reps) usados nele */
  | { kind: "biset"; exerciseId: string; name: string; plates?: number | null; load?: number | null; reps?: number | null }
  /** cada drop = uma redução de carga; o nº de drops é drops.length */
  | { kind: "drop"; drops: DropStep[] };
export const TECHNIQUE_LABEL = { restpause: "Rest-pause", biset: "Bi-set", drop: "Drop set" } as const;

export interface SetLog {
  type: SetType;
  plates?: number | null;
  load?: number | null;
  reps: number | null;
  done?: boolean;
  technique?: Technique;
}
export interface ExerciseLog { exerciseId: string; name: string; sets: SetLog[]; note?: string }

export interface Session {
  id: string;
  date: string;               // YYYY-MM-DD (local)
  planId: string | null;
  planName: string;
  phaseId?: string | null;
  weekInPhase?: number | null;
  notes?: string;
  exercises: ExerciseLog[];
  durationMin?: number | null;
  createdAt: number;
  updatedAt: number;
  deleted?: boolean;
}

export interface Phase {
  id: string;
  group: string;               // "Cutting", "Lean Bulk"...
  name: string;                // "Bloco 2"
  kind: "bloco" | "deload" | "manutencao";
  start: string;
  end: string | null;
  kcal: string;
  note?: string;
}

export interface Meal { title: string; time: string; desc: string; kcal: number; carb: number; prot: number; fat: number }
/** Dieta constante (sem ciclo de carbo): cada plano vale para um período (normalmente um bloco). */
export interface DietPlan {
  id: string;
  name: string;
  start: string;               // YYYY-MM-DD
  end: string | null;
  targets: { kcal: number; carb: number; prot: number; fat: number };
  meals: Meal[];
}
export interface Diet { plans: DietPlan[] }
export interface DietLog { date: string; eaten: boolean[]; waterMl?: number }

export interface Settings {
  restSeconds: number;
  volumeTargets: Partial<Record<Group, number>>;
  theme: "auto" | "dark" | "light";
  /** versão da organização do catálogo já aplicada (ver catalog.ts) */
  catalogVersion?: number;
}

export interface Catalog { items: Exercise[] }
export interface Plans { items: Plan[]; schedule: ScheduleDay[] }
export interface Phases { items: Phase[] }
