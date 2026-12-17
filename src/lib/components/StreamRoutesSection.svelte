<script lang="ts">
  import { starshipStore } from '../store.svelte';
  import type { StreamProduct, StreamRoute } from '../types';

  const PRODUCT_OPTIONS: Array<{ value: StreamProduct; label: string; hint: string }> = [
    { value: 'serverless', label: 'serverless', hint: 'Deploy web & container apps' },
    { value: 'vps', label: 'vps', hint: 'Proxmox / Cloud VPS jobs' },
    { value: 'dbaas', label: 'dbaas', hint: 'Managed PostgreSQL & MySQL' }
  ];

  let showForm = $state(false);
  let editingId = $state<string | null>(null);
  let product = $state<StreamProduct>('serverless');
  let nodeKey = $state('default');
  let cmdStream = $state('serverless:cmd');
  let evtStream = $state('serverless:evt');
  let dlqStream = $state('serverless:dlq');
  let workerGroup = $state('workers');
  let panelGroup = $state('panel');
  let isDefault = $state(true);
  let enabled = $state(true);
  let formError = $state('');
  let isSaving = $state(false);
  let togglingId = $state<string | null>(null);
  let confirmingDeleteId = $state<string | null>(null);
  let deletingId = $state<string | null>(null);

  function resetForm(nextProduct: StreamProduct = 'serverless') {
    editingId = null;
    product = nextProduct;
    nodeKey = '';
    cmdStream = `${nextProduct}:cmd`;
    evtStream = `${nextProduct}:evt`;
    dlqStream = `${nextProduct}:dlq`;
    workerGroup = 'workers';
    panelGroup = 'panel';
    isDefault = false;
    enabled = true;
    formError = '';
  }

  function openCreateForm() {
    if (showForm && !editingId) {
      showForm = false;
      return;
    }
    resetForm('serverless');
    showForm = true;
  }

  function openEditForm(route: StreamRoute) {
    editingId = route.id;
    product = route.product;
    nodeKey = route.node_key;
    cmdStream = route.cmd_stream;
    evtStream = route.evt_stream;
    dlqStream = route.dlq_stream;
    workerGroup = route.worker_group || 'workers';
    panelGroup = route.panel_group || 'panel';
    isDefault = route.is_default;
    enabled = route.enabled;
    formError = '';
    showForm = true;
  }

  function handleProductChange(nextProduct: StreamProduct) {
    const prevPrefix = `${product}:`;
    const nextPrefix = `${nextProduct}:`;
    product = nextProduct;

    if (cmdStream.startsWith(prevPrefix)) {
      cmdStream = nextPrefix + cmdStream.slice(prevPrefix.length);
    } else if (!cmdStream.trim()) {
      cmdStream = `${nextProduct}:cmd`;
    }

    if (evtStream.startsWith(prevPrefix)) {
      evtStream = nextPrefix + evtStream.slice(prevPrefix.length);
    } else if (!evtStream.trim()) {
      evtStream = `${nextProduct}:evt`;
    }

    if (dlqStream.startsWith(prevPrefix)) {
      dlqStream = nextPrefix + dlqStream.slice(prevPrefix.length);
    } else if (!dlqStream.trim()) {
      dlqStream = `${nextProduct}:dlq`;
    }
  }

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (isSaving) return;
    formError = '';

    const cleanNodeKey = nodeKey.trim();
    const cleanCmd = cmdStream.trim();
    const cleanEvt = evtStream.trim();
    const cleanDlq = dlqStream.trim();
    const prefix = `${product}:`;

    if (!cleanNodeKey) {
      formError = 'node_key wajib diisi.';
      return;
    }
    if (!cleanCmd.startsWith(prefix) || !cleanEvt.startsWith(prefix) || !cleanDlq.startsWith(prefix)) {
      formError = `cmd_stream, evt_stream, dan dlq_stream wajib diawali "${prefix}".`;
      return;
    }

    const payload = {
      product,
      node_key: cleanNodeKey,
      cmd_stream: cleanCmd,
      evt_stream: cleanEvt,
      dlq_stream: cleanDlq,
      worker_group: workerGroup.trim() || 'workers',
      panel_group: panelGroup.trim() || 'panel',
      is_default: isDefault,
      enabled
    };

    isSaving = true;
    const res = editingId
      ? await starshipStore.updateStreamRoute(editingId, payload)
      : await starshipStore.createStreamRoute(payload);
    isSaving = false;

    if (res.error) {
      formError = res.error;
      return;
    }

    showForm = false;
    resetForm(product);
  }

  async function toggleEnabled(route: StreamRoute) {
    if (togglingId) return;
    togglingId = route.id;
    await starshipStore.updateStreamRoute(route.id, { enabled: !route.enabled });
    togglingId = null;
  }

  async function confirmDelete(routeId: string) {
    if (deletingId) return;
    deletingId = routeId;
    await starshipStore.deleteStreamRoute(routeId);
    deletingId = null;
    confirmingDeleteId = null;
  }
</script>

<div class="space-y-4 pt-4 border-t border-neutral-border">
  <div class="flex flex-wrap items-center justify-between gap-4">
    <div>
      <h2 class="text-lg sm:text-xl font-extrabold text-neutral-dark tracking-tight">
        Routing Redis Streams
      </h2>
      <p class="text-xs sm:text-sm text-neutral-secondary mt-0.5">
        Kelola pemetaan stream worker per produk dan <code class="font-mono">node_key</code> lewat
        <code class="font-mono">/api/v1/stream-routes</code>.
      </p>
    </div>

    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onclick={() => starshipStore.refreshStreamRoutes()}
        disabled={starshipStore.isLoadingStreamRoutes}
        class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer disabled:opacity-50"
      >
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
        <span>{starshipStore.isLoadingStreamRoutes ? 'Memuat...' : 'Refresh Routes'}</span>
      </button>

      <button
        type="button"
        onclick={openCreateForm}
        class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover text-xs font-bold text-white cursor-pointer"
      >
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">
          {showForm && !editingId ? 'close' : 'add'}
        </span>
        <span>{showForm && !editingId ? 'Tutup Form' : 'Tambah Stream Route'}</span>
      </button>
    </div>
  </div>

  {#if showForm}
    <form
      onsubmit={handleSubmit}
      class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4"
    >
      <div class="flex items-center justify-between gap-3">
        <div>
          <h3 class="text-base font-extrabold text-neutral-dark">
            {editingId ? 'Edit Stream Route' : 'Tambah / Upsert Stream Route'}
          </h3>
          <p class="text-xs text-neutral-secondary mt-0.5">
            Pastikan nama stream selalu diawali <code class="font-mono">{product}:</code> sesuai validasi backend.
          </p>
        </div>
        <button
          type="button"
          onclick={() => (showForm = false)}
          class="text-xs font-bold text-neutral-secondary hover:text-neutral-dark cursor-pointer"
        >
          Batal
        </button>
      </div>

      {#if formError}
        <div class="px-4 py-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800">
          {formError}
        </div>
      {/if}

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label for="sr-product" class="block text-xs font-bold text-neutral-dark mb-1.5">Product</label>
          <select
            id="sr-product"
            value={product}
            onchange={(e) => handleProductChange((e.currentTarget as HTMLSelectElement).value as StreamProduct)}
            class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs font-semibold text-neutral-dark focus:border-brand-red focus:bg-white"
          >
            {#each PRODUCT_OPTIONS as opt (opt.value)}
              <option value={opt.value}>{opt.label} — {opt.hint}</option>
            {/each}
          </select>
        </div>

        <div>
          <label for="sr-node-key" class="block text-xs font-bold text-neutral-dark mb-1.5">Node Key</label>
          <input
            id="sr-node-key"
            type="text"
            bind:value={nodeKey}
            placeholder="default atau belajar-proxmox"
            class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white"
          />
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label for="sr-cmd" class="block text-xs font-bold text-neutral-dark mb-1.5">CMD Stream</label>
          <input
            id="sr-cmd"
            type="text"
            bind:value={cmdStream}
            placeholder="{product}:cmd"
            class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white"
          />
        </div>

        <div>
          <label for="sr-evt" class="block text-xs font-bold text-neutral-dark mb-1.5">EVT Stream</label>
          <input
            id="sr-evt"
            type="text"
            bind:value={evtStream}
            placeholder="{product}:evt"
            class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white"
          />
        </div>

        <div>
          <label for="sr-dlq" class="block text-xs font-bold text-neutral-dark mb-1.5">DLQ Stream</label>
          <input
            id="sr-dlq"
            type="text"
            bind:value={dlqStream}
            placeholder="{product}:dlq"
            class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white"
          />
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label for="sr-worker-group" class="block text-xs font-bold text-neutral-dark mb-1.5">Worker Group</label>
          <input
            id="sr-worker-group"
            type="text"
            bind:value={workerGroup}
            placeholder="workers"
            class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white"
          />
        </div>

        <div>
          <label for="sr-panel-group" class="block text-xs font-bold text-neutral-dark mb-1.5">Panel Group</label>
          <input
            id="sr-panel-group"
            type="text"
            bind:value={panelGroup}
            placeholder="panel"
            class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white"
          />
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div class="flex flex-wrap items-center gap-5">
          <label class="inline-flex items-center gap-2 text-xs font-semibold text-neutral-dark cursor-pointer">
            <input type="checkbox" bind:checked={isDefault} class="rounded border-neutral-border" />
            <span>Default route untuk produk ini</span>
          </label>
          <label class="inline-flex items-center gap-2 text-xs font-semibold text-neutral-dark cursor-pointer">
            <input type="checkbox" bind:checked={enabled} class="rounded border-neutral-border" />
            <span>Enabled</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          class="px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 text-xs font-bold text-white cursor-pointer"
        >
          {isSaving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Stream Route'}
        </button>
      </div>
    </form>
  {/if}

  {#if starshipStore.streamRoutes.length === 0}
    <div class="bg-white rounded-3xl border border-dashed border-neutral-border p-8 text-center space-y-1.5">
      <h3 class="text-sm font-extrabold text-neutral-dark">Belum ada konfigurasi stream route</h3>
      <p class="text-xs text-neutral-secondary max-w-md mx-auto">
        Tambahkan routing stream per produk (<code class="font-mono">serverless</code>, <code class="font-mono">vps</code>, <code class="font-mono">dbaas</code>) dan <code class="font-mono">node_key</code> jika diperlukan.
      </p>
    </div>
  {:else}
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {#each starshipStore.streamRoutes as route (route.id)}
        <div class="bg-white rounded-3xl border border-neutral-border p-5 shadow-subtle space-y-3.5">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold uppercase bg-neutral-subtle border border-neutral-border text-neutral-dark">
                  {route.product}
                </span>
                <span class="text-sm font-extrabold font-mono text-neutral-dark truncate">
                  {route.node_key}
                </span>
                {#if route.is_default}
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EDE9FE] text-[#5B21B6]">
                    DEFAULT
                  </span>
                {/if}
              </div>
              <div class="text-[11px] font-mono text-neutral-secondary mt-1 truncate">
                ID: {route.id}
              </div>
            </div>

            <button
              type="button"
              onclick={() => toggleEnabled(route)}
              disabled={togglingId === route.id}
              class="px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer disabled:opacity-50 {route.enabled
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-neutral-subtle text-neutral-secondary border-neutral-border'}"
            >
              {togglingId === route.id ? '...' : route.enabled ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <div class="grid grid-cols-3 gap-2 text-[11px] font-mono">
            <div class="p-2.5 rounded-2xl bg-neutral-subtle border border-neutral-border min-w-0">
              <div class="text-neutral-secondary">CMD</div>
              <div class="font-bold text-neutral-dark truncate mt-0.5" title={route.cmd_stream}>
                {route.cmd_stream}
              </div>
            </div>
            <div class="p-2.5 rounded-2xl bg-neutral-subtle border border-neutral-border min-w-0">
              <div class="text-neutral-secondary">EVT</div>
              <div class="font-bold text-neutral-dark truncate mt-0.5" title={route.evt_stream}>
                {route.evt_stream}
              </div>
            </div>
            <div class="p-2.5 rounded-2xl bg-neutral-subtle border border-neutral-border min-w-0">
              <div class="text-neutral-secondary">DLQ</div>
              <div class="font-bold text-neutral-dark truncate mt-0.5" title={route.dlq_stream}>
                {route.dlq_stream}
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
            <div class="font-mono text-[11px] text-neutral-secondary">
              worker: <span class="text-neutral-dark font-semibold">{route.worker_group}</span> • panel:
              <span class="text-neutral-dark font-semibold">{route.panel_group}</span>
            </div>

            <div class="flex items-center gap-2">
              <button
                type="button"
                onclick={() => openEditForm(route)}
                class="px-3 py-1.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
              >
                Edit
              </button>

              {#if confirmingDeleteId === route.id}
                <button
                  type="button"
                  onclick={() => confirmDelete(route.id)}
                  disabled={deletingId === route.id}
                  class="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
                >
                  {deletingId === route.id ? 'Menghapus...' : 'Konfirmasi'}
                </button>
                <button
                  type="button"
                  onclick={() => (confirmingDeleteId = null)}
                  class="px-2.5 py-1.5 rounded-xl border border-neutral-border text-xs font-semibold text-neutral-secondary hover:text-neutral-dark cursor-pointer"
                >
                  Batal
                </button>
              {:else}
                <button
                  type="button"
                  onclick={() => (confirmingDeleteId = route.id)}
                  class="px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-bold text-red-700 cursor-pointer"
                >
                  Hapus
                </button>
              {/if}
            </div>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</div>
