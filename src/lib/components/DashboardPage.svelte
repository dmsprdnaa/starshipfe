<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { starshipStore } from '../store.svelte';
  import {
    formatIDR,
    FRAMEWORK_META,
    getFrameworkMeta,
    getUserInitials,
    isDeploymentFailed,
    isDeploymentLiveReady,
    type Deployment,
    type Framework,
    type PlanType,
    type Project
  } from '../types';
  import BrandLogo from './BrandLogo.svelte';
  import DatabasesView from './DatabasesView.svelte';
  import LivePreviewModal from './LivePreviewModal.svelte';
  import NewProjectView from './NewProjectView.svelte';
  import ProfileView from './ProfileView.svelte';
  import ProjectDetailView from './ProjectDetailView.svelte';
  import StatusBadge from './StatusBadge.svelte';
  import VPSManagerView from './VPSManagerView.svelte';

  type NavTab =
    | 'overview'
    | 'projects'
    | 'databases'
    | 'vps'
    | 'billing'
    | 'profile'
    | 'deployments'
    | 'nodes'
    | 'docs';

  let {
    initialTab = 'overview',
    onNavigate
  }: {
    initialTab?: NavTab;
    onNavigate: (page: 'landing' | 'login' | 'dashboard', tab?: NavTab) => void;
  } = $props();

  const frameworkKeys = Object.keys(FRAMEWORK_META) as Framework[];
  const planKeys: PlanType[] = ['pemula', 'menengah', 'hobby', 'pro', 'team'];

  let activeTab = $state<NavTab>(untrack(() => initialTab));
  let syncedInitialTab = $state<NavTab>(untrack(() => initialTab));
  $effect(() => {
    if (initialTab !== syncedInitialTab) {
      syncedInitialTab = initialTab;
      activeTab = initialTab;
    }
  });
  let isCreatingProject = $state(false);
  let selectedProjectId = $state<string | null>(null);
  let selectedDeploymentId = $state<string | null>(null);
  let previewTarget = $state<{ project: Project; deployment?: Deployment } | null>(null);
  let checkoutUrl = $state('');

  // Top up & package state
  let topupAmount = $state<number>(50000);
  let topupMethod = $state<string>('qris');
  let isToppingUp = $state(false);
  let subscribingPlanId = $state<string | null>(null);
  let isTickingUsage = $state(false);

  let sidebarCollapsed = $state(false);
  let isMobileSidebarOpen = $state(false);
  let isUserMenuOpen = $state(false);
  let navContainerEl = $state<HTMLElement | null>(null);
  let indicatorTop = $state(0);
  let indicatorHeight = $state(0);
  let indicatorReady = $state(false);
  let indicatorAnimate = $state(false);
  let shellTransitionsReady = $state(false);

  onMount(() => {
    let cancelled = false;
    let raf1 = 0;
    let raf2 = 0;

    const enableAnimations = () => {
      if (cancelled) return;
      raf1 = window.requestAnimationFrame(() => {
        if (cancelled) return;
        raf2 = window.requestAnimationFrame(() => {
          if (cancelled) return;
          syncNavIndicator();
          shellTransitionsReady = true;
          indicatorAnimate = true;
        });
      });
    };

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(enableAnimations);
    } else {
      enableAnimations();
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  });

  function syncNavIndicator() {
    if (!navContainerEl) return;
    const activeBtn = navContainerEl.querySelector<HTMLButtonElement>(`[data-nav-id="${activeTab}"]`);
    if (!activeBtn) return;
    const navRect = navContainerEl.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    if (btnRect.height === 0) return;
    indicatorTop = btnRect.top - navRect.top;
    indicatorHeight = btnRect.height;
    if (!indicatorReady) {
      indicatorReady = true;
    }
  }

  $effect(() => {
    void activeTab;
    void sidebarCollapsed;
    void isMobileSidebarOpen;
    if (!navContainerEl) return;

    syncNavIndicator();

    const rafId = window.requestAnimationFrame(syncNavIndicator);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => syncNavIndicator());
      ro.observe(navContainerEl);
      const activeBtn = navContainerEl.querySelector<HTMLButtonElement>(`[data-nav-id="${activeTab}"]`);
      if (activeBtn) ro.observe(activeBtn);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  });

  // Filters on Projects view
  let projectQuery = $state('');
  let frameworkFilter = $state<'all' | string>('all');

  let selectedProject = $derived(
    starshipStore.projects.find((p) => p.id === selectedProjectId) ?? null
  );

  let filteredProjects = $derived(
    starshipStore.projects.filter((p) => {
      const matchesQuery =
        p.name.toLowerCase().includes(projectQuery.toLowerCase()) ||
        p.repo_url.toLowerCase().includes(projectQuery.toLowerCase());
      const matchesFramework = frameworkFilter === 'all' || p.framework.toLowerCase() === frameworkFilter;
      return matchesQuery && matchesFramework;
    })
  );

  let currentPlan = $derived<PlanType>(starshipStore.billing?.subscription?.plan ?? 'pemula');
  let minutesLimit = $derived<number | null>(currentPlan === 'hobby' ? 100 : null);
  let minutesUsed = $derived(starshipStore.billing?.usage?.build_minutes_used ?? 0);
  let bandwidthGb = $derived(
    Number(((starshipStore.billing?.usage?.bandwidth_bytes ?? 0) / (1024 * 1024 * 1024)).toFixed(2))
  );
  let bandwidthLimitGb = $derived(
    currentPlan === 'pemula' ? 50 : currentPlan === 'menengah' ? 200 : currentPlan === 'hobby' ? 50 : 500
  );
  let quotaPct = $derived(
    minutesLimit ? Math.min(100, Math.round((minutesUsed / minutesLimit) * 100)) : 0
  );

  function switchTab(tab: NavTab) {
    activeTab = tab;
    isCreatingProject = false;
    selectedProjectId = null;
    selectedDeploymentId = null;
    isMobileSidebarOpen = false;
    isUserMenuOpen = false;
    if (typeof window !== 'undefined') {
      const targetHash = tab === 'overview' ? '#/dashboard' : `#/dashboard/${tab}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }
    if (tab === 'overview') void starshipStore.refreshWalletAndStats();
    if (tab === 'databases') void starshipStore.refreshDatabases();
    if (tab === 'nodes') void starshipStore.refreshNodes();
    if (tab === 'billing') void Promise.allSettled([starshipStore.refreshWalletAndStats(), starshipStore.refreshPackages()]);
    if (tab === 'vps') void starshipStore.refreshVPS();
  }

  function openNewProject() {
    switchTab('projects');
    isCreatingProject = true;
  }

  function openProject(projectId: string, deploymentId: string | null = null) {
    activeTab = 'projects';
    isCreatingProject = false;
    selectedProjectId = projectId;
    selectedDeploymentId = deploymentId;
    isMobileSidebarOpen = false;
    if (typeof window !== 'undefined' && window.location.hash !== '#/dashboard/projects') {
      window.location.hash = '#/dashboard/projects';
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      isUserMenuOpen = false;
      isMobileSidebarOpen = false;
    }
  }

  function handleLogout() {
    isUserMenuOpen = false;
    starshipStore.signOut();
    onNavigate('landing');
  }

  async function handleTopUp(e?: SubmitEvent) {
    if (e) e.preventDefault();
    if (isToppingUp) return;
    isToppingUp = true;
    await starshipStore.topUpWallet(Number(topupAmount), topupMethod);
    isToppingUp = false;
  }

  async function handleSubscribePackage(planId: string) {
    if (planId === 'vps') {
      switchTab('vps');
      return;
    }
    if (subscribingPlanId) return;
    subscribingPlanId = planId;
    await starshipStore.subscribePackage(planId as PlanType, 'payg');
    subscribingPlanId = null;
  }

  async function handleSimulatePaygHours(hours: number) {
    if (isTickingUsage) return;
    isTickingUsage = true;
    await starshipStore.tickBillingUsage(hours);
    isTickingUsage = false;
  }

  async function handleCheckout(plan: PlanType) {
    checkoutUrl = '';
    const res = await starshipStore.createCheckout(plan);
    if (res.error) {
      starshipStore.notify(res.error, 'error');
      return;
    }
    if (res.checkout_url) {
      checkoutUrl = res.checkout_url;
      starshipStore.notify('Checkout URL diterima dari Control Plane!', 'success');
    }
  }

  function formatRelative(iso: string): string {
    const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
    if (diffMin < 1) return 'Baru saja';
    if (diffMin < 60) return `${diffMin} menit lalu`;
    const hours = Math.floor(diffMin / 60);
    if (hours < 24) return `${hours} jam lalu`;
    return `${Math.floor(hours / 24)} hari lalu`;
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="dashboard-shell {shellTransitionsReady ? 'dashboard-shell--animated' : ''} min-h-screen text-neutral-dark flex">
  {#if isMobileSidebarOpen}
    <button
      type="button"
      onclick={() => (isMobileSidebarOpen = false)}
      class="fixed inset-0 bg-neutral-dark/50 backdrop-blur-sm z-30 lg:hidden"
      aria-label="Tutup menu sidebar"
    ></button>
  {/if}

  <!-- Sidebar (Pinterest Alternative Nav Bar Style, solid dark tanpa gradient) -->
  <aside
    class="dashboard-sidebar text-white flex flex-col justify-between fixed z-40 {isMobileSidebarOpen
      ? 'dashboard-sidebar--mobile-open'
      : ''} {sidebarCollapsed ? 'dashboard-sidebar--collapsed' : ''}"
  >
    <div class="flex-1 overflow-y-auto overflow-x-hidden py-4 flex flex-col gap-5">
      <div class="px-4 flex items-center {sidebarCollapsed ? 'justify-center' : 'justify-between'} gap-2">
        <button
          type="button"
          onclick={() => onNavigate('landing')}
          class="flex items-center group cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          title="Kembali ke Beranda StarShip"
          aria-label="Kembali ke Beranda StarShip"
        >
          <BrandLogo size="md" showText={!sidebarCollapsed} inverted={true} />
        </button>

        {#if !sidebarCollapsed}
          <button
            type="button"
            onclick={() => (sidebarCollapsed = true)}
            aria-label="Kecilkan sidebar"
            class="hidden lg:inline-flex w-8 h-8 rounded-full bg-[#1A162B] hover:bg-[#2A2442] text-white/90 items-center justify-center transition-colors cursor-pointer"
          >
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_left</span>
          </button>
        {/if}
      </div>

      {#if sidebarCollapsed}
        <div class="hidden lg:flex justify-center px-3">
          <button
            type="button"
            onclick={() => (sidebarCollapsed = false)}
            aria-label="Lebarkan sidebar"
            title="Lebarkan sidebar"
            class="w-9 h-9 inline-flex items-center justify-center rounded-full bg-[#1A162B] hover:bg-[#2A2442] text-white transition-colors cursor-pointer"
          >
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">chevron_right</span>
          </button>
        </div>
      {:else}
        <!-- Control Plane Live Status Pill -->
        <div class="dashboard-status-pill mx-4 px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 text-[11px] font-bold text-white">
              <span
                class="w-2 h-2 rounded-full {starshipStore.healthState === 'online'
                  ? 'bg-emerald-400'
                  : starshipStore.healthState === 'checking'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-rose-400'}"
                aria-hidden="true"
              ></span>
              <span>Control Plane</span>
            </div>
            <p class="font-mono text-[10px] text-[#9D96B8] truncate mt-0.5">
              {starshipStore.apiBaseUrl}{starshipStore.healthInfo?.redis ? ` • redis:${starshipStore.healthInfo.redis}` : ''}
            </p>
          </div>
          <button
            type="button"
            onclick={() => starshipStore.refreshDashboard()}
            disabled={starshipStore.isLoadingDashboard}
            aria-label="Sinkronkan dengan Control Plane"
            title="Sinkronkan semua data"
            class="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-[#C4B5FD] hover:text-[#22D3EE] cursor-pointer disabled:opacity-50 transition-colors"
          >
            <span class="material-symbols-outlined text-[16px]" aria-hidden="true">sync</span>
          </button>
        </div>
      {/if}

      <nav
        bind:this={navContainerEl}
        class="dashboard-nav {sidebarCollapsed ? 'dashboard-nav--collapsed' : ''}"
        aria-label="Menu Dashboard"
      >
        {#if indicatorReady}
          <div
            aria-hidden="true"
            class="dashboard-nav-indicator {indicatorAnimate
              ? 'dashboard-nav-indicator--animated'
              : ''} {sidebarCollapsed ? 'dashboard-nav-indicator--collapsed' : ''}"
            style="transform: translateY({indicatorTop}px); height: {indicatorHeight}px;"
          >
            {#if !sidebarCollapsed}
              <svg
                class="hidden lg:block pointer-events-none absolute -top-4 right-0 w-4 h-[18px]"
                viewBox="0 0 16 18"
                fill="none"
              >
                <path d="M16 0A16 16 0 0 1 0 16L0 18L16 18Z" fill="#F8FAFC" />
              </svg>
              <svg
                class="hidden lg:block pointer-events-none absolute -bottom-4 right-0 w-4 h-[18px]"
                viewBox="0 0 16 18"
                fill="none"
              >
                <path d="M0 0L16 0L16 18A16 16 0 0 0 0 2Z" fill="#F8FAFC" />
              </svg>
            {/if}
          </div>
        {/if}
        {#each [
          { id: 'overview', label: 'Dashboard', icon: 'space_dashboard' },
          { id: 'projects', label: 'Projects', icon: 'folder_copy', badge: starshipStore.projects.length },
          { id: 'databases', label: 'Databases', icon: 'database', badge: starshipStore.databases.length },
          { id: 'vps', label: 'Cloud VPS', icon: 'dns', badge: starshipStore.vpsInstances.length },
          { id: 'billing', label: 'Saldo & Paket', icon: 'account_balance_wallet' },
          { id: 'profile', label: 'Profil & SSH', icon: 'person' },
          { id: 'deployments', label: 'Deployments', icon: 'rocket_launch', badge: starshipStore.allDeployments.length },
          { id: 'nodes', label: 'Worker Nodes', icon: 'hub', badge: starshipStore.nodes.filter((n) => n.is_ready).length },
          { id: 'docs', label: 'Referensi API', icon: 'menu_book' }
        ] as item (item.id)}
          {@const isActive = activeTab === item.id}
          {#if sidebarCollapsed}
            <button
              type="button"
              data-nav-id={item.id}
              onclick={() => switchTab(item.id as NavTab)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              title={item.label}
              class="dashboard-nav-btn-collapsed relative z-10 w-11 h-11 rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] {isActive
                ? indicatorReady
                  ? 'dashboard-nav-btn-collapsed--active'
                  : 'dashboard-nav-btn-collapsed--active dashboard-nav-btn-collapsed--fallback'
                : ''}"
            >
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">{item.icon}</span>
            </button>
          {:else}
            <button
              type="button"
              data-nav-id={item.id}
              onclick={() => switchTab(item.id as NavTab)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              class="dashboard-nav-btn group relative z-10 w-[calc(100%-0.75rem)] lg:w-full min-h-[46px] flex items-center justify-between pl-3 pr-4 py-2 text-sm font-bold cursor-pointer mr-3 lg:mr-0 rounded-l-full rounded-r-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] {isActive
                ? indicatorReady
                  ? 'dashboard-nav-btn--active'
                  : 'dashboard-nav-btn--active dashboard-nav-btn--fallback'
                : ''}"
            >
              <span class="flex items-center gap-3 min-w-0">
                <span
                  class="dashboard-nav-icon w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                >
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">{item.icon}</span>
                </span>
                <span class="truncate">{item.label}</span>
              </span>
              {#if item.badge !== undefined}
                <span
                  class="dashboard-nav-badge px-2 py-0.5 rounded-full text-[11px] font-bold tabular-nums"
                >
                  {item.badge}
                </span>
              {/if}
            </button>
          {/if}
        {/each}
      </nav>
    </div>

    <!-- User Account Footer -->
    <div class="dashboard-user-footer p-3 relative">
      {#if isUserMenuOpen}
        <div
          role="menu"
          class="absolute bottom-full left-3 {sidebarCollapsed ? 'w-56' : 'right-3'} mb-2 bg-white rounded-2xl border border-neutral-border shadow-xl p-2 z-50 panel-enter"
        >
          <button
            type="button"
            role="menuitem"
            onclick={() => switchTab('profile')}
            class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-neutral-dark hover:bg-neutral-subtle cursor-pointer text-left"
          >
            <span class="material-symbols-outlined text-[17px]" aria-hidden="true">person</span>
            <span>Pengaturan Profil</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onclick={() => onNavigate('landing')}
            class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-neutral-dark hover:bg-neutral-subtle cursor-pointer text-left"
          >
            <span class="material-symbols-outlined text-[17px]" aria-hidden="true">home</span>
            <span>Beranda Publik</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onclick={() => {
              void starshipStore.refreshDashboard();
              isUserMenuOpen = false;
            }}
            class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-neutral-dark hover:bg-neutral-subtle cursor-pointer text-left"
          >
            <span class="material-symbols-outlined text-[17px]" aria-hidden="true">sync</span>
            <span>Refresh Data API</span>
          </button>
          <div class="my-1 border-t border-neutral-border"></div>
          <button
            type="button"
            role="menuitem"
            onclick={handleLogout}
            class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-red-700 hover:bg-brand-red-subtle cursor-pointer text-left"
          >
            <span class="material-symbols-outlined text-[17px]" aria-hidden="true">logout</span>
            <span>Keluar</span>
          </button>
        </div>
      {/if}

      <button
        type="button"
        onclick={() => (isUserMenuOpen = !isUserMenuOpen)}
        aria-expanded={isUserMenuOpen}
        aria-haspopup="menu"
        aria-label="Menu akun pengguna"
        class="w-full min-h-[48px] p-2 rounded-2xl hover:bg-[#1A162B] flex items-center {sidebarCollapsed
          ? 'justify-center'
          : 'justify-between'} gap-2.5 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-full bg-[#7C3AED] border border-[#22D3EE]/40 text-white flex items-center justify-center text-xs font-bold flex-shrink-0 shadow-sm">
            {getUserInitials(starshipStore.user?.name, starshipStore.user?.email)}
          </div>
          {#if !sidebarCollapsed}
            <div class="text-left min-w-0">
              <p class="text-xs font-bold text-white truncate">{starshipStore.user?.name ?? 'User'}</p>
              <p class="text-[11px] text-[#9D96B8] truncate">{starshipStore.user?.email ?? ''}</p>
            </div>
          {/if}
        </div>
        {#if !sidebarCollapsed}
          <span class="material-symbols-outlined text-[18px] text-[#9D96B8]" aria-hidden="true">
            {isUserMenuOpen ? 'expand_more' : 'expand_less'}
          </span>
        {/if}
      </button>
    </div>
  </aside>

  <!-- Main Workspace -->
  <div
    class="dashboard-workspace flex-1 flex flex-col min-w-0 {sidebarCollapsed
      ? 'dashboard-workspace--collapsed'
      : ''}"
  >
    <!-- Mobile Header -->
    <header class="lg:hidden bg-white border-b border-neutral-border px-4 py-3 flex items-center justify-between sticky top-0 z-20">
      <button
        type="button"
        onclick={() => (isMobileSidebarOpen = true)}
        aria-label="Buka menu navigasi"
        class="min-w-[44px] min-h-[44px] rounded-xl text-neutral-dark hover:bg-neutral-subtle flex items-center justify-center cursor-pointer"
      >
        <span class="material-symbols-outlined text-[24px]" aria-hidden="true">menu</span>
      </button>
      <span class="font-extrabold text-base text-neutral-dark">StarShip<span class="text-brand-red">.</span></span>
      <button
        type="button"
        onclick={openNewProject}
        class="px-3.5 py-2 rounded-xl bg-brand-red text-white text-xs font-bold cursor-pointer"
      >
        + Deploy
      </button>
    </header>

    <main class="flex-1 p-5 sm:p-8 lg:px-10 lg:py-8 w-full">
      {#if activeTab === 'overview'}
        {@const projectsCount = starshipStore.dashboardStats?.projects_count ?? starshipStore.projects.length}
        {@const deploymentsCount = starshipStore.dashboardStats?.deployments_count ?? starshipStore.allDeployments.length}
        {@const dbCount = starshipStore.dashboardStats?.databases_count ?? starshipStore.databases.length}
        {@const vpsCount = starshipStore.dashboardStats?.vps_count ?? starshipStore.vpsInstances.length}
        {@const unpaidVPSCount = starshipStore.dashboardStats?.vps_unpaid_count ?? starshipStore.vpsInstances.filter((v) => v.status === 'pending_payment').length}
        <div class="space-y-8 panel-enter">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">
                Ringkasan StarShip
              </h1>
              <p class="text-sm text-neutral-secondary mt-1">
                Selamat datang kembali, <strong class="text-neutral-dark">{starshipStore.user?.name ?? 'User'}</strong>. Pantau statistik resource dan sisa saldo aktifmu.
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onclick={() => switchTab('billing')}
                class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
              >
                <span class="material-symbols-outlined text-[17px]" aria-hidden="true">add_card</span>
                <span>Top Up Saldo</span>
              </button>
              <button
                type="button"
                onclick={openNewProject}
                class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold shadow-sm cursor-pointer"
              >
                <span class="material-symbols-outlined text-[17px]" aria-hidden="true">rocket_launch</span>
                <span>Deploy Project</span>
              </button>
            </div>
          </div>

          {#if unpaidVPSCount > 0}
            <div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
              <div class="text-xs text-amber-950">
                <strong>{unpaidVPSCount} instance Cloud VPS</strong> berstatus menunggu pembayaran setelah tambah VM. Selesaikan tagihan agar provisioning berjalan.
              </div>
              <button
                type="button"
                onclick={() => switchTab('vps')}
                class="px-4 py-2 rounded-xl bg-brand-red text-white text-xs font-bold cursor-pointer"
              >
                Bayar Tagihan VPS →
              </button>
            </div>
          {/if}

          <!-- Balance & Statistics Cards -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div class="rounded-3xl bg-neutral-dark text-white p-6 shadow-card flex flex-col justify-between gap-4">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-slate-300">Sisa Saldo Wallet</span>
                <span class="material-symbols-outlined text-[20px] text-brand-orange" aria-hidden="true">account_balance_wallet</span>
              </div>
              <div>
                <div class="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
                  {formatIDR(starshipStore.walletBalance)}
                </div>
                <p class="text-[11px] text-slate-400 mt-1">
                  Paket aktif: <strong class="text-white uppercase">{currentPlan}</strong>
                </p>
              </div>
            </div>

            <div class="rounded-3xl bg-white border border-neutral-border p-6 shadow-subtle flex flex-col justify-between gap-4">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-neutral-secondary">Projects &amp; Deploys</span>
                <span class="material-symbols-outlined text-[20px] text-brand-red" aria-hidden="true">folder_copy</span>
              </div>
              <div>
                <div class="text-3xl font-extrabold font-mono tabular-nums text-neutral-dark">{projectsCount}</div>
                <p class="text-xs text-neutral-secondary mt-1">{deploymentsCount} total deployment tercatat</p>
              </div>
            </div>

            <div class="rounded-3xl bg-white border border-neutral-border p-6 shadow-subtle flex flex-col justify-between gap-4">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-neutral-secondary">Managed Databases</span>
                <span class="material-symbols-outlined text-[20px] text-emerald-600" aria-hidden="true">database</span>
              </div>
              <div>
                <div class="text-3xl font-extrabold font-mono tabular-nums text-neutral-dark">
                  {dbCount} <span class="text-base font-normal text-neutral-secondary">/ {starshipStore.databaseQuotaMax}</span>
                </div>
                <p class="text-xs text-neutral-secondary mt-1">PostgreSQL &amp; MySQL aktif</p>
              </div>
            </div>

            <div class="rounded-3xl bg-white border border-neutral-border p-6 shadow-subtle flex flex-col justify-between gap-4">
              <div class="flex items-center justify-between">
                <span class="text-xs font-bold text-neutral-secondary">Cloud VPS (KVM)</span>
                <span class="material-symbols-outlined text-[20px] text-neutral-dark" aria-hidden="true">dns</span>
              </div>
              <div>
                <div class="text-3xl font-extrabold font-mono tabular-nums text-neutral-dark">{vpsCount}</div>
                <p class="text-xs text-neutral-secondary mt-1">
                  {starshipStore.dashboardStats?.vps_running_count ?? starshipStore.vpsInstances.filter((v) => v.status === 'running').length} running instance
                </p>
              </div>
            </div>
          </div>

          <!-- Quick Shortcuts -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
            <button
              type="button"
              onclick={openNewProject}
              class="text-left p-6 rounded-3xl bg-white border border-neutral-border hover:border-brand-red transition-colors shadow-subtle space-y-2 cursor-pointer"
            >
              <div class="text-sm font-extrabold text-neutral-dark">Deploy Repo atau Upload File →</div>
              <p class="text-xs text-neutral-secondary">Hubungkan GitHub, unggah file archive, atur .env &amp; custom domain.</p>
            </button>

            <button
              type="button"
              onclick={() => switchTab('databases')}
              class="text-left p-6 rounded-3xl bg-white border border-neutral-border hover:border-brand-red transition-colors shadow-subtle space-y-2 cursor-pointer"
            >
              <div class="text-sm font-extrabold text-neutral-dark">Kelola PostgreSQL &amp; MySQL →</div>
              <p class="text-xs text-neutral-secondary">Buat database baru dan injeksikan DATABASE_URL langsung ke project.</p>
            </button>

            <button
              type="button"
              onclick={() => switchTab('vps')}
              class="text-left p-6 rounded-3xl bg-white border border-neutral-border hover:border-brand-red transition-colors shadow-subtle space-y-2 cursor-pointer"
            >
              <div class="text-sm font-extrabold text-neutral-dark">Tambah VM / Cloud VPS →</div>
              <p class="text-xs text-neutral-secondary">Pilih spesifikasi, Debian 13 / Ubuntu 24.04, cloud-init &amp; bayar belakangan.</p>
            </button>
          </div>
        </div>
      {:else if activeTab === 'projects'}
        {#if isCreatingProject}
          <NewProjectView
            onCancel={() => (isCreatingProject = false)}
            onDeployed={(prjId, dplId) => openProject(prjId, dplId ?? null)}
          />
        {:else if selectedProject}
          <ProjectDetailView
            project={selectedProject}
            initialDeploymentId={selectedDeploymentId}
            onBack={() => {
              selectedProjectId = null;
              selectedDeploymentId = null;
            }}
            onPreviewSite={(prj, dep) => (previewTarget = { project: prj, deployment: dep })}
          />
        {:else}
          <!-- Projects Overview -->
          <div class="space-y-6 panel-enter">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Projects</h1>
                <p class="text-sm text-neutral-secondary mt-1">
                  Data live dari <code class="font-mono">/api/v1/projects</code> pada Control Plane.
                </p>
              </div>
              <button
                type="button"
                onclick={() => (isCreatingProject = true)}
                class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-brand-red hover:bg-brand-red-hover text-white text-sm font-bold shadow-md shadow-brand-red/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-red"
              >
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">add</span>
                <span>Project Baru</span>
              </button>
            </div>

            <!-- Search & Framework Filter Bar -->
            <div class="flex flex-col sm:flex-row gap-3">
              <div class="flex-1">
                <label for="project-search" class="sr-only">Cari project berdasarkan nama atau repository</label>
                <input
                  id="project-search"
                  type="search"
                  bind:value={projectQuery}
                  placeholder="Cari nama project atau URL repository..."
                  class="w-full px-4 py-2.5 rounded-2xl bg-white border border-neutral-border text-sm text-neutral-dark focus:border-brand-red focus:ring-2 focus:ring-brand-red/15"
                />
              </div>
              <div>
                <label for="project-fw-filter" class="sr-only">Filter berdasarkan framework</label>
                <select
                  id="project-fw-filter"
                  bind:value={frameworkFilter}
                  class="w-full sm:w-48 px-4 py-2.5 rounded-2xl bg-white border border-neutral-border text-sm font-semibold text-neutral-dark focus:border-brand-red focus:ring-2 focus:ring-brand-red/15"
                >
                  <option value="all">Semua Framework</option>
                  {#each frameworkKeys as fw (fw)}
                    <option value={fw}>{FRAMEWORK_META[fw].label}</option>
                  {/each}
                </select>
              </div>
            </div>

            {#if starshipStore.isLoadingDashboard && filteredProjects.length === 0}
              <div class="bg-white rounded-3xl border border-neutral-border p-10 text-center text-sm text-neutral-secondary">
                Memuat daftar project dari Control Plane...
              </div>
            {:else if filteredProjects.length === 0}
              <div class="bg-white rounded-3xl border border-dashed border-neutral-border p-10 text-center space-y-4">
                <div class="w-12 h-12 rounded-2xl bg-brand-red-subtle text-brand-red mx-auto flex items-center justify-center">
                  <span class="material-symbols-outlined text-[24px]" aria-hidden="true">rocket_launch</span>
                </div>
                <div class="max-w-md mx-auto">
                  <h2 class="text-lg font-extrabold text-neutral-dark">
                    {starshipStore.projects.length === 0 ? 'Belum ada project di Control Plane' : 'Tidak ada project yang cocok'}
                  </h2>
                  <p class="text-sm text-neutral-secondary mt-1">
                    {starshipStore.projects.length === 0
                      ? 'Buat project pertama dengan mengimpor repo dari GitHub integration endpoint atau menempel URL Git.'
                      : 'Coba ubah kata kunci pencarian atau pilih "Semua Framework".'}
                  </p>
                </div>
                <div class="flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onclick={() => (isCreatingProject = true)}
                    class="px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold cursor-pointer"
                  >
                    + Import Repository
                  </button>
                </div>
              </div>
            {:else}
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {#each filteredProjects as prj (prj.id)}
                  {@const latest = starshipStore.latestDeploymentFor(prj.id)}
                  {@const meta = getFrameworkMeta(prj.framework)}
                  {@const liveReady = isDeploymentLiveReady(latest)}
                  {@const deployFailed = isDeploymentFailed(latest) || (latest?.status === 'READY' && !liveReady)}
                  {@const isBuilding = latest?.status === 'BUILDING' || latest?.status === 'DEPLOYING'}
                  {@const isQueued = latest?.status === 'QUEUED'}
                  <article class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle hover:shadow-card transition-shadow flex flex-col justify-between gap-5">
                    <div class="space-y-3">
                      <div class="flex items-start justify-between gap-2">
                        <div class="min-w-0">
                          <button
                            type="button"
                            onclick={() => openProject(prj.id)}
                            class="text-base font-extrabold text-neutral-dark hover:text-brand-red truncate block text-left w-full cursor-pointer"
                          >
                            {prj.name}
                          </button>
                          <p class="text-xs font-mono text-neutral-secondary truncate mt-0.5">{prj.repo_url.replace('https://', '')}</p>
                        </div>
                        {#if latest}
                          <StatusBadge status={latest.status} />
                        {/if}
                      </div>

                      {#if liveReady && latest?.url}
                        <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200">
                          <button
                            type="button"
                            onclick={() => (previewTarget = { project: prj, deployment: latest })}
                            class="font-mono text-xs font-semibold text-emerald-950 hover:text-brand-red truncate text-left cursor-pointer"
                            title={latest.container_name || latest.url}
                          >
                            {latest.url.replace(/^https?:\/\//, '')}
                          </button>
                          <a
                            href={latest.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold flex-shrink-0"
                          >
                            <span>Open App</span>
                            <span class="material-symbols-outlined text-[13px]" aria-hidden="true">open_in_new</span>
                          </a>
                        </div>
                      {:else if deployFailed}
                        <button
                          type="button"
                          onclick={() => openProject(prj.id, latest?.id)}
                          class="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-left cursor-pointer hover:bg-red-100/70"
                        >
                          <span class="text-xs font-bold text-red-900 truncate">
                            Project belum ter-build ke Docker
                          </span>
                          <span class="font-mono text-[10px] font-bold text-red-800 flex-shrink-0">
                            {latest?.error_code || latest?.docker_status || 'FAILED'}
                          </span>
                        </button>
                      {:else if isBuilding}
                        <button
                          type="button"
                          onclick={() => openProject(prj.id, latest?.id)}
                          class="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-left cursor-pointer"
                        >
                          <span class="material-symbols-outlined text-[15px] text-amber-700 animate-spin flex-shrink-0" aria-hidden="true">progress_activity</span>
                          <span class="text-xs font-semibold text-amber-900 truncate">
                            Sedang clone, build &amp; menyiapkan container Docker...
                          </span>
                        </button>
                      {:else if isQueued}
                        <button
                          type="button"
                          onclick={() => openProject(prj.id, latest?.id)}
                          class="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-neutral-subtle border border-neutral-border text-left cursor-pointer"
                        >
                          <span class="material-symbols-outlined text-[15px] text-slate-600 flex-shrink-0" aria-hidden="true">schedule</span>
                          <span class="text-xs font-semibold text-slate-700 truncate">
                            Menunggu worker Data Plane...
                          </span>
                        </button>
                      {:else}
                        <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-neutral-subtle border border-neutral-border">
                          <span class="font-mono text-xs text-neutral-secondary truncate">
                            Belum ter-build ke Docker
                          </span>
                        </div>
                      {/if}

                      <p class="text-xs text-neutral-secondary truncate font-mono">
                        branch {prj.branch || 'main'} • {Object.keys(prj.env_vars ?? {}).length} env var
                      </p>
                    </div>

                    <div class="pt-4 border-t border-neutral-border flex items-center justify-between gap-2 text-xs">
                      <span class="font-semibold text-neutral-secondary">
                        {meta.label} • {formatRelative(prj.updated_at)}
                      </span>
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          onclick={async () => {
                            const res = await starshipStore.triggerDeployment(prj.id, { branch: prj.branch });
                            if (res.deployment) openProject(prj.id, res.deployment.id);
                          }}
                          class="px-3 py-1.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle font-bold text-neutral-dark cursor-pointer"
                        >
                          Redeploy
                        </button>
                        <button
                          type="button"
                          onclick={() => openProject(prj.id)}
                          class="px-3 py-1.5 rounded-xl bg-neutral-dark hover:bg-brand-red text-white font-bold cursor-pointer"
                        >
                          Kelola
                        </button>
                      </div>
                    </div>
                  </article>
                {/each}
              </div>
            {/if}
          </div>
        {/if}
      {:else if activeTab === 'databases'}
        <DatabasesView />
      {:else if activeTab === 'vps'}
        <VPSManagerView />
      {:else if activeTab === 'profile'}
        <ProfileView />
      {:else if activeTab === 'deployments'}
        <div class="space-y-6 panel-enter">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Semua Deployments</h1>
            <p class="text-sm text-neutral-secondary mt-1">
              Riwayat build yang dikumpulkan dari <code class="font-mono">/api/v1/projects/:id/deployments</code>.
            </p>
          </div>

          <div class="bg-white rounded-3xl border border-neutral-border shadow-subtle overflow-hidden">
            {#if starshipStore.allDeployments.length === 0}
              <p class="p-10 text-center text-sm text-neutral-secondary">
                Belum ada deployment tercatat di Control Plane.
              </p>
            {:else}
              <div class="overflow-x-auto">
                <table class="w-full text-left border-collapse">
                  <thead>
                    <tr class="bg-neutral-subtle text-xs font-bold text-neutral-secondary border-b border-neutral-border">
                      <th class="py-3.5 px-5">Project</th>
                      <th class="py-3.5 px-5">Status</th>
                      <th class="py-3.5 px-5">Branch &amp; Commit</th>
                      <th class="py-3.5 px-5">Worker Node</th>
                      <th class="py-3.5 px-5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-neutral-border text-xs">
                    {#each starshipStore.allDeployments as dep (dep.id)}
                      {@const prj = starshipStore.projects.find((p) => p.id === dep.project_id)}
                      {@const depLive = isDeploymentLiveReady(dep)}
                      {@const depFailed = isDeploymentFailed(dep)}
                      <tr class="hover:bg-neutral-subtle/60">
                        <td class="py-3.5 px-5">
                          <div class="font-bold text-neutral-dark">{prj?.name ?? dep.project_id}</div>
                          <div class="font-mono text-[11px] text-neutral-secondary">{dep.id}</div>
                        </td>
                        <td class="py-3.5 px-5">
                          <div class="space-y-1">
                            <StatusBadge status={dep.status} />
                            {#if depFailed && dep.error_code}
                              <div class="font-mono text-[10px] font-bold text-red-700">{dep.error_code} • {dep.docker_status || 'NOT_BUILT'}</div>
                            {:else if depLive && dep.container_name}
                              <div class="font-mono text-[10px] text-emerald-800">{dep.container_name}</div>
                            {:else if dep.docker_status}
                              <div class="font-mono text-[10px] text-neutral-secondary">docker: {dep.docker_status}</div>
                            {/if}
                          </div>
                        </td>
                        <td class="py-3.5 px-5 font-mono text-neutral-dark">
                          {dep.branch} {dep.commit_hash ? `(${dep.commit_hash})` : ''}
                        </td>
                        <td class="py-3.5 px-5 font-mono text-neutral-secondary">
                          {dep.node_id || (dep.status === 'QUEUED' ? 'redis:serverless:cmd' : 'fallback DATA_PLANE_URL')}
                        </td>
                        <td class="py-3.5 px-5 text-right">
                          <div class="inline-flex items-center gap-1.5">
                            {#if depLive && dep.url}
                              <a
                                href={dep.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                class="px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                              >
                                Open App
                              </a>
                            {/if}
                            <button
                              type="button"
                              onclick={() => openProject(dep.project_id, dep.id)}
                              class="px-3.5 py-1.5 rounded-xl bg-neutral-dark hover:bg-brand-red text-white font-bold cursor-pointer"
                            >
                              Lihat Log
                            </button>
                          </div>
                        </td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
            {/if}
          </div>
        </div>
      {:else if activeTab === 'nodes'}
        <div class="space-y-6 panel-enter">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Worker Nodes (Data Plane)</h1>
              <p class="text-sm text-neutral-secondary mt-1">
                Daftar real-time dari <code class="font-mono">GET /api/v1/nodes</code> di Control Plane.
              </p>
            </div>
            <button
              type="button"
              onclick={() => starshipStore.refreshNodes()}
              class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
            >
              <span class="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
              <span>Refresh Nodes</span>
            </button>
          </div>

          {#if starshipStore.nodes.length === 0}
            <div class="bg-white rounded-3xl border border-dashed border-neutral-border p-10 text-center space-y-2">
              <h2 class="text-base font-extrabold text-neutral-dark">Belum ada Data Plane worker terdaftar</h2>
              <p class="text-sm text-neutral-secondary max-w-lg mx-auto leading-relaxed">
                Saat kamu nanti menjalankan <code class="font-mono">data-plan</code>, worker otomatis mendaftar ke <code class="font-mono">POST /api/v1/nodes/register</code> dan telemetri CPU/RAM/disk akan tampil di sini.
              </p>
            </div>
          {:else}
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              {#each starshipStore.nodes as node (node.node_id)}
                <div class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4">
                  <div class="flex items-start justify-between gap-3">
                    <div>
                      <h2 class="text-base font-extrabold text-neutral-dark font-mono">{node.node_id}</h2>
                      <p class="text-xs font-mono text-neutral-secondary mt-0.5">{node.url} • {node.role}</p>
                    </div>
                    <StatusBadge status={node.status} />
                  </div>

                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                    <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                      <div class="text-neutral-secondary">CPU</div>
                      <div class="font-mono font-bold text-neutral-dark mt-0.5 tabular-nums">{node.cpu_usage_percent.toFixed(1)}%</div>
                    </div>
                    <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                      <div class="text-neutral-secondary">RAM Free</div>
                      <div class="font-mono font-bold text-neutral-dark mt-0.5 tabular-nums">{node.memory_free_mb} MB</div>
                    </div>
                    <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                      <div class="text-neutral-secondary">Disk Free</div>
                      <div class="font-mono font-bold text-neutral-dark mt-0.5 tabular-nums">{Math.round(node.disk_free_mb / 1024)} GB</div>
                    </div>
                    <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                      <div class="text-neutral-secondary">Sites Aktif</div>
                      <div class="font-mono font-bold text-neutral-dark mt-0.5 tabular-nums">{node.active_sites_count}</div>
                    </div>
                  </div>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      {:else if activeTab === 'billing'}
        <div class="space-y-8 panel-enter">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Saldo, Top Up &amp; Paket</h1>
            <p class="text-sm text-neutral-secondary mt-1">
              Kelola saldo dompet, riwayat transaksi, dan pilih paket hosting Pemula, Menengah, atau Cloud VPS.
            </p>
          </div>

          <!-- Top Up & Balance Info Grid -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onsubmit={handleTopUp}
              class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-5"
            >
              <div class="flex items-center justify-between gap-2 pb-4 border-b border-neutral-border">
                <div>
                  <div class="text-xs font-bold text-neutral-secondary">Sisa Saldo Tersedia</div>
                  <div class="text-2xl font-extrabold text-brand-red font-mono tabular-nums mt-0.5">
                    {formatIDR(starshipStore.walletBalance)}
                  </div>
                </div>
                <span class="px-3 py-1 rounded-full bg-neutral-subtle border border-neutral-border font-mono text-[11px] font-bold uppercase text-neutral-dark">
                  {currentPlan}
                </span>
              </div>

              <div>
                <span class="block text-xs font-bold text-neutral-dark mb-2">Nominal Cepat</span>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {#each [20000, 45000, 120000, 250000] as preset (preset)}
                    <button
                      type="button"
                      onclick={() => (topupAmount = preset)}
                      class="py-2 px-2 rounded-xl border text-xs font-mono font-bold cursor-pointer {Number(topupAmount) === preset
                        ? 'border-brand-red bg-brand-red-subtle text-brand-red'
                        : 'border-neutral-border bg-neutral-subtle text-neutral-dark hover:bg-white'}"
                    >
                      {formatIDR(preset).replace('Rp', '').trim()}
                    </button>
                  {/each}
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="topup-amount" class="block text-xs font-bold text-neutral-dark mb-1.5">Nominal Top Up (IDR)</label>
                  <input
                    id="topup-amount"
                    type="number"
                    min="10000"
                    step="5000"
                    bind:value={topupAmount}
                    class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark"
                  />
                </div>
                <div>
                  <label for="topup-method" class="block text-xs font-bold text-neutral-dark mb-1.5">Metode Pembayaran</label>
                  <select
                    id="topup-method"
                    bind:value={topupMethod}
                    class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-xs font-bold text-neutral-dark"
                  >
                    <option value="qris">QRIS Instan</option>
                    <option value="va_bca">Virtual Account Bank</option>
                    <option value="ewallet">E-Wallet (GoPay / OVO / DANA)</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={isToppingUp}
                class="w-full py-3 rounded-2xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 text-white text-xs font-bold shadow-md shadow-brand-red/20 cursor-pointer"
              >
                {isToppingUp ? 'Memproses Top Up...' : `Top Up ${formatIDR(Number(topupAmount) || 0)} Sekarang`}
              </button>
            </form>

            <!-- Transactions History -->
            <section class="lg:col-span-7 bg-white rounded-3xl border border-neutral-border shadow-subtle overflow-hidden">
              <div class="px-6 py-4 border-b border-neutral-border flex items-center justify-between">
                <h2 class="text-base font-extrabold text-neutral-dark">Riwayat Saldo &amp; Pembayaran</h2>
                <span class="text-xs font-mono text-neutral-secondary">{starshipStore.walletTransactions.length} transaksi</span>
              </div>
              {#if starshipStore.walletTransactions.length === 0}
                <p class="p-8 text-center text-xs text-neutral-secondary">
                  Belum ada riwayat transaksi. Lakukan top up saldo di sebelah kiri untuk mengaktifkan paket Pemula/Menengah atau membayar tagihan Cloud VPS.
                </p>
              {:else}
                <div class="overflow-x-auto max-h-[300px]">
                  <table class="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr class="bg-neutral-subtle text-neutral-secondary font-bold border-b border-neutral-border">
                        <th class="py-3 px-4">Keterangan</th>
                        <th class="py-3 px-4">Metode</th>
                        <th class="py-3 px-4 text-right">Nominal</th>
                        <th class="py-3 px-4 text-right">Saldo Akhir</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-neutral-border">
                      {#each starshipStore.walletTransactions as tx (tx.id)}
                        <tr>
                          <td class="py-3 px-4">
                            <div class="font-bold text-neutral-dark">{tx.description}</div>
                            <div class="font-mono text-[10px] text-neutral-secondary">{tx.id}</div>
                          </td>
                          <td class="py-3 px-4 font-mono text-neutral-secondary">{tx.payment_method}</td>
                          <td class="py-3 px-4 text-right font-mono font-bold {tx.amount_idr >= 0 ? 'text-emerald-700' : 'text-red-700'}">
                            {tx.amount_idr >= 0 ? `+${formatIDR(tx.amount_idr)}` : formatIDR(tx.amount_idr)}
                          </td>
                          <td class="py-3 px-4 text-right font-mono font-bold text-neutral-dark">
                            {formatIDR(tx.balance_after)}
                          </td>
                        </tr>
                      {/each}
                    </tbody>
                  </table>
                </div>
              {/if}
            </section>
          </div>

          <!-- Hosting Packages (Pemula 20k, Menengah 45k, VPS 120k) -->
          <section class="space-y-4">
            <h2 class="text-xl font-extrabold text-neutral-dark">Pilih Paket Hosting &amp; Cloud VPS</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
              {#each starshipStore.hostingPackages as pkg (pkg.id)}
                {@const isActive = currentPlan === pkg.id}
                <div
                  class="rounded-3xl bg-white p-6 flex flex-col justify-between gap-5 relative {isActive || pkg.popular
                    ? 'border-2 border-brand-red shadow-card'
                    : 'border border-neutral-border shadow-subtle'}"
                >
                  {#if isActive}
                    <span class="absolute -top-3 right-5 px-3 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider">
                      Paket Aktif
                    </span>
                  {:else if pkg.popular}
                    <span class="absolute -top-3 right-5 px-3 py-0.5 rounded-full bg-brand-red text-white text-[10px] font-bold uppercase tracking-wider">
                      Populer
                    </span>
                  {/if}
                  <div class="space-y-3">
                    <h3 class="text-lg font-extrabold text-neutral-dark">{pkg.name}</h3>
                    <div>
                      <div class="font-mono text-2xl font-extrabold text-neutral-dark">
                        {formatIDR(pkg.hourly_rate_idr)}<span class="text-xs font-normal text-neutral-secondary">/jam</span>
                      </div>
                      <div class="text-[11px] font-mono font-bold text-emerald-700 mt-0.5">
                        Pay-As-You-Go • Cap Maks. {formatIDR(pkg.monthly_cap_idr)}/bln
                      </div>
                    </div>
                    <p class="text-xs text-neutral-secondary">{pkg.tagline}</p>
                    <ul class="pt-3 border-t border-neutral-border space-y-2 text-xs text-neutral-body font-mono">
                      <li>• {(pkg.ram_mb / 1024).toFixed(0)} GB RAM / {pkg.cores} Core CPU</li>
                      <li>• {pkg.storage_gb} GB NVMe Storage</li>
                      <li>
                        • {pkg.category === 'vps'
                          ? 'Full akses VPS (Debian 13 / Ubuntu 24.04)'
                          : `${pkg.max_databases} Database PostgreSQL/MySQL`}
                      </li>
                      <li>• Akses terminal terotorisasi</li>
                    </ul>
                    {#if pkg.billing_note}
                      <p class="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
                        {pkg.billing_note}
                      </p>
                    {/if}
                  </div>

                  <button
                    type="button"
                    disabled={isActive || subscribingPlanId === pkg.id}
                    onclick={() => handleSubscribePackage(pkg.id)}
                    class="w-full py-2.5 rounded-2xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 {isActive
                      ? 'bg-neutral-dark text-white'
                      : 'bg-brand-red hover:bg-brand-red-hover text-white'}"
                  >
                    {#if isActive}
                      Sedang Aktif (PAYG)
                    {:else if subscribingPlanId === pkg.id}
                      Memproses...
                    {:else if pkg.category === 'vps'}
                      Tambah VM &amp; Bayar Setelah Dibuat →
                    {:else}
                      Mulai PAYG ({formatIDR(pkg.hourly_rate_idr)}/jam)
                    {/if}
                  </button>
                </div>
              {/each}
            </div>
          </section>

          <!-- Pay-As-You-Go Hourly Meter & Cap Progress -->
          {#if starshipStore.billing?.subscription}
            {@const sub = starshipStore.billing.subscription}
            {@const cap = sub.monthly_cap_idr ?? 0}
            {@const spend = sub.current_spend_idr ?? 0}
            {@const spendPct = cap > 0 ? Math.min(100, Math.round((spend / cap) * 100)) : 0}
            <div class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 class="text-base font-extrabold text-neutral-dark">
                    Meter Pemakaian Pay-As-You-Go ({currentPlan.toUpperCase()})
                  </h2>
                  <p class="text-xs text-neutral-secondary mt-0.5">
                    Saldo terpotong per jam sesuai pemakaian (<code class="font-mono">{formatIDR(sub.hourly_rate_idr ?? 0)}/jam</code>) dan otomatis berhenti menagih saat menyentuh batas maksimal bulanan.
                  </p>
                </div>
                {#if cap > 0 && spend >= cap}
                  <span class="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold font-mono">
                    CAP TERCAPAI (Sisa Bulan Gratis Rp 0)
                  </span>
                {:else}
                  <span class="px-3 py-1 rounded-full bg-neutral-subtle border border-neutral-border text-neutral-dark text-xs font-bold font-mono">
                    {sub.hours_billed ?? 0} jam ditagih bulan ini
                  </span>
                {/if}
              </div>

              {#if cap > 0}
                <div class="space-y-1.5">
                  <div class="flex justify-between text-xs font-bold">
                    <span class="text-neutral-secondary">Tagihan Berjalan vs Cap Bulanan</span>
                    <span class="font-mono text-neutral-dark tabular-nums">
                      {formatIDR(spend)} / {formatIDR(cap)} ({spendPct}%)
                    </span>
                  </div>
                  <div class="h-2.5 rounded-full bg-neutral-muted overflow-hidden">
                    <div
                      class="h-full rounded-full {spend >= cap ? 'bg-emerald-500' : 'bg-brand-red'}"
                      style={`width: ${spendPct}%`}
                    ></div>
                  </div>
                </div>
              {/if}

              {#if (sub.hourly_rate_idr ?? 0) > 0}
                <div class="pt-2 border-t border-neutral-border flex flex-wrap items-center justify-between gap-3">
                  <span class="text-xs text-neutral-secondary">
                    Simulasikan tagihan PAYG lokal (<code class="font-mono">POST /api/v1/billing/tick</code>):
                  </span>
                  <div class="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={isTickingUsage}
                      onclick={() => handleSimulatePaygHours(1)}
                      class="px-3 py-1.5 rounded-xl border border-neutral-border bg-neutral-subtle hover:bg-white hover:border-brand-red text-xs font-bold text-neutral-dark cursor-pointer disabled:opacity-50"
                    >
                      +1 Jam ({formatIDR(sub.hourly_rate_idr ?? 0)})
                    </button>
                    <button
                      type="button"
                      disabled={isTickingUsage}
                      onclick={() => handleSimulatePaygHours(24)}
                      class="px-3 py-1.5 rounded-xl border border-neutral-border bg-neutral-subtle hover:bg-white hover:border-brand-red text-xs font-bold text-neutral-dark cursor-pointer disabled:opacity-50"
                    >
                      +24 Jam (1 Hari)
                    </button>
                    <button
                      type="button"
                      disabled={isTickingUsage}
                      onclick={() => handleSimulatePaygHours(720)}
                      class="px-3 py-1.5 rounded-xl bg-neutral-dark hover:bg-brand-red text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      +720 Jam (Uji Cap 1 Bln)
                    </button>
                  </div>
                </div>
              {/if}
            </div>
          {/if}

          <!-- Quota Usage & Legacy Webhook Dev Tools -->
          <div class="bg-white rounded-3xl border border-neutral-border p-6 sm:p-7 shadow-subtle space-y-5">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div class="space-y-2">
                <div class="flex justify-between text-xs font-bold">
                  <span class="text-neutral-secondary">Build Minutes Digunakan</span>
                  <span class="font-mono text-neutral-dark tabular-nums">
                    {minutesUsed}
                    {minutesLimit ? ` / ${minutesLimit} menit` : ' menit (Unlimited)'}
                  </span>
                </div>
                {#if minutesLimit}
                  <div class="h-2.5 rounded-full bg-neutral-muted overflow-hidden">
                    <div
                      class="h-full rounded-full {quotaPct >= 90 ? 'bg-brand-red' : 'bg-emerald-500'}"
                      style={`width: ${quotaPct}%`}
                    ></div>
                  </div>
                {/if}
              </div>

              <div class="space-y-2">
                <div class="flex justify-between text-xs font-bold">
                  <span class="text-neutral-secondary">Bandwidth Bulan Ini</span>
                  <span class="font-mono text-neutral-dark tabular-nums">
                    {bandwidthGb} / {bandwidthLimitGb} GB
                  </span>
                </div>
                <div class="h-2.5 rounded-full bg-neutral-muted overflow-hidden">
                  <div
                    class="h-full rounded-full bg-brand-orange"
                    style={`width: ${Math.min(100, Math.round((bandwidthGb / bandwidthLimitGb) * 100))}%`}
                  ></div>
                </div>
              </div>
            </div>

            <div class="pt-4 border-t border-neutral-border flex flex-wrap items-center justify-between gap-3">
              <div class="text-xs text-neutral-secondary">
                Simulasi developer (<code class="font-mono text-neutral-dark">POST /api/v1/billing/webhook</code> / checkout):
              </div>
              <div class="flex flex-wrap gap-2">
                {#each planKeys as p (p)}
                  <button
                    type="button"
                    onclick={() => handleCheckout(p)}
                    class="px-2.5 py-1 rounded-lg bg-neutral-subtle border border-neutral-border hover:border-brand-red text-[11px] font-bold uppercase text-neutral-dark cursor-pointer"
                  >
                    Checkout {p}
                  </button>
                  <button
                    type="button"
                    onclick={() => starshipStore.applyPlanDevWebhook(p)}
                    class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border hover:border-brand-red text-[11px] font-bold uppercase text-neutral-dark cursor-pointer"
                  >
                    Set {p}
                  </button>
                {/each}
              </div>
            </div>

            {#if checkoutUrl}
              <div class="p-4 rounded-2xl bg-neutral-subtle border border-neutral-border text-xs space-y-1">
                <div class="font-bold text-neutral-dark">Respons Checkout Gateway:</div>
                <div class="font-mono text-neutral-secondary break-all">{checkoutUrl}</div>
              </div>
            {/if}
          </div>
        </div>
      {:else}
        <!-- Referensi API -->
        <div class="space-y-6 panel-enter">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Referensi Stack &amp; Endpoint StarShip</h1>
            <p class="text-sm text-neutral-secondary mt-1">
              Endpoint Control Plane (<code class="font-mono">{starshipStore.apiBaseUrl}</code>) yang sudah tersambung langsung dengan dashboard ini.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            {#each frameworkKeys as fw (fw)}
              <div class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-2">
                <h2 class="text-base font-extrabold text-neutral-dark">{FRAMEWORK_META[fw].label}</h2>
                <p class="text-xs font-mono text-neutral-secondary">
                  Command: <span class="text-neutral-dark">{FRAMEWORK_META[fw].buildCommand}</span> • Output: <span class="text-neutral-dark">{FRAMEWORK_META[fw].outputDir}</span>
                </p>
                <p class="text-sm text-neutral-secondary leading-relaxed">{FRAMEWORK_META[fw].note}</p>
              </div>
            {/each}
          </div>
        </div>
      {/if}
    </main>
  </div>
</div>

<LivePreviewModal
  project={previewTarget?.project ?? null}
  deployment={previewTarget?.deployment}
  onClose={() => (previewTarget = null)}
/>

<style>
  .dashboard-shell {
    min-height: 100vh;
    display: flex;
    background-color: #f8fafc;
    color: #0a0a12;
  }

  .dashboard-sidebar {
    position: fixed;
    top: 0;
    bottom: 0;
    left: 0;
    z-index: 40;
    width: 16rem;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background-color: #0e0b1a;
    color: #ffffff;
    transform: translateX(-100%);
  }

  .dashboard-sidebar--mobile-open {
    transform: translateX(0);
    box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25);
  }

  .dashboard-status-pill {
    background-color: #1a162b;
    border: 1px solid #2a2442;
  }

  .dashboard-user-footer {
    border-top: 1px solid #2a2442;
  }

  .dashboard-nav {
    position: relative;
    padding: 1rem 0 1rem 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }

  .dashboard-nav--collapsed {
    padding: 0.75rem 0;
    align-items: center;
    gap: 0.625rem;
  }

  .dashboard-nav-indicator {
    pointer-events: none;
    position: absolute;
    top: 0;
    left: 0.75rem;
    right: 0.75rem;
    z-index: 0;
    background-color: #f8fafc;
    border-radius: 9999px 0.75rem 0.75rem 9999px;
  }

  .dashboard-nav-indicator--collapsed {
    left: calc(50% - 22px);
    right: auto;
    width: 2.75rem;
    background-color: #ffffff;
    border-radius: 9999px;
    box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.25);
  }

  .dashboard-nav-indicator--animated {
    transition:
      transform 360ms cubic-bezier(0.22, 1, 0.36, 1),
      height 360ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .dashboard-nav-btn {
    color: #e2dff5;
  }

  .dashboard-nav-btn:hover {
    background-color: rgba(26, 22, 43, 0.7);
    color: #ffffff;
  }

  .dashboard-nav-btn--active,
  .dashboard-nav-btn--active:hover {
    background-color: transparent;
    color: #0a0a12;
  }

  .dashboard-nav-btn--fallback,
  .dashboard-nav-btn--fallback:hover {
    background-color: #f8fafc;
    color: #0a0a12;
    border-radius: 9999px 0.75rem 0.75rem 9999px;
  }

  .dashboard-nav-icon {
    background-color: #1a162b;
    color: #c4b5fd;
  }

  .dashboard-nav-btn:hover .dashboard-nav-icon {
    background-color: #2a2442;
    color: #ffffff;
  }

  .dashboard-nav-btn--active .dashboard-nav-icon,
  .dashboard-nav-btn--active:hover .dashboard-nav-icon {
    background-color: rgba(124, 58, 237, 0.15);
    color: #7c3aed;
  }

  .dashboard-nav-badge {
    background-color: #1a162b;
    color: #e2dff5;
  }

  .dashboard-nav-btn--active .dashboard-nav-badge,
  .dashboard-nav-btn--active:hover .dashboard-nav-badge {
    background-color: #ede9fe;
    color: #7c3aed;
  }

  .dashboard-nav-btn-collapsed {
    background-color: #1a162b;
    color: #c4b5fd;
  }

  .dashboard-nav-btn-collapsed:hover {
    background-color: #2a2442;
    color: #ffffff;
  }

  .dashboard-nav-btn-collapsed--active,
  .dashboard-nav-btn-collapsed--active:hover {
    background-color: transparent;
    color: #0a0a12;
  }

  .dashboard-nav-btn-collapsed--fallback,
  .dashboard-nav-btn-collapsed--fallback:hover {
    background-color: #ffffff;
    color: #0a0a12;
  }

  .dashboard-workspace {
    flex: 1 1 0%;
    display: flex;
    flex-direction: column;
    min-width: 0;
    background-color: #f8fafc;
  }

  .dashboard-shell--animated .dashboard-sidebar {
    transition:
      width 300ms cubic-bezier(0.22, 1, 0.36, 1),
      transform 300ms cubic-bezier(0.22, 1, 0.36, 1),
      border-radius 300ms cubic-bezier(0.22, 1, 0.36, 1),
      left 300ms cubic-bezier(0.22, 1, 0.36, 1),
      top 300ms cubic-bezier(0.22, 1, 0.36, 1),
      bottom 300ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .dashboard-shell--animated .dashboard-workspace {
    transition:
      margin-left 300ms cubic-bezier(0.22, 1, 0.36, 1),
      border-radius 300ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .dashboard-shell--animated .dashboard-nav-btn,
  .dashboard-shell--animated .dashboard-nav-icon,
  .dashboard-shell--animated .dashboard-nav-badge,
  .dashboard-shell--animated .dashboard-nav-btn-collapsed {
    transition:
      color 200ms ease,
      background-color 200ms ease;
  }

  @media (min-width: 1024px) {
    .dashboard-shell {
      background-color: #f8fafc;
    }

    .dashboard-sidebar {
      left: 0;
      top: 0;
      bottom: 0;
      width: 16rem;
      transform: translateX(0);
      border-radius: 0;
    }

    .dashboard-sidebar--collapsed {
      left: 0;
      top: 0;
      bottom: 0;
      width: 76px;
      border-radius: 0;
      border-right: 1px solid #2a2442;
    }

    .dashboard-nav-indicator:not(.dashboard-nav-indicator--collapsed) {
      right: 0;
      border-top-right-radius: 0;
      border-bottom-right-radius: 0;
    }

    .dashboard-nav-btn--fallback,
    .dashboard-nav-btn--fallback:hover {
      border-top-right-radius: 0;
      border-bottom-right-radius: 0;
    }

    .dashboard-workspace {
      margin: 0 0 0 16rem;
      border-radius: 0;
      box-shadow: none;
    }

    .dashboard-workspace--collapsed {
      margin-left: 76px;
      border-radius: 0;
    }
  }
</style>
