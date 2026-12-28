import { createBackend, type AuthUser, type Backend } from "./backend";
import { seedCatalog, seedDiet, seedPhases, seedPlans, seedSettings } from "./seed";
import type {
  Catalog, Diet, DietLog, Exercise, ExerciseLog, Phases, Plan, Plans, Session, SetLog, Settings,
} from "./types";
import type { CatalogChange } from "./catalog";
import type { LegacyReport } from "./legacy";
import { isoDate, phaseOn, setScore, uid, weekInPhase, workSets } from "./util";

export interface Toast { id: number; text: string; tone: "ok" | "warn"; action?: { label: string; run: () => void } }

/** Rascunho do treino em andamento (guardado no aparelho a cada alteração). */
export interface Draft {
  id: string;
  editingId: string | null;
  date: string;
  planId: string | null;
  planName: string;
  notes: string;
  exercises: ExerciseLog[];
  startedAt: number;
}
const DRAFT_KEY = "physique:draft:v2";

const DEFAULTS: Record<string, unknown> = {
  catalog: seedCatalog, plans: seedPlans, phases: seedPhases, diet: seedDiet, settings: seedSettings,
};

class AppState {
  backend: Backend | null = null;
  booting = $state(true);
  bootError = $state("");
  user = $state<AuthUser | null>(null);
  online = $state(navigator.onLine);

  catalog = $state<Catalog>(structuredClone(seedCatalog));
  plans = $state<Plans>(structuredClone(seedPlans));
  phases = $state<Phases>(structuredClone(seedPhases));
  diet = $state<Diet>(structuredClone(seedDiet));
  settings = $state<Settings>(structuredClone(seedSettings));
  sessionsAll = $state<Session[]>([]);
  sessionsLoaded = $state(false);
  dietLogs = $state<DietLog[]>([]);
  draft = $state<Draft | null>(null);
  toasts = $state<Toast[]>([]);
  tab = $state<string>("hoje");

  sessions = $derived(this.sessionsAll.filter((s) => !s.deleted));
  exById = $derived(new Map(this.catalog.items.map((e) => [e.id, e])));
  today = $state(isoDate());
  phaseToday = $derived(phaseOn(this.phases.items, this.today));
  planToday = $derived.by(() => {
    const dow = new Date().getDay();
    const id = this.plans.schedule.find((d) => d.dow === dow)?.planId ?? null;
    return this.plans.items.find((p) => p.id === id) ?? null;
  });

  /** quantos treinos usam cada exercício (inclui excluídos: o id continua referenciado) */
  useCount = $derived.by(() => {
    const m = new Map<string, number>();
    for (const s of this.sessionsAll) for (const e of s.exercises) m.set(e.exerciseId, (m.get(e.exerciseId) ?? 0) + 1);
    return m;
  });

  /** última sessão em que cada exercício teve séries válidas → referência de carga */
  lastWork = $derived.by(() => {
    const m = new Map<string, SetLog[]>();
    const ordered = [...this.sessions].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt);
    for (const s of ordered) {
      if (this.draft?.editingId === s.id) continue;
      for (const ex of s.exercises) {
        const w = workSets(ex);
        if (w.length) m.set(ex.exerciseId, w);
      }
    }
    return m;
  });

  private stops: (() => void)[] = [];
  private toastN = 0;

  async boot() {
    try {
      this.draft = this.loadDraft();
      this.backend = await createBackend();
      this.backend.onAuth((u) => {
        this.user = u;
        this.booting = false;
        this.stopWatching();
        if (u) this.startWatching();
        else this.sessionsAll = [];
      });
    } catch (e) {
      this.bootError = (e as Error).message;
      this.booting = false;
    }
    addEventListener("online", () => (this.online = true));
    addEventListener("offline", () => (this.online = false));
    document.addEventListener("visibilitychange", () => { if (!document.hidden) this.today = isoDate(); });
  }

  private startWatching() {
    const b = this.backend!;
    const watch = <T>(key: string, apply: (v: T) => void) =>
      b.watchConfig<T>(key, (v, missing) => {
        if (v) apply(v);
        else if (missing) void b.setConfig(key, DEFAULTS[key]).catch(() => {}); // 1º acesso: semeia o banco
      });
    this.stops.push(
      watch<Catalog>("catalog", (v) => (this.catalog = v)),
      watch<Plans>("plans", (v) => (this.plans = v)),
      watch<Phases>("phases", (v) => (this.phases = v)),
      watch<Diet>("diet", (v) => {
        // formato antigo (ciclo de carbo: profiles/weekly) → substitui pela dieta constante nova
        if (!Array.isArray(v?.plans)) { this.diet = structuredClone(seedDiet); void b.setConfig("diet", seedDiet).catch(() => {}); }
        else this.diet = v;
      }),
      watch<Settings>("settings", (v) => { this.settings = { ...seedSettings, ...v, catalogVersion: v.catalogVersion ?? 1 }; this.applyTheme(); }),
      b.watchSessions(
        (l) => { this.sessionsAll = l; this.sessionsLoaded = true; },
        (e) => this.toast("Erro ao carregar treinos: " + e.message, "warn"),
      ),
      b.watchDietLogs((l) => (this.dietLogs = l)),
    );
  }
  private stopWatching() { this.stops.forEach((f) => f()); this.stops = []; }

  applyTheme() {
    const t = this.settings.theme;
    if (t === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
  }

  async signIn(email: string, pw: string) { await this.backend!.signIn(email, pw); }
  async signOut() { await this.backend!.signOut(); this.tab = "hoje"; }

  toast(text: string, tone: Toast["tone"] = "ok", action?: Toast["action"]) {
    const id = ++this.toastN;
    this.toasts.push({ id, text, tone, action });
    setTimeout(() => (this.toasts = this.toasts.filter((t) => t.id !== id)), action ? 7000 : 3200);
  }
  dismissToast(id: number) { this.toasts = this.toasts.filter((t) => t.id !== id); }

  /** erros de gravação offline chegam depois: avisamos sem travar a tela */
  private fireAndReport(p: Promise<unknown>, what: string) {
    p.catch((e: Error) => this.toast(`Não foi possível sincronizar ${what}: ${e.message}`, "warn"));
  }

  // ---------- treino ----------
  private loadDraft(): Draft | null {
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY) ?? "null"); } catch { return null; }
  }
  persistDraft() {
    try {
      if (this.draft) localStorage.setItem(DRAFT_KEY, JSON.stringify(this.draft));
      else localStorage.removeItem(DRAFT_KEY);
    } catch { /* storage cheio ou bloqueado: segue sem rascunho */ }
  }

  startWorkout(plan: Plan | null, date = this.today) {
    const exercises: ExerciseLog[] = (plan?.items ?? []).map((it, i) => {
      const ex = this.exById.get(it.exerciseId);
      const sets: SetLog[] = [];
      // padrão do protocolo: 1º exercício começa com 1 aquecimento + 2 feeders
      if (i === 0 && ex?.mode !== "tempo") sets.push({ type: "warmup", reps: null }, { type: "feeder", reps: null }, { type: "feeder", reps: null });
      for (let k = 0; k < it.sets; k++) sets.push({ type: "work", reps: null });
      return { exerciseId: it.exerciseId, name: ex?.name ?? it.exerciseId, sets };
    });
    this.draft = { id: uid(), editingId: null, date, planId: plan?.id ?? null, planName: plan?.name ?? "Treino livre", notes: "", exercises, startedAt: Date.now() };
    this.persistDraft();
    this.tab = "treinar";
  }

  editSession(s: Session) {
    this.draft = {
      id: s.id, editingId: s.id, date: s.date, planId: s.planId, planName: s.planName, notes: s.notes ?? "",
      exercises: structuredClone($state.snapshot(s.exercises)) as ExerciseLog[], startedAt: Date.now(),
    };
    this.persistDraft();
    this.tab = "treinar";
  }

  discardDraft() { this.draft = null; this.persistDraft(); }

  addExercise(ex: Exercise) {
    this.draft?.exercises.push({ exerciseId: ex.id, name: ex.name, sets: [{ type: "work", reps: null }] });
    this.persistDraft();
  }

  finishDraft(): boolean {
    const d = this.draft;
    if (!d) return false;
    const exercises = d.exercises
      .map((e) => ({
        ...e,
        sets: e.sets.filter((s) => s.reps !== null && s.reps > 0).map(({ done: _d, ...s }) => ({ ...s, done: true })),
      }))
      .filter((e) => e.sets.length > 0);
    if (exercises.length === 0) { this.toast("Preencha ao menos uma série (repetições).", "warn"); return false; }

    const prev = d.editingId ? this.sessionsAll.find((s) => s.id === d.editingId) : null;
    const phase = phaseOn(this.phases.items, d.date);
    const session: Session = {
      id: d.id, date: d.date, planId: d.planId, planName: d.planName, notes: d.notes.trim() || undefined,
      phaseId: phase?.id ?? null, weekInPhase: weekInPhase(phase, d.date),
      exercises: $state.snapshot(exercises) as ExerciseLog[],
      durationMin: prev?.durationMin ?? Math.max(1, Math.round((Date.now() - d.startedAt) / 60000)),
      createdAt: prev?.createdAt ?? Date.now(), updatedAt: Date.now(),
    };

    const prs = this.findPRs(session);
    this.fireAndReport(this.backend!.saveSession(session), "o treino");
    this.discardDraft();
    this.toast(d.editingId ? "Treino atualizado" : this.online ? "Treino salvo" : "Treino salvo (sincroniza ao voltar o sinal)");
    if (prs.length) this.toast(`🏆 Novo recorde: ${prs.slice(0, 2).join(", ")}${prs.length > 2 ? ` +${prs.length - 2}` : ""}`);
    this.tab = "historico";
    return true;
  }

  private findPRs(s: Session): string[] {
    const best = new Map<string, number>();
    for (const o of this.sessions) {
      if (o.id === s.id) continue;
      for (const ex of o.exercises) for (const st of ex.sets) {
        const sc = setScore(st);
        if (sc) best.set(ex.exerciseId, Math.max(best.get(ex.exerciseId) ?? 0, sc.value));
      }
    }
    const prs: string[] = [];
    for (const ex of s.exercises) {
      const top = Math.max(0, ...ex.sets.map((st) => setScore(st)?.value ?? 0));
      const old = best.get(ex.exerciseId);
      if (old !== undefined && top > old + 0.01) prs.push(ex.name);
    }
    return prs;
  }

  deleteSession(s: Session) {
    this.fireAndReport(this.backend!.saveSession({ ...$state.snapshot(s) as Session, deleted: true, updatedAt: Date.now() }), "a exclusão");
    this.toast("Treino excluído", "ok", { label: "Desfazer", run: () => this.restoreSession(s) });
  }
  restoreSession(s: Session) {
    const { deleted: _x, ...rest } = $state.snapshot(s) as Session;
    this.fireAndReport(this.backend!.saveSession({ ...rest, updatedAt: Date.now() }), "o treino");
  }

  // ---------- dieta ----------
  /** plano vigente na data: o que cobre o dia; fora de qualquer período vale o último que já começou (ex.: semana de deload) */
  dietFor(date: string) {
    const ps = [...this.diet.plans].sort((a, b) => a.start.localeCompare(b.start));
    return ps.find((p) => p.start <= date && (p.end === null || date <= p.end))
      ?? [...ps].reverse().find((p) => p.start <= date)
      ?? ps[0] ?? null;
  }
  dietLogFor(date: string): DietLog {
    return this.dietLogs.find((l) => l.date === date) ?? { date, eaten: [] };
  }
  toggleMeal(date: string, idx: number) {
    const cur = this.dietLogFor(date);
    const eaten = [...cur.eaten];
    eaten[idx] = !eaten[idx];
    for (let i = 0; i < eaten.length; i++) eaten[i] = !!eaten[i];
    this.fireAndReport(this.backend!.saveDietLog({ ...cur, eaten }), "a dieta");
  }
  addWater(date: string, ml: number) {
    const cur = this.dietLogFor(date);
    this.fireAndReport(this.backend!.saveDietLog({ ...cur, waterMl: Math.max(0, (cur.waterMl ?? 0) + ml) }), "a água");
  }

  // ---------- configuração ----------
  savePlans(p: Plans) { this.plans = p; this.fireAndReport(this.backend!.setConfig("plans", $state.snapshot(p)), "as fichas"); }
  saveSettings(s: Settings) { this.settings = s; this.applyTheme(); this.fireAndReport(this.backend!.setConfig("settings", $state.snapshot(s)), "as preferências"); }

  /** Grava o resultado de convertLegacy: exercícios novos no catálogo e 1 doc por treino (ids fixos → reimportar não duplica). */
  async importLegacy(r: LegacyReport, onProgress: (done: number, total: number) => void) {
    const b = this.backend!;
    if (r.newExercises.length) {
      const known = new Set(this.catalog.items.map((e) => e.id));
      const items = [...$state.snapshot(this.catalog.items), ...r.newExercises.filter((e) => !known.has(e.id))];
      this.catalog = { items };
      await b.setConfig("catalog", { items });
    }
    let done = 0;
    for (let i = 0; i < r.sessions.length; i += 15) {
      await Promise.all(r.sessions.slice(i, i + 15).map((s) => b.saveSession(s)));
      done = Math.min(r.sessions.length, i + 15);
      onProgress(done, r.sessions.length);
    }
  }

  /** Grava o resultado de applyOps (catálogo, fichas e treinos que mudaram). */
  async commitCatalogChange(c: CatalogChange, opts: { version?: number; onProgress?: (d: number, t: number) => void } = {}) {
    const b = this.backend!;
    this.catalog = { items: c.catalog };
    await b.setConfig("catalog", { items: c.catalog });
    if (c.plansChanged) { this.plans = c.plans; await b.setConfig("plans", c.plans); }
    for (let i = 0; i < c.sessions.length; i += 15) {
      await Promise.all(c.sessions.slice(i, i + 15).map((s) => b.saveSession({ ...s, updatedAt: Date.now() })));
      opts.onProgress?.(Math.min(c.sessions.length, i + 15), c.sessions.length);
    }
    if (opts.version) this.saveSettings({ ...$state.snapshot(this.settings), catalogVersion: opts.version } as Settings);
  }

  /** renomear/trocar modo não mexe nos treinos: o id é estável e a tela busca o nome no catálogo */
  async editExercise(id: string, patch: Partial<Pick<Exercise, "name" | "mode">>) {
    const items = $state.snapshot(this.catalog.items).map((e) => (e.id === id ? { ...e, ...patch } : e)) as Exercise[];
    this.catalog = { items };
    await this.backend!.setConfig("catalog", { items });
  }

  async backup() {
    const data = await this.backend!.exportAll();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = `physique-os-backup-${isoDate()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
}

export const app = new AppState();
