<script lang="ts">
  import { onMount } from 'svelte';
  import { starshipStore } from '../store.svelte';
  import {
    formatArchiveSize,
    formatIDR,
    getFrameworkMeta,
    isDeploymentFailed,
    isDeploymentLiveReady,
    isTerminalStatus,
    MISSING_ARCHIVE_FILE_ERROR,
    PROJECT_ARCHIVE_ACCEPT,
    validateProjectArchiveFile,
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
    onPreviewSite,
    onGoToBilling
  }: {
    project: Project;
    initialDeploymentId?: string | null;
    onBack: () => void;
    onPreviewSite: (project: Project, deployment?: Deployment) => void;
    onGoToBilling?: () => void;
  } = $props();

  let isProjectSuspended = $derived((project.status || '').toLowerCase() === 'suspended');
  let eligibilityError = $derived(starshipStore.hostingEligibilityError);
  let canDeploy = $derived(starshipStore.canCreateHostingResource && !isProjectSuspended);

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
  let terminalStdin = $state('');
  let showStdinRow = $state(false);
  let terminalCwd = $state('');
  let terminalContainerName = $state('');
  let terminalMode = $state('');
  let isRunningCmd = $state(false);
  let terminalHistory = $state<TerminalResult[]>([]);
  let cmdHistoryCursor = $state(-1);
  let terminalViewport = $state<HTMLDivElement | null>(null);

  // Settings edit state synced from project
  let editBranch = $state('main');
  let editEnvVars = $state<Record<string, string>>({});
  let envHasError = $state(false);
  let lastSyncedKey = '';

  // Archive reupload state (for source_type === 'upload')
  let reuploadFile = $state<File | null>(null);
  let reuploadError = $state('');
  let isReuploading = $state(false);
  let isDraggingReupload = $state(false);
  let reuploadInputEl = $state<HTMLInputElement | null>(null);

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
      starshipStore.fetchProjectDeployments(project.id),
      starshipStore.fetchProjectDomains(project.id)
    ]);
  });

  let domains = $derived(starshipStore.projectDomainsByProject[project.id] ?? []);
  let deployments = $derived(starshipStore.deploymentsFor(project.id));
  let selectedDeployment = $derived<Deployment | undefined>(
    deployments.find((d) => d.id === selectedDeploymentId) ?? deployments[0]
  );
  let activeIsLive = $derived(isDeploymentLiveReady(selectedDeployment));
  let activeIsFailed = $derived(isDeploymentFailed(selectedDeployment));
  let activeIsQueued = $derived(selectedDeployment?.status?.toUpperCase() === 'QUEUED');
  let activeIsBuilding = $derived(
    selectedDeployment?.status?.toUpperCase() === 'BUILDING' ||
      selectedDeployment?.status?.toUpperCase() === 'DEPLOYING'
  );
  let activeHasUnbuiltReadyMismatch = $derived(
    Boolean(selectedDeployment && selectedDeployment.status === 'READY' && !activeIsLive)
  );
  let projectMeta = $derived(getFrameworkMeta(project.framework));
  let buildingStatusLabel = $derived(
    project.source_type === 'upload'
      ? 'Sedang ekstrak archive, build & menyiapkan container...'
      : 'Sedang clone, build & menyiapkan container Docker...'
  );

  function isDataPlaneOfflineError(dep: Deployment | undefined): boolean {
    if (!dep || !isDeploymentFailed(dep)) return false;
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
    if (!starshipStore.canCreateHostingResource) {
      starshipStore.notify(starshipStore.hostingEligibilityError, 'error');
      return;
    }
    isTriggering = true;
    const res = await starshipStore.triggerDeployment(project.id, {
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
    starshipStore.notify(`${label} berhasil disalin.`, 'success');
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
    const res = await starshipStore.addProjectDomain(project.id, clean);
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
    if (cmd.toLowerCase() === 'clear') {
      terminalHistory = [];
      if (!cmdOverride) terminalCmd = '';
      cmdHistoryCursor = -1;
      return;
    }

    isRunningCmd = true;
    const res = await starshipStore.execProjectTerminal(project.id, cmd, {
      cwd: terminalCwd || undefined,
      stdin: terminalStdin || undefined
    });
    isRunningCmd = false;
    cmdHistoryCursor = -1;

    if (res.result) {
      if (res.result.cwd) terminalCwd = res.result.cwd;
      if (res.result.container_name) terminalContainerName = res.result.container_name;
      if (res.result.mode) terminalMode = res.result.mode;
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
          plan: 'unauthorized',
          cwd: terminalCwd
        }
      ];
    }

    queueMicrotask(() => {
      if (terminalViewport) {
        terminalViewport.scrollTop = terminalViewport.scrollHeight;
      }
    });
  }

  function handleTerminalKeydown(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      terminalHistory = [];
      return;
    }
    const executedCmds = terminalHistory.map((h) => h.command).filter(Boolean);
    if (executedCmds.length === 0) return;

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      const nextIdx =
        cmdHistoryCursor === -1 ? executedCmds.length - 1 : Math.max(0, cmdHistoryCursor - 1);
      cmdHistoryCursor = nextIdx;
      terminalCmd = executedCmds[nextIdx] ?? '';
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (cmdHistoryCursor === -1) return;
      const nextIdx = cmdHistoryCursor + 1;
      if (nextIdx >= executedCmds.length) {
        cmdHistoryCursor = -1;
        terminalCmd = '';
      } else {
        cmdHistoryCursor = nextIdx;
        terminalCmd = executedCmds[nextIdx] ?? '';
      }
    }
  }

  async function saveSettings(e: SubmitEvent) {
    e.preventDefault();
    if (isSaving) return;
    if (envHasError) {
      starshipStore.notify('Perbaiki key Environment Variable yang tidak valid terlebih dahulu.', 'error');
      return;
    }
    isSaving = true;
    await starshipStore.updateProjectConfig(project.id, {
      branch: editBranch.trim() || 'main',
      env_vars: editEnvVars
    });
    isSaving = false;
  }

  function applyReuploadFile(file: File | null) {
    if (!file) return;
    const err = validateProjectArchiveFile(file);
    if (err) {
      reuploadFile = null;
      reuploadError = err;
      if (reuploadInputEl) reuploadInputEl.value = '';
      return;
    }
    reuploadError = '';
    reuploadFile = file;
  }

  function clearReuploadFile() {
    reuploadFile = null;
    reuploadError = '';
    if (reuploadInputEl) reuploadInputEl.value = '';
  }

  function handleReuploadFileChange(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    applyReuploadFile(input.files?.[0] ?? null);
  }

  function handleReuploadDragEnter(e: DragEvent) {
    e.preventDefault();
    isDraggingReupload = true;
  }

  function handleReuploadDragOver(e: DragEvent) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    isDraggingReupload = true;
  }

  function handleReuploadDragLeave(e: DragEvent) {
    const related = e.relatedTarget as Node | null;
    const container = e.currentTarget as HTMLElement | null;
    if (!related || !container?.contains(related)) {
      isDraggingReupload = false;
    }
  }

  function handleReuploadDrop(e: DragEvent) {
    e.preventDefault();
    isDraggingReupload = false;
    const file = e.dataTransfer?.files?.[0] ?? null;
    if (file) {
      applyReuploadFile(file);
    }
  }

  async function handleReuploadSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (isReuploading) return;
    reuploadError = '';

    if (!canDeploy) {
      reuploadError =
        eligibilityError || 'Project sedang di-suspend atau paket hosting belum aktif.';
      return;
    }

    const fileError = validateProjectArchiveFile(reuploadFile);
    if (fileError || !reuploadFile) {
      reuploadError = reuploadFile ? fileError! : MISSING_ARCHIVE_FILE_ERROR;
      return;
    }

    isReuploading = true;
    const res = await starshipStore.reuploadProjectAndDeploy(project.id, reuploadFile);
    isReuploading = false;

    if (res.deployment) {
      selectedDeploymentId = res.deployment.id;
      clearReuploadFile();
      activeTab = 'deployments';
      return;
    }
    if (res.error) {
      reuploadError = res.error;
    }
  }

  async function confirmDelete() {
    if (isDeleting) return;
    isDeleting = true;
    const ok = await starshipStore.deleteProject(project.id);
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
          {#if project.is_addon}
            <span class="px-2.5 py-0.5 rounded-full bg-brand-red-subtle border border-red-200 text-[11px] font-mono font-bold text-brand-red">
              ADD-ON ({formatIDR(project.hourly_rate_idr ?? 5)}/jam)
            </span>
          {/if}
          {#if isProjectSuspended}
            <StatusBadge status="suspended" />
          {/if}
        </div>
        <p class="mt-1 font-mono text-xs text-neutral-secondary break-all">
          {project.repo_url} • branch <strong class="text-neutral-dark">{project.branch || 'main'}</strong>
        </p>
        {#if project.is_addon && (project.hourly_rate_idr ?? 0) > 0}
          <p class="mt-1.5 text-[11px] font-mono text-neutral-secondary">
            PAYG Add-On: <strong class="text-neutral-dark">{formatIDR(project.hourly_rate_idr ?? 0)}/jam</strong> •
            Terpakai <strong class="text-neutral-dark">{formatIDR(project.current_spend_idr ?? 0)}</strong> / {formatIDR(project.monthly_cap_idr ?? 0)} ({project.hours_billed ?? 0} jam)
            {#if (project.cycle_interval_minutes ?? 0) > 0}
              • berjalan <strong class="text-neutral-dark">{project.running_minutes ?? 0}/{project.cycle_interval_minutes ?? 60}m</strong> (~{project.next_bill_in_minutes ?? 60}m lagi)
            {/if}
          </p>
        {/if}
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onclick={() => starshipStore.fetchProjectDeployments(project.id)}
          class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
          <span>Refresh Log</span>
        </button>

        <button
          type="button"
          disabled={isTriggering || !canDeploy}
          title={eligibilityError || undefined}
          onclick={triggerRedeploy}
          class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm cursor-pointer"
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

    {#if isProjectSuspended}
      <div role="alert" class="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-3 text-xs text-red-900">
        <div>
          <strong class="block font-extrabold">Project ini di-suspend sementara ({starshipStore.suspensionDeadline?.remainingText || 'batas waktu 72 jam'})</strong>
          <span>{project.suspend_reason || 'Saldo habis — isi saldo via WhatsApp Admin sebelum 3 hari agar tidak dihapus otomatis.'}</span>
        </div>
        {#if onGoToBilling}
          <button
            type="button"
            onclick={onGoToBilling}
            class="px-3 py-1.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-[11px] font-bold cursor-pointer shrink-0"
          >
            Top Up Sekarang →
          </button>
        {/if}
      </div>
    {:else if eligibilityError}
      <div role="status" class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
        <div class="flex items-start gap-2 min-w-0">
          <span class="material-symbols-outlined text-[18px] text-amber-700 flex-shrink-0" aria-hidden="true">lock</span>
          <span>{eligibilityError}</span>
        </div>
        {#if onGoToBilling}
          <button
            type="button"
            onclick={onGoToBilling}
            class="px-3 py-1.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-[11px] font-bold cursor-pointer shrink-0"
          >
            Cek Saldo &amp; Paket →
          </button>
        {/if}
      </div>
    {/if}

    <!-- URL & Runtime Status Bar -->
    {#if activeIsLive && selectedDeployment?.url}
      <div class="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0 flex-wrap">
          <span class="material-symbols-outlined text-[18px] text-emerald-700 flex-shrink-0" aria-hidden="true">public</span>
          <span class="text-xs font-bold text-emerald-900 flex-shrink-0">Live URL:</span>
          <a
            href={selectedDeployment.url}
            target="_blank"
            rel="noopener noreferrer"
            class="font-mono text-xs sm:text-sm font-bold text-emerald-950 hover:text-brand-red underline truncate"
          >
            {selectedDeployment.url}
          </a>
          {#if selectedDeployment.container_name}
            <span class="px-2 py-0.5 rounded-lg bg-white border border-emerald-200 font-mono text-[11px] font-semibold text-emerald-800">
              {selectedDeployment.container_name}
            </span>
          {/if}
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onclick={() => copyText(selectedDeployment?.url || '', 'URL')}
            class="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-100/60 text-xs font-bold text-neutral-dark cursor-pointer"
          >
            Salin URL
          </button>
          <button
            type="button"
            onclick={() => onPreviewSite(project, selectedDeployment)}
            class="px-3 py-1.5 rounded-xl bg-white border border-emerald-200 hover:bg-emerald-100/60 text-xs font-bold text-neutral-dark cursor-pointer"
          >
            Info Preview
          </button>
          <a
            href={selectedDeployment.url}
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
          >
            <span>Open App</span>
            <span class="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_new</span>
          </a>
        </div>
      </div>
    {:else if activeIsFailed || activeHasUnbuiltReadyMismatch}
      <div class="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0 flex-wrap">
          <span class="material-symbols-outlined text-[18px] text-red-700 flex-shrink-0" aria-hidden="true">error</span>
          <span class="text-xs font-extrabold text-red-900">Project belum ter-build ke Docker</span>
          {#if selectedDeployment?.error_code}
            <span class="px-2 py-0.5 rounded bg-white border border-red-200 font-mono text-[11px] font-bold text-red-800">
              {selectedDeployment.error_code}
            </span>
          {/if}
          <span class="px-2 py-0.5 rounded bg-white border border-red-200 font-mono text-[11px] text-red-800">
            docker: {selectedDeployment?.docker_status || 'NOT_BUILT'}
          </span>
        </div>
        <div class="flex items-center gap-2 flex-shrink-0">
          <button
            type="button"
            onclick={() => (activeTab = 'deployments')}
            class="px-3 py-1.5 rounded-xl bg-white border border-red-200 hover:bg-red-100 text-xs font-bold text-red-900 cursor-pointer"
          >
            Lihat Build Logs
          </button>
          <button
            type="button"
            disabled={isTriggering}
            onclick={triggerRedeploy}
            class="px-3 py-1.5 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
          >
            Redeploy
          </button>
        </div>
      </div>
    {:else if activeIsBuilding}
      <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="material-symbols-outlined text-[18px] text-amber-700 animate-spin flex-shrink-0" aria-hidden="true">progress_activity</span>
          <span class="text-xs font-bold text-amber-900">{buildingStatusLabel}</span>
        </div>
        <span class="px-2.5 py-1 rounded-lg bg-white border border-amber-200 font-mono text-[11px] font-bold text-amber-900 flex-shrink-0">
          docker: {selectedDeployment?.docker_status || selectedDeployment?.status || 'BUILDING'}
        </span>
      </div>
    {:else if activeIsQueued}
      <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="material-symbols-outlined text-[18px] text-slate-600 flex-shrink-0" aria-hidden="true">schedule</span>
          <span class="text-xs font-bold text-slate-800">Menunggu antrean build...</span>
        </div>
        <span class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border font-mono text-[11px] font-semibold text-slate-700 flex-shrink-0">
          docker: {selectedDeployment?.docker_status || 'QUEUED'}
        </span>
      </div>
    {:else}
      <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="material-symbols-outlined text-[18px] text-slate-500 flex-shrink-0" aria-hidden="true">dns</span>
          <span class="text-xs font-semibold text-neutral-secondary">Project belum ter-build ke container Docker.</span>
        </div>
        <button
          type="button"
          disabled={isTriggering}
          onclick={triggerRedeploy}
          class="px-3.5 py-1.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold cursor-pointer flex-shrink-0"
        >
          Trigger Deploy
        </button>
      </div>
    {/if}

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
          void starshipStore.fetchProjectDomains(project.id);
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
          <span class="text-[11px] font-mono text-neutral-secondary">Terbaru</span>
        </div>

        {#if deployments.length === 0}
          <div class="p-6 text-center space-y-3">
            <p class="text-xs text-neutral-secondary">Belum ada riwayat deployment untuk project ini.</p>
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
                Build <code class="font-mono">{selectedDeployment.build_id || '-'}</code> • Node <code class="font-mono">{selectedDeployment.node_id || (selectedDeployment.status === 'QUEUED' ? 'Menunggu antrean' : 'Server default')}</code> • Status <code class="font-mono">{selectedDeployment.docker_status || (selectedDeployment.container_deployed ? 'RUNNING' : 'NOT_BUILT')}</code>
              </p>
            </div>

            {#if !isTerminalStatus(selectedDeployment.status)}
              <button
                type="button"
                onclick={() => starshipStore.cancelDeployment(selectedDeployment.id, project.id)}
                class="px-4 py-2 rounded-xl border border-red-300 bg-red-50 hover:bg-red-100 text-red-800 text-xs font-bold cursor-pointer"
              >
                Cancel Build
              </button>
            {/if}
          </div>

          {#if isDeploymentLiveReady(selectedDeployment)}
            <div class="mx-6 mt-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
              <div class="space-y-1 min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="text-xs font-extrabold text-emerald-900">Container Docker Aktif</span>
                  <span class="px-2 py-0.5 rounded bg-white border border-emerald-200 font-mono text-[11px] font-bold text-emerald-800">
                    {selectedDeployment.docker_status || 'RUNNING'}
                  </span>
                </div>
                <p class="text-xs font-mono text-emerald-900 break-all">
                  Container: {selectedDeployment.container_name || '-'}
                  {#if selectedDeployment.image_name}
                    • Image: {selectedDeployment.image_name}
                  {/if}
                </p>
                {#if selectedDeployment.persist_paths?.length}
                  <p class="text-xs text-emerald-900 flex items-start gap-1.5 flex-wrap">
                    <span class="material-symbols-outlined text-[15px] mt-px" aria-hidden="true">save</span>
                    <span class="font-bold">Folder permanen:</span>
                    {#each selectedDeployment.persist_paths as path (path)}
                      <code class="px-1.5 py-0.5 rounded bg-white border border-emerald-200 font-mono text-[11px]">{path}/</code>
                    {/each}
                    <span class="text-emerald-800">File di folder ini tidak hilang saat redeploy. File di folder lain hilang setiap deploy ulang.</span>
                  </p>
                {/if}
              </div>
              <a
                href={selectedDeployment.url}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold whitespace-nowrap shrink-0"
              >
                <span>Open App</span>
                <span class="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_new</span>
              </a>
            </div>
          {:else if selectedDeployment.status === 'QUEUED'}
            <div class="mx-6 mt-5 p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 text-xs font-bold text-slate-800">
                <span class="material-symbols-outlined text-[18px] text-slate-600" aria-hidden="true">schedule</span>
                <span>Menunggu antrean build...</span>
              </div>
              <span class="font-mono text-[11px] text-slate-600">
                container_deployed: false • docker: {selectedDeployment.docker_status || 'QUEUED'}
              </span>
            </div>
          {:else if selectedDeployment.status === 'BUILDING' || selectedDeployment.status === 'DEPLOYING'}
            <div class="mx-6 mt-5 p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2">
              <div class="flex items-center gap-2.5 text-xs font-bold text-amber-900">
                <span class="material-symbols-outlined text-[18px] text-amber-700 animate-spin" aria-hidden="true">progress_activity</span>
                <span>{buildingStatusLabel}</span>
              </div>
              <span class="font-mono text-[11px] text-amber-800">
                container_deployed: false • docker: {selectedDeployment.docker_status || selectedDeployment.status}
              </span>
            </div>
          {:else if isDeploymentFailed(selectedDeployment) || activeHasUnbuiltReadyMismatch}
            <div class="mx-6 mt-5 p-4 rounded-2xl bg-red-50 border border-red-200 space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="text-xs font-extrabold text-red-900">Build Failed — Project belum ter-build ke Docker</span>
                  {#if selectedDeployment.error_code}
                    <span class="px-2 py-0.5 rounded bg-white border border-red-200 font-mono text-[11px] font-bold text-red-800">
                      {selectedDeployment.error_code}
                    </span>
                  {/if}
                  <span class="px-2 py-0.5 rounded bg-white border border-red-200 font-mono text-[11px] text-red-800">
                    docker: {selectedDeployment.docker_status || 'NOT_BUILT'}
                  </span>
                </div>
                <button
                  type="button"
                  onclick={triggerRedeploy}
                  class="px-3 py-1 rounded-lg bg-red-700 hover:bg-red-800 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  Coba Trigger Ulang
                </button>
              </div>
              <p class="text-xs text-red-950 font-mono break-words">
                {selectedDeployment.error_message || 'Container belum aktif atau build mengalami kegagalan.'}
              </p>
              {#if isDataPlaneOfflineError(selectedDeployment)}
                <p class="text-[11px] text-neutral-dark bg-white/90 rounded-xl p-2.5 border border-red-200">
                  Permintaan deploy sudah diterima, namun server build saat ini belum merespons atau sedang tidak tersedia.
                </p>
              {/if}
            </div>
          {/if}

          <div class="p-6">
            <div class="rounded-2xl bg-neutral-dark border border-slate-800 overflow-hidden">
              <div class="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300">
                <span>Build Output Logs</span>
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
              <pre class="p-4 text-xs font-mono text-slate-100 leading-relaxed overflow-x-auto max-h-[380px] overflow-y-auto terminal-scroll whitespace-pre-wrap break-words">{selectedDeployment.build_logs || '(Belum ada build log — menunggu proses build dimulai...)'}</pre>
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
            Belum ada custom domain terpasang. Aplikasi tetap dapat diakses langsung melalui URL bawaan StarShip setelah status build <code class="font-mono text-neutral-dark">READY</code>.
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
                        onclick={() => starshipStore.verifyProjectDomain(project.id, dom.id)}
                        class="px-3 py-1.5 rounded-xl bg-neutral-dark hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                      >
                        Verifikasi DNS
                      </button>
                    {/if}
                    <button
                      type="button"
                      onclick={() => starshipStore.deleteProjectDomain(project.id, dom.id)}
                      class="px-3 py-1.5 rounded-xl border border-red-200 bg-brand-red-subtle text-red-800 text-xs font-bold cursor-pointer"
                    >
                      Hapus
                    </button>
                  </div>
                </div>

                <div class="p-3 rounded-xl bg-white border border-neutral-border font-mono text-[11px] text-neutral-secondary space-y-1">
                  <div>CNAME Target: <strong class="text-neutral-dark">{dom.dns_target}</strong></div>
                  <div>TXT Record (<code class="text-neutral-dark">_starship-verify</code>): <strong class="text-neutral-dark break-all">{dom.verification_token}</strong></div>
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </section>
    </div>
  {:else if activeTab === 'terminal'}
    <!-- Per-Project Container Web Terminal Tab -->
    <div class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-neutral-dark">Terminal Project ({project.name})</h2>
          <p class="text-xs text-neutral-secondary mt-0.5">
            Jalankan perintah shell langsung di dalam container project Anda (misal <code class="font-mono text-neutral-dark">php artisan migrate --force</code>, <code class="font-mono text-neutral-dark">npm run</code>, <code class="font-mono text-neutral-dark">ls -la</code>, <code class="font-mono text-neutral-dark">cd</code>).
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          {#if terminalMode}
            <span class="px-3 py-1 rounded-full bg-neutral-subtle border border-neutral-border text-neutral-dark text-xs font-bold font-mono">
              {terminalMode}
            </span>
          {/if}
          <span class="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold font-mono">
            AUTHORIZED: {starshipStore.user?.email}
          </span>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          {#each ['php artisan migrate --force', 'php artisan migrate:status', 'php artisan optimize:clear', 'composer --version', 'ls -la', 'pwd', 'env', 'ps aux'] as quickCmd (quickCmd)}
            <button
              type="button"
              disabled={isRunningCmd}
              onclick={() => runTerminalCommand(quickCmd)}
              class="px-3 py-1.5 rounded-xl border border-neutral-border bg-neutral-subtle hover:bg-neutral-muted disabled:opacity-50 font-mono text-xs font-bold text-neutral-dark cursor-pointer"
            >
              $ {quickCmd}
            </button>
          {/each}
        </div>

        <button
          type="button"
          onclick={() => (showStdinRow = !showStdinRow)}
          class="px-3 py-1.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
        >
          {showStdinRow ? 'Tutup Stdin' : '+ Input Stdin'}
        </button>
      </div>

      {#if showStdinRow}
        <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-1.5">
          <label for="project-terminal-stdin" class="block text-xs font-bold text-neutral-dark">
            Stdin Opsional (dikirim saat command butuh input interaktif, contoh: <code class="font-mono">yes</code>)
          </label>
          <input
            id="project-terminal-stdin"
            type="text"
            bind:value={terminalStdin}
            placeholder="yes"
            class="w-full px-3.5 py-2 rounded-xl bg-white border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:outline-none"
          />
        </div>
      {/if}

      <div class="rounded-2xl bg-neutral-dark border border-slate-800 overflow-hidden">
        <div class="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300">
          <span class="truncate">
            {terminalContainerName || `starship_container_${project.id}`} — {terminalCwd || 'workdir default'}
          </span>
          <div class="flex items-center gap-3">
            <button
              type="button"
              onclick={() => {
                const fullLog = terminalHistory
                  .map((h) => `$ ${h.command}\n${h.output}`)
                  .join('\n\n');
                copyText(fullLog || '(kosong)', 'Output Terminal');
              }}
              class="text-slate-300 hover:text-white cursor-pointer"
            >
              Salin Output
            </button>
            <button
              type="button"
              onclick={() => (terminalHistory = [])}
              class="text-slate-300 hover:text-white cursor-pointer"
            >
              Bersihkan (Ctrl+L)
            </button>
          </div>
        </div>

        <div
          bind:this={terminalViewport}
          class="p-4 space-y-3.5 font-mono text-xs text-slate-100 max-h-[420px] min-h-[240px] overflow-y-auto terminal-scroll"
        >
          {#if terminalHistory.length === 0}
            <div class="text-slate-300 space-y-1">
              <div>Siap mengeksekusi perintah di container project <span class="text-emerald-300 font-bold">{project.name}</span>.</div>
              <div class="text-slate-400">Tips: gunakan <code class="text-emerald-300">php artisan migrate --force</code> untuk migrasi Laravel non-interaktif, dan tombol ↑ / ↓ untuk riwayat perintah.</div>
            </div>
          {:else}
            {#each terminalHistory as entry, idx (idx)}
              <div class="space-y-1">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="text-emerald-300 font-bold break-all">
                    <span class="text-slate-400 font-normal">{entry.cwd || terminalCwd || '~'}$</span> {entry.command}
                  </div>
                  <div class="flex items-center gap-2 text-[10px] tabular-nums">
                    {#if typeof entry.duration_ms === 'number' && entry.duration_ms > 0}
                      <span class="text-slate-400">{entry.duration_ms.toFixed(0)} ms</span>
                    {/if}
                    <span class="px-1.5 py-0.5 rounded {entry.exit_code === 0 ? 'bg-emerald-950 text-emerald-300 border border-emerald-800' : 'bg-red-950 text-red-200 border border-red-800'}">
                      exit {entry.exit_code}
                    </span>
                  </div>
                </div>
                {#if entry.output}
                  <pre class="whitespace-pre-wrap break-words {entry.exit_code === 0 ? 'text-slate-100' : 'text-red-200'}">{entry.output}</pre>
                {/if}
              </div>
            {/each}
          {/if}
        </div>

        <form
          onsubmit={(e) => {
            e.preventDefault();
            void runTerminalCommand();
          }}
          class="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2"
        >
          <label for="project-terminal-input" class="sr-only">Perintah terminal</label>
          <span class="px-2 py-2 font-mono text-xs text-emerald-300 font-bold truncate max-w-[180px]">
            {terminalCwd || '~'}$
          </span>
          <input
            id="project-terminal-input"
            type="text"
            bind:value={terminalCmd}
            onkeydown={handleTerminalKeydown}
            placeholder="php artisan migrate --force, npm run build, ls -la..."
            class="flex-1 bg-transparent font-mono text-xs text-white focus:outline-none placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={isRunningCmd}
            class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
          >
            {isRunningCmd ? 'Menjalankan...' : 'Jalankan'}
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
              {projectMeta.label} <span class="text-neutral-secondary font-normal">— terdeteksi otomatis saat build</span>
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
            {isSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>

      <aside class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4">
        {#if project.source_type === 'upload'}
          <div class="space-y-1">
            <h2 class="text-base font-extrabold text-neutral-dark">Unggah Ulang Archive Project</h2>
            <p class="text-xs text-neutral-secondary leading-relaxed">
              Perbarui source archive project (<code class="font-mono text-neutral-dark">{project.artifact_name || 'bundle.zip'}</code>) dengan file <code class="font-mono">.zip / .tar.gz / .html</code> baru (maks 25 MB) dan langsung jalankan deploy ulang.
            </p>
          </div>

          <form onsubmit={handleReuploadSubmit} class="space-y-4" novalidate>
            <div
              role="region"
              aria-label="Area unggah ulang archive project"
              ondragenter={handleReuploadDragEnter}
              ondragover={handleReuploadDragOver}
              ondragleave={handleReuploadDragLeave}
              ondrop={handleReuploadDrop}
              class="p-4 rounded-2xl border-2 border-dashed text-center space-y-3 transition-colors {isDraggingReupload
                ? 'border-brand-red bg-brand-red-subtle/40'
                : reuploadError
                  ? 'border-red-300 bg-brand-red-subtle/20'
                  : 'border-neutral-border bg-neutral-subtle/70'}"
            >
              <div class="w-10 h-10 rounded-2xl bg-brand-red-subtle text-brand-red mx-auto flex items-center justify-center">
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">upload_file</span>
              </div>
              <p class="text-[11px] text-neutral-secondary leading-snug">
                Tarik &amp; lepas archive baru ke sini atau pilih file (<code class="font-mono">.zip, .tar.gz, .tgz, .tar, .html</code>).
              </p>

              <div class="flex flex-wrap items-center justify-center gap-2">
                <label
                  for="reupload-project-file"
                  class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-neutral-dark hover:bg-brand-red text-white text-xs font-bold cursor-pointer transition-colors"
                >
                  <span class="material-symbols-outlined text-[16px]" aria-hidden="true">folder_open</span>
                  <span>{reuploadFile ? 'Ganti File' : 'Pilih Archive Baru'}</span>
                  <input
                    bind:this={reuploadInputEl}
                    id="reupload-project-file"
                    type="file"
                    accept={PROJECT_ARCHIVE_ACCEPT}
                    onchange={handleReuploadFileChange}
                    class="sr-only"
                  />
                </label>
                {#if reuploadFile}
                  <button
                    type="button"
                    onclick={clearReuploadFile}
                    class="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-neutral-border bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-xs font-bold text-neutral-dark cursor-pointer transition-colors"
                  >
                    <span class="material-symbols-outlined text-[15px]" aria-hidden="true">close</span>
                    <span>Hapus</span>
                  </button>
                {/if}
              </div>

              {#if reuploadFile}
                <div class="p-2.5 rounded-xl bg-white border border-emerald-200 text-xs font-mono text-neutral-dark flex items-center justify-between gap-2 text-left">
                  <span class="truncate">
                    <strong>{reuploadFile.name}</strong> ({formatArchiveSize(reuploadFile.size)})
                  </span>
                  <span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-[10px] font-bold flex-shrink-0">
                    Siap
                  </span>
                </div>
              {/if}
            </div>

            {#if reuploadError}
              <div role="alert" class="p-3 rounded-xl bg-brand-red-subtle border border-red-200 text-xs font-semibold text-red-800">
                {reuploadError}
              </div>
            {/if}

            <button
              type="submit"
              disabled={isReuploading || !canDeploy}
              title={eligibilityError || undefined}
              class="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 disabled:cursor-not-allowed text-white text-xs font-bold shadow-sm cursor-pointer transition-colors"
            >
              <span class="material-symbols-outlined text-[16px]" aria-hidden="true">rocket_launch</span>
              <span>{isReuploading ? 'Mengunggah & Deploy...' : 'Unggah & Deploy Ulang'}</span>
            </button>
          </form>
        {:else}
          <h2 class="text-base font-extrabold text-neutral-dark">Auto-Deploy GitHub Webhook</h2>
          <p class="text-xs text-neutral-secondary leading-relaxed">
            Gunakan URL webhook berikut pada pengaturan GitHub untuk deploy otomatis setiap ada push pada branch <code class="font-mono text-neutral-dark">{project.branch || 'main'}</code>:
          </p>
          <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-2 text-xs">
            <div>
              <span class="font-bold text-neutral-dark block">Payload URL</span>
              <code class="font-mono text-neutral-secondary break-all">{starshipStore.apiBaseUrl}/api/v1/webhooks/github</code>
            </div>
            <div>
              <span class="font-bold text-neutral-dark block">Content type &amp; Event</span>
              <code class="font-mono text-neutral-secondary">application/json • Just the push event</code>
            </div>
          </div>
        {/if}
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
        Tindakan ini akan menghapus project beserta seluruh riwayat deploy-nya secara permanen dari akun Anda.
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
