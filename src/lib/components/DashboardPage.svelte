<script lang="ts">
  import { starshipStore } from '../store.svelte';
  import { FRAMEWORK_META, type Framework, type Project } from '../types';
  import LivePreviewModal from './LivePreviewModal.svelte';
  import NewProjectView from './NewProjectView.svelte';
  import ProjectDetailView from './ProjectDetailView.svelte';
  import StatusBadge from './StatusBadge.svelte';

  let { onNavigate }: { onNavigate: (page: 'landing' | 'login' | 'dashboard') => void } = $props();

  type NavTab = 'projects' | 'deployments' | 'nodes' | 'billing' | 'docs';
  let activeTab = $state<NavTab>('projects');
  let isCreatingProject = $state(false);
  let selectedProjectId = $state<string | null>(null);
  let selectedDeploymentId = $state<string | null>(null);
  let previewProject = $state<Project | null>(null);

  let sidebarCollapsed = $state(false);
  let isMobileSidebarOpen = $state(false);
  let isUserMenuOpen = $state(false);

  // Filters on Projects view
  let projectQuery = $state('');
  let frameworkFilter = $state<'all' | Framework>('all');

  let selectedProject = $derived(
    starshipStore.projects.find((p) => p.id === selectedProjectId) ?? null
  );

  let filteredProjects = $derived(
    starshipStore.projects.filter((p) => {
      const matchesQuery =
        p.name.toLowerCase().includes(projectQuery.toLowerCase()) ||
        p.repoUrl.toLowerCase().includes(projectQuery.toLowerCase());
      const matchesFramework = frameworkFilter === 'all' || p.framework === frameworkFilter;
      return matchesQuery && matchesFramework;
    })
  );

  let quotaPct = $derived(
    starshipStore.billing.buildMinutesLimit
      ? Math.min(100, Math.round((starshipStore.billing.buildMinutesUsed / starshipStore.billing.buildMinutesLimit) * 100))
      : 0
  );

  function switchTab(tab: NavTab) {
    activeTab = tab;
    isCreatingProject = false;
    selectedProjectId = null;
    selectedDeploymentId = null;
    isMobileSidebarOpen = false;
    isUserMenuOpen = false;
  }

  function openProject(projectId: string, deploymentId: string | null = null) {
    activeTab = 'projects';
    isCreatingProject = false;
    selectedProjectId = projectId;
    selectedDeploymentId = deploymentId;
    isMobileSidebarOpen = false;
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

<div class="min-h-screen bg-[#FCFCFD] text-neutral-dark flex">
  {#if isMobileSidebarOpen}
    <button
      type="button"
      onclick={() => (isMobileSidebarOpen = false)}
      class="fixed inset-0 bg-neutral-dark/40 backdrop-blur-sm z-30 lg:hidden"
      aria-label="Tutup menu sidebar"
    ></button>
  {/if}

  <!-- Sidebar (expanded by default on desktop, explicit toggle button) -->
  <aside
    class="bg-white border-r border-neutral-border flex flex-col justify-between fixed inset-y-0 left-0 z-40 transition-all duration-200 {isMobileSidebarOpen
      ? 'translate-x-0 w-64 shadow-2xl'
      : '-translate-x-full lg:translate-x-0'} {sidebarCollapsed ? 'lg:w-[76px]' : 'lg:w-64'}"
  >
    <div class="p-4 flex-1 overflow-y-auto space-y-6">
      <!-- Brand + Explicit Collapse Toggle -->
      <div class="flex items-center {sidebarCollapsed ? 'justify-center' : 'justify-between'} gap-2">
        <button
          type="button"
          onclick={() => onNavigate('landing')}
          class="flex items-center gap-2.5 cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
          title="Kembali ke Beranda STARSHIP"
          aria-label="Kembali ke Beranda STARSHIP"
        >
          <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-red to-brand-orange flex items-center justify-center shadow-sm flex-shrink-0">
            <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2.5C12 2.5 7.5 6 7.5 12C7.5 14.5 8.5 17 9.5 18.5L7 21.5H10L12 19L14 21.5H17L14.5 18.5C15.5 17 16.5 14.5 16.5 12C16.5 6 12 2.5 12 2.5ZM12 10.5C11.17 10.5 10.5 9.83 10.5 9C10.5 8.17 11.17 7.5 12 7.5C12.83 7.5 13.5 8.17 13.5 9C13.5 9.83 12.83 10.5 12 10.5Z" />
            </svg>
          </div>
          {#if !sidebarCollapsed}
            <span class="font-extrabold text-lg tracking-tight text-neutral-dark">
              STARSHIP<span class="text-brand-red">.</span>
            </span>
          {/if}
        </button>

        {#if !sidebarCollapsed}
          <button
            type="button"
            onclick={() => (sidebarCollapsed = true)}
            aria-label="Kecilkan sidebar"
            class="hidden lg:inline-flex min-w-[36px] min-h-[36px] items-center justify-center rounded-xl text-neutral-secondary hover:bg-neutral-subtle hover:text-neutral-dark cursor-pointer"
          >
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_left</span>
          </button>
        {/if}
      </div>

      {#if sidebarCollapsed}
        <div class="hidden lg:flex justify-center">
          <button
            type="button"
            onclick={() => (sidebarCollapsed = false)}
            aria-label="Lebarkan sidebar"
            class="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-xl text-neutral-secondary hover:bg-neutral-subtle hover:text-neutral-dark cursor-pointer"
          >
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chevron_right</span>
          </button>
        </div>
      {/if}

      <nav class="space-y-1.5" aria-label="Menu Dashboard">
        {#each [
          { id: 'projects', label: 'Projects', icon: 'folder_copy', badge: starshipStore.projects.length },
          { id: 'deployments', label: 'Deployments', icon: 'rocket_launch', badge: starshipStore.deployments.length },
          { id: 'nodes', label: 'Worker Nodes', icon: 'dns', badge: starshipStore.nodes.filter((n) => n.isReady).length },
          { id: 'billing', label: 'Billing & Quota', icon: 'credit_card' },
          { id: 'docs', label: 'Panduan Deploy', icon: 'menu_book' }
        ] as item (item.id)}
          <button
            type="button"
            onclick={() => switchTab(item.id as NavTab)}
            aria-current={activeTab === item.id ? 'page' : undefined}
            aria-label={item.label}
            title={sidebarCollapsed ? item.label : undefined}
            class="w-full min-h-[44px] flex items-center {sidebarCollapsed
              ? 'justify-center px-0'
              : 'justify-between px-3.5'} py-2.5 rounded-2xl text-sm font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red {activeTab === item.id
              ? 'bg-brand-red-subtle text-brand-red'
              : 'text-neutral-secondary hover:bg-neutral-subtle hover:text-neutral-dark'}"
          >
            <span class="flex items-center gap-3 min-w-0">
              <span class="material-symbols-outlined text-[20px] flex-shrink-0" aria-hidden="true">{item.icon}</span>
              {#if !sidebarCollapsed}
                <span class="truncate">{item.label}</span>
              {/if}
            </span>
            {#if !sidebarCollapsed && item.badge !== undefined}
              <span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-white border border-neutral-border text-neutral-dark tabular-nums">
                {item.badge}
              </span>
            {/if}
          </button>
        {/each}
      </nav>
    </div>

    <!-- User Account Footer (click-driven, accessible) -->
    <div class="p-3 border-t border-neutral-border relative">
      {#if isUserMenuOpen}
        <div
          role="menu"
          class="absolute bottom-full left-3 right-3 mb-2 bg-white rounded-2xl border border-neutral-border shadow-xl p-2 z-50 panel-enter"
        >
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
              starshipStore.resetDemoData();
              isUserMenuOpen = false;
            }}
            class="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-neutral-dark hover:bg-neutral-subtle cursor-pointer text-left"
          >
            <span class="material-symbols-outlined text-[17px]" aria-hidden="true">refresh</span>
            <span>Reset Data Demo</span>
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
        class="w-full min-h-[48px] p-2 rounded-2xl hover:bg-neutral-subtle flex items-center {sidebarCollapsed
          ? 'justify-center'
          : 'justify-between'} gap-2.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-full bg-neutral-dark text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
            {starshipStore.user?.avatarInitials ?? 'DP'}
          </div>
          {#if !sidebarCollapsed}
            <div class="text-left min-w-0">
              <p class="text-xs font-bold text-neutral-dark truncate">{starshipStore.user?.name}</p>
              <p class="text-[11px] text-neutral-secondary truncate">
                {starshipStore.user?.githubConnected ? `@${starshipStore.user.githubUsername}` : starshipStore.user?.email}
              </p>
            </div>
          {/if}
        </div>
        {#if !sidebarCollapsed}
          <span class="material-symbols-outlined text-[18px] text-neutral-secondary" aria-hidden="true">
            {isUserMenuOpen ? 'expand_more' : 'expand_less'}
          </span>
        {/if}
      </button>
    </div>
  </aside>

  <!-- Main Workspace -->
  <div class="flex-1 flex flex-col min-w-0 transition-[margin] duration-200 {sidebarCollapsed ? 'lg:ml-[76px]' : 'lg:ml-64'}">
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
      <span class="font-extrabold text-base text-neutral-dark">STARSHIP<span class="text-brand-red">.</span></span>
      <button
        type="button"
        onclick={() => {
          activeTab = 'projects';
          selectedProjectId = null;
          isCreatingProject = true;
        }}
        class="px-3.5 py-2 rounded-xl bg-brand-red text-white text-xs font-bold cursor-pointer"
      >
        + Deploy
      </button>
    </header>

    <main class="flex-1 p-5 sm:p-8 lg:p-10 max-w-6xl w-full mx-auto">
      {#if activeTab === 'projects'}
        {#if isCreatingProject}
          <NewProjectView
            onCancel={() => (isCreatingProject = false)}
            onDeployed={(prjId, dplId) => openProject(prjId, dplId)}
          />
        {:else if selectedProject}
          <ProjectDetailView
            project={selectedProject}
            initialDeploymentId={selectedDeploymentId}
            onBack={() => {
              selectedProjectId = null;
              selectedDeploymentId = null;
            }}
            onPreviewSite={(prj) => (previewProject = prj)}
          />
        {:else}
          <!-- Projects Overview -->
          <div class="space-y-6 panel-enter">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Projects</h1>
                <p class="text-sm text-neutral-secondary mt-1">
                  Kelola aplikasi web, pantau status deployment, dan atur environment variables.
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
                  {#each (Object.keys(FRAMEWORK_META) as Framework[]) as fw (fw)}
                    <option value={fw}>{FRAMEWORK_META[fw].label}</option>
                  {/each}
                </select>
              </div>
            </div>

            {#if filteredProjects.length === 0}
              <div class="bg-white rounded-3xl border border-dashed border-neutral-border p-10 text-center space-y-4">
                <div class="w-12 h-12 rounded-2xl bg-brand-red-subtle text-brand-red mx-auto flex items-center justify-center">
                  <span class="material-symbols-outlined text-[24px]" aria-hidden="true">rocket_launch</span>
                </div>
                <div class="max-w-md mx-auto">
                  <h2 class="text-lg font-extrabold text-neutral-dark">
                    {starshipStore.projects.length === 0 ? 'Belum ada project terpasang' : 'Tidak ada project yang cocok'}
                  </h2>
                  <p class="text-sm text-neutral-secondary mt-1">
                    {starshipStore.projects.length === 0
                      ? 'Hubungkan repository GitHub pertamamu untuk men-deploy website dalam hitungan detik.'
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
                  {#if starshipStore.projects.length === 0}
                    <button
                      type="button"
                      onclick={() => starshipStore.resetDemoData()}
                      class="px-5 py-2.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
                    >
                      Muat Data Demo
                    </button>
                  {/if}
                </div>
              </div>
            {:else}
              <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {#each filteredProjects as prj (prj.id)}
                  {@const latest = starshipStore.latestDeploymentFor(prj.id)}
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
                          <p class="text-xs font-mono text-neutral-secondary truncate mt-0.5">{prj.repoUrl.replace('https://', '')}</p>
                        </div>
                        {#if latest}
                          <StatusBadge status={latest.status} />
                        {/if}
                      </div>

                      <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-neutral-subtle border border-neutral-border">
                        <button
                          type="button"
                          onclick={() => (previewProject = prj)}
                          class="font-mono text-xs font-semibold text-neutral-dark hover:text-brand-red truncate text-left cursor-pointer"
                        >
                          {prj.liveUrl.replace('https://', '')}
                        </button>
                        <button
                          type="button"
                          onclick={() => (previewProject = prj)}
                          aria-label={`Preview situs ${prj.name}`}
                          class="text-neutral-secondary hover:text-brand-red flex-shrink-0 cursor-pointer"
                        >
                          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">open_in_new</span>
                        </button>
                      </div>

                      {#if latest}
                        <p class="text-xs text-neutral-secondary truncate">
                          <span class="font-mono text-neutral-dark">{latest.commitHash}</span> — {latest.commitMessage}
                        </p>
                      {/if}
                    </div>

                    <div class="pt-4 border-t border-neutral-border flex items-center justify-between gap-2 text-xs">
                      <span class="font-semibold text-neutral-secondary">
                        {FRAMEWORK_META[prj.framework].label} • {formatRelative(prj.updatedAt)}
                      </span>
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          onclick={() => {
                            const res = starshipStore.triggerDeployment(prj.id, { triggerSource: 'manual' });
                            if (res.error) starshipStore.notify(res.error, 'error');
                            else if (res.deployment) openProject(prj.id, res.deployment.id);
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
      {:else if activeTab === 'deployments'}
        <div class="space-y-6 panel-enter">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Semua Deployments</h1>
            <p class="text-sm text-neutral-secondary mt-1">
              Riwayat build dan status eksekusi di seluruh Data Plane worker nodes.
            </p>
          </div>

          <div class="bg-white rounded-3xl border border-neutral-border shadow-subtle overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-neutral-subtle text-xs font-bold text-neutral-secondary border-b border-neutral-border">
                    <th class="py-3.5 px-5">Project</th>
                    <th class="py-3.5 px-5">Status</th>
                    <th class="py-3.5 px-5">Commit &amp; Branch</th>
                    <th class="py-3.5 px-5">Worker Node</th>
                    <th class="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-neutral-border text-xs">
                  {#each starshipStore.deployments as dep (dep.id)}
                    {@const prj = starshipStore.projects.find((p) => p.id === dep.projectId)}
                    <tr class="hover:bg-neutral-subtle/60">
                      <td class="py-3.5 px-5">
                        <div class="font-bold text-neutral-dark">{prj?.name ?? dep.projectId}</div>
                        <div class="font-mono text-[11px] text-neutral-secondary">{dep.id}</div>
                      </td>
                      <td class="py-3.5 px-5">
                        <StatusBadge status={dep.status} />
                      </td>
                      <td class="py-3.5 px-5">
                        <div class="font-mono text-neutral-dark">{dep.commitHash} ({dep.branch})</div>
                        <div class="text-neutral-secondary truncate max-w-xs">{dep.commitMessage}</div>
                      </td>
                      <td class="py-3.5 px-5 font-mono text-neutral-secondary">{dep.nodeId}</td>
                      <td class="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onclick={() => openProject(dep.projectId, dep.id)}
                          class="px-3.5 py-1.5 rounded-xl bg-neutral-dark hover:bg-brand-red text-white font-bold cursor-pointer"
                        >
                          Lihat Log
                        </button>
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      {:else if activeTab === 'nodes'}
        <div class="space-y-6 panel-enter">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Worker Nodes (Data Plane)</h1>
            <p class="text-sm text-neutral-secondary mt-1">
              Telemetri node scheduler berdasarkan heartbeat <code class="font-mono">/api/v1/nodes/heartbeat</code> dan probe <code class="font-mono">/readyz</code>.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            {#each starshipStore.nodes as node (node.nodeId)}
              <div class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4">
                <div class="flex items-start justify-between gap-3">
                  <div>
                    <h2 class="text-base font-extrabold text-neutral-dark font-mono">{node.nodeId}</h2>
                    <p class="text-xs font-mono text-neutral-secondary mt-0.5">{node.url} • {node.role}</p>
                  </div>
                  <StatusBadge status={node.status} />
                </div>

                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                    <div class="text-neutral-secondary">CPU</div>
                    <div class="font-mono font-bold text-neutral-dark mt-0.5 tabular-nums">{node.cpuUsagePercent.toFixed(1)}%</div>
                  </div>
                  <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                    <div class="text-neutral-secondary">RAM Free</div>
                    <div class="font-mono font-bold text-neutral-dark mt-0.5 tabular-nums">{node.memoryFreeMb} MB</div>
                  </div>
                  <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                    <div class="text-neutral-secondary">Disk Free</div>
                    <div class="font-mono font-bold text-neutral-dark mt-0.5 tabular-nums">{Math.round(node.diskFreeMb / 1024)} GB</div>
                  </div>
                  <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                    <div class="text-neutral-secondary">Sites Aktif</div>
                    <div class="font-mono font-bold text-neutral-dark mt-0.5 tabular-nums">{node.activeSitesCount}</div>
                  </div>
                </div>

                <div class="pt-3 border-t border-neutral-border flex items-center justify-between gap-3">
                  <span class="text-xs text-neutral-secondary">
                    Readiness: <strong class="font-mono text-neutral-dark">{node.isReady ? '/readyz 200 READY' : '/readyz 503 NOT_READY'}</strong>
                  </span>
                  <button
                    type="button"
                    onclick={() => starshipStore.toggleNodeReady(node.nodeId)}
                    class="px-3.5 py-2 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
                  >
                    {node.isReady ? 'Simulasi Degraded' : 'Pulihkan Ready'}
                  </button>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {:else if activeTab === 'billing'}
        <div class="space-y-6 panel-enter">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Billing &amp; Kuota</h1>
            <p class="text-sm text-neutral-secondary mt-1">
              Pemakaian menit build dan bandwidth bulanan yang tercatat di Control Plane.
            </p>
          </div>

          <div class="bg-white rounded-3xl border border-neutral-border p-6 sm:p-7 shadow-subtle space-y-5">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span class="text-xs font-bold uppercase tracking-wider text-neutral-secondary">Paket Aktif</span>
                <h2 class="text-2xl font-extrabold text-neutral-dark uppercase mt-0.5">{starshipStore.billing.plan}</h2>
              </div>
              <div class="flex flex-wrap gap-2">
                {#each (['hobby', 'pro', 'team'] as const) as p (p)}
                  <button
                    type="button"
                    disabled={starshipStore.billing.plan === p}
                    onclick={() => starshipStore.upgradePlan(p)}
                    class="px-4 py-2 rounded-xl text-xs font-bold uppercase cursor-pointer disabled:opacity-50 {starshipStore.billing.plan === p
                      ? 'bg-neutral-dark text-white'
                      : 'border border-neutral-border bg-white hover:border-brand-red text-neutral-dark'}"
                  >
                    {starshipStore.billing.plan === p ? `${p} (Aktif)` : `Pilih ${p}`}
                  </button>
                {/each}
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-3 border-t border-neutral-border">
              <div class="space-y-2">
                <div class="flex justify-between text-xs font-bold">
                  <span class="text-neutral-secondary">Build Minutes Digunakan</span>
                  <span class="font-mono text-neutral-dark tabular-nums">
                    {starshipStore.billing.buildMinutesUsed}
                    {starshipStore.billing.buildMinutesLimit ? ` / ${starshipStore.billing.buildMinutesLimit} menit` : ' menit (Unlimited)'}
                  </span>
                </div>
                {#if starshipStore.billing.buildMinutesLimit}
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
                    {starshipStore.billing.bandwidthGb} / {starshipStore.billing.bandwidthLimitGb} GB
                  </span>
                </div>
                <div class="h-2.5 rounded-full bg-neutral-muted overflow-hidden">
                  <div
                    class="h-full rounded-full bg-brand-orange"
                    style={`width: ${Math.min(100, Math.round((starshipStore.billing.bandwidthGb / starshipStore.billing.bandwidthLimitGb) * 100))}%`}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      {:else}
        <!-- Docs / Quick Guide -->
        <div class="space-y-6 panel-enter">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Panduan Deploy STARSHIP</h1>
            <p class="text-sm text-neutral-secondary mt-1">
              Referensi cepat agar repository kamu langsung sukses ter-build oleh Data Plane.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            {#each (Object.keys(FRAMEWORK_META) as Framework[]) as fw (fw)}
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

<LivePreviewModal project={previewProject} onClose={() => (previewProject = null)} />
