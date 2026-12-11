<script lang="ts">
  import DashboardPage from './lib/components/DashboardPage.svelte';
  import LandingPage from './lib/components/LandingPage.svelte';
  import LoginPage from './lib/components/LoginPage.svelte';
  import { starshipStore } from './lib/store.svelte';

  type PageRoute = 'landing' | 'login' | 'dashboard';
  let currentPage = $state<PageRoute>('landing');

  function navigateTo(page: PageRoute) {
    const resolved: PageRoute = page === 'dashboard' && !starshipStore.user ? 'login' : page;
    currentPage = resolved;
    if (typeof window !== 'undefined') {
      if (resolved === 'login') {
        window.location.hash = '#/login';
      } else if (resolved === 'dashboard') {
        window.location.hash = '#/dashboard';
      } else {
        window.location.hash = '#/';
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function syncHashRoute() {
    if (typeof window === 'undefined') return;
    const hash = window.location.hash;
    if (hash === '#/login' || hash === '#login') {
      currentPage = 'login';
    } else if (hash === '#/dashboard' || hash === '#dashboard') {
      if (!starshipStore.user) {
        currentPage = 'login';
        window.location.hash = '#/login';
      } else {
        currentPage = 'dashboard';
      }
    } else {
      currentPage = 'landing';
    }
  }

  $effect(() => {
    syncHashRoute();
    window.addEventListener('hashchange', syncHashRoute);
    return () => {
      window.removeEventListener('hashchange', syncHashRoute);
    };
  });
</script>

<!-- Global Toast Notification (rendered outside transformed containers) -->
{#if starshipStore.toast}
  <div
    role="status"
    aria-live="polite"
    class="fixed top-5 right-5 z-[60] max-w-sm w-[calc(100vw-2.5rem)] panel-enter"
  >
    <div
      class="px-4 py-3 rounded-2xl shadow-2xl border flex items-center justify-between gap-3 text-xs font-semibold {starshipStore.toast.tone === 'error'
        ? 'bg-red-950 text-white border-red-800'
        : starshipStore.toast.tone === 'success'
          ? 'bg-neutral-dark text-white border-emerald-700'
          : 'bg-neutral-dark text-white border-slate-700'}"
    >
      <div class="flex items-center gap-2.5 min-w-0">
        <span
          class="w-2 h-2 rounded-full flex-shrink-0 {starshipStore.toast.tone === 'error'
            ? 'bg-red-400'
            : starshipStore.toast.tone === 'success'
              ? 'bg-emerald-400'
              : 'bg-brand-orange'}"
          aria-hidden="true"
        ></span>
        <span class="leading-snug">{starshipStore.toast.message}</span>
      </div>
      <button
        type="button"
        onclick={() => starshipStore.dismissToast()}
        aria-label="Tutup notifikasi"
        class="text-slate-300 hover:text-white p-1 rounded cursor-pointer flex-shrink-0"
      >
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
      </button>
    </div>
  </div>
{/if}

{#if currentPage === 'dashboard' && starshipStore.user}
  <DashboardPage onNavigate={navigateTo} />
{:else if currentPage === 'login'}
  <LoginPage onNavigate={navigateTo} />
{:else}
  <LandingPage onNavigate={navigateTo} />
{/if}
