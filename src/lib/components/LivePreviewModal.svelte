<script lang="ts">
  import { sspanelStore } from '../store.svelte';
  import { getFrameworkMeta, slugifyName, type Deployment, type Project } from '../types';

  let {
    project,
    deployment = undefined,
    onClose
  }: {
    project: Project | null;
    deployment?: Deployment;
    onClose: () => void;
  } = $props();

  let displayUrl = $derived(
    project ? deployment?.url || `https://${slugifyName(project.name)}.sspanel.local` : ''
  );

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && project) {
      onClose();
    }
  }

  function copyLiveUrl() {
    if (!displayUrl) return;
    navigator.clipboard?.writeText(displayUrl).catch(() => {});
    sspanelStore.notify(`URL ${displayUrl} disalin ke clipboard!`, 'success');
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if project}
  {@const meta = getFrameworkMeta(project.framework)}
  {@const isRealUrl = Boolean(deployment?.url)}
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
            <span class="material-symbols-outlined text-[15px] {isRealUrl ? 'text-emerald-600' : 'text-amber-500'} flex-shrink-0" aria-hidden="true">
              {isRealUrl ? 'lock' : 'dns'}
            </span>
            <span class="font-mono text-xs text-neutral-dark truncate">{displayUrl}</span>
          </div>
          <button
            type="button"
            onclick={copyLiveUrl}
            class="text-xs font-bold text-brand-red hover:underline flex-shrink-0 cursor-pointer"
          >
            Salin
          </button>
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
              {isRealUrl
                ? 'URL live dikembalikan langsung oleh Control Plane / Data Plane worker.'
                : 'Metadata tersimpan di Control Plane (URL produksi terbit setelah integrasi Data Plane aktif).'}
            </p>
          </div>
          <span class="px-3 py-1 rounded-full {isRealUrl ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200'} border text-xs font-bold">
            {deployment?.status ?? 'SAVED'} • {meta.label}
          </span>
        </div>

        <div class="mt-6 rounded-2xl bg-neutral-subtle border border-neutral-border p-6 space-y-4">
          <h3 class="text-2xl font-extrabold text-neutral-dark tracking-tight">
            {project.name}
          </h3>
          <p class="text-sm text-neutral-secondary leading-relaxed">
            Repository <code class="font-mono text-neutral-dark">{project.repo_url}</code> (branch <code class="font-mono text-neutral-dark">{project.branch || 'main'}</code>).
          </p>

          {#if isRealUrl && deployment?.url}
            <div>
              <a
                href={deployment.url}
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold shadow-sm"
              >
                <span>Buka Situs Asli di Tab Baru</span>
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">open_in_new</span>
              </a>
            </div>
          {/if}

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div class="p-3.5 rounded-xl bg-white border border-neutral-border">
              <div class="text-neutral-secondary font-medium">Project ID</div>
              <div class="font-mono font-semibold text-neutral-dark mt-1 truncate">{project.id}</div>
            </div>
            <div class="p-3.5 rounded-xl bg-white border border-neutral-border">
              <div class="text-neutral-secondary font-medium">Target Endpoint / Path</div>
              <div class="font-mono font-semibold text-neutral-dark mt-1 truncate">/sites/{project.id}/</div>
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
