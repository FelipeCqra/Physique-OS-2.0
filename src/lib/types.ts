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

export interface SetLog {
  type: SetType;
  plates?: number | null;
  load?: number | null;
  reps: number | null;
  done?: boolean;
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
export interface DietProfile {
  id: string; name: string; tone: "info" | "ok" | "warn" | "accent";
  targets: { kcal: number; carb: number; prot: number; fat: number };
  meals: Meal[];
}
export interface Diet {
  title: string;
  validUntil?: string;
  /** índice 0 = domingo → id do perfil */
  weekly: string[];
  profiles: DietProfile[];
}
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
