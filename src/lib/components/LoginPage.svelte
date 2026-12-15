<script lang="ts">
  import { starshipStore } from '../store.svelte';

  let { onNavigate }: { onNavigate: (page: 'landing' | 'login' | 'dashboard') => void } = $props();

  let mode = $state<'signin' | 'signup'>('signin');
  let name = $state('');
  let email = $state('');
  let password = $state('');
  let githubCredential = $state('gho_mock_developer_token');
  let showGitHubOptions = $state(false);
  let googleEmail = $state('developer@gmail.com');
  let googleName = $state('Developer StarShip');
  let showGoogleOptions = $state(false);
  let apiInput = $state(starshipStore.apiBaseUrl);
  let formError = $state('');
  let isSubmitting = $state(false);

  function switchMode(nextMode: 'signin' | 'signup') {
    if (mode === nextMode) return;
    mode = nextMode;
    formError = '';
  }

  async function handleGitHubAuth() {
    if (isSubmitting) return;
    formError = '';
    isSubmitting = true;
    const urlRes = await starshipStore.getGitHubOAuthURL('starship_gh_login');
    if (urlRes.error || !urlRes.url) {
      isSubmitting = false;
      formError = urlRes.error ?? 'Gagal mengambil GitHub Auth URL dari Control Plane.';
      return;
    }

    if (!urlRes.url.includes('client_id=mock_client_id') && typeof window !== 'undefined') {
      window.location.href = urlRes.url;
      return;
    }

    // Fallback dev demo when GITHUB_CLIENT_ID is not yet set in Control Plane
    const trimmed = githubCredential.trim() || 'gho_mock_developer_token';
    const isToken = trimmed.startsWith('gho_') || trimmed.startsWith('ghp_');
    const res = await starshipStore.signInWithGitHub(
      isToken ? { token: trimmed } : { code: trimmed }
    );
    isSubmitting = false;
    if (!res.ok) {
      formError = res.error ?? 'Autentikasi GitHub gagal.';
      return;
    }
    onNavigate('dashboard');
  }

  async function handleManualGitHubCredential() {
    if (isSubmitting) return;
    formError = '';
    isSubmitting = true;
    const trimmed = githubCredential.trim() || 'gho_mock_developer_token';
    const isToken = trimmed.startsWith('gho_') || trimmed.startsWith('ghp_');
    const res = await starshipStore.signInWithGitHub(
      isToken ? { token: trimmed } : { code: trimmed }
    );
    isSubmitting = false;
    if (!res.ok) {
      formError = res.error ?? 'Autentikasi GitHub gagal.';
      return;
    }
    onNavigate('dashboard');
  }

  async function handleGoogleAuth() {
    if (isSubmitting) return;
    formError = '';
    isSubmitting = true;
    const urlRes = await starshipStore.getGoogleOAuthURL('starship_google_oauth');
    if (
      !urlRes.error &&
      urlRes.url &&
      !urlRes.url.includes('client_id=mock_google_client_id') &&
      typeof window !== 'undefined'
    ) {
      window.location.href = urlRes.url;
      return;
    }

    const res = await starshipStore.signInWithGoogle({
      token: 'google_demo_oauth_token',
      email: googleEmail.trim() || undefined,
      name: googleName.trim() || undefined
    });
    isSubmitting = false;
    if (!res.ok) {
      formError = res.error ?? 'Autentikasi Google gagal.';
      return;
    }
    onNavigate('dashboard');
  }

  async function handleOpenGoogleOAuthUrl() {
    const res = await starshipStore.getGoogleOAuthURL();
    if (res.error) {
      formError = res.error;
      return;
    }
    if (res.url && typeof window !== 'undefined') {
      starshipStore.notify(`Google OAuth URL: ${res.url}`, 'info');
      window.open(res.url, '_blank', 'noopener,noreferrer');
    }
  }

  async function handleOpenOAuthUrl() {
    const res = await starshipStore.getGitHubOAuthURL();
    if (res.error) {
      formError = res.error;
      return;
    }
    if (res.url && typeof window !== 'undefined') {
      starshipStore.notify(`GitHub OAuth URL: ${res.url}`, 'info');
      window.open(res.url, '_blank', 'noopener,noreferrer');
    }
  }

  async function handleCheckEndpoint() {
    formError = '';
    const ok = await starshipStore.setApiBaseUrl(apiInput);
    apiInput = starshipStore.apiBaseUrl;
    if (ok) {
      starshipStore.notify(`Terhubung ke ${starshipStore.healthInfo?.service ?? 'Control Plane'}.`, 'success');
    } else {
      starshipStore.notify(starshipStore.healthError || 'Control Plane offline.', 'error');
    }
  }

  async function handleSubmit(e: SubmitEvent, targetMode: 'signin' | 'signup' = mode) {
    e.preventDefault();
    formError = '';

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      formError = 'Masukkan alamat email yang valid (contoh: nama@domain.com).';
      return;
    }
    if (password.length < 6) {
      formError = 'Kata sandi minimal 6 karakter.';
      return;
    }
    if (targetMode === 'signup' && name.trim().length < 2) {
      formError = 'Masukkan nama lengkap minimal 2 karakter.';
      return;
    }

    isSubmitting = true;
    const res =
      targetMode === 'signup'
        ? await starshipStore.signUpWithEmail({ email: cleanEmail, password, name: name.trim() })
        : await starshipStore.signInWithEmail({ email: cleanEmail, password });
    isSubmitting = false;

    if (!res.ok) {
      formError = res.error ?? 'Autentikasi gagal.';
      return;
    }
    onNavigate('dashboard');
  }
</script>

{#snippet authPanel(panelMode: 'signin' | 'signup')}
  <div class="w-full max-w-md space-y-6 panel-enter">
    <!-- Control Plane Local Connection Bar -->
    <div class="p-4 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-2.5">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs font-bold text-neutral-dark">Control Plane Endpoint</span>
        <span
          class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border font-mono {starshipStore.healthState === 'online'
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : starshipStore.healthState === 'checking'
              ? 'bg-amber-50 text-amber-800 border-amber-200'
              : 'bg-brand-red-subtle text-red-800 border-red-200'}"
        >
          <span
            class="w-1.5 h-1.5 rounded-full {starshipStore.healthState === 'online'
              ? 'bg-emerald-500'
              : starshipStore.healthState === 'checking'
                ? 'bg-amber-500 animate-pulse'
                : 'bg-brand-red'}"
            aria-hidden="true"
          ></span>
          {starshipStore.healthState === 'online'
            ? 'ONLINE (/healthz)'
            : starshipStore.healthState === 'checking'
              ? 'MENGECEK...'
              : 'OFFLINE'}
        </span>
      </div>
      <div class="flex gap-2">
        <label for={`${panelMode}-cp-endpoint-url`} class="sr-only">URL Control Plane</label>
        <input
          id={`${panelMode}-cp-endpoint-url`}
          type="url"
          bind:value={apiInput}
          placeholder="http://localhost:9090"
          class="flex-1 px-3 py-2 rounded-xl bg-white border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:ring-2 focus:ring-brand-red/15"
        />
        <button
          type="button"
          onclick={handleCheckEndpoint}
          class="px-3.5 py-2 rounded-xl bg-neutral-dark hover:bg-brand-red text-white text-xs font-bold transition-colors cursor-pointer"
        >
          Cek
        </button>
      </div>
      {#if starshipStore.healthState === 'offline'}
        <p class="text-[11px] text-red-700 leading-snug">
          Pastikan backend Go <code>control-plan</code> sudah berjalan (<code>go run ./cmd/api</code> pada port 9090).
        </p>
      {/if}
    </div>

    <div>
      <h2 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">
        {panelMode === 'signin' ? 'Masuk ke StarShip' : 'Buat Akun StarShip'}
      </h2>
      <p class="mt-1.5 text-sm text-neutral-secondary">
        {panelMode === 'signin'
          ? 'Autentikasi ke StarShip Control Plane menggunakan GitHub, Google, atau email.'
          : 'Daftar akun baru ke database StarShip (mulai dari paket Pemula 20rb atau kelola VPS).'}
      </p>
    </div>

    <!-- Primary Developer CTAs: GitHub & Google OAuth -->
    <div class="space-y-3">
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          disabled={isSubmitting}
          onclick={handleGitHubAuth}
          class="w-full min-h-[46px] px-4 py-3 rounded-2xl bg-neutral-dark hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-neutral-dark"
        >
          <svg class="w-4 h-4 fill-current flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
          </svg>
          <span>GitHub OAuth</span>
        </button>

        <button
          type="button"
          disabled={isSubmitting}
          onclick={handleGoogleAuth}
          class="w-full min-h-[46px] px-4 py-3 rounded-2xl bg-white hover:bg-neutral-subtle border border-neutral-border disabled:opacity-60 text-neutral-dark font-bold text-xs sm:text-sm flex items-center justify-center gap-2.5 shadow-subtle transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-red"
        >
          <svg class="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4A9.6 9.6 0 0 0 2.4 12a9.6 9.6 0 0 0 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12Z" />
          </svg>
          <span>Google OAuth</span>
        </button>
      </div>

      <div class="flex items-center justify-between text-[11px] text-neutral-secondary px-1">
        <button
          type="button"
          onclick={() => (showGitHubOptions = !showGitHubOptions)}
          class="font-semibold text-neutral-dark hover:text-brand-red cursor-pointer"
        >
          {showGitHubOptions ? 'Tutup GitHub Token' : 'Atur GitHub Token'}
        </button>
        <button
          type="button"
          onclick={() => (showGoogleOptions = !showGoogleOptions)}
          class="font-semibold text-brand-red hover:underline cursor-pointer"
        >
          {showGoogleOptions ? 'Tutup Opsi Google' : 'Atur Akun / URL Google'}
        </button>
      </div>

      {#if showGitHubOptions}
        <div class="p-3.5 rounded-xl bg-neutral-subtle border border-neutral-border space-y-2.5">
          <label for={`${panelMode}-gh-token-input`} class="block text-xs font-bold text-neutral-dark">
            GitHub Token (<code class="font-mono">gho_mock_*</code> / <code class="font-mono">ghp_*</code>) atau OAuth Code
          </label>
          <input
            id={`${panelMode}-gh-token-input`}
            type="text"
            bind:value={githubCredential}
            placeholder="gho_mock_developer_token"
            class="w-full px-3 py-2 rounded-lg bg-white border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:ring-2 focus:ring-brand-red/15"
          />
          <div class="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onclick={handleManualGitHubCredential}
              class="px-3 py-1.5 rounded-lg bg-neutral-dark hover:bg-brand-red text-white text-xs font-bold cursor-pointer"
            >
              Masuk dengan Token / Code
            </button>
            <button
              type="button"
              onclick={handleOpenOAuthUrl}
              class="text-xs font-semibold text-brand-red hover:underline cursor-pointer"
            >
              Lihat URL OAuth GitHub →
            </button>
          </div>
        </div>
      {/if}

      {#if showGoogleOptions}
        <div class="p-3.5 rounded-xl bg-neutral-subtle border border-neutral-border space-y-2.5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label for={`${panelMode}-google-email-input`} class="block text-[11px] font-bold text-neutral-dark mb-1">Email Google Demo</label>
              <input
                id={`${panelMode}-google-email-input`}
                type="email"
                bind:value={googleEmail}
                placeholder="developer@gmail.com"
                class="w-full px-3 py-2 rounded-lg bg-white border border-neutral-border text-xs text-neutral-dark"
              />
            </div>
            <div>
              <label for={`${panelMode}-google-name-input`} class="block text-[11px] font-bold text-neutral-dark mb-1">Nama Tampilan</label>
              <input
                id={`${panelMode}-google-name-input`}
                type="text"
                bind:value={googleName}
                placeholder="Developer StarShip"
                class="w-full px-3 py-2 rounded-lg bg-white border border-neutral-border text-xs text-neutral-dark"
              />
            </div>
          </div>
          <button
            type="button"
            onclick={handleOpenGoogleOAuthUrl}
            class="text-xs font-semibold text-brand-red hover:underline cursor-pointer"
          >
            Ambil URL OAuth Google (<code class="font-mono">GET /api/v1/auth/google/url</code>) →
          </button>
        </div>
      {/if}
    </div>

    <div class="relative flex items-center py-1">
      <div class="flex-grow border-t border-neutral-border"></div>
      <span class="px-3 text-xs font-semibold text-neutral-secondary">atau dengan email</span>
      <div class="flex-grow border-t border-neutral-border"></div>
    </div>

    <!-- Mobile Mode Switcher -->
    <div class="lg:hidden grid grid-cols-2 rounded-2xl bg-neutral-muted p-1 border border-neutral-border" role="tablist" aria-label="Pilih mode autentikasi">
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'signin'}
        onclick={() => switchMode('signin')}
        class="py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer {mode === 'signin'
          ? 'bg-white text-neutral-dark shadow-sm'
          : 'text-neutral-secondary hover:text-neutral-dark'}"
      >
        Masuk (Sign In)
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={mode === 'signup'}
        onclick={() => switchMode('signup')}
        class="py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer {mode === 'signup'
          ? 'bg-white text-neutral-dark shadow-sm'
          : 'text-neutral-secondary hover:text-neutral-dark'}"
      >
        Daftar (Sign Up)
      </button>
    </div>

    {#if formError}
      <div role="alert" class="p-3.5 rounded-2xl bg-brand-red-subtle border border-red-200 text-xs font-semibold text-red-700 flex items-start gap-2.5">
        <span class="material-symbols-outlined text-[18px] flex-shrink-0" aria-hidden="true">error</span>
        <span>{formError}</span>
      </div>
    {/if}

    <form onsubmit={(e) => handleSubmit(e, panelMode)} class="space-y-4" novalidate>
      {#if panelMode === 'signup'}
        <div>
          <label for={`${panelMode}-name`} class="block text-xs font-bold text-neutral-dark mb-1.5">Nama Lengkap</label>
          <input
            id={`${panelMode}-name`}
            type="text"
            autocomplete="name"
            bind:value={name}
            placeholder="Dimas Putra"
            class="w-full px-4 py-3 rounded-xl bg-neutral-subtle border border-neutral-border text-sm text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          />
        </div>
      {/if}

      <div>
        <label for={`${panelMode}-email`} class="block text-xs font-bold text-neutral-dark mb-1.5">Alamat Email</label>
        <input
          id={`${panelMode}-email`}
          type="email"
          autocomplete="email"
          bind:value={email}
          placeholder="developer@starship.local"
          class="w-full px-4 py-3 rounded-xl bg-neutral-subtle border border-neutral-border text-sm text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
        />
      </div>

      <div>
        <label for={`${panelMode}-password`} class="block text-xs font-bold text-neutral-dark mb-1.5">Kata Sandi</label>
        <input
          id={`${panelMode}-password`}
          type="password"
          autocomplete={panelMode === 'signin' ? 'current-password' : 'new-password'}
          bind:value={password}
          placeholder="Minimal 6 karakter"
          class="w-full px-4 py-3 rounded-xl bg-neutral-subtle border border-neutral-border text-sm text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
        />
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        class="w-full min-h-[48px] py-3.5 rounded-2xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-brand-red/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-red"
      >
        {isSubmitting
          ? 'Memproses...'
          : panelMode === 'signin'
            ? 'Masuk ke Control Plane'
            : 'Daftar & Masuk'}
      </button>
    </form>
  </div>
{/snippet}

<div class="min-h-screen bg-white flex flex-col relative overflow-x-hidden {mode === 'signup' ? 'login-split-signup' : ''}">
  <!-- Sliding Brand / Mode Overlay Panel -->
  <aside class="login-overlay-panel bg-neutral-dark text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between relative z-20 overflow-hidden lg:shadow-2xl">
    <div class="relative z-10 flex items-center justify-between gap-4">
      <button
        type="button"
        onclick={() => onNavigate('landing')}
        aria-label="Kembali ke Beranda StarShip"
        class="h-10 flex items-center overflow-hidden group cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <img
          src="/icon/logonavbar.png"
          alt="StarShip"
          class="h-14 sm:h-[68px] w-auto max-w-none -mx-6 sm:-mx-7 object-contain brightness-0 invert select-none transition-transform duration-200 group-hover:scale-[1.03]"
          draggable="false"
        />
      </button>

      <button
        type="button"
        onclick={() => onNavigate('landing')}
        class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
        <span>Kembali ke Beranda</span>
      </button>
    </div>

    <div class="relative z-10 my-10 lg:my-0 space-y-6 max-w-md">
      <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold tracking-wide text-slate-200">
        <span class="inline-flex items-center gap-1" aria-hidden="true">
          <span class="w-2 h-2 rounded-full bg-[#7C3AED]"></span>
          <span class="w-2 h-2 rounded-full bg-[#EC4899]"></span>
          <span class="w-2 h-2 rounded-full bg-[#22D3EE]"></span>
        </span>
        <span>StarShip Control Plane</span>
      </div>
      <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
        Kelola aplikasi dan deployment langsung lewat <span class="text-[#EC4899]">StarShip Control Plane</span>.
      </h1>
      <p class="text-sm sm:text-base text-slate-300 leading-relaxed">
        Masuk ke API lokal Go 1.27.5 Control Plane untuk menguji registrasi JWT, import repo GitHub, manajemen Project &amp; Env Vars, serta pemicu deployment.
      </p>

      <div class="rounded-2xl bg-slate-900/90 border border-[#EC4899]/30 p-4 font-mono text-xs text-slate-300 space-y-1.5">
        <div class="flex items-center justify-between text-slate-400">
          <span>Live API Integration Mode</span>
          <span class="inline-flex items-center gap-1.5 text-[10px] font-bold text-[#EC4899] uppercase tracking-wider">
            <span class="w-1.5 h-1.5 rounded-full bg-[#EC4899] animate-pulse" aria-hidden="true"></span>
            Live
          </span>
        </div>
        <div><span class="text-emerald-400">✓</span> Auth JWT, GitHub &amp; Google OAuth (<code>/api/v1/auth/*</code>)</div>
        <div><span class="text-emerald-400">✓</span> GitHub Repo + Upload Project, Env, Domain, Terminal</div>
        <div><span class="text-emerald-400">✓</span> Managed Postgres &amp; MySQL, Wallet Top Up &amp; Cloud VPS</div>
      </div>

      <!-- Overlay Mode Toggle (Desktop & Mobile) -->
      <div class="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
        <p class="text-xs sm:text-sm text-slate-300">
          {mode === 'signin' ? 'Belum punya akun StarShip?' : 'Sudah punya akun StarShip?'}
        </p>
        <button
          type="button"
          onclick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')}
          class="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-white/35 bg-white/10 hover:bg-white hover:text-neutral-dark text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <span>{mode === 'signin' ? 'Daftar (Sign Up)' : 'Masuk (Sign In)'}</span>
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">
            {mode === 'signin' ? 'arrow_forward' : 'arrow_back'}
          </span>
        </button>
      </div>
    </div>

    <div class="relative z-10 text-xs text-slate-400 hidden lg:block">
      StarShip Cloud Hosting • Terhubung ke starship-control-plan
    </div>
  </aside>

  <!-- Dual 50/50 Auth Panels -->
  <main class="flex-1 grid grid-cols-1 lg:grid-cols-2 relative z-10">
    <!-- Left Base Column: Daftar (Sign Up) -->
    <section
      aria-label="Formulir Daftar Akun"
      inert={mode !== 'signup'}
      class="items-center justify-center p-6 sm:p-10 lg:p-14 bg-white lg:transition-opacity lg:duration-500 {mode === 'signup'
        ? 'flex lg:opacity-100'
        : 'hidden lg:flex lg:opacity-0'}"
    >
      {@render authPanel('signup')}
    </section>

    <!-- Right Base Column: Masuk (Sign In) -->
    <section
      aria-label="Formulir Masuk Akun"
      inert={mode !== 'signin'}
      class="items-center justify-center p-6 sm:p-10 lg:p-14 bg-white lg:transition-opacity lg:duration-500 {mode === 'signin'
        ? 'flex lg:opacity-100'
        : 'hidden lg:flex lg:opacity-0'}"
    >
      {@render authPanel('signin')}
    </section>
  </main>
</div>

<style>
  @media (min-width: 1024px) {
    .login-overlay-panel {
      position: absolute;
      inset-block: 0;
      left: 0;
      width: 50%;
      transform: translateX(0);
      transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
      will-change: transform;
    }

    .login-split-signup .login-overlay-panel {
      transform: translateX(100%);
    }
  }
</style>
