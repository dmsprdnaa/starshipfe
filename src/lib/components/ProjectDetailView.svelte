<script lang="ts">
  import { onMount } from 'svelte';
  import { sspanelStore } from '../store.svelte';
  import {
    getFrameworkMeta,
    isTerminalStatus,
    slugifyName,
    type Deployment,
    type Project,
    type TerminalResult
  } from '../types';
  import EnvVarsEditor from './EnvVarsEditor.svelte';
  import StatusBadge from './StatusBadge.svelte';

  let {
    project,
    initialDeploymentId = null,
    onBack,
    onPreviewSite
  }: {
    project: Project;
    initialDeploymentId?: string | null;
    onBack: () => void;
    onPreviewSite: (project: Project, deployment?: Deployment) => void;
  } = $props();

  let activeTab = $state<'deployments' | 'domains' | 'terminal' | 'settings'>('deployments');
  let selectedDeploymentId = $state<string | null>(null);
  let showDeleteConfirm = $state(false);
  let isTriggering = $state(false);
  let isSaving = $state(false);
  let isDeleting = $state(false);

  // Domain manager state
  let newDomainInput = $state('');
  let isAddingDomain = $state(false);
  let domainError = $state('');

  // Terminal state
  let terminalCmd = $state('');
  let isRunningCmd = $state(false);
  let terminalHistory = $state<TerminalResult[]>([]);

  // Settings edit state synced from project
  let editBranch = $state('main');
  let editEnvVars = $state<Record<string, string>>({});
  let envHasError = $state(false);
  let lastSyncedKey = '';

  $effect(() => {
    const syncKey = `${project.id}:${project.updated_at}`;
    if (syncKey !== lastSyncedKey) {
      lastSyncedKey = syncKey;
      editBranch = project.branch || 'main';
      editEnvVars = { ...(project.env_vars ?? {}) };
      if (!selectedDeploymentId && initialDeploymentId) {
        selectedDeploymentId = initialDeploymentId;
      }
    }
  });

  onMount(() => {
    void Promise.allSettled([
      sspanelStore.fetchProjectDeployments(project.id),
      sspanelStore.fetchProjectDomains(project.id)
    ]);
  });

  let domains = $derived(sspanelStore.projectDomainsByProject[project.id] ?? []);
  let deployments = $derived(sspanelStore.deploymentsFor(project.id));
  let selectedDeployment = $derived<Deployment | undefined>(
    deployments.find((d) => d.id === selectedDeploymentId) ?? deployments[0]
  );
  let latestReadyUrl = $derived(
    deployments.find((d) => d.url)?.url ?? `https://${slugifyName(project.name)}.sspanel.local`
  );
  let projectMeta = $derived(getFrameworkMeta(project.framework));

  function isDataPlaneOfflineError(dep: Deployment | undefined): boolean {
    if (!dep || dep.status !== 'ERROR') return false;
    const text = `${dep.error_message ?? ''} ${dep.build_logs ?? ''}`.toLowerCase();
    return (
      text.includes('data plane') ||
      text.includes('connection refused') ||
      text.includes('connectex') ||
      text.includes('dial tcp')
    );
  }

  async function triggerRedeploy() {
    if (isTriggering) return;
    isTriggering = true;
    const res = await sspanelStore.triggerDeployment(project.id, {
      branch: project.branch || 'main'
    });
    isTriggering = false;
    if (res.deployment) {
      selectedDeploymentId = res.deployment.id;
      activeTab = 'deployments';
    }
  }

  function copyText(value: string, label: string) {
    navigator.clipboard?.writeText(value).catch(() => {});
    sspanelStore.notify(`${label} berhasil disalin.`, 'success');
  }

  function downloadLogs(dep: Deployment) {
    const content = dep.build_logs || '(Belum ada build log)';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name}-${dep.id}.log`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleAddDomain(e: SubmitEvent) {
    e.preventDefault();
    if (isAddingDomain) return;
    domainError = '';
    const clean = newDomainInput.trim();
    if (!clean || !clean.includes('.')) {
      domainError = 'Masukkan domain valid (contoh: app.tokoku.id).';
      return;
    }
    isAddingDomain = true;
    const res = await sspanelStore.addProjectDomain(project.id, clean);
    isAddingDomain = false;
    if (res.error) {
      domainError = res.error;
      return;
    }
    newDomainInput = '';
  }

  async function runTerminalCommand(cmdOverride?: string) {
    const cmd = (cmdOverride ?? terminalCmd).trim();
    if (!cmd || isRunningCmd) return;
    isRunningCmd = true;
    const res = await sspanelStore.execProjectTerminal(project.id, cmd);
    isRunningCmd = false;
    if (res.result) {
      terminalHistory = [...terminalHistory, res.result];
      if (!cmdOverride) terminalCmd = '';
    } else if (res.error) {
      terminalHistory = [
        ...terminalHistory,
        {
          command: cmd,
          output: res.error,
          exit_code: 1,
          authorized: false,
          plan: 'unauthorized'
        }
      ];
    }
  }

  async function saveSettings(e: SubmitEvent) {
    e.preventDefault();
    if (isSaving) return;
    if (envHasError) {
      sspanelStore.notify('Perbaiki key Environment Variable yang tidak valid terlebih dahulu.', 'error');
      return;
    }
    isSaving = true;
    await sspanelStore.updateProjectConfig(project.id, {
      branch: editBranch.trim() || 'main',
      env_vars: editEnvVars
    });
    isSaving = false;
  }

  async function confirmDelete() {
    if (isDeleting) return;
    isDeleting = true;
    const ok = await sspanelStore.deleteProject(project.id);
    isDeleting = false;
    showDeleteConfirm = false;
    if (ok) {
      onBack();
    }
  }

  function formatTime(iso: string): string {
    try {
      return new Date(iso).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }
</script>

<div class="space-y-6 panel-enter">
  <!-- Breadcrumb & Header -->
  <div class="bg-white rounded-3xl border border-neutral-border p-6 sm:p-7 shadow-subtle space-y-5">
    <div class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <button
          type="button"
          onclick={onBack}
          class="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-secondary hover:text-brand-red mb-2 cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
          <span>Semua Projects</span>
        </button>
        <div class="flex flex-wrap items-center gap-2.5">
          <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">{project.name}</h1>
          <span class="px-2.5 py-0.5 rounded-full bg-neutral-subtle border border-neutral-border text-xs font-bold text-neutral-dark">
            {projectMeta.label}
          </span>
          {#if project.source_type === 'upload'}
            <span class="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-mono font-bold text-amber-800">
              Upload: {project.artifact_name || 'bundle.zip'}
            </span>
          {/if}
        </div>
        <p class="mt-1 font-mono text-xs text-neutral-secondary break-all">
          {project.repo_url} • branch <strong class="text-neutral-dark">{project.branch || 'main'}</strong>
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onclick={() => sspanelStore.fetchProjectDeployments(project.id)}
          class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
          <span>Refresh Log</span>
        </button>

        <button
          type="button"
          disabled={isTriggering}
          onclick={triggerRedeploy}
          class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-60 text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">rocket_launch</span>
          <span>{isTriggering ? 'Mengirim...' : 'Redeploy'}</span>
        </button>

        <button
          type="button"
          onclick={() => (showDeleteConfirm = true)}
          aria-label={`Hapus project ${project.name}`}
          class="min-w-[40px] min-h-[38px] px-3 py-2.5 rounded-xl border border-red-200 bg-brand-red-subtle hover:bg-red-100 text-red-700 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">delete</span>
          <span class="hidden sm:inline">Hapus</span>
        </button>
      </div>
    </div>

    <!-- URL Bar -->
    <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="material-symbols-outlined text-[18px] text-emerald-600 flex-shrink-0" aria-hidden="true">public</span>
        <span class="text-xs font-bold text-neutral-secondary flex-shrink-0">Endpoint URL:</span>
        <button
          type="button"
          onclick={() => onPreviewSite(project, selectedDeployment)}
          class="font-mono text-xs sm:text-sm font-bold text-neutral-dark hover:text-brand-red underline truncate text-left cursor-pointer"
        >
          {selectedDeployment?.url || latestReadyUrl}
        </button>
      </div>
      <div class="flex items-center gap-2 flex-shrink-0">
        <button
          type="button"
          onclick={() => copyText(selectedDeployment?.url || latestReadyUrl, 'URL')}
          class="px-3 py-1.5 rounded-xl bg-white border border-neutral-border hover:bg-neutral-muted text-xs font-bold text-neutral-dark cursor-pointer"
        >
          Salin URL
        </button>
        <button
          type="button"
          onclick={() => onPreviewSite(project, selectedDeployment)}
          class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-neutral-dark hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
        >
          <span>Info Preview</span>
          <span class="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_new</span>
        </button>
      </div>
    </div>

    <!-- Sub-Navigation Tabs -->
    <div class="flex flex-wrap items-center gap-2 pt-1" role="tablist" aria-label="Menu project">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'deployments'}
        onclick={() => (activeTab = 'deployments')}
        class="px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer {activeTab === 'deployments'
          ? 'bg-neutral-dark text-white'
          : 'bg-neutral-subtle text-neutral-secondary hover:text-neutral-dark'}"
      >
        Deployments &amp; Logs ({deployments.length})
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'domains'}
        onclick={() => {
          activeTab = 'domains';
          void sspanelStore.fetchProjectDomains(project.id);
        }}
        class="px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer {activeTab === 'domains'
          ? 'bg-neutral-dark text-white'
          : 'bg-neutral-subtle text-neutral-secondary hover:text-neutral-dark'}"
      >
        Custom Domain ({domains.length})
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'terminal'}
        onclick={() => (activeTab = 'terminal')}
        class="px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer {activeTab === 'terminal'
          ? 'bg-neutral-dark text-white'
          : 'bg-neutral-subtle text-neutral-secondary hover:text-neutral-dark'}"
      >
        Terminal Web
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'settings'}
        onclick={() => (activeTab = 'settings')}
        class="px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer {activeTab === 'settings'
          ? 'bg-neutral-dark text-white'
          : 'bg-neutral-subtle text-neutral-secondary hover:text-neutral-dark'}"
      >
        Env &amp; Settings
      </button>
    </div>
  </div>

  {#if activeTab === 'deployments'}
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Deployment History List -->
      <section class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-5 shadow-subtle space-y-3">
        <div class="flex items-center justify-between px-1">
          <h2 class="text-sm font-extrabold text-neutral-dark">Riwayat Deployment</h2>
          <span class="text-[11px] font-mono text-neutral-secondary">Control Plane DB/Mem</span>
        </div>

        {#if deployments.length === 0}
          <div class="p-6 text-center space-y-3">
            <p class="text-xs text-neutral-secondary">Belum ada riwayat deployment di Control Plane.</p>
            <button
              type="button"
              onclick={triggerRedeploy}
              class="px-4 py-2 rounded-xl bg-brand-red text-white text-xs font-bold cursor-pointer"
            >
              Trigger Deploy Pertama
            </button>
          </div>
        {:else}
          <div class="space-y-2.5">
            {#each deployments as dep (dep.id)}
              <button
                type="button"
                onclick={() => (selectedDeploymentId = dep.id)}
                class="w-full text-left p-4 rounded-2xl border transition-colors cursor-pointer {selectedDeployment?.id === dep.id
                  ? 'border-brand-red bg-brand-red-subtle/35'
                  : 'border-neutral-border bg-white hover:bg-neutral-subtle'}"
              >
                <div class="flex items-center justify-between gap-2">
                  <StatusBadge status={dep.status} />
                  <span class="text-[11px] text-neutral-secondary tabular-nums">{formatTime(dep.created_at)}</span>
                </div>
                <div class="mt-2 font-mono text-xs font-bold text-neutral-dark truncate">{dep.id}</div>
                <div class="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-mono text-neutral-secondary">
                  <span>{dep.branch}</span>
                  {#if dep.commit_hash}
                    <span>• {dep.commit_hash}</span>
                  {/if}
                  {#if dep.node_id}
                    <span>• {dep.node_id}</span>
                  {/if}
                  {#if dep.build_duration_seconds}
                    <span>• {dep.build_duration_seconds}s</span>
                  {/if}
                </div>
              </button>
            {/each}
          </div>
        {/if}
      </section>

      <!-- Live Build Log Viewer -->
      <section class="lg:col-span-7 bg-white rounded-3xl border border-neutral-border shadow-subtle overflow-hidden">
        {#if selectedDeployment}
          <div class="px-6 py-4 border-b border-neutral-border flex flex-wrap items-center justify-between gap-3">
            <div>
              <div class="flex items-center gap-2.5">
                <h2 class="text-sm font-extrabold text-neutral-dark font-mono">{selectedDeployment.id}</h2>
                <StatusBadge status={selectedDeployment.status} />
              </div>
              <p class="text-xs text-neutral-secondary mt-1">
                Build <code class="font-mono">{selectedDeployment.build_id || '-'}</code> • Worker <code class="font-mono">{selectedDeployment.node_id || (selectedDeployment.status === 'QUEUED' ? 'redis:serverless:cmd (menunggu worker)' : 'fallback DATA_PLANE_URL')}</code>
              </p>
            </div>

            {#if !isTerminalStatus(selectedDeployment.status)}
              <button
                type="button"
                onclick={() => sspanelStore.cancelDeployment(selectedDeployment.id, project.id)}
                class="px-4 py-2 rounded-xl border border-red-300 bg-brand-red-subtle hover:bg-red-100 text-red-800 text-xs font-bold cursor-pointer"
              >
                Cancel Build
              </button>
            {/if}
          </div>

          {#if selectedDeployment.status === 'ERROR'}
            <div class="mx-6 mt-5 p-4 rounded-2xl bg-brand-red-subtle border border-red-200 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-red-800">Status ERROR dari Control Plane</span>
                <button
                  type="button"
                  onclick={triggerRedeploy}
                  class="px-3 py-1 rounded-lg bg-brand-red text-white text-[11px] font-bold cursor-pointer"
                >
                  Coba Trigger Ulang
                </button>
              </div>
              <p class="text-xs text-red-900 font-mono break-words">
                {selectedDeployment.error_message || 'Build mengalami kegagalan.'}
              </p>
              {#if isDataPlaneOfflineError(selectedDeployment)}
                <p class="text-[11px] text-neutral-dark bg-white/80 rounded-xl p-2.5 border border-red-200/70">
                  Koneksi Frontend → Control Plane sudah sukses (deployment tersimpan &amp; didispatch). Error ini muncul normal karena node <code class="font-mono">data-plan</code> belum dijalankan pada fase testing lokal ini.
                </p>
              {/if}
            </div>
          {/if}

          <div class="p-6">
            <div class="rounded-2xl bg-neutral-dark border border-slate-800 overflow-hidden">
              <div class="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300">
                <span>Build Output Logs (dari Control Plane)</span>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    onclick={() => copyText(selectedDeployment.build_logs || '(kosong)', 'Build Logs')}
                    class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    Salin Log
                  </button>
                  <button
                    type="button"
                    onclick={() => downloadLogs(selectedDeployment)}
                    class="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                  >
                    Unduh .log
                  </button>
                  {#if !isTerminalStatus(selectedDeployment.status)}
                    <span class="text-amber-300">Polling 2s...</span>
                  {/if}
                </div>
              </div>
              <pre class="p-4 text-xs font-mono text-slate-100 leading-relaxed overflow-x-auto max-h-[380px] overflow-y-auto terminal-scroll whitespace-pre-wrap break-words">{selectedDeployment.build_logs || '(Belum ada build log — menunggu callback/respons dari Data Plane worker)'}</pre>
            </div>
          </div>
        {:else}
          <div class="p-10 text-center text-sm text-neutral-secondary">
            Pilih deployment di sebelah kiri untuk melihat detail &amp; logs.
          </div>
        {/if}
      </section>
    </div>
  {:else if activeTab === 'domains'}
    <!-- Custom Domain Tab -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onsubmit={handleAddDomain}
        class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4"
        novalidate
      >
        <div>
          <h2 class="text-lg font-extrabold text-neutral-dark">Hubungkan Custom Domain</h2>
          <p class="text-xs text-neutral-secondary mt-1">
            Arahkan domain atau subdomain milikmu ke project ini dan verifikasi DNS untuk mengaktifkan SSL.
          </p>
        </div>

        {#if domainError}
          <div role="alert" class="p-3 rounded-xl bg-brand-red-subtle border border-red-200 text-xs font-semibold text-red-800">
            {domainError}
          </div>
        {/if}

        <div>
          <label for="new-custom-domain" class="block text-xs font-bold text-neutral-dark mb-1.5">Nama Domain</label>
          <input
            id="new-custom-domain"
            type="text"
            bind:value={newDomainInput}
            placeholder="app.tokoku.id"
            class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          />
        </div>

        <button
          type="submit"
          disabled={isAddingDomain}
          class="w-full py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 text-white text-xs font-bold cursor-pointer"
        >
          {isAddingDomain ? 'Menambahkan...' : 'Tambahkan Domain'}
        </button>
      </form>

      <section class="lg:col-span-7 bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-extrabold text-neutral-dark">Daftar Custom Domains</h2>
          <span class="text-xs font-mono text-neutral-secondary">{domains.length} domain</span>
        </div>

        {#if domains.length === 0}
          <div class="p-8 rounded-2xl border border-dashed border-neutral-border bg-neutral-subtle/60 text-center text-xs text-neutral-secondary">
            Belum ada custom domain terpasang. Subdomain bawaan <code class="font-mono text-neutral-dark">{slugifyName(project.name)}.sspanel.local</code> tetap aktif otomatis.
          </div>
        {:else}
          <div class="space-y-3">
            {#each domains as dom (dom.id)}
              <div class="p-4 rounded-2xl border border-neutral-border bg-neutral-subtle/50 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="flex items-center gap-2">
                    <span class="font-mono text-sm font-extrabold text-neutral-dark">{dom.domain}</span>
                    <span
                      class="px-2.5 py-0.5 rounded-full text-[11px] font-bold font-mono border {dom.status === 'active'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'}"
                    >
                      {dom.status === 'active' ? 'ACTIVE • SSL' : 'MENUNGGU DNS'}
                    </span>
                  </div>
                  <div class="flex items-center gap-2">
                    {#if dom.status !== 'active'}
                      <button
                        type="button"
                        onclick={() => sspanelStore.verifyProjectDomain(project.id, dom.id)}
                        class="px-3 py-1.5 rounded-xl bg-neutral-dark hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Verifikasi DNS
                      </button>
                    {/if}
                    <button
                      type="button"
                      onclick={() => sspanelStore.deleteProjectDomain(project.id, dom.id)}
                      class="px-3 py-1.5 rounded-xl border border-red-200 bg-brand-red-subtle text-red-800 text-xs font-bold cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                </div>

                <div class="p-3 rounded-xl bg-white border border-neutral-border font-mono text-[11px] text-neutral-secondary space-y-1">
                  <div>CNAME Target: <strong class="text-neutral-dark">{dom.dns_target}</strong></div>
                  <div>TXT Record (<code class="text-neutral-dark">_sspanel-verify</code>): <strong class="text-neutral-dark break-all">{dom.verification_token}</strong></div>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </section>
    </div>
  {:else if activeTab === 'terminal'}
    <!-- Authorized Web Terminal Tab -->
    <div class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-neutral-dark">Terminal Project Terotorisasi</h2>
          <p class="text-xs text-neutral-secondary mt-0.5">
            Eksekusi command diagnostik container melalui <code class="font-mono">POST /api/v1/projects/{project.id}/terminal</code> hanya oleh pemilik project yang sah.
          </p>
        </div>
        <span class="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold font-mono">
          AUTHORIZED: {sspanelStore.user?.email}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        {#each ['help', 'whoami', 'pwd', 'ls', 'env', 'df -h', 'status'] as quickCmd (quickCmd)}
          <button
            type="button"
            onclick={() => runTerminalCommand(quickCmd)}
            class="px-3 py-1.5 rounded-xl border border-neutral-border bg-neutral-subtle hover:bg-neutral-muted font-mono text-xs font-bold text-neutral-dark cursor-pointer"
          >
            $ {quickCmd}
          </button>
        {/each}
      </div>

      <div class="rounded-2xl bg-neutral-dark border border-slate-800 overflow-hidden">
        <div class="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-300">
          <span>sspanel-shell — /workspace/{project.id}</span>
          <button
            type="button"
            onclick={() => (terminalHistory = [])}
            class="text-slate-400 hover:text-white cursor-pointer"
          >
            Bersihkan
          </button>
        </div>

        <div class="p-4 space-y-3 font-mono text-xs text-slate-100 max-h-[340px] min-h-[200px] overflow-y-auto terminal-scroll">
          {#if terminalHistory.length === 0}
            <div class="text-slate-400">
              Ketik <code class="text-emerald-400">help</code> atau pilih salah satu tombol perintah cepat di atas.
            </div>
          {:else}
            {#each terminalHistory as entry, idx (idx)}
              <div class="space-y-1">
                <div class="text-emerald-400 font-bold">$ {entry.command}</div>
                <pre class="whitespace-pre-wrap break-words {entry.exit_code === 0 ? 'text-slate-200' : 'text-red-300'}">{entry.output}</pre>
              </div>
            {/each}
          {/if}
        </div>

        <form
          onsubmit={(e) => {
            e.preventDefault();
            void runTerminalCommand();
          }}
          class="p-3 bg-slate-950 border-t border-slate-800 flex gap-2"
        >
          <label for="project-terminal-input" class="sr-only">Perintah terminal</label>
          <span class="px-2 py-2 font-mono text-xs text-emerald-400 font-bold">$</span>
          <input
            id="project-terminal-input"
            type="text"
            bind:value={terminalCmd}
            placeholder="whoami, ls, env, df -h, status..."
            class="flex-1 bg-transparent font-mono text-xs text-white focus:outline-none placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={isRunningCmd}
            class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
          >
            {isRunningCmd ? '...' : 'Jalankan'}
          </button>
        </form>
      </div>
    </div>
  {:else}
    <!-- Settings & Env Vars Tab -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onsubmit={saveSettings}
        class="lg:col-span-7 bg-white rounded-3xl border border-neutral-border p-6 sm:p-7 shadow-subtle space-y-6"
      >
        <h2 class="text-lg font-extrabold text-neutral-dark">Konfigurasi Project</h2>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label for="edit-branch" class="block text-xs font-bold text-neutral-dark mb-1.5">Production Branch</label>
            <input
              id="edit-branch"
              type="text"
              bind:value={editBranch}
              class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-sm text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
            />
          </div>

          <div>
            <div class="block text-xs font-bold text-neutral-dark mb-1.5">Framework Build</div>
            <div class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-xs font-semibold text-neutral-dark">
              {projectMeta.label} <span class="text-neutral-secondary font-normal">— ditangani otomatis oleh Data Plane</span>
            </div>
          </div>
        </div>

        <div class="pt-3 border-t border-neutral-border">
          <EnvVarsEditor bind:envVars={editEnvVars} onValidationChange={(err) => (envHasError = err)} />
        </div>

        <div class="pt-3 border-t border-neutral-border flex justify-end gap-3">
          <button
            type="submit"
            disabled={isSaving}
            class="px-6 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-60 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            {isSaving ? 'Menyimpan...' : 'Simpan ke Control Plane'}
          </button>
        </div>
      </form>

      <aside class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4">
        <h2 class="text-base font-extrabold text-neutral-dark">Auto-Deploy GitHub Webhook</h2>
        <p class="text-xs text-neutral-secondary leading-relaxed">
          Endpoint webhook di Control Plane aktif Anda untuk push otomatis pada branch <code class="font-mono text-neutral-dark">{project.branch || 'main'}</code>:
        </p>
        <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-2 text-xs">
          <div>
            <span class="font-bold text-neutral-dark block">Payload URL</span>
            <code class="font-mono text-neutral-secondary break-all">{sspanelStore.apiBaseUrl}/api/v1/webhooks/github</code>
          </div>
          <div>
            <span class="font-bold text-neutral-dark block">Content type &amp; Event</span>
            <code class="font-mono text-neutral-secondary">application/json • Just the push event</code>
          </div>
        </div>
      </aside>
    </div>
  {/if}
</div>

<!-- Accessible Delete Confirmation Dialog -->
{#if showDeleteConfirm}
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="delete-project-title"
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
  >
    <button
      type="button"
      onclick={() => (showDeleteConfirm = false)}
      class="fixed inset-0 bg-neutral-dark/50 backdrop-blur-sm"
      aria-label="Tutup konfirmasi hapus"
    ></button>
    <div class="relative z-10 w-full max-w-md bg-white rounded-3xl border border-neutral-border p-6 sm:p-7 shadow-2xl space-y-4 panel-enter">
      <h3 id="delete-project-title" class="text-lg font-extrabold text-neutral-dark">
        Hapus Project "{project.name}"?
      </h3>
      <p class="text-sm text-neutral-secondary leading-relaxed">
        Menjalankan <code class="font-mono">DELETE /api/v1/projects/{project.id}</code> pada Control Plane untuk menghapus project beserta riwayat deploy-nya.
      </p>
      <div class="pt-2 flex justify-end gap-2.5">
        <button
          type="button"
          onclick={() => (showDeleteConfirm = false)}
          class="px-4 py-2.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
        >
          Batal
        </button>
        <button
          type="button"
          disabled={isDeleting}
          onclick={confirmDelete}
          class="px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
        >
          {isDeleting ? 'Menghapus...' : 'Ya, Hapus Permanen'}
        </button>
      </div>
    </div>
  </div>
{/if}
