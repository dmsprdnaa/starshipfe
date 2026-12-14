<script lang="ts">
  import { starshipStore } from '../store.svelte';
  import {
    getFrameworkMeta,
    isDeploymentFailed,
    isDeploymentLiveReady,
    type Deployment,
    type Project
  } from '../types';
  import StatusBadge from './StatusBadge.svelte';

  let {
    project,
    deployment = undefined,
    onClose
  }: {
    project: Project | null;
    deployment?: Deployment;
    onClose: () => void;
  } = $props();

  let isLive = $derived(isDeploymentLiveReady(deployment));
  let isFailed = $derived(isDeploymentFailed(deployment));
  let isQueued = $derived(deployment?.status?.toUpperCase() === 'QUEUED');
  let isBuilding = $derived(
    deployment?.status?.toUpperCase() === 'BUILDING' || deployment?.status?.toUpperCase() === 'DEPLOYING'
  );
  let liveUrl = $derived(isLive ? deployment?.url || '' : '');

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && project) {
      onClose();
    }
  }

  function copyLiveUrl() {
    if (!liveUrl) return;
    navigator.clipboard?.writeText(liveUrl).catch(() => {});
    starshipStore.notify(`URL ${liveUrl} disalin ke clipboard!`, 'success');
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if project}
  {@const meta = getFrameworkMeta(project.framework)}
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="preview-modal-title"
    class="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
  >
    <button
      type="button"
      onclick={onClose}
      class="fixed inset-0 bg-neutral-dark/55 backdrop-blur-sm"
      aria-label="Tutup jendela preview"
    ></button>

    <div class="relative z-10 w-full max-w-3xl bg-white rounded-3xl border border-neutral-border shadow-2xl overflow-hidden panel-enter">
      <!-- Browser Top Chrome -->
      <div class="px-5 py-3.5 bg-neutral-subtle border-b border-neutral-border flex items-center justify-between gap-3">
        <div class="flex items-center gap-2" aria-hidden="true">
          <span class="w-3 h-3 rounded-full bg-red-400"></span>
          <span class="w-3 h-3 rounded-full bg-amber-400"></span>
          <span class="w-3 h-3 rounded-full bg-emerald-400"></span>
        </div>

        <div class="flex-1 max-w-md px-3.5 py-1.5 rounded-full bg-white border border-neutral-border flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 min-w-0">
            {#if isLive}
              <span class="material-symbols-outlined text-[15px] text-emerald-600 flex-shrink-0" aria-hidden="true">lock</span>
              <span class="font-mono text-xs text-neutral-dark truncate">{liveUrl}</span>
            {:else if isFailed}
              <span class="material-symbols-outlined text-[15px] text-red-600 flex-shrink-0" aria-hidden="true">error</span>
              <span class="font-mono text-xs text-red-800 truncate">Project belum ter-build ke Docker</span>
            {:else if isBuilding}
              <span class="material-symbols-outlined text-[15px] text-amber-600 animate-spin flex-shrink-0" aria-hidden="true">progress_activity</span>
              <span class="font-mono text-xs text-amber-800 truncate">Sedang clone, build &amp; menyiapkan container Docker...</span>
            {:else if isQueued}
              <span class="material-symbols-outlined text-[15px] text-slate-600 flex-shrink-0" aria-hidden="true">schedule</span>
              <span class="font-mono text-xs text-slate-700 truncate">Menunggu worker Data Plane...</span>
            {:else}
              <span class="material-symbols-outlined text-[15px] text-slate-500 flex-shrink-0" aria-hidden="true">dns</span>
              <span class="font-mono text-xs text-neutral-secondary truncate">Container Docker belum aktif</span>
            {/if}
          </div>
          {#if isLive && liveUrl}
            <button
              type="button"
              onclick={copyLiveUrl}
              class="text-xs font-bold text-brand-red hover:underline flex-shrink-0 cursor-pointer"
            >
              Salin
            </button>
          {/if}
        </div>

        <button
          type="button"
          onclick={onClose}
          aria-label="Tutup preview"
          class="min-w-[36px] min-h-[36px] rounded-xl hover:bg-neutral-muted text-neutral-secondary hover:text-neutral-dark flex items-center justify-center cursor-pointer"
        >
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
        </button>
      </div>

      <div class="p-8 sm:p-10 bg-white">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-neutral-border">
          <div>
            <p id="preview-modal-title" class="text-xl font-extrabold text-neutral-dark">{project.name}</p>
            <p class="text-xs text-neutral-secondary mt-0.5">
              {#if isLive}
                Container Docker aktif dan siap diakses melalui endpoint live Data Plane.
              {:else if isFailed}
                Build gagal — project belum ter-build ke container Docker.
              {:else if isBuilding}
                Worker Data Plane sedang melakukan clone repository, build image, dan menyalakan container Docker.
              {:else if isQueued}
                Job build telah masuk antrean Redis dan menunggu worker Data Plane mengambilnya.
              {:else}
                Belum ada container terisolasi yang berstatus RUNNING untuk deployment ini.
              {/if}
            </p>
          </div>
          <div class="flex items-center gap-2">
            {#if deployment}
              <StatusBadge status={deployment.status} />
            {/if}
            <span class="px-3 py-1 rounded-full bg-neutral-subtle text-neutral-dark border border-neutral-border text-xs font-bold">
              {meta.label}
            </span>
          </div>
        </div>

        <div class="mt-6 rounded-2xl bg-neutral-subtle border border-neutral-border p-6 space-y-4">
          <h3 class="text-2xl font-extrabold text-neutral-dark tracking-tight">
            {project.name}
          </h3>
          <p class="text-sm text-neutral-secondary leading-relaxed">
            Repository <code class="font-mono text-neutral-dark">{project.repo_url}</code> (branch <code class="font-mono text-neutral-dark">{project.branch || 'main'}</code>).
          </p>

          {#if isLive && liveUrl}
            <div class="flex flex-wrap items-center gap-3">
              <a
                href={liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm"
              >
                <span>Open App</span>
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">open_in_new</span>
              </a>
              {#if deployment?.container_name}
                <span class="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-mono font-semibold">
                  {deployment.container_name}
                </span>
              {/if}
            </div>
          {:else if isFailed || (deployment && !deployment.container_deployed && deployment.status === 'READY')}
            <div class="p-4 rounded-2xl bg-red-50 border border-red-200 space-y-2">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-red-800">Project belum ter-build ke Docker</span>
                <div class="flex items-center gap-1.5 font-mono text-[11px]">
                  {#if deployment?.error_code}
                    <span class="px-2 py-0.5 rounded bg-white border border-red-200 text-red-800 font-bold">{deployment.error_code}</span>
                  {/if}
                  <span class="px-2 py-0.5 rounded bg-white border border-red-200 text-red-700">
                    docker: {deployment?.docker_status || 'NOT_BUILT'}
                  </span>
                </div>
              </div>
              <p class="text-xs text-red-900 font-mono break-words">
                {deployment?.error_message || 'Container belum aktif atau build gagal pada worker Data Plane.'}
              </p>
              {#if deployment?.build_logs}
                <pre class="mt-2 p-3 rounded-xl bg-neutral-dark text-slate-100 text-[11px] font-mono max-h-40 overflow-y-auto whitespace-pre-wrap break-words">{deployment.build_logs}</pre>
              {/if}
            </div>
          {:else if isBuilding}
            <div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-3 text-xs text-amber-900 font-semibold">
              <span class="material-symbols-outlined text-[18px] animate-spin text-amber-700" aria-hidden="true">progress_activity</span>
              <span>Sedang clone, build &amp; menyiapkan container Docker...</span>
            </div>
          {:else if isQueued}
            <div class="p-4 rounded-2xl bg-white border border-neutral-border flex items-center gap-3 text-xs text-slate-700 font-semibold">
              <span class="material-symbols-outlined text-[18px] text-slate-600" aria-hidden="true">schedule</span>
              <span>Menunggu worker Data Plane...</span>
            </div>
          {/if}

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div class="p-3.5 rounded-xl bg-white border border-neutral-border">
              <div class="text-neutral-secondary font-medium">Project ID</div>
              <div class="font-mono font-semibold text-neutral-dark mt-1 truncate">{project.id}</div>
            </div>
            <div class="p-3.5 rounded-xl bg-white border border-neutral-border">
              <div class="text-neutral-secondary font-medium">Container / Docker Status</div>
              <div class="font-mono font-semibold text-neutral-dark mt-1 truncate">
                {deployment?.container_name || deployment?.docker_status || 'NOT_BUILT'}
              </div>
            </div>
            <div class="p-3.5 rounded-xl bg-white border border-neutral-border">
              <div class="text-neutral-secondary font-medium">Env Variables</div>
              <div class="font-mono font-semibold text-neutral-dark mt-1 tabular-nums">
                {Object.keys(project.env_vars ?? {}).length} variable terpasang
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}
