<script lang="ts">
  import { starshipStore } from '../store.svelte';
  import {
    FRAMEWORK_META,
    isTerminalStatus,
    type Deployment,
    type Framework,
    type Project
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
    onPreviewSite: (project: Project) => void;
  } = $props();

  let activeTab = $state<'deployments' | 'settings'>('deployments');
  let selectedDeploymentId = $state<string | null>(null);
  let showDeleteConfirm = $state(false);

  // Settings edit state synced from project
  let editBranch = $state('');
  let editFramework = $state<Framework>('nextjs');
  let editEnvVars = $state<Record<string, string>>({});
  let envHasError = $state(false);
  let lastSyncedId = '';

  $effect(() => {
    if (project.id !== lastSyncedId) {
      lastSyncedId = project.id;
      editBranch = project.branch;
      editFramework = project.framework;
      editEnvVars = { ...project.envVars };
      selectedDeploymentId = initialDeploymentId;
    }
  });

  let deployments = $derived(starshipStore.deploymentsFor(project.id));
  let selectedDeployment = $derived<Deployment | undefined>(
    deployments.find((d) => d.id === selectedDeploymentId) ?? deployments[0]
  );

  function triggerRedeploy(simulateFailure = false) {
    const res = starshipStore.triggerDeployment(project.id, {
      triggerSource: 'manual',
      simulateFailure
    });
    if (res.error) {
      starshipStore.notify(res.error, 'error');
      return;
    }
    if (res.deployment) {
      selectedDeploymentId = res.deployment.id;
      activeTab = 'deployments';
    }
  }

  function simulateGitPush() {
    const res = starshipStore.triggerDeployment(project.id, {
      triggerSource: 'git_push',
      commitMessage: `feat: update ${project.name} via git push`
    });
    if (res.error) {
      starshipStore.notify(res.error, 'error');
      return;
    }
    if (res.deployment) {
      selectedDeploymentId = res.deployment.id;
      activeTab = 'deployments';
      starshipStore.notify(`Webhook push diterima untuk branch "${project.branch}"!`, 'info');
    }
  }

  function copyUrl(url: string) {
    navigator.clipboard?.writeText(url).catch(() => {});
    starshipStore.notify(`URL ${url} berhasil disalin.`, 'success');
  }

  function saveSettings(e: SubmitEvent) {
    e.preventDefault();
    if (envHasError) {
      starshipStore.notify('Perbaiki key Environment Variable yang tidak valid terlebih dahulu.', 'error');
      return;
    }
    starshipStore.updateProjectConfig(project.id, {
      branch: editBranch,
      framework: editFramework,
      envVars: editEnvVars
    });
  }

  function confirmDelete() {
    showDeleteConfirm = false;
    starshipStore.deleteProject(project.id);
    onBack();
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
            {FRAMEWORK_META[project.framework].label}
          </span>
          {#if project.isPrivateRepo}
            <span class="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-bold text-amber-800">
              Private Repo
            </span>
          {/if}
        </div>
        <p class="mt-1 font-mono text-xs text-neutral-secondary break-all">
          {project.repoUrl} • branch <strong class="text-neutral-dark">{project.branch}</strong>
        </p>
      </div>

      <div class="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onclick={simulateGitPush}
          class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">commit</span>
          <span>Simulasi git push</span>
        </button>

        <button
          type="button"
          onclick={() => triggerRedeploy(false)}
          class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold shadow-sm cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px]" aria-hidden="true">rocket_launch</span>
          <span>Redeploy</span>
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

    <!-- Live URL Bar -->
    <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="material-symbols-outlined text-[18px] text-emerald-600 flex-shrink-0" aria-hidden="true">public</span>
        <span class="text-xs font-bold text-neutral-secondary flex-shrink-0">Live URL:</span>
        <button
          type="button"
          onclick={() => onPreviewSite(project)}
          class="font-mono text-xs sm:text-sm font-bold text-neutral-dark hover:text-brand-red underline truncate text-left cursor-pointer"
        >
          {project.liveUrl}
        </button>
      </div>
      <div class="flex items-center gap-2 flex-shrink-0">
        <button
          type="button"
          onclick={() => copyUrl(project.liveUrl)}
          class="px-3 py-1.5 rounded-xl bg-white border border-neutral-border hover:bg-neutral-muted text-xs font-bold text-neutral-dark cursor-pointer"
        >
          Salin URL
        </button>
        <button
          type="button"
          onclick={() => onPreviewSite(project)}
          class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl bg-neutral-dark hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
        >
          <span>Buka Preview</span>
          <span class="material-symbols-outlined text-[15px]" aria-hidden="true">open_in_new</span>
        </button>
      </div>
    </div>

    <!-- Sub-Navigation Tabs -->
    <div class="flex items-center gap-2 pt-1" role="tablist" aria-label="Menu project">
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === 'deployments'}
        onclick={() => (activeTab = 'deployments')}
        class="px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer {activeTab === 'deployments'
          ? 'bg-neutral-dark text-white'
          : 'bg-neutral-subtle text-neutral-secondary hover:text-neutral-dark'}"
      >
        Deployments &amp; Build Logs ({deployments.length})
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
        Settings &amp; Env Vars
      </button>
    </div>
  </div>

  {#if activeTab === 'deployments'}
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <!-- Deployment History List -->
      <section class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-5 shadow-subtle space-y-3">
        <div class="flex items-center justify-between px-1">
          <h2 class="text-sm font-extrabold text-neutral-dark">Riwayat Deployment</h2>
          <button
            type="button"
            onclick={() => triggerRedeploy(true)}
            class="text-[11px] font-bold text-neutral-secondary hover:text-brand-red underline cursor-pointer"
          >
            Tes Simulasi Error
          </button>
        </div>

        {#if deployments.length === 0}
          <p class="p-6 text-center text-xs text-neutral-secondary">Belum ada deployment.</p>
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
                  <span class="text-[11px] text-neutral-secondary tabular-nums">{formatTime(dep.createdAt)}</span>
                </div>
                <p class="mt-2 text-xs font-bold text-neutral-dark truncate">{dep.commitMessage}</p>
                <div class="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-mono text-neutral-secondary">
                  <span>{dep.commitHash}</span>
                  <span>•</span>
                  <span>{dep.branch}</span>
                  <span>•</span>
                  <span>{dep.nodeId}</span>
                  {#if dep.buildDurationSeconds > 0}
                    <span>• {dep.buildDurationSeconds}s</span>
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
                Build <code class="font-mono">{selectedDeployment.buildId}</code> di worker <code class="font-mono">{selectedDeployment.nodeId}</code>
              </p>
            </div>

            {#if !isTerminalStatus(selectedDeployment.status)}
              <button
                type="button"
                onclick={() => starshipStore.cancelDeployment(selectedDeployment.id)}
                class="px-4 py-2 rounded-xl border border-red-300 bg-brand-red-subtle hover:bg-red-100 text-red-800 text-xs font-bold cursor-pointer"
              >
                Cancel Build
              </button>
            {/if}
          </div>

          {#if selectedDeployment.status === 'ERROR'}
            <div class="mx-6 mt-5 p-4 rounded-2xl bg-brand-red-subtle border border-red-200 space-y-2">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-red-800">Build Gagal</span>
                <button
                  type="button"
                  onclick={() => triggerRedeploy(false)}
                  class="px-3 py-1 rounded-lg bg-brand-red text-white text-[11px] font-bold cursor-pointer"
                >
                  Coba Build Ulang
                </button>
              </div>
              <p class="text-xs text-red-900 font-mono break-words">
                {selectedDeployment.errorMessage || 'Terjadi kesalahan saat proses build.'}
              </p>
            </div>
          {/if}

          <div class="p-6">
            <div class="rounded-2xl bg-neutral-dark border border-slate-800 overflow-hidden">
              <div class="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-300">
                <span>Build Output Logs (capped 256 KiB • secrets redacted)</span>
                {#if !isTerminalStatus(selectedDeployment.status)}
                  <span class="text-amber-300">Streaming...</span>
                {:else}
                  <span class="text-slate-400">Selesai</span>
                {/if}
              </div>
              <pre class="p-4 text-xs font-mono text-slate-100 leading-relaxed overflow-x-auto max-h-[380px] overflow-y-auto terminal-scroll whitespace-pre-wrap break-words">{selectedDeployment.buildLogs}</pre>
            </div>
          </div>
        {:else}
          <div class="p-10 text-center text-sm text-neutral-secondary">
            Pilih deployment di sebelah kiri untuk melihat log build.
          </div>
        {/if}
      </section>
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
            <label for="edit-framework" class="block text-xs font-bold text-neutral-dark mb-1.5">Framework</label>
            <select
              id="edit-framework"
              bind:value={editFramework}
              class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-sm font-semibold text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
            >
              {#each (Object.keys(FRAMEWORK_META) as Framework[]) as fw (fw)}
                <option value={fw}>{FRAMEWORK_META[fw].label}</option>
              {/each}
            </select>
          </div>
        </div>

        <div class="pt-3 border-t border-neutral-border">
          <EnvVarsEditor bind:envVars={editEnvVars} onValidationChange={(err) => (envHasError = err)} />
        </div>

        <div class="pt-3 border-t border-neutral-border flex justify-end gap-3">
          <button
            type="submit"
            class="px-6 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            Simpan Perubahan
          </button>
        </div>
      </form>

      <aside class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4">
        <h2 class="text-base font-extrabold text-neutral-dark">Auto-Deploy GitHub Webhook</h2>
        <p class="text-xs text-neutral-secondary leading-relaxed">
          Pasang webhook berikut di Settings → Webhooks repository GitHub kamu agar setiap push ke branch <code class="font-mono text-neutral-dark">{project.branch}</code> langsung men-deploy versi terbaru.
        </p>
        <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-2 text-xs">
          <div>
            <span class="font-bold text-neutral-dark block">Payload URL</span>
            <code class="font-mono text-neutral-secondary break-all">http://localhost:9090/api/v1/webhooks/github</code>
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
        Tindakan ini akan membatalkan build aktif, menghapus folder situs dari worker Data Plane (<code class="font-mono">DELETE /api/v1/projects/{project.id}</code>), dan menutup URL <code class="font-mono">{project.liveUrl}</code>.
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
          onclick={confirmDelete}
          class="px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold cursor-pointer"
        >
          Ya, Hapus Permanen
        </button>
      </div>
    </div>
  </div>
{/if}
