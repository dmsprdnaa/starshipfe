<script lang="ts">
  import { onMount } from 'svelte';
  import { starshipStore } from './lib/store.svelte';
  import LandingPage from './lib/components/LandingPage.svelte';
  import LoginPage from './lib/components/LoginPage.svelte';
  import DashboardPage from './lib/components/DashboardPage.svelte';

  type PageRoute = 'landing' | 'login' | 'dashboard';
  type DashboardTab =
    | 'overview'
    | 'projects'
    | 'databases'
    | 'vps'
    | 'billing'
    | 'profile'
    | 'deployments'
    | 'nodes'
    | 'docs';
  const DASHBOARD_TABS: DashboardTab[] = [
    'overview',
    'projects',
    'databases',
    'vps',
    'billing',
    'profile',
    'deployments',
    'nodes',
    'docs'
  ];
  function resolveInitialRoute(): { page: PageRoute; tab: DashboardTab; shouldRedirectLogin: boolean } {
    if (typeof window === 'undefined') {
      return { page: 'landing', tab: 'overview', shouldRedirectLogin: false };
    }
    const hash = window.location.hash;
    if (hash === '#/login' || hash === '#login') {
      return { page: 'login', tab: 'overview', shouldRedirectLogin: false };
    }
    if (hash === '#/dashboard' || hash === '#dashboard' || hash.startsWith('#/dashboard/')) {
      let tab: DashboardTab = 'overview';
      if (hash.startsWith('#/dashboard/')) {
        const seg = hash.replace('#/dashboard/', '') as DashboardTab;
        if (DASHBOARD_TABS.includes(seg)) {
          tab = seg;
        }
      }
      if (!starshipStore.user) {
        return { page: 'login', tab, shouldRedirectLogin: true };
      }
      return { page: 'dashboard', tab, shouldRedirectLogin: false };
    }
    return { page: 'landing', tab: 'overview', shouldRedirectLogin: false };
  }

  const initialRoute = resolveInitialRoute();
  let currentPage = $state<PageRoute>(initialRoute.page);
  let requestedDashboardTab = $state<DashboardTab>(initialRoute.tab);
  let isProcessingOAuth = $state(false);

  function navigateTo(page: PageRoute, tab?: DashboardTab) {
    if (tab) {
      requestedDashboardTab = tab;
    } else if (page === 'dashboard' && !window.location.hash.startsWith('#/dashboard/')) {
      requestedDashboardTab = 'overview';
    }
    if (page === 'dashboard' && !starshipStore.user) {
      currentPage = 'login';
      if (typeof window !== 'undefined') window.location.hash = '#/login';
      return;
    }
    currentPage = page;
    if (typeof window !== 'undefined') {
      const targetHash =
        page === 'landing'
          ? '#/'
          : page === 'dashboard' && requestedDashboardTab !== 'overview'
            ? `#/dashboard/${requestedDashboardTab}`
            : `#/${page}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }

  function syncHashRoute() {
    if (typeof window === 'undefined') return;
    const resolved = resolveInitialRoute();
    requestedDashboardTab = resolved.tab;
    currentPage = resolved.page;
    if (resolved.shouldRedirectLogin && window.location.hash !== '#/login') {
      window.location.hash = '#/login';
    }
  }

  onMount(() => {
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    if (params && (params.has('code') || params.has('error'))) {
      isProcessingOAuth = true;
      void (async () => {
        try {
          const cb = await starshipStore.handleOAuthRedirectCallback();
          if (cb.handled && cb.page) {
            navigateTo(cb.page, cb.tab);
          }
          await Promise.allSettled([
            starshipStore.checkHealth(),
            starshipStore.refreshVPSPlans(),
            starshipStore.refreshPackages()
          ]);
        } finally {
          isProcessingOAuth = false;
        }
      })();
      return;
    }
    void starshipStore.bootstrap();
  });

  $effect(() => {
    syncHashRoute();
    window.addEventListener('hashchange', syncHashRoute);
    return () => {
      window.removeEventListener('hashchange', syncHashRoute);
    };
  });
</script>

<!-- Global Toast Notification -->
{#if starshipStore.toast}
  <div
    role="status"
    aria-live="polite"
    class="fixed bottom-5 right-5 z-[60] max-w-sm rounded-2xl px-4 py-3 shadow-2xl border flex items-center gap-3 panel-enter {starshipStore.toast.tone === 'error'
      ? 'bg-red-950 text-white border-red-700'
      : starshipStore.toast.tone === 'success'
        ? 'bg-neutral-dark text-white border-emerald-500/40'
        : 'bg-neutral-dark text-white border-slate-700'}"
  >
    <span
      class="material-symbols-outlined text-[20px] flex-shrink-0 {starshipStore.toast.tone === 'error'
        ? 'text-red-400'
        : starshipStore.toast.tone === 'success'
          ? 'text-emerald-400'
          : 'text-brand-orange'}"
      aria-hidden="true"
    >
      {starshipStore.toast.tone === 'error'
        ? 'error'
        : starshipStore.toast.tone === 'success'
          ? 'check_circle'
          : 'info'}
    </span>
    <p class="text-xs sm:text-sm font-semibold leading-snug">{starshipStore.toast.message}</p>
    <button
      type="button"
      onclick={() => starshipStore.dismissToast()}
      aria-label="Tutup notifikasi"
      class="ml-auto text-slate-400 hover:text-white cursor-pointer"
    >
      <span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
    </button>
  </div>
{/if}

{#if isProcessingOAuth}
  <div class="min-h-screen bg-neutral-subtle flex items-center justify-center p-6">
    <div class="bg-white rounded-3xl border border-neutral-border p-8 max-w-sm w-full text-center space-y-3 shadow-card">
      <div class="w-11 h-11 rounded-2xl bg-brand-red-subtle text-brand-red mx-auto flex items-center justify-center animate-pulse">
        <span class="material-symbols-outlined text-[24px]" aria-hidden="true">sync_lock</span>
      </div>
      <h1 class="text-base font-extrabold text-neutral-dark">Menyelesaikan Autentikasi OAuth</h1>
      <p class="text-xs text-neutral-secondary leading-relaxed">
        Menukar authorization code dengan Control Plane &amp; menyimpan sesi ke PostgreSQL...
      </p>
    </div>
  </div>
{:else if currentPage === 'landing'}
  <LandingPage onNavigate={navigateTo} />
{:else if currentPage === 'login'}
  <LoginPage onNavigate={navigateTo} />
{:else}
  <DashboardPage initialTab={requestedDashboardTab} onNavigate={navigateTo} />
{/if}
