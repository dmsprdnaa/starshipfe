<script lang="ts">
  import { onMount, tick, untrack } from 'svelte';
  import { slide } from 'svelte/transition';
  import { starshipStore } from '../store.svelte';
  import {
    formatIDR,
    FRAMEWORK_META,
    getFrameworkMeta,
    getUserInitials,
    isDatabaseTransitioning,
    isDeploymentFailed,
    isDeploymentLiveReady,
    isTerminalStatus,
    isVPSTransitioning,
    type Deployment,
    type DowngradeSelectionDetails,
    type Framework,
    type HostingPackage,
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
    | 'docs';

  let {
    initialTab = 'overview',
    onNavigate
  }: {
    initialTab?: NavTab;
    onNavigate: (page: 'landing' | 'login' | 'dashboard', tab?: NavTab) => void;
  } = $props();

  const frameworkKeys = Object.keys(FRAMEWORK_META) as Framework[];
  const HEALTH_STATUS_LABELS: Record<typeof starshipStore.healthState, string> = {
    online: 'Layanan terhubung',
    checking: 'Memeriksa koneksi...',
    offline: 'Koneksi terputus',
    unknown: 'Belum diperiksa'
  };
  let serviceStatusLabel = $derived(HEALTH_STATUS_LABELS[starshipStore.healthState]);

  type SidebarFolderId = 'app' | 'billing' | 'system';
  interface SidebarItem {
    id: NavTab;
    label: string;
    icon: string;
    badge?: number | string;
    livePulse?: 'amber' | 'cyan';
  }
  interface SidebarFolder {
    id: SidebarFolderId;
    label: string;
    icon: string;
    items: SidebarItem[];
  }

  function formatCompactIDR(amount: number): string {
    const abs = Math.abs(amount);
    if (abs >= 1_000_000) {
      const jt = amount / 1_000_000;
      return `Rp ${Number.isInteger(jt) ? jt : jt.toFixed(1)}jt`;
    }
    if (abs >= 1_000) {
      return `Rp ${Math.round(amount / 1_000)}rb`;
    }
    return `Rp ${Math.round(amount)}`;
  }

  let hasLiveDeployment = $derived(
    starshipStore.allDeployments.some((dep) => !isTerminalStatus(dep.status))
  );
  let hasLiveDatabase = $derived(
    starshipStore.databases.some((db) => isDatabaseTransitioning(db.status))
  );
  let hasLiveVPS = $derived(
    starshipStore.vpsInstances.some((vps) => isVPSTransitioning(vps.status))
  );

  const sidebarFolders = $derived<SidebarFolder[]>([
    {
      id: 'app',
      label: 'Aplikasi & Server',
      icon: 'layers',
      items: [
        { id: 'projects', label: 'Projects', icon: 'folder_copy', badge: starshipStore.projects.length },
        {
          id: 'deployments',
          label: 'Deployments',
          icon: 'rocket_launch',
          badge: starshipStore.allDeployments.length,
          livePulse: hasLiveDeployment ? 'amber' : undefined
        },
        {
          id: 'databases',
          label: 'Databases',
          icon: 'database',
          badge: starshipStore.databases.length,
          livePulse: hasLiveDatabase ? 'cyan' : undefined
        },
        {
          id: 'vps',
          label: 'Cloud VPS',
          icon: 'dns',
          badge: starshipStore.vpsInstances.length,
          livePulse: hasLiveVPS ? 'cyan' : undefined
        }
      ]
    },
    {
      id: 'billing',
      label: 'Akun & Billing',
      icon: 'account_circle',
      items: [
        {
          id: 'billing',
          label: 'Saldo & Paket',
          icon: 'account_balance_wallet',
          badge: formatCompactIDR(starshipStore.walletBalance)
        },
        { id: 'profile', label: 'Profil & SSH', icon: 'person' }
      ]
    },
    {
      id: 'system',
      label: 'Panduan & Stack',
      icon: 'terminal',
      items: [
        { id: 'docs', label: 'Referensi Stack', icon: 'menu_book' }
      ]
    }
  ]);

  function getFolderIdForTab(tab: NavTab): SidebarFolderId | null {
    if (tab === 'projects' || tab === 'deployments' || tab === 'databases' || tab === 'vps') {
      return 'app';
    }
    if (tab === 'billing' || tab === 'profile') {
      return 'billing';
    }
    if (tab === 'docs') {
      return 'system';
    }
    return null;
  }

  let openFolders = $state<Record<SidebarFolderId, boolean>>({
    app: true,
    billing: true,
    system: true
  });

  function toggleSidebarFolder(folderId: SidebarFolderId) {
    openFolders[folderId] = !openFolders[folderId];
  }

  let activeTab = $state<NavTab>(untrack(() => initialTab));
  let syncedInitialTab = $state<NavTab>(untrack(() => initialTab));
  $effect(() => {
    if (initialTab !== syncedInitialTab) {
      syncedInitialTab = initialTab;
      activeTab = initialTab;
      const folderId = getFolderIdForTab(initialTab);
      if (folderId) {
        openFolders[folderId] = true;
      }
    }
  });
  let isCreatingProject = $state(false);
  let selectedProjectId = $state<string | null>(null);
  let selectedDeploymentId = $state<string | null>(null);
  let previewTarget = $state<{ project: Project; deployment?: Deployment } | null>(null);

  // Billing & package state
  let subscribingPlanId = $state<string | null>(null);
  let waTopUpAmount = $state<string>('50000');
  let waTopUpNote = $state<string>('');
  let waTopUpBusy = $state(false);
  let downgradeModal = $state<DowngradeSelectionDetails | null>(null);
  let selectedKeepProjects = $state<string[]>([]);
  let selectedKeepDatabases = $state<string[]>([]);
  let isSubmittingDowngrade = $state(false);

  let sidebarCollapsed = $state(false);
  let isMobileSidebarOpen = $state(false);
  let isUserMenuOpen = $state(false);
  let avatarLoadError = $state(false);
  let userAvatarUrl = $derived(
    !avatarLoadError && starshipStore.user?.avatar_url?.trim() ? starshipStore.user.avatar_url.trim() : ''
  );

  $effect(() => {
    void starshipStore.user?.avatar_url;
    avatarLoadError = false;
  });
  let collapsedTooltip = $state<{
    label: string;
    badge?: string | number;
    top: number;
    left: number;
  } | null>(null);
  let isQuickSearchOpen = $state(false);
  let quickSearchQuery = $state('');
  let quickSearchIndex = $state(0);
  let quickSearchInputEl = $state<HTMLInputElement | null>(null);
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

    const billingTicker = window.setInterval(() => {
      if (!starshipStore.token) return;
      if (activeTab === 'billing' || activeTab === 'overview') {
        void starshipStore.refreshWalletAndStats();
      } else if (activeTab === 'databases') {
        void starshipStore.refreshDatabases();
      } else if (activeTab === 'vps') {
        void starshipStore.refreshVPS();
      }
    }, 30_000);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearInterval(billingTicker);
    };
  });

  function getIndicatorTargetEl(): HTMLButtonElement | null {
    if (!navContainerEl) return null;
    if (!sidebarCollapsed) {
      const folderId = getFolderIdForTab(activeTab);
      if (folderId && !openFolders[folderId]) {
        return navContainerEl.querySelector<HTMLButtonElement>(`[data-folder-id="${folderId}"]`);
      }
    }
    return navContainerEl.querySelector<HTMLButtonElement>(`[data-nav-id="${activeTab}"]`);
  }

  function syncNavIndicator() {
    if (!navContainerEl) return;
    const activeBtn = getIndicatorTargetEl();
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
    void openFolders.app;
    void openFolders.billing;
    void openFolders.system;
    if (!navContainerEl) return;

    syncNavIndicator();

    const rafId = window.requestAnimationFrame(syncNavIndicator);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => syncNavIndicator());
      ro.observe(navContainerEl);
      const activeBtn = getIndicatorTargetEl();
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

  let hasActivePlan = $derived(starshipStore.hasActiveHostingPlan);
  let currentPlan = $derived<PlanType>((starshipStore.activeHostingPlan || '') as PlanType);
  let currentPlanLabel = $derived(
    hasActivePlan && currentPlan ? currentPlan.toUpperCase() : 'BELUM AKTIF'
  );
  let canCreateResource = $derived(starshipStore.canCreateHostingResource);
  let hostingEligibilityError = $derived(starshipStore.hostingEligibilityError);
  let minutesLimit = $derived<number | null>(currentPlan === 'hobby' ? 100 : null);
  let minutesUsed = $derived(starshipStore.billing?.usage?.build_minutes_used ?? 0);
  let bandwidthGb = $derived(
    Number(((starshipStore.billing?.usage?.bandwidth_bytes ?? 0) / (1024 * 1024 * 1024)).toFixed(2))
  );
  let bandwidthLimitGb = $derived(
    !hasActivePlan
      ? 0
      : currentPlan === 'starter' || currentPlan === 'pemula'
        ? 50
        : currentPlan === 'menengah'
          ? 200
          : currentPlan === 'hobby'
            ? 50
            : 500
  );
  let quotaPct = $derived(
    minutesLimit ? Math.min(100, Math.round((minutesUsed / minutesLimit) * 100)) : 0
  );

  function toggleSidebarCollapsed() {
    collapsedTooltip = null;
    sidebarCollapsed = !sidebarCollapsed;
  }

  function showCollapsedTooltip(
    e: MouseEvent | FocusEvent,
    label: string,
    badge?: string | number
  ) {
    if (!sidebarCollapsed) return;
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    collapsedTooltip = {
      label,
      badge,
      top: rect.top + rect.height / 2,
      left: rect.right + 10
    };
  }

  function hideCollapsedTooltip() {
    collapsedTooltip = null;
  }

  interface QuickSearchEntry {
    id: string;
    group: string;
    label: string;
    meta?: string;
    icon: string;
    badge?: string | number;
    action: () => void;
  }

  let quickSearchItems = $derived<QuickSearchEntry[]>([
    {
      id: 'action-new-project',
      group: 'Aksi Cepat',
      label: 'Deploy Project Baru',
      meta: 'Buat dan hubungkan repository Git baru',
      icon: 'add_circle',
      action: openNewProject
    },
    {
      id: 'action-topup',
      group: 'Aksi Cepat',
      label: 'Dompet & Paket Hosting',
      meta: `${hasActivePlan ? `Paket ${currentPlanLabel}` : 'Belum Ada Paket Aktif'} • ${formatIDR(starshipStore.walletBalance)}`,
      icon: 'account_balance_wallet',
      action: () => switchTab('billing')
    },
    {
      id: 'nav-overview',
      group: 'Menu Navigasi',
      label: 'Dashboard',
      meta: 'Ringkasan workspace & aktivitas',
      icon: 'space_dashboard',
      action: () => switchTab('overview')
    },
    ...sidebarFolders.flatMap((folder) =>
      folder.items.map((item) => ({
        id: `nav-${item.id}`,
        group: 'Menu Navigasi',
        label: item.label,
        meta: folder.label,
        icon: item.icon,
        badge: item.badge,
        action: () => switchTab(item.id)
      }))
    ),
    ...starshipStore.projects.map((p) => ({
      id: `project-${p.id}`,
      group: 'Projects',
      label: p.name,
      meta: `${getFrameworkMeta(p.framework).label} • ${p.branch}`,
      icon: 'folder_copy',
      action: () => openProject(p.id)
    })),
    ...starshipStore.databases.map((db) => ({
      id: `db-${db.id}`,
      group: 'Databases',
      label: db.name,
      meta: `${db.engine.toUpperCase()} ${db.version} • ${db.status}`,
      icon: 'database',
      action: () => switchTab('databases')
    })),
    ...starshipStore.vpsInstances.map((vps) => ({
      id: `vps-${vps.id}`,
      group: 'Cloud VPS',
      label: vps.name || vps.id,
      meta: `${vps.template || vps.plan_id} • ${vps.status}`,
      icon: 'dns',
      action: () => switchTab('vps')
    }))
  ]);

  let filteredQuickSearch = $derived.by(() => {
    const q = quickSearchQuery.trim().toLowerCase();
    if (!q) return quickSearchItems;
    return quickSearchItems.filter(
      (entry) =>
        entry.label.toLowerCase().includes(q) ||
        entry.group.toLowerCase().includes(q) ||
        (entry.meta?.toLowerCase().includes(q) ?? false)
    );
  });

  let activeBreadcrumb = $derived.by(() => {
    if (activeTab === 'overview') {
      return { folder: null as string | null, page: 'Dashboard', sub: null as string | null };
    }
    for (const folder of sidebarFolders) {
      const found = folder.items.find((item) => item.id === activeTab);
      if (found) {
        const sub =
          activeTab === 'projects'
            ? isCreatingProject
              ? 'Deploy Project Baru'
              : selectedProject?.name ?? null
            : null;
        return { folder: folder.label, page: found.label, sub };
      }
    }
    return { folder: null as string | null, page: 'Dashboard', sub: null as string | null };
  });

  $effect(() => {
    const len = filteredQuickSearch.length;
    if (len === 0) {
      quickSearchIndex = 0;
    } else if (quickSearchIndex >= len) {
      quickSearchIndex = len - 1;
    }
  });

  async function openQuickSearch() {
    collapsedTooltip = null;
    isUserMenuOpen = false;
    quickSearchQuery = '';
    quickSearchIndex = 0;
    isQuickSearchOpen = true;
    await tick();
    quickSearchInputEl?.focus();
  }

  function closeQuickSearch() {
    isQuickSearchOpen = false;
  }

  function runQuickSearchEntry(entry: QuickSearchEntry) {
    isQuickSearchOpen = false;
    entry.action();
  }

  function switchTab(tab: NavTab) {
    collapsedTooltip = null;
    activeTab = tab;
    const folderId = getFolderIdForTab(tab);
    if (folderId) {
      openFolders[folderId] = true;
    }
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
    if (tab === 'projects') void Promise.allSettled([starshipStore.refreshWalletAndStats(), starshipStore.refreshProjectPlans()]);
    if (tab === 'databases') void starshipStore.refreshDatabases();
    if (tab === 'billing') void Promise.allSettled([starshipStore.refreshWalletAndStats(), starshipStore.refreshPackages()]);
    if (tab === 'vps') void starshipStore.refreshVPS();
  }

  function openNewProject() {
    switchTab('projects');
    isCreatingProject = true;
  }

  function openProject(projectId: string, deploymentId: string | null = null) {
    activeTab = 'projects';
    openFolders.app = true;
    isCreatingProject = false;
    selectedProjectId = projectId;
    selectedDeploymentId = deploymentId;
    isMobileSidebarOpen = false;
    if (typeof window !== 'undefined' && window.location.hash !== '#/dashboard/projects') {
      window.location.hash = '#/dashboard/projects';
    }
  }

  function handleKeydown(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (isQuickSearchOpen) {
        closeQuickSearch();
      } else {
        void openQuickSearch();
      }
      return;
    }

    if (isQuickSearchOpen) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeQuickSearch();
        return;
      }
      if (e.key === 'ArrowDown' && filteredQuickSearch.length > 0) {
        e.preventDefault();
        quickSearchIndex = (quickSearchIndex + 1) % filteredQuickSearch.length;
        return;
      }
      if (e.key === 'ArrowUp' && filteredQuickSearch.length > 0) {
        e.preventDefault();
        quickSearchIndex = (quickSearchIndex - 1 + filteredQuickSearch.length) % filteredQuickSearch.length;
        return;
      }
      if (e.key === 'Enter' && filteredQuickSearch[quickSearchIndex]) {
        e.preventDefault();
        runQuickSearchEntry(filteredQuickSearch[quickSearchIndex]);
        return;
      }
    }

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

  function isPlanMatch(pkgId: string, active: string): boolean {
    if (!active) return false;
    if (pkgId === active) return true;
    return (
      (pkgId === 'starter' && active === 'pemula') ||
      (pkgId === 'pemula' && active === 'starter')
    );
  }

  function openDowngradeModal(details: DowngradeSelectionDetails) {
    downgradeModal = details;
    selectedKeepProjects = details.projects
      .slice(0, Math.max(0, details.max_websites))
      .map((p) => p.id);
    selectedKeepDatabases = details.databases
      .slice(0, Math.max(0, details.max_databases))
      .map((d) => d.id);
  }

  function toggleKeepProject(projectId: string) {
    if (!downgradeModal) return;
    if (selectedKeepProjects.includes(projectId)) {
      selectedKeepProjects = selectedKeepProjects.filter((id) => id !== projectId);
      return;
    }
    if (selectedKeepProjects.length >= downgradeModal.max_websites) {
      starshipStore.notify(
        `Paket ${downgradeModal.target_plan.toUpperCase()} maksimal mempertahankan ${downgradeModal.max_websites} website.`,
        'info'
      );
      return;
    }
    selectedKeepProjects = [...selectedKeepProjects, projectId];
  }

  function toggleKeepDatabase(databaseId: string) {
    if (!downgradeModal) return;
    if (selectedKeepDatabases.includes(databaseId)) {
      selectedKeepDatabases = selectedKeepDatabases.filter((id) => id !== databaseId);
      return;
    }
    if (selectedKeepDatabases.length >= downgradeModal.max_databases) {
      starshipStore.notify(
        `Paket ${downgradeModal.target_plan.toUpperCase()} maksimal mempertahankan ${downgradeModal.max_databases} database bawaan.`,
        'info'
      );
      return;
    }
    selectedKeepDatabases = [...selectedKeepDatabases, databaseId];
  }

  async function handleConfirmDowngrade() {
    if (!downgradeModal || isSubmittingDowngrade) return;
    isSubmittingDowngrade = true;
    const target = downgradeModal.target_plan as PlanType;
    const res = await starshipStore.subscribePackage(target, 'payg', {
      keep_project_ids: selectedKeepProjects,
      keep_database_ids: selectedKeepDatabases
    });
    isSubmittingDowngrade = false;
    if (res.ok) {
      downgradeModal = null;
    } else if (res.downgrade) {
      openDowngradeModal(res.downgrade);
    }
  }

  async function handleOpenWhatsAppTopUp(customAmount?: number) {
    if (waTopUpBusy) return;
    const parsed =
      typeof customAmount === 'number'
        ? customAmount
        : Number.parseInt(waTopUpAmount.replaceAll(/\D/g, ''), 10);
    const amountIdr = Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
    const note = waTopUpNote.trim() || undefined;
    waTopUpBusy = true;
    const res = await starshipStore.getWhatsAppTopUpRedirect({
      amount_idr: amountIdr,
      note
    });
    waTopUpBusy = false;
    if (res.redirect?.whatsapp_url) {
      window.open(res.redirect.whatsapp_url, '_blank', 'noopener,noreferrer');
    }
  }

  async function handleSubscribePackage(pkg: HostingPackage) {
    if (pkg.category === 'vps' || pkg.id.startsWith('vps')) {
      switchTab('vps');
      return;
    }
    if (subscribingPlanId) return;
    subscribingPlanId = pkg.id;
    const res = await starshipStore.subscribePackage(pkg.id as PlanType, 'payg');
    subscribingPlanId = null;
    if (res.downgrade) {
      openDowngradeModal(res.downgrade);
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
    <!-- Header Sidebar Terkunci di Atas (Logo, Status, Quick CTA & Quick Search) -->
    <div class="shrink-0 pt-3.5 pb-2.5 flex flex-col gap-2 border-b border-[#2A2442]/60">
      <div class="{sidebarCollapsed ? 'px-2 justify-center' : 'px-4 justify-start'} flex items-center">
        <button
          type="button"
          onclick={() => onNavigate('landing')}
          class="flex items-center group cursor-pointer rounded-lg shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          title="Kembali ke Beranda StarShip"
          aria-label="Kembali ke Beranda StarShip"
        >
          <BrandLogo size="md" showText={!sidebarCollapsed} inverted={true} />
        </button>
      </div>

      {#if sidebarCollapsed}
        <div class="flex flex-col items-center gap-1.5 px-2 pt-0.5">
          <button
            type="button"
            onclick={openNewProject}
            onmouseenter={(e) => showCollapsedTooltip(e, 'Deploy Project Baru')}
            onmouseleave={hideCollapsedTooltip}
            onfocus={(e) => showCollapsedTooltip(e, 'Deploy Project Baru')}
            onblur={hideCollapsedTooltip}
            aria-label="Deploy Project Baru"
            class="w-10 h-10 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white flex items-center justify-center transition-colors cursor-pointer shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">add</span>
          </button>
          <button
            type="button"
            onclick={() => void openQuickSearch()}
            onmouseenter={(e) => showCollapsedTooltip(e, 'Cari Cepat', 'Ctrl K')}
            onmouseleave={hideCollapsedTooltip}
            onfocus={(e) => showCollapsedTooltip(e, 'Cari Cepat', 'Ctrl K')}
            onblur={hideCollapsedTooltip}
            aria-label="Cari Cepat (Ctrl+K)"
            class="w-10 h-10 rounded-full bg-[#1A162B] hover:bg-[#2A2442] border border-[#2A2442] text-[#C4B5FD] hover:text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">search</span>
          </button>
        </div>
      {:else}
        <!-- Status Layanan Live Pill -->
        <div class="dashboard-status-pill mx-4 px-3 py-1.5 rounded-xl flex items-center justify-between gap-2">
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
              <span>Status Layanan</span>
            </div>
            <p class="font-medium text-[10px] text-[#9D96B8] truncate mt-0.5">
              {serviceStatusLabel}
            </p>
          </div>
          <button
            type="button"
            onclick={() => starshipStore.refreshDashboard()}
            disabled={starshipStore.isLoadingDashboard}
            aria-label="Sinkronkan status layanan"
            title="Sinkronkan semua data"
            class="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-[#C4B5FD] hover:text-[#22D3EE] cursor-pointer disabled:opacity-50 transition-colors"
          >
            <span class="material-symbols-outlined text-[15px]" aria-hidden="true">sync</span>
          </button>
        </div>

        <!-- Quick Deploy CTA & Quick Search Trigger -->
        <div class="mx-4 flex flex-col gap-1.5">
          <button
            type="button"
            onclick={openNewProject}
            class="w-full h-8 px-3 rounded-xl bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs font-bold flex items-center justify-between transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <span class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[16px]" aria-hidden="true">add_circle</span>
              <span>Deploy Project</span>
            </span>
            <span class="material-symbols-outlined text-[15px] text-white/80" aria-hidden="true">arrow_forward</span>
          </button>

          <button
            type="button"
            onclick={() => void openQuickSearch()}
            aria-label="Buka pencarian cepat (Ctrl+K)"
            class="w-full h-8 px-2.5 rounded-xl bg-[#1A162B] hover:bg-[#221D38] border border-[#2A2442] hover:border-[#7C3AED]/70 text-[#9D96B8] hover:text-white text-[11.5px] font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <span class="flex items-center gap-2 min-w-0">
              <span class="material-symbols-outlined text-[15px] text-[#C4B5FD]" aria-hidden="true">search</span>
              <span class="truncate">Cari menu / project...</span>
            </span>
            <kbd class="px-1.5 py-0.5 rounded bg-[#0E0B1A] border border-[#2A2442] text-[9.5px] font-mono text-[#C4B5FD] shrink-0">
              Ctrl K
            </kbd>
          </button>
        </div>
      {/if}
    </div>

    <!-- Area Navigasi Scrollable tanpa Visual Scrollbar agar efek lengkung right:0 tidak terpotong -->
    <div class="dashboard-sidebar-scroll flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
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
        {#if sidebarCollapsed}
          <button
            type="button"
            data-nav-id="overview"
            onclick={() => switchTab('overview')}
            onmouseenter={(e) => showCollapsedTooltip(e, 'Dashboard')}
            onmouseleave={hideCollapsedTooltip}
            onfocus={(e) => showCollapsedTooltip(e, 'Dashboard')}
            onblur={hideCollapsedTooltip}
            aria-current={activeTab === 'overview' ? 'page' : undefined}
            aria-label="Dashboard"
            class="dashboard-nav-btn-collapsed relative z-10 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] {activeTab === 'overview'
              ? indicatorReady
                ? 'dashboard-nav-btn-collapsed--active'
                : 'dashboard-nav-btn-collapsed--active dashboard-nav-btn-collapsed--fallback'
              : ''}"
          >
            <span class="material-symbols-outlined text-[19px]" aria-hidden="true">space_dashboard</span>
          </button>

          {#each sidebarFolders as folder (folder.id)}
            <div class="w-6 h-px bg-[#2A2442] my-0.5" aria-hidden="true"></div>
            {#each folder.items as item (item.id)}
              {@const isActive = activeTab === item.id}
              <button
                type="button"
                data-nav-id={item.id}
                onclick={() => switchTab(item.id)}
                onmouseenter={(e) => showCollapsedTooltip(e, item.label, item.badge)}
                onmouseleave={hideCollapsedTooltip}
                onfocus={(e) => showCollapsedTooltip(e, item.label, item.badge)}
                onblur={hideCollapsedTooltip}
                aria-current={isActive ? 'page' : undefined}
                aria-label={item.label}
                class="dashboard-nav-btn-collapsed relative z-10 w-10 h-10 rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] {isActive
                  ? indicatorReady
                    ? 'dashboard-nav-btn-collapsed--active'
                    : 'dashboard-nav-btn-collapsed--active dashboard-nav-btn-collapsed--fallback'
                  : ''}"
              >
                <span class="material-symbols-outlined text-[19px]" aria-hidden="true">{item.icon}</span>
                {#if item.livePulse}
                  <span
                    class="absolute top-1 right-1 w-2 h-2 rounded-full ring-2 ring-[#0E0B1A] animate-pulse {item.livePulse === 'amber'
                      ? 'bg-amber-400'
                      : 'bg-[#22D3EE]'}"
                    aria-hidden="true"
                  ></span>
                {/if}
              </button>
            {/each}
          {/each}
        {:else}
          <!-- Top Standalone Dashboard -->
          {@const isOverviewActive = activeTab === 'overview'}
          <button
            type="button"
            data-nav-id="overview"
            onclick={() => switchTab('overview')}
            aria-current={isOverviewActive ? 'page' : undefined}
            aria-label="Dashboard"
            class="dashboard-nav-btn group relative z-10 w-[calc(100%-0.75rem)] lg:w-full min-h-[40px] flex items-center justify-between pl-3 pr-4 py-1.5 text-[13.5px] font-bold cursor-pointer mr-3 lg:mr-0 rounded-l-full rounded-r-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] {isOverviewActive
              ? indicatorReady
                ? 'dashboard-nav-btn--active'
                : 'dashboard-nav-btn--active dashboard-nav-btn--fallback'
              : ''}"
          >
            <span class="flex items-center gap-2.5 min-w-0">
              <span class="dashboard-nav-icon w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0">
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">space_dashboard</span>
              </span>
              <span class="truncate">Dashboard</span>
            </span>
          </button>

          <!-- Collapsible Accordion Sub-Folders -->
          {#each sidebarFolders as folder (folder.id)}
            {@const isOpen = openFolders[folder.id]}
            {@const folderHasActive = folder.items.some((item) => item.id === activeTab)}
            {@const isFolderHighlighted = !isOpen && folderHasActive}
            <div class="pt-1">
              <button
                type="button"
                data-folder-id={folder.id}
                onclick={() => toggleSidebarFolder(folder.id)}
                aria-expanded={isOpen}
                class="dashboard-nav-btn dashboard-folder-trigger group relative z-10 w-[calc(100%-0.75rem)] lg:w-full min-h-[34px] flex items-center justify-between pl-3 pr-4 py-1 text-[11px] font-extrabold uppercase tracking-wider cursor-pointer mr-3 lg:mr-0 rounded-l-full rounded-r-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] {isFolderHighlighted
                  ? indicatorReady
                    ? 'dashboard-nav-btn--active'
                    : 'dashboard-nav-btn--active dashboard-nav-btn--fallback'
                  : 'dashboard-folder-trigger--idle'}"
              >
                <span class="flex items-center gap-2.5 min-w-0">
                  <span class="dashboard-nav-icon w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0">
                    <span class="material-symbols-outlined text-[14px]" aria-hidden="true">{folder.icon}</span>
                  </span>
                  <span class="truncate">{folder.label}</span>
                </span>
                <span
                  class="material-symbols-outlined text-[15px] flex-shrink-0 transition-transform duration-200 {isOpen ? 'rotate-180' : ''}"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>

              {#if isOpen}
                <div transition:slide={{ duration: 200 }} class="dashboard-folder-children relative mt-0.5 space-y-0.5">
                  {#each folder.items as item (item.id)}
                    {@const isActive = activeTab === item.id}
                    <button
                      type="button"
                      data-nav-id={item.id}
                      onclick={() => switchTab(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      aria-label={item.label}
                      class="dashboard-nav-btn group relative z-10 w-[calc(100%-0.75rem)] lg:w-full min-h-[36px] flex items-center justify-between pl-7 pr-4 py-1 text-[13px] font-bold cursor-pointer mr-3 lg:mr-0 rounded-l-full rounded-r-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE] {isActive
                        ? indicatorReady
                          ? 'dashboard-nav-btn--active'
                          : 'dashboard-nav-btn--active dashboard-nav-btn--fallback'
                        : ''}"
                    >
                      <span class="flex items-center gap-2.5 min-w-0">
                        <span class="dashboard-nav-icon w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0">
                          <span class="material-symbols-outlined text-[15px]" aria-hidden="true">{item.icon}</span>
                        </span>
                        <span class="truncate">{item.label}</span>
                      </span>
                      <span class="flex items-center gap-1.5 shrink-0">
                        {#if item.livePulse}
                          <span
                            class="w-2 h-2 rounded-full animate-pulse {item.livePulse === 'amber'
                              ? 'bg-amber-400'
                              : 'bg-[#22D3EE]'}"
                            title="Proses sedang berjalan"
                            aria-hidden="true"
                          ></span>
                        {/if}
                        {#if item.badge !== undefined}
                          <span class="dashboard-nav-badge px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums">
                            {item.badge}
                          </span>
                        {/if}
                      </span>
                    </button>
                  {/each}
                </div>
              {/if}
            </div>
          {/each}
        {/if}
      </nav>
    </div>

    <!-- Footer Sidebar: Plan Pill saat Lebar, Tombol Logout saat Diciutkan -->
    <div class="dashboard-user-footer shrink-0 p-3">
      {#if !sidebarCollapsed}
        <div class="px-3 py-2 rounded-xl bg-[#1A162B] border border-[#2A2442] flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-1.5">
              <span class="text-[9.5px] font-extrabold uppercase tracking-wider text-[#9D96B8]">Plan:</span>
              <span class="px-1.5 py-0.5 rounded bg-[#7C3AED]/25 text-[#C4B5FD] text-[9.5px] font-extrabold uppercase">
                {currentPlanLabel}
              </span>
            </div>
            <p class="text-xs font-extrabold text-white tabular-nums truncate mt-0.5">
              {formatIDR(starshipStore.walletBalance)}
              <span class="text-[10px] font-medium text-[#9D96B8]">PAYG</span>
            </p>
          </div>
          <button
            type="button"
            onclick={() => switchTab('billing')}
            class="px-2.5 py-1 rounded-lg bg-[#22D3EE]/15 hover:bg-[#22D3EE]/25 text-[#22D3EE] text-[10.5px] font-extrabold transition-colors cursor-pointer shrink-0"
          >
            Paket
          </button>
        </div>
      {:else}
        <div class="flex justify-center">
          <button
            type="button"
            onclick={handleLogout}
            onmouseenter={(e) => showCollapsedTooltip(e, 'Keluar')}
            onmouseleave={hideCollapsedTooltip}
            onfocus={(e) => showCollapsedTooltip(e, 'Keluar')}
            onblur={hideCollapsedTooltip}
            aria-label="Keluar dari akun"
            class="w-10 h-10 rounded-full bg-[#1A162B] hover:bg-[#2A2442] border border-[#2A2442] text-[#C4B5FD] hover:text-white flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]"
          >
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">logout</span>
          </button>
        </div>
      {/if}
    </div>
  </aside>

  <!-- Custom Instant Tooltip saat Sidebar Ditutup (76px) -->
  {#if sidebarCollapsed && collapsedTooltip}
    <div
      role="tooltip"
      class="hidden lg:flex fixed z-50 pointer-events-none items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0E0B1A] border border-[#2A2442] text-white text-xs font-bold shadow-xl whitespace-nowrap"
      style="top: {collapsedTooltip.top}px; left: {collapsedTooltip.left}px; transform: translateY(-50%);"
    >
      <span
        class="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rotate-45 bg-[#0E0B1A] border-l border-b border-[#2A2442]"
        aria-hidden="true"
      ></span>
      <span>{collapsedTooltip.label}</span>
      {#if collapsedTooltip.badge !== undefined}
        <span class="px-1.5 py-0.5 rounded-md bg-[#1A162B] border border-[#2A2442] text-[#C4B5FD] text-[10px] font-bold tabular-nums">
          {collapsedTooltip.badge}
        </span>
      {/if}
    </div>
  {/if}

  <!-- Main Workspace -->
  <div
    class="dashboard-workspace flex-1 flex flex-col min-w-0 {sidebarCollapsed
      ? 'dashboard-workspace--collapsed'
      : ''}"
  >
    <!-- Topbar Workspace (Burger Open/Close Sidebar + Breadcrumb + Aksi Cepat) -->
    <header class="h-14 bg-white border-b border-neutral-border px-4 lg:px-6 flex items-center justify-between gap-3 sticky top-0 z-20 shrink-0">
      <div class="flex items-center gap-2.5 min-w-0">
        <!-- Burger Toggle Desktop -->
        <button
          type="button"
          onclick={toggleSidebarCollapsed}
          aria-label={sidebarCollapsed ? 'Buka penuh sidebar' : 'Ciutkan sidebar'}
          title={sidebarCollapsed ? 'Buka penuh sidebar' : 'Ciutkan sidebar'}
          class="hidden lg:inline-flex w-9 h-9 rounded-xl text-neutral-dark hover:bg-neutral-subtle border border-transparent hover:border-neutral-border items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
        >
          <span class="material-symbols-outlined text-[21px]" aria-hidden="true">menu</span>
        </button>

        <!-- Burger Drawer Mobile -->
        <button
          type="button"
          onclick={() => (isMobileSidebarOpen = true)}
          aria-label="Buka menu navigasi"
          class="lg:hidden inline-flex w-10 h-10 rounded-xl text-neutral-dark hover:bg-neutral-subtle items-center justify-center cursor-pointer shrink-0"
        >
          <span class="material-symbols-outlined text-[22px]" aria-hidden="true">menu</span>
        </button>

        <!-- Breadcrumb Desktop/Tablet -->
        <nav aria-label="Breadcrumb" class="hidden sm:flex items-center gap-1.5 text-xs min-w-0">
          <button
            type="button"
            onclick={() => switchTab('overview')}
            class="inline-flex items-center gap-1 text-neutral-secondary hover:text-neutral-dark font-semibold transition-colors cursor-pointer shrink-0"
          >
            <span class="material-symbols-outlined text-[15px]" aria-hidden="true">home</span>
            <span>Home</span>
          </button>
          {#if activeBreadcrumb.folder}
            <span class="material-symbols-outlined text-[14px] text-neutral-secondary/60 shrink-0" aria-hidden="true">
              chevron_right
            </span>
            <span class="text-neutral-secondary font-medium truncate">{activeBreadcrumb.folder}</span>
          {/if}
          <span class="material-symbols-outlined text-[14px] text-neutral-secondary/60 shrink-0" aria-hidden="true">
            chevron_right
          </span>
          {#if activeBreadcrumb.sub}
            <button
              type="button"
              onclick={() => switchTab('projects')}
              class="text-neutral-secondary hover:text-neutral-dark font-semibold transition-colors cursor-pointer truncate"
            >
              {activeBreadcrumb.page}
            </button>
            <span class="material-symbols-outlined text-[14px] text-neutral-secondary/60 shrink-0" aria-hidden="true">
              chevron_right
            </span>
            <span class="font-bold text-neutral-dark truncate">{activeBreadcrumb.sub}</span>
          {:else}
            <span class="font-bold text-neutral-dark truncate">{activeBreadcrumb.page}</span>
          {/if}
        </nav>

        <span class="sm:hidden font-extrabold text-base text-neutral-dark">StarShip<span class="text-brand-red">.</span></span>
      </div>

      <div class="flex items-center gap-2.5 shrink-0 relative">
        <div
          class="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-subtle border border-neutral-border text-[11px] font-semibold text-neutral-secondary"
        >
          <span
            class="w-2 h-2 rounded-full {starshipStore.healthState === 'online'
              ? 'bg-emerald-500'
              : starshipStore.healthState === 'checking'
                ? 'bg-amber-500 animate-pulse'
                : 'bg-rose-500'}"
            aria-hidden="true"
          ></span>
          <span>Status Layanan</span>
        </div>

        <button
          type="button"
          onclick={openNewProject}
          class="lg:hidden px-2.5 py-1.5 rounded-xl bg-brand-red text-white text-xs font-bold cursor-pointer"
        >
          + Deploy
        </button>

        <!-- Profile Trigger Pojok Kanan Topbar -->
        <button
          type="button"
          onclick={() => (isUserMenuOpen = !isUserMenuOpen)}
          aria-expanded={isUserMenuOpen}
          aria-haspopup="menu"
          aria-label="Menu profil akun"
          class="flex items-center gap-2.5 px-2 py-1 rounded-xl hover:bg-neutral-subtle border border-transparent hover:border-neutral-border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7C3AED]"
        >
          <div class="w-8 h-8 rounded-full {userAvatarUrl ? 'bg-white' : 'bg-[#7C3AED]'} border border-[#22D3EE]/40 text-white flex items-center justify-center text-xs font-bold flex-shrink-0 shadow-xs overflow-hidden">
            {#if userAvatarUrl}
              <img
                src={userAvatarUrl}
                alt={starshipStore.user?.name ?? 'Avatar pengguna'}
                onerror={() => (avatarLoadError = true)}
                class="w-full h-full object-cover"
              />
            {:else}
              {getUserInitials(starshipStore.user?.name, starshipStore.user?.email)}
            {/if}
          </div>
          <div class="hidden sm:block text-left min-w-0 max-w-[180px]">
            <p class="text-xs font-bold text-neutral-dark truncate leading-tight">
              {starshipStore.user?.name ?? 'User'}
            </p>
            {#if starshipStore.user?.email}
              <p class="text-[10.5px] text-neutral-secondary truncate leading-tight">
                {starshipStore.user.email}
              </p>
            {/if}
          </div>
          <span
            class="hidden sm:inline material-symbols-outlined text-[17px] text-neutral-secondary transition-transform duration-150 {isUserMenuOpen
              ? 'rotate-180'
              : ''}"
            aria-hidden="true"
          >
            expand_more
          </span>
        </button>

        {#if isUserMenuOpen}
          <button
            type="button"
            aria-label="Tutup menu akun"
            onclick={() => (isUserMenuOpen = false)}
            class="fixed inset-0 z-40 cursor-default"
            tabindex="-1"
          ></button>

          <div
            role="menu"
            class="absolute right-0 top-full mt-2 w-72 rounded-2xl border border-neutral-border bg-white shadow-2xl overflow-hidden z-50 panel-enter"
          >
            <!-- Bagian Atas Popover Profil (Dark Solid senada Avatar & Sidebar) -->
            <div class="bg-[#0E0B1A] px-5 py-5 text-center border-b border-[#2A2442]">
              <div class="w-16 h-16 mx-auto rounded-full {userAvatarUrl ? 'bg-white' : 'bg-[#7C3AED]'} border-2 border-[#22D3EE]/50 text-white flex items-center justify-center text-lg font-extrabold shadow-md overflow-hidden">
                {#if userAvatarUrl}
                  <img
                    src={userAvatarUrl}
                    alt={starshipStore.user?.name ?? 'Avatar pengguna'}
                    onerror={() => (avatarLoadError = true)}
                    class="w-full h-full object-cover"
                  />
                {:else}
                  {getUserInitials(starshipStore.user?.name, starshipStore.user?.email)}
                {/if}
              </div>
              {#if starshipStore.user?.email}
                <p class="mt-3 text-xs font-semibold text-white/95 break-all leading-snug">
                  {starshipStore.user.email}
                </p>
              {/if}
              <p class="mt-1 text-[11px] font-extrabold uppercase tracking-wide text-[#9D96B8]">
                {starshipStore.user?.name ?? 'User'}
              </p>
              <div class="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1A162B] border border-[#2A2442] text-[10px] font-bold text-[#C4B5FD]">
                <span class="uppercase">{currentPlanLabel}</span>
                <span aria-hidden="true">•</span>
                <span class="tabular-nums text-[#22D3EE]">{formatIDR(starshipStore.walletBalance)}</span>
              </div>
            </div>

            <!-- Bagian Bawah Popover Profil: Profile & Sign out -->
            <div class="bg-[#F8FAFC] p-3 flex items-center justify-between gap-2">
              <button
                type="button"
                role="menuitem"
                onclick={() => switchTab('profile')}
                class="flex-1 px-3 py-2 rounded-xl bg-white hover:bg-neutral-subtle border border-neutral-border text-xs font-bold text-neutral-dark text-center transition-colors cursor-pointer"
              >
                Profile
              </button>
              <button
                type="button"
                role="menuitem"
                onclick={handleLogout}
                class="flex-1 px-3 py-2 rounded-xl bg-white hover:bg-brand-red-subtle border border-neutral-border hover:border-red-200 text-xs font-bold text-red-700 text-center transition-colors cursor-pointer"
              >
                Sign out
              </button>
            </div>
          </div>
        {/if}
      </div>
    </header>

    <main class="@container flex-1 p-5 sm:p-8 lg:px-10 lg:py-6 w-full">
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
                class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer whitespace-nowrap shrink-0"
              >
                <span class="material-symbols-outlined text-[17px]" aria-hidden="true">account_balance_wallet</span>
                <span>Saldo &amp; Paket</span>
              </button>
              <button
                type="button"
                onclick={openNewProject}
                class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold shadow-sm cursor-pointer whitespace-nowrap shrink-0"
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

          {#if starshipStore.isAccountSuspended}
            {@const suspendInfo = starshipStore.suspensionDeadline}
            <div role="alert" class="p-4 rounded-2xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-start gap-2.5 text-xs text-red-950 min-w-0">
                <span class="material-symbols-outlined text-[18px] text-red-600 flex-shrink-0" aria-hidden="true">warning</span>
                <div>
                  <strong class="block font-extrabold">Akun / Layanan Di-Suspend Sementara (Grace Period 72 Jam)</strong>
                  <span>
                    {suspendInfo?.reason || 'Saldo wallet tidak mencukupi untuk tagihan PAYG.'}
                    Top up saldo sebelum <strong>{suspendInfo?.remainingText || '3 hari'}</strong> agar project, database, dan VPS Anda tidak terhapus otomatis.
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={waTopUpBusy}
                onclick={() => handleOpenWhatsAppTopUp()}
                class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                {waTopUpBusy ? 'Membuka WhatsApp...' : 'Top Up via WhatsApp Admin'}
              </button>
            </div>
          {:else if hostingEligibilityError}
            <div role="status" class="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-start gap-2.5 text-xs text-amber-950 min-w-0">
                <span class="material-symbols-outlined text-[18px] text-amber-700 flex-shrink-0" aria-hidden="true">lock</span>
                <div>
                  <strong class="block font-extrabold">Paket Hosting &amp; Saldo Belum Siap</strong>
                  <span>{hostingEligibilityError}</span>
                </div>
              </div>
              <button
                type="button"
                onclick={() => switchTab('billing')}
                class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold cursor-pointer shrink-0"
              >
                Buka Saldo &amp; Paket →
              </button>
            </div>
          {/if}

          <!-- Balance & Statistics Cards -->
          <div class="grid grid-cols-1 @md:grid-cols-2 @5xl:grid-cols-4 gap-5">
            <div class="rounded-3xl bg-neutral-dark text-white p-6 shadow-card flex flex-col justify-between gap-4">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-slate-300">Sisa Saldo Wallet</span>
                <span class="material-symbols-outlined text-[20px] text-brand-orange" aria-hidden="true">account_balance_wallet</span>
              </div>
              <div>
                <div class="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums">
                  {formatIDR(starshipStore.walletBalance)}
                </div>
                <p class="text-[11px] text-slate-400 mt-1.5 flex flex-wrap items-center gap-1.5">
                  <span>Paket aktif:</span>
                  <strong class="px-2 py-0.5 rounded-full bg-[#EC4899]/20 border border-[#EC4899]/40 text-[#EC4899] uppercase text-[10px] tracking-wider">{currentPlanLabel}</strong>
                  {#if starshipStore.isAccountSuspended}
                    <strong class="px-2 py-0.5 rounded-full bg-red-500/20 border border-red-400/50 text-red-300 uppercase text-[10px] tracking-wider">SUSPENDED</strong>
                  {:else if hasActivePlan && starshipStore.billing?.billing_paused}
                    <strong class="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px]">PAYG Dijeda • Rp 0/jam</strong>
                  {/if}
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
              <p class="text-xs text-neutral-secondary">Pilih spesifikasi, template OS cloud-init, akses SSH DNAT &amp; billing PAYG.</p>
            </button>
          </div>
        </div>
      {:else if activeTab === 'projects'}
        {#if isCreatingProject}
          <NewProjectView
            onCancel={() => (isCreatingProject = false)}
            onDeployed={(prjId, dplId) => openProject(prjId, dplId ?? null)}
            onUpgradePlan={() => switchTab('billing')}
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
            onGoToBilling={() => switchTab('billing')}
          />
        {:else}
          <!-- Projects Overview -->
          <div class="space-y-6 panel-enter">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Projects</h1>
                <p class="text-sm text-neutral-secondary mt-1">
                  Kelola repository GitHub, konfigurasi build, dan status deployment project kamu.
                </p>
              </div>
              <button
                type="button"
                disabled={!canCreateResource}
                title={hostingEligibilityError || undefined}
                onclick={() => (isCreatingProject = true)}
                class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 disabled:cursor-not-allowed text-white text-sm font-bold shadow-md shadow-brand-red/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-red"
              >
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">add</span>
                <span>{canCreateResource ? 'Project Baru' : 'Aktifkan Paket & Saldo'}</span>
              </button>
            </div>

            {#if starshipStore.hasActiveHostingPlan && starshipStore.hostingProjectMax > 0}
              {@const bundledUsed = starshipStore.bundledProjects.length}
              {@const bundledMax = starshipStore.hostingProjectMax}
              {@const addonTotal = starshipStore.addonProjects.length}
              {@const isFull = bundledUsed >= bundledMax}
              {@const hasUpgrade = starshipStore.hostingPackages.some((pkg) => pkg.category === 'hosting' && (pkg.max_websites ?? 0) > bundledMax)}
              {@const projectAddon = starshipStore.projectAddonPlans[0]}
              <div class="px-4 py-3 rounded-2xl border {isFull ? 'bg-amber-50/70 border-amber-200' : 'bg-white border-neutral-border'} flex flex-wrap items-center justify-between gap-3 text-xs">
                <div class="flex flex-wrap items-center gap-2 text-neutral-dark">
                  <span class="font-bold">
                    Kuota Website Paket {starshipStore.activeHostingPackage?.name || currentPlan.toUpperCase()}:
                    <span class="font-mono">{bundledUsed}/{bundledMax}</span>
                  </span>
                  {#if addonTotal > 0}
                    <span class="px-2 py-0.5 rounded-full bg-brand-red-subtle border border-red-200 text-brand-red font-mono text-[11px] font-bold">
                      +{addonTotal} Project Add-On
                    </span>
                  {/if}
                  {#if isFull && hasUpgrade}
                    <span class="text-amber-900">• Penuh! Upgrade ke <strong>Menengah</strong> untuk menambah website.</span>
                  {:else if isFull}
                    <span class="text-amber-900">
                      • Kuota bawaan penuh — tambah app berikutnya lewat <strong>Project Add-On ({formatIDR(projectAddon?.hourly_rate_idr ?? 5)}/jam)</strong>.
                    </span>
                  {/if}
                </div>
                {#if isFull && hasUpgrade}
                  <button
                    type="button"
                    onclick={() => switchTab('billing')}
                    class="px-3 py-1.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    Upgrade ke Menengah →
                  </button>
                {:else if isFull}
                  <button
                    type="button"
                    onclick={() => (isCreatingProject = true)}
                    class="px-3 py-1.5 rounded-xl bg-neutral-dark hover:bg-brand-red text-white text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    + Deploy Add-On ({formatIDR(projectAddon?.hourly_rate_idr ?? 5)}/jam)
                  </button>
                {/if}
              </div>
            {/if}

            {#if hostingEligibilityError}
              <div role="status" class="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-start gap-2.5 text-xs text-amber-950 min-w-0">
                  <span class="material-symbols-outlined text-[18px] text-amber-700 flex-shrink-0" aria-hidden="true">lock</span>
                  <div>
                    <strong class="block font-extrabold">Pembuatan Project &amp; Import GitHub Terkunci</strong>
                    <span>{hostingEligibilityError}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onclick={() => switchTab('billing')}
                  class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold cursor-pointer shrink-0"
                >
                  Cek Saldo &amp; Aktifkan Paket →
                </button>
              </div>
            {/if}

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
                Memuat daftar project...
              </div>
            {:else if filteredProjects.length === 0}
              {#if starshipStore.projects.length === 0}
                <div class="grid grid-cols-1 @xl:grid-cols-2 gap-5 items-stretch">
                  <!-- Visual Placeholder Card (Kiri: Contoh Tampilan Project) -->
                  <article
                    aria-label="Contoh tampilan kartu project"
                    class="rounded-3xl border border-dashed border-neutral-border bg-white/80 p-6 flex flex-col justify-between gap-5 opacity-85 select-none"
                  >
                    <div class="space-y-3">
                      <div class="flex items-center justify-between gap-2">
                        <span class="px-2.5 py-0.5 rounded-full bg-neutral-muted border border-brand-border text-[10px] font-extrabold uppercase tracking-wider text-brand-red">
                          Contoh Tampilan
                        </span>
                        <StatusBadge status="READY" />
                      </div>

                      <div class="min-w-0">
                        <div class="text-base font-extrabold text-neutral-dark truncate">contoh-web-app</div>
                        <p class="text-xs font-mono text-neutral-secondary truncate mt-0.5">github.com/kamu/contoh-web-app</p>
                      </div>

                      <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200">
                        <span class="font-mono text-xs font-semibold text-emerald-950 truncate">
                          contoh-web-app.starship.id
                        </span>
                        <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700/85 text-white text-[11px] font-bold whitespace-nowrap shrink-0">
                          <span>Open App</span>
                          <span class="material-symbols-outlined text-[13px]" aria-hidden="true">open_in_new</span>
                        </span>
                      </div>

                      <p class="text-xs text-neutral-secondary truncate font-mono">
                        branch main • 3 env var
                      </p>
                    </div>

                    <div class="pt-4 border-t border-neutral-border flex items-center justify-between gap-2 text-xs">
                      <span class="font-semibold text-neutral-secondary truncate min-w-0">
                        Next.js • baru saja
                      </span>
                      <div class="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                        <span class="px-3 py-1.5 rounded-xl border border-neutral-border bg-white font-bold text-neutral-secondary whitespace-nowrap">
                          Redeploy
                        </span>
                        <span class="px-3 py-1.5 rounded-xl bg-neutral-dark/80 text-white font-bold whitespace-nowrap">
                          Kelola
                        </span>
                      </div>
                    </div>
                  </article>

                  <!-- Empty State CTA Card (Kanan: Import Repository) -->
                  <div class="bg-white rounded-3xl border border-dashed border-neutral-border p-8 sm:p-10 text-center flex flex-col items-center justify-center space-y-4">
                    <div class="w-12 h-12 rounded-2xl bg-brand-red-subtle text-brand-red mx-auto flex items-center justify-center">
                      <span class="material-symbols-outlined text-[24px]" aria-hidden="true">rocket_launch</span>
                    </div>
                    <div class="max-w-md mx-auto">
                      <h2 class="text-lg font-extrabold text-neutral-dark">Belum ada project yang terhubung</h2>
                      <p class="text-sm text-neutral-secondary mt-1">
                        Buat project pertamamu dengan mengimpor repository GitHub atau menempel URL Git.
                      </p>
                    </div>
                    <div class="flex flex-wrap justify-center gap-3">
                      {#if canCreateResource}
                        <button
                          type="button"
                          onclick={() => (isCreatingProject = true)}
                          class="px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          + Import Repository
                        </button>
                      {:else}
                        <button
                          type="button"
                          onclick={() => switchTab('billing')}
                          class="px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Isi Saldo &amp; Aktifkan Paket →
                        </button>
                      {/if}
                    </div>
                  </div>
                </div>
              {:else}
                <div class="bg-white rounded-3xl border border-dashed border-neutral-border p-10 text-center space-y-4">
                  <div class="w-12 h-12 rounded-2xl bg-brand-red-subtle text-brand-red mx-auto flex items-center justify-center">
                    <span class="material-symbols-outlined text-[24px]" aria-hidden="true">search_off</span>
                  </div>
                  <div class="max-w-md mx-auto">
                    <h2 class="text-lg font-extrabold text-neutral-dark">Tidak ada project yang cocok</h2>
                    <p class="text-sm text-neutral-secondary mt-1">
                      Coba ubah kata kunci pencarian atau pilih "Semua Framework".
                    </p>
                  </div>
                </div>
              {/if}
            {:else}
              <div class="grid grid-cols-1 @xl:grid-cols-2 @5xl:grid-cols-3 gap-5">
                {#each filteredProjects as prj (prj.id)}
                  {@const latest = starshipStore.latestDeploymentFor(prj.id)}
                  {@const meta = getFrameworkMeta(prj.framework)}
                  {@const isProjectSuspended = (prj.status || '').toLowerCase() === 'suspended'}
                  {@const liveReady = !isProjectSuspended && isDeploymentLiveReady(latest)}
                  {@const deployFailed = !isProjectSuspended && (isDeploymentFailed(latest) || (latest?.status === 'READY' && !liveReady))}
                  {@const isBuilding = !isProjectSuspended && (latest?.status === 'BUILDING' || latest?.status === 'DEPLOYING')}
                  {@const isQueued = !isProjectSuspended && latest?.status === 'QUEUED'}
                  <article class="bg-white rounded-3xl border {isProjectSuspended ? 'border-red-300' : 'border-neutral-border'} p-6 shadow-subtle hover:shadow-card transition-shadow flex flex-col justify-between gap-5">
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
                        <div class="flex items-center gap-1.5 flex-shrink-0">
                          {#if prj.is_addon}
                            <span class="px-2 py-0.5 rounded-full bg-brand-red-subtle border border-red-200 text-[10px] font-mono font-bold text-brand-red">
                              ADD-ON
                            </span>
                          {/if}
                          {#if isProjectSuspended}
                            <StatusBadge status="suspended" />
                          {:else if latest}
                            <StatusBadge status={latest.status} />
                          {/if}
                        </div>
                      </div>

                      {#if prj.is_addon && (prj.hourly_rate_idr ?? 0) > 0}
                        <div class="px-3 py-1.5 rounded-xl bg-neutral-subtle border border-neutral-border text-[11px] font-mono text-neutral-secondary flex flex-wrap items-center justify-between gap-1.5">
                          <span>
                            Add-On <strong class="text-neutral-dark">{formatIDR(prj.hourly_rate_idr ?? 5)}/jam</strong> • {prj.hours_billed ?? 0} jam
                          </span>
                          {#if (prj.cycle_interval_minutes ?? 0) > 0}
                            <span class="text-neutral-dark font-semibold">
                              siklus {prj.running_minutes ?? 0}/{prj.cycle_interval_minutes ?? 60}m
                            </span>
                          {/if}
                        </div>
                      {/if}

                      {#if isProjectSuspended}
                        <div class="px-3 py-2 rounded-xl bg-red-50 border border-red-200 text-[11px] font-semibold text-red-900">
                          {prj.suspend_reason || 'Project di-suspend sementara karena saldo wallet habis.'}
                        </div>
                      {/if}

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
                            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold whitespace-nowrap shrink-0"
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
                            Menunggu antrean build...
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
                      <span class="font-semibold text-neutral-secondary truncate min-w-0">
                        {meta.label} • {formatRelative(prj.updated_at)}
                      </span>
                      <div class="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={!canCreateResource || isProjectSuspended}
                          title={isProjectSuspended ? 'Project di-suspend — top up saldo untuk mengaktifkan kembali' : hostingEligibilityError || undefined}
                          onclick={async () => {
                            if (isProjectSuspended) {
                              starshipStore.notify('Project sedang di-suspend. Top up saldo terlebih dahulu.', 'error');
                              return;
                            }
                            if (!starshipStore.canCreateHostingResource) {
                              starshipStore.notify(starshipStore.hostingEligibilityError, 'error');
                              return;
                            }
                            const res = await starshipStore.triggerDeployment(prj.id, { branch: prj.branch });
                            if (res.deployment) openProject(prj.id, res.deployment.id);
                          }}
                          class="px-3 py-1.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle disabled:opacity-50 disabled:cursor-not-allowed font-bold text-neutral-dark cursor-pointer whitespace-nowrap shrink-0"
                        >
                          Redeploy
                        </button>
                        <button
                          type="button"
                          onclick={() => openProject(prj.id)}
                          class="px-3 py-1.5 rounded-xl bg-neutral-dark hover:bg-brand-red text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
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
        <DatabasesView onGoToBilling={() => switchTab('billing')} />
      {:else if activeTab === 'vps'}
        <VPSManagerView />
      {:else if activeTab === 'profile'}
        <ProfileView />
      {:else if activeTab === 'deployments'}
        <div class="space-y-6 panel-enter">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Semua Deployments</h1>
              <p class="text-sm text-neutral-secondary mt-1">
                Pantau status dan riwayat build dari seluruh project Anda.
              </p>
            </div>
            <button
              type="button"
              disabled={!canCreateResource}
              title={hostingEligibilityError || undefined}
              onclick={openNewProject}
              class="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 disabled:cursor-not-allowed text-white text-sm font-bold shadow-md shadow-brand-red/20 transition-colors cursor-pointer shrink-0"
            >
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">rocket_launch</span>
              <span>{canCreateResource ? 'Deploy Project Baru' : 'Aktifkan Paket & Saldo'}</span>
            </button>
          </div>

          {#if hostingEligibilityError}
            <div role="status" class="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-start gap-2.5 text-xs text-amber-950 min-w-0">
                <span class="material-symbols-outlined text-[18px] text-amber-700 flex-shrink-0" aria-hidden="true">lock</span>
                <div>
                  <strong class="block font-extrabold">Deploy &amp; Import Project Terkunci</strong>
                  <span>{hostingEligibilityError}</span>
                </div>
              </div>
              <button
                type="button"
                onclick={() => switchTab('billing')}
                class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold cursor-pointer shrink-0"
              >
                Cek Saldo &amp; Aktifkan Paket →
              </button>
            </div>
          {/if}

          {#snippet deploymentActions(dep: Deployment, depLive: boolean)}
            <div class="inline-flex items-center gap-1.5 shrink-0">
              {#if depLive && dep.url}
                <a
                  href={dep.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  class="inline-flex items-center justify-center px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
                >
                  Open App
                </a>
              {/if}
              <button
                type="button"
                onclick={() => openProject(dep.project_id, dep.id)}
                class="inline-flex items-center justify-center px-3.5 py-1.5 rounded-xl bg-neutral-dark hover:bg-brand-red text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                Lihat Log
              </button>
            </div>
          {/snippet}

          <div class="bg-white rounded-3xl border border-neutral-border shadow-subtle overflow-hidden">
            {#if starshipStore.allDeployments.length === 0}
              <p class="p-10 text-center text-sm text-neutral-secondary">
                Belum ada riwayat deployment yang tercatat.
              </p>
            {:else}
              <!-- Card List untuk ruang konten sempit (mobile, tablet, atau browser dengan vertical tabs) -->
              <div class="@4xl:hidden divide-y divide-neutral-border">
                {#each starshipStore.allDeployments as dep (dep.id)}
                  {@const prj = starshipStore.projects.find((p) => p.id === dep.project_id)}
                  {@const depLive = isDeploymentLiveReady(dep)}
                  {@const depFailed = isDeploymentFailed(dep)}
                  <div class="p-4 sm:p-5 space-y-3 hover:bg-neutral-subtle/40 transition-colors">
                    <div class="flex flex-wrap items-start justify-between gap-3">
                      <div class="min-w-0">
                        <div class="font-bold text-sm text-neutral-dark truncate">{prj?.name ?? dep.project_id}</div>
                        <div class="font-mono text-[11px] text-neutral-secondary truncate">{dep.id}</div>
                      </div>
                      <StatusBadge status={dep.status} />
                    </div>

                    {#if depFailed && dep.error_code}
                      <div class="font-mono text-[11px] font-bold text-red-700 break-all">
                        {dep.error_code} • {dep.docker_status || 'NOT_BUILT'}
                      </div>
                    {:else if depLive && dep.container_name}
                      <div class="font-mono text-[11px] text-emerald-800 truncate" title={dep.container_name}>
                        {dep.container_name}
                      </div>
                    {:else if dep.docker_status}
                      <div class="font-mono text-[11px] text-neutral-secondary">docker: {dep.docker_status}</div>
                    {/if}

                    <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
                      <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono text-neutral-secondary min-w-0">
                        <span class="text-neutral-dark">
                          {dep.branch} {dep.commit_hash ? `(${dep.commit_hash})` : ''}
                        </span>
                        <span class="truncate">
                          {dep.node_id || (dep.status === 'QUEUED' ? 'Menunggu antrean' : 'Server default')}
                        </span>
                      </div>
                      {@render deploymentActions(dep, depLive)}
                    </div>
                  </div>
                {/each}
              </div>

              <!-- Tabel penuh saat ruang konten lebar -->
              <div class="hidden @4xl:block overflow-x-auto">
                <table class="w-full min-w-[820px] text-left border-collapse">
                  <thead>
                    <tr class="bg-neutral-subtle text-xs font-bold text-neutral-secondary border-b border-neutral-border">
                      <th class="py-3.5 px-5 whitespace-nowrap">Project</th>
                      <th class="py-3.5 px-5 whitespace-nowrap">Status</th>
                      <th class="py-3.5 px-5 whitespace-nowrap">Branch &amp; Commit</th>
                      <th class="py-3.5 px-5 whitespace-nowrap">Worker Node</th>
                      <th class="py-3.5 px-5 text-right whitespace-nowrap">Aksi</th>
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
                              <div class="font-mono text-[10px] text-emerald-800 max-w-[200px] truncate" title={dep.container_name}>{dep.container_name}</div>
                            {:else if dep.docker_status}
                              <div class="font-mono text-[10px] text-neutral-secondary">docker: {dep.docker_status}</div>
                            {/if}
                          </div>
                        </td>
                        <td class="py-3.5 px-5 font-mono text-neutral-dark whitespace-nowrap">
                          {dep.branch} {dep.commit_hash ? `(${dep.commit_hash})` : ''}
                        </td>
                        <td class="py-3.5 px-5 font-mono text-neutral-secondary whitespace-nowrap">
                          {dep.node_id || (dep.status === 'QUEUED' ? 'Menunggu antrean' : 'Server default')}
                        </td>
                        <td class="py-3.5 px-5 text-right">
                          {@render deploymentActions(dep, depLive)}
                        </td>
                      </tr>
                    {/each}
                  </tbody>
                </table>
              </div>
            {/if}
          </div>
        </div>
      {:else if activeTab === 'billing'}
        <div class="space-y-8 panel-enter">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Saldo Dompet &amp; Paket</h1>
            <p class="text-sm text-neutral-secondary mt-1">
              Pantau saldo dompet, riwayat transaksi, top up via WhatsApp Admin, dan pilih paket hosting Starter, Menengah, atau Cloud VPS.
            </p>
          </div>

          {#if starshipStore.isAccountSuspended}
            {@const suspendInfo = starshipStore.suspensionDeadline}
            <div role="alert" class="p-4 rounded-2xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-start gap-2.5 text-xs text-red-950 min-w-0">
                <span class="material-symbols-outlined text-[18px] text-red-600 flex-shrink-0" aria-hidden="true">warning</span>
                <div>
                  <strong class="block font-extrabold">Layanan Di-Suspend • Sisa Grace Period 72 Jam: {suspendInfo?.remainingText || 'maks. 3 hari'}</strong>
                  <span>
                    {suspendInfo?.reason || 'Saldo habis untuk pemotongan PAYG.'}
                    Setelah saldo ditambahkan Admin, akun dan seluruh layanan Anda aktif kembali secara otomatis.
                  </span>
                </div>
              </div>
              <button
                type="button"
                disabled={waTopUpBusy}
                onclick={() => handleOpenWhatsAppTopUp()}
                class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 text-white text-xs font-bold cursor-pointer shrink-0"
              >
                {waTopUpBusy ? 'Membuka WhatsApp...' : 'Konfirmasi Top Up Sekarang'}
              </button>
            </div>
          {/if}

          <!-- Balance Info & Transactions Grid -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-5">
              <div class="flex items-center justify-between gap-2 pb-4 border-b border-neutral-border">
                <div>
                  <div class="text-xs font-bold text-neutral-secondary">Sisa Saldo Tersedia</div>
                  <div class="text-2xl font-extrabold text-brand-red font-mono tabular-nums mt-0.5">
                    {formatIDR(starshipStore.walletBalance)}
                  </div>
                </div>
                <span class="px-3 py-1 rounded-full bg-neutral-subtle border border-neutral-border font-mono text-[11px] font-bold uppercase text-neutral-dark">
                  {currentPlanLabel}
                </span>
              </div>

              <div class="rounded-2xl bg-emerald-50/75 border border-emerald-200 p-4 space-y-3">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2 text-xs font-extrabold text-emerald-950">
                    <span class="material-symbols-outlined text-[18px] text-emerald-700" aria-hidden="true">chat</span>
                    <span>Top Up Saldo via WhatsApp Admin</span>
                  </div>
                  {#if starshipStore.manualTopUp?.whatsapp_number}
                    <span class="text-[11px] font-mono font-bold text-emerald-800">+{starshipStore.manualTopUp.whatsapp_number}</span>
                  {/if}
                </div>
                <p class="text-xs text-emerald-950/85 leading-relaxed">
                  Pilih nominal top up lalu klik kirim untuk membuka WhatsApp Admin dengan pesan konfirmasi akun otomatis.
                </p>

                <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {#each [20000, 50000, 100000, 250000] as preset}
                    <button
                      type="button"
                      onclick={() => (waTopUpAmount = String(preset))}
                      class="px-2 py-1.5 rounded-xl border text-[11px] font-bold font-mono cursor-pointer transition-colors {Number(waTopUpAmount) === preset
                        ? 'bg-emerald-700 border-emerald-700 text-white'
                        : 'bg-white border-emerald-200 text-emerald-900 hover:border-emerald-400'}"
                    >
                      {formatCompactIDR(preset)}
                    </button>
                  {/each}
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label for="wa-topup-amount" class="block text-[11px] font-bold text-emerald-950 mb-1">Nominal (Rp)</label>
                    <input
                      id="wa-topup-amount"
                      type="number"
                      min="1000"
                      step="1000"
                      bind:value={waTopUpAmount}
                      placeholder="50000"
                      class="w-full px-3 py-2 rounded-xl bg-white border border-emerald-200 font-mono text-xs text-neutral-dark focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label for="wa-topup-note" class="block text-[11px] font-bold text-emerald-950 mb-1">Catatan (Opsional)</label>
                    <input
                      id="wa-topup-note"
                      type="text"
                      bind:value={waTopUpNote}
                      placeholder="Misal: Transfer BCA"
                      class="w-full px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs text-neutral-dark focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  disabled={waTopUpBusy}
                  onclick={() => handleOpenWhatsAppTopUp()}
                  class="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-55 text-white text-xs font-extrabold cursor-pointer transition-colors"
                >
                  <span class="material-symbols-outlined text-[17px]" aria-hidden="true">send</span>
                  <span>{waTopUpBusy ? 'Menyiapkan Pesan WhatsApp...' : 'Kirim Pesan Top Up ke WhatsApp Admin'}</span>
                </button>
              </div>

              <ul class="space-y-2 text-xs text-neutral-secondary pt-1">
                <li class="flex items-start gap-2">
                  <span class="material-symbols-outlined text-[16px] text-emerald-600 mt-0.5" aria-hidden="true">check_circle</span>
                  <span>Saldo digunakan untuk aktivasi &amp; tagihan per jam paket Hosting, Add-On Database, serta Cloud VPS.</span>
                </li>
                <li class="flex items-start gap-2">
                  <span class="material-symbols-outlined text-[16px] text-emerald-600 mt-0.5" aria-hidden="true">check_circle</span>
                  <span>Penambahan saldo dari Admin melalui WhatsApp langsung masuk &amp; tercatat di riwayat sebelah kanan.</span>
                </li>
              </ul>
            </div>

            <!-- Transactions History -->
            <section class="lg:col-span-7 bg-white rounded-3xl border border-neutral-border shadow-subtle overflow-hidden">
              <div class="px-6 py-4 border-b border-neutral-border flex items-center justify-between">
                <h2 class="text-base font-extrabold text-neutral-dark">Riwayat Saldo &amp; Pembayaran</h2>
                <span class="text-xs font-mono text-neutral-secondary">{starshipStore.walletTransactions.length} transaksi</span>
              </div>
              {#if starshipStore.walletTransactions.length === 0}
                <p class="p-8 text-center text-xs text-neutral-secondary">
                  Belum ada riwayat transaksi. Minta Admin mengisi saldo Anda untuk mengaktifkan paket Starter/Menengah, DB Add-On, atau Cloud VPS.
                </p>
              {:else}
                <div class="overflow-x-auto max-h-[300px]">
                  <table class="w-full min-w-[560px] text-left border-collapse text-xs">
                    <thead>
                      <tr class="bg-neutral-subtle text-neutral-secondary font-bold border-b border-neutral-border">
                        <th class="py-3 px-4 whitespace-nowrap">Keterangan</th>
                        <th class="py-3 px-4 whitespace-nowrap">Metode</th>
                        <th class="py-3 px-4 text-right whitespace-nowrap">Nominal</th>
                        <th class="py-3 px-4 text-right whitespace-nowrap">Saldo Akhir</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-neutral-border">
                      {#each starshipStore.walletTransactions as tx (tx.id)}
                        <tr>
                          <td class="py-3 px-4">
                            <div class="font-bold text-neutral-dark">{tx.description}</div>
                            <div class="font-mono text-[10px] text-neutral-secondary">{tx.id}</div>
                          </td>
                          <td class="py-3 px-4 font-mono text-neutral-secondary whitespace-nowrap">{tx.payment_method}</td>
                          <td class="py-3 px-4 text-right font-mono font-bold whitespace-nowrap tabular-nums {tx.amount_idr >= 0 ? 'text-emerald-700' : 'text-red-700'}">
                            {tx.amount_idr >= 0 ? `+${formatIDR(tx.amount_idr)}` : formatIDR(tx.amount_idr)}
                          </td>
                          <td class="py-3 px-4 text-right font-mono font-bold text-neutral-dark whitespace-nowrap tabular-nums">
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

          <!-- Hosting Packages (Starter, Menengah, VPS) -->
          <section class="space-y-4">
            <h2 class="text-xl font-extrabold text-neutral-dark">Pilih Paket Hosting &amp; Cloud VPS</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-5">
              {#each starshipStore.hostingPackages as pkg (pkg.id)}
                {@const isActive = isPlanMatch(pkg.id, currentPlan)}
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
                      <li>
                        • {pkg.ram_mb >= 1024 ? `${Number((pkg.ram_mb / 1024).toFixed(1))} GB RAM` : `${pkg.ram_mb} MB RAM`} / {pkg.cores} Core CPU
                      </li>
                      <li>• {pkg.storage_gb} GB NVMe Storage</li>
                      {#if pkg.category === 'vps'}
                        <li>• Full akses VPS (template OS cloud-init)</li>
                        <li>• Akses SSH publik DNAT &amp; port forwarding</li>
                      {:else}
                        <li>• Maks. {pkg.max_websites ?? (pkg.id === 'menengah' ? 3 : 1)} Website / Project aktif</li>
                        <li>• {pkg.max_databases} Database PostgreSQL/MySQL</li>
                      {/if}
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
                    onclick={() => handleSubscribePackage(pkg)}
                    class="w-full py-2.5 rounded-2xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 {isActive
                      ? 'bg-neutral-dark text-white'
                      : 'bg-brand-red hover:bg-brand-red-hover text-white'}"
                  >
                    {#if isActive}
                      Sedang Aktif (PAYG)
                    {:else if subscribingPlanId === pkg.id}
                      Memproses...
                    {:else if pkg.category === 'vps' || pkg.id.startsWith('vps')}
                      Buka Panel Cloud VPS →
                    {:else}
                      Mulai PAYG ({formatIDR(pkg.hourly_rate_idr)}/jam)
                    {/if}
                  </button>
                </div>
              {/each}
            </div>
          </section>

          <!-- Pay-As-You-Go Hourly Meter & Cap Progress -->
          {#if hasActivePlan && starshipStore.billing?.subscription}
            {@const sub = starshipStore.billing.subscription}
            {@const cap = sub.monthly_cap_idr ?? 0}
            {@const spend = sub.current_spend_idr ?? 0}
            {@const spendPct = cap > 0 ? Math.min(100, Math.round((spend / cap) * 100)) : 0}
            {@const isCapReached = cap > 0 && spend >= cap}
            {@const cycleMins = starshipStore.billing?.cycle_interval_minutes ?? 60}
            {@const runningMins = isCapReached ? 0 : (starshipStore.billing?.running_minutes ?? sub.running_minutes ?? Math.floor((sub.active_seconds ?? 0) / 60))}
            {@const nextBillMins = isCapReached ? 0 : (starshipStore.billing?.next_bill_in_minutes ?? Math.max(0, cycleMins - runningMins))}
            {@const cyclePct = cycleMins > 0 ? Math.min(100, Math.round((runningMins / cycleMins) * 100)) : 0}
            <div class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4">
              <div class="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 class="text-base font-extrabold text-neutral-dark">
                    Meter Pemakaian Pay-As-You-Go ({currentPlan.toUpperCase()})
                  </h2>
                  <p class="text-xs text-neutral-secondary mt-0.5">
                    Saldo terpotong setiap genap 60 menit pemakaian aktif (<code class="font-mono">{formatIDR(sub.hourly_rate_idr ?? 0)}/jam</code>) dan otomatis berhenti menagih saat menyentuh batas maksimal bulanan.
                    {#if (sub.cycle_hourly_rate_idr ?? 0) > (sub.hourly_rate_idr ?? 0)}
                      <span class="block mt-1 font-semibold text-amber-800">
                        Tarif siklus berjalan saat ini terkunci di {formatIDR(sub.cycle_hourly_rate_idr ?? 0)}/jam dari paket sebelumnya (siklus berikutnya otomatis {formatIDR(sub.hourly_rate_idr ?? 0)}/jam).
                      </span>
                    {/if}
                  </p>
                </div>
                {#if isCapReached}
                  <span class="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold font-mono">
                    CAP TERCAPAI (Sisa Bulan Gratis Rp 0)
                  </span>
                {:else}
                  <span class="px-3 py-1 rounded-full bg-neutral-subtle border border-neutral-border text-neutral-dark text-xs font-bold font-mono">
                    {sub.hours_billed ?? 0} jam ditagih • {runningMins}/{cycleMins}m berjalan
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
                      class="h-full rounded-full {isCapReached ? 'bg-emerald-500' : 'bg-brand-red'}"
                      style={`width: ${spendPct}%`}
                    ></div>
                  </div>
                </div>
              {/if}

              {#if !isCapReached && (sub.billing_mode ?? 'payg') === 'payg'}
                <div class="space-y-1.5">
                  <div class="flex flex-wrap justify-between gap-2 text-xs font-bold">
                    <span class="text-neutral-secondary">
                      Menit Berjalan Siklus Saat Ini {starshipStore.billing?.billing_paused ? '(Dijeda & Disimpan)' : ''}
                    </span>
                    <span class="font-mono text-neutral-dark tabular-nums">
                      {runningMins} / {cycleMins} menit • tagihan berikutnya ~{nextBillMins} menit lagi
                    </span>
                  </div>
                  <div class="h-2.5 rounded-full bg-neutral-muted overflow-hidden">
                    <div
                      class="h-full rounded-full {starshipStore.billing?.billing_paused ? 'bg-amber-400' : 'bg-emerald-500'}"
                      style={`width: ${cyclePct}%`}
                    ></div>
                  </div>
                </div>
              {/if}

              <div class="pt-2 border-t border-neutral-border flex flex-wrap items-center justify-between gap-3">
                {#if starshipStore.billing?.billing_paused}
                  <div class="flex items-center gap-2 text-xs text-emerald-800 font-semibold">
                    <span class="material-symbols-outlined text-[18px]" aria-hidden="true">pause_circle</span>
                    <span>
                      Pemotongan paket hosting <strong>dijeda di menit ke-{runningMins}/{cycleMins} (Rp 0/jam selama idle)</strong> dan otomatis lanjut dari menit ke-{runningMins} saat ada project READY atau database bawaan aktif. Cloud VPS &amp; Add-On ditagih independen bila aktif.
                    </span>
                  </div>
                {:else}
                  <div class="flex items-center gap-2 text-xs text-neutral-secondary">
                    <span class="material-symbols-outlined text-[18px] text-brand-red" aria-hidden="true">schedule</span>
                    <span>
                      Stopwatch menit berjalan otomatis tiap menit selama project/DB bawaan aktif ({runningMins}/{cycleMins} menit); terhenti otomatis saat saldo habis (grace period suspend 72 jam).
                    </span>
                  </div>
                {/if}
              </div>
            </div>
          {/if}

          <!-- Quota Usage -->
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
          </div>
        </div>
      {:else}
        <!-- Referensi Stack & Build -->
        <div class="space-y-6 panel-enter">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Referensi Stack &amp; Build StarShip</h1>
            <p class="text-sm text-neutral-secondary mt-1">
              Daftar framework dan konfigurasi build yang didukung secara otomatis di platform StarShip.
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

<!-- Downgrade Resource Retention Modal -->
{#if downgradeModal}
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Konfirmasi pemangkasan resource paket downgrade"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A0A12]/70 backdrop-blur-xs"
  >
    <div class="w-full max-w-2xl rounded-3xl bg-white border border-neutral-border shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
      <div class="px-6 py-4 border-b border-neutral-border flex items-start justify-between gap-4">
        <div>
          <span class="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase tracking-wider">
            Konfirmasi Downgrade ke {downgradeModal.target_plan.toUpperCase()}
          </span>
          <h2 class="text-lg font-extrabold text-neutral-dark mt-1">Pilih Website &amp; Database yang Dipertahankan</h2>
          <p class="text-xs text-neutral-secondary mt-0.5">
            Paket <strong class="uppercase">{downgradeModal.target_plan}</strong> membatasi maksimal
            <strong>{downgradeModal.max_websites} website</strong> dan <strong>{downgradeModal.max_databases} database bawaan</strong>.
            Resource yang tidak dipilih akan dihapus permanen.
          </p>
        </div>
        <button
          type="button"
          onclick={() => (downgradeModal = null)}
          class="w-8 h-8 rounded-xl border border-neutral-border hover:bg-neutral-subtle flex items-center justify-center text-neutral-secondary cursor-pointer shrink-0"
          aria-label="Tutup modal downgrade"
        >
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
        </button>
      </div>

      <div class="p-6 overflow-y-auto space-y-6">
        {#if downgradeModal.projects.length > downgradeModal.max_websites}
          <section class="space-y-2.5">
            <div class="flex items-center justify-between text-xs font-extrabold text-neutral-dark">
              <span>Website / Project Aktif</span>
              <span class="font-mono text-brand-red">
                {selectedKeepProjects.length} / {downgradeModal.max_websites} dipertahankan
              </span>
            </div>
            <div class="space-y-2">
              {#each downgradeModal.projects as prj (prj.id)}
                {@const kept = selectedKeepProjects.includes(prj.id)}
                <label class="flex items-center justify-between gap-3 p-3 rounded-2xl border cursor-pointer transition-colors {kept ? 'border-emerald-300 bg-emerald-50/50' : 'border-red-200 bg-red-50/40'}">
                  <div class="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={kept}
                      onchange={() => toggleKeepProject(prj.id)}
                      class="w-4 h-4 accent-emerald-700 cursor-pointer shrink-0"
                    />
                    <div class="min-w-0">
                      <div class="text-xs font-bold text-neutral-dark truncate">{prj.name}</div>
                      <div class="text-[11px] font-mono text-neutral-secondary truncate">{prj.framework} • {prj.repo_url}</div>
                    </div>
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 {kept ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}">
                    {kept ? 'Dipertahankan' : 'Akan Dihapus'}
                  </span>
                </label>
              {/each}
            </div>
          </section>
        {/if}

        {#if downgradeModal.databases.length > downgradeModal.max_databases}
          <section class="space-y-2.5">
            <div class="flex items-center justify-between text-xs font-extrabold text-neutral-dark">
              <span>Database Bawaan</span>
              <span class="font-mono text-brand-red">
                {selectedKeepDatabases.length} / {downgradeModal.max_databases} dipertahankan
              </span>
            </div>
            <div class="space-y-2">
              {#each downgradeModal.databases as db (db.id)}
                {@const kept = selectedKeepDatabases.includes(db.id)}
                <label class="flex items-center justify-between gap-3 p-3 rounded-2xl border cursor-pointer transition-colors {kept ? 'border-emerald-300 bg-emerald-50/50' : 'border-red-200 bg-red-50/40'}">
                  <div class="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={kept}
                      onchange={() => toggleKeepDatabase(db.id)}
                      class="w-4 h-4 accent-emerald-700 cursor-pointer shrink-0"
                    />
                    <div class="min-w-0">
                      <div class="text-xs font-bold text-neutral-dark truncate">{db.name}</div>
                      <div class="text-[11px] font-mono text-neutral-secondary truncate">{db.engine} {db.version} • {db.storage_gb} GB</div>
                    </div>
                  </div>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 {kept ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}">
                    {kept ? 'Dipertahankan' : 'Akan Dihapus'}
                  </span>
                </label>
              {/each}
            </div>
          </section>
        {/if}
      </div>

      <div class="px-6 py-4 border-t border-neutral-border bg-neutral-subtle/60 flex flex-wrap items-center justify-between gap-3">
        <p class="text-[11px] text-neutral-secondary">
          Resource yang tidak dipilih akan langsung dihapus secara permanen setelah konfirmasi.
        </p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            disabled={isSubmittingDowngrade}
            onclick={() => (downgradeModal = null)}
            class="px-4 py-2 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isSubmittingDowngrade}
            onclick={handleConfirmDowngrade}
            class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 text-white text-xs font-extrabold cursor-pointer"
          >
            {isSubmittingDowngrade ? 'Memproses Downgrade...' : `Konfirmasi Downgrade (${downgradeModal.target_plan.toUpperCase()})`}
          </button>
        </div>
      </div>
    </div>
  </div>
{/if}

<!-- Quick Search / Command Palette Modal (Ctrl+K) -->
{#if isQuickSearchOpen}
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Pencarian cepat dashboard"
    class="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-[#0A0A12]/65 backdrop-blur-xs"
  >
    <button
      type="button"
      aria-label="Tutup pencarian cepat"
      onclick={closeQuickSearch}
      class="fixed inset-0 cursor-default"
      tabindex="-1"
    ></button>
    <div class="relative z-10 w-full max-w-lg bg-white rounded-3xl border border-neutral-border shadow-2xl overflow-hidden panel-enter">
      <div class="px-4 py-3.5 border-b border-neutral-border flex items-center gap-3">
        <span class="material-symbols-outlined text-[20px] text-[#7C3AED]" aria-hidden="true">search</span>
        <input
          bind:this={quickSearchInputEl}
          bind:value={quickSearchQuery}
          type="text"
          placeholder="Cari menu, project, database, atau Cloud VPS..."
          class="flex-1 bg-transparent text-sm font-medium text-neutral-dark placeholder:text-neutral-secondary focus:outline-none"
        />
        <button
          type="button"
          onclick={closeQuickSearch}
          class="px-2 py-1 rounded-lg bg-neutral-subtle border border-neutral-border text-[11px] font-bold text-neutral-secondary hover:text-neutral-dark cursor-pointer"
        >
          ESC
        </button>
      </div>

      <div class="max-h-[55vh] overflow-y-auto p-2 space-y-1">
        {#if filteredQuickSearch.length === 0}
          <div class="py-10 text-center text-sm text-neutral-secondary">
            Tidak ada hasil untuk "<span class="font-bold text-neutral-dark">{quickSearchQuery}</span>"
          </div>
        {:else}
          {#each filteredQuickSearch as entry, idx (entry.id)}
            {@const isSelected = idx === quickSearchIndex}
            <button
              type="button"
              onclick={() => runQuickSearchEntry(entry)}
              onmouseenter={() => (quickSearchIndex = idx)}
              class="w-full px-3 py-2.5 rounded-2xl flex items-center justify-between gap-3 text-left transition-colors cursor-pointer {isSelected
                ? 'bg-[#EDE9FE] text-neutral-dark'
                : 'hover:bg-neutral-subtle text-neutral-dark'}"
            >
              <span class="flex items-center gap-3 min-w-0">
                <span
                  class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 {isSelected
                    ? 'bg-[#7C3AED] text-white'
                    : 'bg-neutral-subtle text-[#7C3AED]'}"
                >
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">{entry.icon}</span>
                </span>
                <span class="min-w-0">
                  <span class="block text-sm font-bold truncate">{entry.label}</span>
                  {#if entry.meta}
                    <span class="block text-[11.5px] text-neutral-secondary truncate">{entry.meta}</span>
                  {/if}
                </span>
              </span>
              <span class="flex items-center gap-2 shrink-0">
                <span class="text-[10px] font-bold uppercase tracking-wider text-neutral-secondary">
                  {entry.group}
                </span>
                {#if entry.badge !== undefined}
                  <span class="px-2 py-0.5 rounded-full bg-white border border-neutral-border text-[11px] font-bold text-neutral-dark tabular-nums">
                    {entry.badge}
                  </span>
                {/if}
              </span>
            </button>
          {/each}
        {/if}
      </div>

      <div class="px-4 py-2.5 bg-neutral-subtle border-t border-neutral-border flex items-center justify-between text-[11px] text-neutral-secondary">
        <span>Navigasi cepat StarShip</span>
        <span class="font-mono">↑↓ Pilih · Enter Buka · Esc Tutup</span>
      </div>
    </div>
  </div>
{/if}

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

  .dashboard-sidebar-scroll {
    scrollbar-width: none;
    -ms-overflow-style: none;
  }

  .dashboard-sidebar-scroll::-webkit-scrollbar {
    display: none;
  }

  .dashboard-nav {
    position: relative;
    padding: 1rem 0 1rem 0.75rem;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .dashboard-nav--collapsed {
    padding: 0.75rem 0;
    align-items: center;
    gap: 0.45rem;
  }

  .dashboard-nav-indicator {
    pointer-events: none;
    position: absolute;
    top: 0;
    left: 0.75rem;
    right: 0.75rem;
    z-index: 1;
    background-color: #f8fafc;
    border-radius: 9999px 0.75rem 0.75rem 9999px;
  }

  .dashboard-folder-trigger--idle {
    color: #9d96b8;
  }

  .dashboard-folder-trigger--idle:hover {
    background-color: rgba(26, 22, 43, 0.55);
    color: #ffffff;
  }

  .dashboard-folder-children::before {
    content: '';
    position: absolute;
    left: 1.375rem;
    top: 0.2rem;
    bottom: 0.35rem;
    width: 1.5px;
    border-radius: 9999px;
    background-color: #2a2442;
    pointer-events: none;
    z-index: 0;
  }

  .dashboard-nav-indicator--collapsed {
    left: calc(50% - 20px);
    right: auto;
    width: 2.5rem;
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
