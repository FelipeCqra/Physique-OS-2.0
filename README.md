# Physique OS 2.0

Treino, dieta e evolução num app pessoal (PWA). Vite + TypeScript + Svelte 5 + Firebase (Auth + Firestore), hospedado no GitHub Pages.

## Rodar localmente

```bash
npm install
npm run demo      # sem Firebase: dados fictícios no localStorage (bom para ver as telas)
cp .env.example .env.local   # preencha com os dados do app web do Firebase
npm run dev       # com Firebase real
npm run check     # tipos
npm run build
```

## 1. Firebase (projeto novo)

1. Console Firebase → **Criar projeto**. Adicione um **app Web** e copie a config para `.env.local`.
2. **Firestore Database** → criar em *modo de produção*, região `southamerica-east1` (São Paulo).
3. **Authentication** → ative *E-mail/senha* e crie **o seu usuário** (Usuários → Adicionar).
4. **Desative o cadastro público**: Authentication → Configurações → *Ações do usuário* → desmarque **"Ativar criação (cadastro)"**. Sem isso, qualquer pessoa com a chave poderia criar conta (as regras isolam os dados por usuário, mas é uma superfície a menos).
5. Publique as regras: edite `.firebaserc` com o ID do projeto e rode `npx firebase-tools deploy --only firestore:rules`.

## 2. Google Cloud Console (a chave de API é pública — restrinja-a)

APIs e serviços → Credenciais → a chave "Browser key" do projeto:

- **Restrições de aplicativo → Sites (referenciadores HTTP):**
  `https://SEU-USUARIO.github.io/*` e `http://localhost:5173/*` (dev).
- **Restrições de API:** *Identity Toolkit API*, *Token Service API*, *Cloud Firestore API*, *Firebase App Check API*.
- **Faturamento → Orçamentos e alertas:** crie um alerta (ex.: R$ 10) e, se usar plano Blaze, defina um limite.

## 3. App Check (recomendado)

Console Firebase → App Check → registre o app Web com **reCAPTCHA v3**, coloque a *site key* em `VITE_APPCHECK_SITE_KEY`. Observe as métricas por alguns dias e então **imponha** para Firestore e Authentication. Assim só o seu site consegue falar com o banco.

## 4. GitHub Pages

1. Repositório → Settings → Pages → **Source: GitHub Actions**.
2. Settings → Secrets and variables → Actions → **Variables**: crie `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID` (e `VITE_APPCHECK_SITE_KEY`).
3. `git push` na branch `main` → o workflow `deploy.yml` valida, compila e publica.
4. Adicione `SEU-USUARIO.github.io` em Authentication → Configurações → **Domínios autorizados**.

## Como os dados são guardados

```
users/{uid}/config/{catalog|plans|phases|diet|settings}   conteúdo editável (semeado no 1º login)
users/{uid}/sessions/{id}                                  um doc por treino (exclusão suave)
users/{uid}/dietLog/{AAAA-MM-DD}                           refeições marcadas e água do dia
```

- Exercícios têm **ID estável**: renomear não quebra o histórico (o nome é copiado para cada treino).
- Offline: o Firestore grava no aparelho e sincroniza depois. O rascunho do treino fica no `localStorage`.
- O app inteiro é pré-cacheado pelo service worker, com hash no nome dos arquivos (nunca mistura versões).
- CSP no build (`<meta>`), regras com validação de formato, sem UID fixo em código.

## O que já dá para editar no app

Calendário semanal, fichas (exercícios e séries), alvos de volume, descanso, tema e backup.
Dieta, fases e catálogo de exercícios estão no banco (`config/diet`, `config/phases`, `config/catalog`) e hoje se editam pelo console; telas de edição são a próxima etapa.
