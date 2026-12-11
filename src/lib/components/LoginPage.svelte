<script lang="ts">
  import { starshipStore } from '../store.svelte';

  let { onNavigate }: { onNavigate: (page: 'landing' | 'login' | 'dashboard') => void } = $props();

  let mode = $state<'signin' | 'signup'>('signin');
  let name = $state('');
  let email = $state('');
  let password = $state('');
  let githubUsername = $state('developer');
  let showGitHubHandle = $state(false);
  let formError = $state('');
  let isSubmitting = $state(false);

  function handleGitHubAuth() {
    if (isSubmitting) return;
    formError = '';
    isSubmitting = true;
    window.setTimeout(() => {
      starshipStore.signInWithGitHub(githubUsername);
      isSubmitting = false;
      onNavigate('dashboard');
    }, 350);
  }

  function handleSubmit(e: SubmitEvent) {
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
    if (mode === 'signup' && name.trim().length < 2) {
      formError = 'Masukkan nama lengkap minimal 2 karakter.';
      return;
    }

    isSubmitting = true;
    window.setTimeout(() => {
      if (mode === 'signup') {
        starshipStore.signInWithEmail(cleanEmail, name);
      } else {
        starshipStore.signInWithEmail(cleanEmail);
      }
      isSubmitting = false;
      onNavigate('dashboard');
    }, 350);
  }
</script>

<div class="min-h-screen bg-neutral-subtle flex flex-col lg:flex-row">
  <!-- Left Brand / Value Panel -->
  <aside class="lg:w-[44%] bg-neutral-dark text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between relative overflow-hidden">
    <div class="pointer-events-none absolute -top-28 -right-28 w-80 h-80 bg-brand-red/25 rounded-full blur-3xl" aria-hidden="true"></div>
    <div class="pointer-events-none absolute -bottom-28 -left-24 w-72 h-72 bg-brand-orange/20 rounded-full blur-3xl" aria-hidden="true"></div>

    <div class="relative z-10 flex items-center justify-between gap-4">
      <button
        type="button"
        onclick={() => onNavigate('landing')}
        class="flex items-center gap-2.5 group cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
      >
        <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-red to-brand-orange flex items-center justify-center shadow-md">
          <svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 2.5C12 2.5 7.5 6 7.5 12C7.5 14.5 8.5 17 9.5 18.5L7 21.5H10L12 19L14 21.5H17L14.5 18.5C15.5 17 16.5 14.5 16.5 12C16.5 6 12 2.5 12 2.5ZM12 10.5C11.17 10.5 10.5 9.83 10.5 9C10.5 8.17 11.17 7.5 12 7.5C12.83 7.5 13.5 8.17 13.5 9C13.5 9.83 12.83 10.5 12 10.5Z" />
          </svg>
        </div>
        <span class="font-extrabold text-xl tracking-tight text-white">
          STARSHIP<span class="text-brand-red">.</span>
        </span>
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
      <h1 class="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
        Deploy aplikasi web langsung dari GitHub tanpa setup server.
      </h1>
      <p class="text-sm sm:text-base text-slate-300 leading-relaxed">
        Masuk untuk mengimpor repository, menyetel Environment Variables, memantau build logs secara langsung, dan membagikan live URL dalam hitungan detik.
      </p>

      <div class="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 font-mono text-xs text-slate-300 space-y-1.5">
        <div class="text-slate-400">Preview mode frontend aktif</div>
        <div><span class="text-emerald-400">✓</span> Simulasi import repo GitHub &amp; private repo</div>
        <div><span class="text-emerald-400">✓</span> Streaming build logs &amp; cancel build</div>
        <div><span class="text-emerald-400">✓</span> Next.js, Vite, Svelte, Go &amp; Static HTML</div>
      </div>
    </div>

    <div class="relative z-10 text-xs text-slate-400 hidden lg:block">
      STARSHIP Cloud Platform • Git-based Shared App Hosting
    </div>
  </aside>

  <!-- Right Auth Form Panel -->
  <main class="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-16 bg-white">
    <div class="w-full max-w-md space-y-6 panel-enter">
      <div>
        <h2 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">
          {mode === 'signin' ? 'Masuk ke STARSHIP Portal' : 'Buat Akun STARSHIP'}
        </h2>
        <p class="mt-1.5 text-sm text-neutral-secondary">
          {mode === 'signin'
            ? 'Hubungkan GitHub untuk langsung mengimpor repository proyekmu.'
            : 'Daftar gratis dengan paket Hobby (100 menit build/bulan).'}
        </p>
      </div>

      <!-- Primary Developer CTA: Continue with GitHub -->
      <div class="space-y-2.5">
        <button
          type="button"
          disabled={isSubmitting}
          onclick={handleGitHubAuth}
          class="w-full min-h-[48px] px-5 py-3.5 rounded-2xl bg-neutral-dark hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-3 shadow-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-neutral-dark"
        >
          <svg class="w-5 h-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
          </svg>
          <span>{isSubmitting ? 'Menghubungkan GitHub...' : 'Lanjutkan dengan GitHub'}</span>
        </button>

        <div class="flex items-center justify-between text-xs text-neutral-secondary px-1">
          <span>Akses repo publik &amp; private untuk auto-deploy.</span>
          <button
            type="button"
            onclick={() => (showGitHubHandle = !showGitHubHandle)}
            class="font-semibold text-brand-red hover:underline cursor-pointer"
          >
            {showGitHubHandle ? 'Sembunyikan' : 'Ganti username demo'}
          </button>
        </div>

        {#if showGitHubHandle}
          <div class="p-3 rounded-xl bg-neutral-subtle border border-neutral-border">
            <label for="gh-demo-user" class="block text-xs font-bold text-neutral-dark mb-1">Username GitHub (Simulasi OAuth)</label>
            <input
              id="gh-demo-user"
              type="text"
              bind:value={githubUsername}
              placeholder="developer"
              class="w-full px-3 py-2 rounded-lg bg-white border border-neutral-border text-sm text-neutral-dark focus:border-brand-red focus:ring-2 focus:ring-brand-red/15"
            />
          </div>
        {/if}
      </div>

      <div class="relative flex items-center py-1">
        <div class="flex-grow border-t border-neutral-border"></div>
        <span class="px-3 text-xs font-semibold text-neutral-secondary">atau dengan email</span>
        <div class="flex-grow border-t border-neutral-border"></div>
      </div>

      <!-- Mode Switcher -->
      <div class="grid grid-cols-2 rounded-2xl bg-neutral-muted p-1 border border-neutral-border" role="tablist" aria-label="Pilih mode autentikasi">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'signin'}
          onclick={() => { mode = 'signin'; formError = ''; }}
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
          onclick={() => { mode = 'signup'; formError = ''; }}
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

      <form onsubmit={handleSubmit} class="space-y-4" novalidate>
        {#if mode === 'signup'}
          <div>
            <label for="auth-name" class="block text-xs font-bold text-neutral-dark mb-1.5">Nama Lengkap</label>
            <input
              id="auth-name"
              type="text"
              autocomplete="name"
              bind:value={name}
              placeholder="Dimas Putra"
              class="w-full px-4 py-3 rounded-xl bg-neutral-subtle border border-neutral-border focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15 text-sm text-neutral-dark"
            />
          </div>
        {/if}

        <div>
          <label for="auth-email" class="block text-xs font-bold text-neutral-dark mb-1.5">Alamat Email</label>
          <input
            id="auth-email"
            type="email"
            autocomplete="email"
            bind:value={email}
            placeholder="developer@starship.id"
            class="w-full px-4 py-3 rounded-xl bg-neutral-subtle border border-neutral-border focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15 text-sm text-neutral-dark"
          />
        </div>

        <div>
          <label for="auth-password" class="block text-xs font-bold text-neutral-dark mb-1.5">Kata Sandi</label>
          <input
            id="auth-password"
            type="password"
            autocomplete={mode === 'signin' ? 'current-password' : 'new-password'}
            bind:value={password}
            placeholder="Minimal 6 karakter"
            class="w-full px-4 py-3 rounded-xl bg-neutral-subtle border border-neutral-border focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15 text-sm text-neutral-dark"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          class="w-full min-h-[46px] py-3 rounded-2xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-60 text-white font-bold text-sm shadow-md shadow-brand-red/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-red"
        >
          {mode === 'signin' ? 'Masuk ke Portal' : 'Daftar & Masuk Portal'}
        </button>
      </form>
    </div>
  </main>
</div>
