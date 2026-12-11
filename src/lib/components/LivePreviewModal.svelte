<script lang="ts">
  import { FRAMEWORK_META, type Project } from '../types';
  import { starshipStore } from '../store.svelte';

  let { project, onClose }: { project: Project | null; onClose: () => void } = $props();

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && project) {
      onClose();
    }
  }

  function copyLiveUrl() {
    if (!project) return;
    navigator.clipboard?.writeText(project.liveUrl).catch(() => {});
    starshipStore.notify(`URL ${project.liveUrl} disalin ke clipboard!`, 'success');
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if project}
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
      <!-- Simulated Browser Top Chrome -->
      <div class="px-5 py-3.5 bg-neutral-subtle border-b border-neutral-border flex items-center justify-between gap-3">
        <div class="flex items-center gap-2" aria-hidden="true">
          <span class="w-3 h-3 rounded-full bg-red-400"></span>
          <span class="w-3 h-3 rounded-full bg-amber-400"></span>
          <span class="w-3 h-3 rounded-full bg-emerald-400"></span>
        </div>

        <div class="flex-1 max-w-md px-3.5 py-1.5 rounded-full bg-white border border-neutral-border flex items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 min-w-0">
            <span class="material-symbols-outlined text-[15px] text-emerald-600 flex-shrink-0" aria-hidden="true">lock</span>
            <span class="font-mono text-xs text-neutral-dark truncate">{project.liveUrl}</span>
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

      <!-- Simulated Hosted App Content -->
      <div class="p-8 sm:p-10 bg-white">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-neutral-border">
          <div>
            <p id="preview-modal-title" class="text-xl font-extrabold text-neutral-dark">{project.name}</p>
            <p class="text-xs text-neutral-secondary mt-0.5">
              Simulasi output statis yang disajikan oleh Data Plane (<code class="font-mono">os.OpenRoot</code> + <code class="font-mono">http.ServeContent</code>)
            </p>
          </div>
          <span class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
            HTTP 200 • {FRAMEWORK_META[project.framework].label}
          </span>
        </div>

        <div class="mt-6 rounded-2xl bg-neutral-subtle border border-neutral-border p-6 space-y-4">
          <h3 class="text-2xl font-extrabold text-neutral-dark tracking-tight">
            Selamat datang di {project.name}
          </h3>
          <p class="text-sm text-neutral-secondary leading-relaxed">
            Situs ini aktif dan dibangun dari <code class="font-mono text-neutral-dark">{project.repoUrl}</code> (branch <code class="font-mono text-neutral-dark">{project.branch}</code>).
            Seluruh file <code class="font-mono">.env*</code> telah difilter otomatis sebelum tahap staging.
          </p>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
            <div class="p-3.5 rounded-xl bg-white border border-neutral-border">
              <div class="text-neutral-secondary font-medium">Path Routing Lokal</div>
              <div class="font-mono font-semibold text-neutral-dark mt-1 truncate">/sites/{project.id}/</div>
            </div>
            <div class="p-3.5 rounded-xl bg-white border border-neutral-border">
              <div class="text-neutral-secondary font-medium">Subdomain Production</div>
              <div class="font-mono font-semibold text-neutral-dark mt-1 truncate">{project.slug}.starship.id</div>
            </div>
            <div class="p-3.5 rounded-xl bg-white border border-neutral-border">
              <div class="text-neutral-secondary font-medium">Build Env Keys</div>
              <div class="font-mono font-semibold text-neutral-dark mt-1 tabular-nums">{Object.keys(project.envVars).length} variable terpasang</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
{/if}
