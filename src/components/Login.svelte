<script lang="ts">
  import { app } from "../lib/app.svelte";

  let email = $state("");
  let password = $state("");
  let error = $state("");
  let busy = $state(false);

  const MSG: Record<string, string> = {
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/invalid-login-credentials": "E-mail ou senha incorretos.",
    "auth/wrong-password": "E-mail ou senha incorretos.",
    "auth/user-not-found": "E-mail ou senha incorretos.",
    "auth/too-many-requests": "Muitas tentativas. Aguarde alguns minutos.",
    "auth/network-request-failed": "Sem conexão com a internet.",
    "auth/user-disabled": "Conta desativada.",
  };

  async function submit(e: Event) {
    e.preventDefault();
    error = "";
    busy = true;
    try {
      await app.signIn(email.trim(), password);
      password = "";
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      error = MSG[code] ?? (code.startsWith("auth/requests-from") ? "Este endereço não está autorizado pela chave de API." : "Não foi possível entrar.");
    } finally {
      busy = false;
    }
  }
</script>

<main class="login">
  <form class="card" onsubmit={submit}>
    <div class="logo" aria-hidden="true">
      <svg viewBox="0 0 64 64" width="44" height="44"><g fill="currentColor"><rect x="8" y="29" width="48" height="6" rx="3" /><rect x="14" y="16" width="6" height="32" rx="2" /><rect x="44" y="16" width="6" height="32" rx="2" /><rect x="21" y="21" width="4" height="22" rx="2" /><rect x="39" y="21" width="4" height="22" rx="2" /></g></svg>
    </div>
    <h1 class="display">Physique OS</h1>
    <p class="muted">Entre para ver seu treino de hoje.</p>
    <label class="field"><span>E-mail</span>
      <input class="input" type="email" autocomplete="username" required bind:value={email} />
    </label>
    <label class="field"><span>Senha</span>
      <input class="input" type="password" autocomplete="current-password" required bind:value={password} />
    </label>
    {#if error}<p class="err" role="alert">{error}</p>{/if}
    <button class="btn primary block" type="submit" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
  </form>
</main>

<style>
  .login { min-height: 100dvh; display: grid; place-items: center; padding: 20px; background: radial-gradient(900px 500px at 50% -10%, var(--accent-soft), transparent 60%); }
  form { width: min(380px, 100%); display: flex; flex-direction: column; gap: 14px; padding: 28px 22px; }
  .logo { color: var(--accent); }
  h1 { font-size: 38px; line-height: 1; }
  .err { color: var(--danger); font-size: 13px; }
</style>
