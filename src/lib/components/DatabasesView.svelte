<script lang="ts">
  import { onMount } from 'svelte';
  import { sspanelStore } from '../store.svelte';
  import type { DatabaseEngine } from '../types';

  let name = $state('');
  let engine = $state<DatabaseEngine>('postgres');
  let projectId = $state('');
  let storageGb = $state(1);
  let formError = $state('');
  let isCreating = $state(false);
  let revealPasswords = $state<Record<string, boolean>>({});
  let attachTargets = $state<Record<string, string>>({});

  let activePlan = $derived(
    (sspanelStore.billing?.subscription?.plan || sspanelStore.dashboardStats?.active_plan || 'pemula').toUpperCase()
  );
  let quotaPct = $derived(
    sspanelStore.databaseQuotaMax > 0
      ? Math.min(100, Math.round((sspanelStore.databaseQuotaUsed / sspanelStore.databaseQuotaMax) * 100))
      : 0
  );

  onMount(() => {
    void sspanelStore.refreshDatabases();
  });

  async function handleCreateDB(e: SubmitEvent) {
    e.preventDefault();
    if (isCreating) return;
    formError = '';

    const cleanName = name.trim();
    if (!cleanName) {
      formError = 'Nama database wajib diisi (contoh: db_toko).';
      return;
    }

    isCreating = true;
    const res = await sspanelStore.createDatabase({
      name: cleanName,
      engine,
      project_id: projectId || undefined,
      storage_gb: Number(storageGb) || 1
    });
    isCreating = false;

    if (res.error) {
      formError = res.error;
      return;
    }

    name = '';
    projectId = '';
  }

  function copyURI(uri: string, label: string) {
    navigator.clipboard?.writeText(uri).catch(() => {});
    sspanelStore.notify(`${label} berhasil disalin ke clipboard.`, 'success');
  }

  function toggleReveal(id: string) {
    revealPasswords = {
      ...revealPasswords,
      [id]: !revealPasswords[id]
    };
  }
</script>

<div class="space-y-8 panel-enter">
  <!-- Header & Quota Summary -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div>
      <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">
        Managed Databases
      </h1>
      <p class="text-sm text-neutral-secondary mt-1">
        Provision PostgreSQL 16 atau MySQL 8.0 dan hubungkan <code class="font-mono">DATABASE_URL</code> langsung ke Environment Variables project.
      </p>
    </div>

    <div class="flex items-center gap-3 bg-white border border-neutral-border rounded-2xl px-4 py-3 shadow-subtle">
      <div class="text-right">
        <div class="text-[11px] font-bold uppercase tracking-wider text-neutral-secondary">
          Kuota DB ({activePlan})
        </div>
        <div class="font-mono text-sm font-extrabold text-neutral-dark tabular-nums">
          {sspanelStore.databaseQuotaUsed} / {sspanelStore.databaseQuotaMax} DB
        </div>
      </div>
      <button
        type="button"
        onclick={() => sspanelStore.refreshDatabases()}
        disabled={sspanelStore.isLoadingDatabases}
        aria-label="Refresh daftar database"
        class="p-2 rounded-xl border border-neutral-border hover:bg-neutral-subtle text-neutral-dark cursor-pointer disabled:opacity-50"
      >
        <span class="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
      </button>
    </div>
  </div>

  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
    <!-- Left: Create Managed DB Form -->
    <form
      onsubmit={handleCreateDB}
      class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-5"
      novalidate
    >
      <div>
        <h2 class="text-lg font-extrabold text-neutral-dark">Buat Database Baru</h2>
        <p class="text-xs text-neutral-secondary mt-1">
          Paket Pemula mendapat hingga 3 DB, Menengah hingga 10 DB.
        </p>
      </div>

      <div class="space-y-2">
        <div class="flex justify-between text-[11px] font-bold text-neutral-secondary">
          <span>Pemakaian Kuota</span>
          <span class="font-mono text-neutral-dark tabular-nums">{quotaPct}%</span>
        </div>
        <div class="h-2 rounded-full bg-neutral-muted overflow-hidden">
          <div
            class="h-full rounded-full {quotaPct >= 100 ? 'bg-brand-red' : 'bg-emerald-500'}"
            style={`width: ${quotaPct}%`}
          ></div>
        </div>
      </div>

      {#if formError}
        <div role="alert" class="p-3.5 rounded-2xl bg-brand-red-subtle border border-red-200 text-xs font-semibold text-red-800 flex items-start gap-2">
          <span class="material-symbols-outlined text-[18px] flex-shrink-0" aria-hidden="true">error</span>
          <span>{formError}</span>
        </div>
      {/if}

      <div>
        <span class="block text-xs font-bold text-neutral-dark mb-2">Engine Database</span>
        <div class="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Pilih engine database">
          <button
            type="button"
            role="radio"
            aria-checked={engine === 'postgres'}
            onclick={() => (engine = 'postgres')}
            class="p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer {engine === 'postgres'
              ? 'border-brand-red bg-brand-red-subtle/25'
              : 'border-neutral-border bg-white hover:bg-neutral-subtle'}"
          >
            <div class="text-sm font-extrabold text-neutral-dark">PostgreSQL</div>
            <div class="text-[11px] font-mono text-neutral-secondary mt-0.5">v16 • Port 5432</div>
          </button>

          <button
            type="button"
            role="radio"
            aria-checked={engine === 'mysql'}
            onclick={() => (engine = 'mysql')}
            class="p-3.5 rounded-2xl border-2 text-left transition-all cursor-pointer {engine === 'mysql'
              ? 'border-brand-red bg-brand-red-subtle/25'
              : 'border-neutral-border bg-white hover:bg-neutral-subtle'}"
          >
            <div class="text-sm font-extrabold text-neutral-dark">MySQL</div>
            <div class="text-[11px] font-mono text-neutral-secondary mt-0.5">v8.0 • Port 3306</div>
          </button>
        </div>
      </div>

      <div>
        <label for="db-name-input" class="block text-xs font-bold text-neutral-dark mb-1.5">Nama Database</label>
        <input
          id="db-name-input"
          type="text"
          bind:value={name}
          placeholder="db_toko_prod"
          class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
        />
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label for="db-storage-input" class="block text-xs font-bold text-neutral-dark mb-1.5">Kapasitas (GB)</label>
          <input
            id="db-storage-input"
            type="number"
            min="1"
            max="50"
            bind:value={storageGb}
            class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          />
        </div>

        <div>
          <label for="db-attach-project" class="block text-xs font-bold text-neutral-dark mb-1.5">Hubungkan ke Project</label>
          <select
            id="db-attach-project"
            bind:value={projectId}
            class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-xs font-semibold text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          >
            <option value="">Standalone (Nanti)</option>
            {#each sspanelStore.projects as prj (prj.id)}
              <option value={prj.id}>{prj.name}</option>
            {/each}
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={isCreating || sspanelStore.databaseQuotaUsed >= sspanelStore.databaseQuotaMax}
        class="w-full py-3 rounded-2xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 text-white text-sm font-bold shadow-md shadow-brand-red/20 transition-colors cursor-pointer"
      >
        {isCreating
          ? 'Menyiapkan Database...'
          : sspanelStore.databaseQuotaUsed >= sspanelStore.databaseQuotaMax
            ? 'Kuota Database Penuh (Upgrade Paket)'
            : `Buat ${engine === 'postgres' ? 'PostgreSQL' : 'MySQL'} Database`}
      </button>
    </form>

    <!-- Right: Provisioned Databases List -->
    <section class="lg:col-span-7 space-y-4">
      {#if sspanelStore.databases.length === 0}
        <div class="bg-white rounded-3xl border border-dashed border-neutral-border p-10 text-center space-y-3">
          <div class="w-12 h-12 rounded-2xl bg-brand-red-subtle text-brand-red mx-auto flex items-center justify-center">
            <span class="material-symbols-outlined text-[24px]" aria-hidden="true">database</span>
          </div>
          <h3 class="text-base font-extrabold text-neutral-dark">Belum ada Managed Database</h3>
          <p class="text-sm text-neutral-secondary max-w-md mx-auto">
            Pilih PostgreSQL atau MySQL di sebelah kiri untuk membuat kredensial database dan menyuntikkan <code class="font-mono">DATABASE_URL</code> secara otomatis ke aplikasi.
          </p>
        </div>
      {:else}
        {#each sspanelStore.databases as db (db.id)}
          {@const linkedProject = sspanelStore.projects.find((p) => p.id === db.project_id)}
          <article class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div class="flex items-center gap-2">
                  <h3 class="text-base font-extrabold text-neutral-dark font-mono">{db.name}</h3>
                  <span
                    class="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase font-mono border {db.engine === 'postgres'
                      ? 'bg-sky-50 text-sky-800 border-sky-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'}"
                  >
                    {db.engine} {db.version}
                  </span>
                </div>
                <p class="text-xs font-mono text-neutral-secondary mt-1">
                  {db.host}:{db.port} • schema <strong class="text-neutral-dark">{db.db_name}</strong> • {db.storage_gb} GB
                </p>
              </div>
              <span class="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold uppercase font-mono">
                {db.status}
              </span>
            </div>

            <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-neutral-dark">Connection URI (<code class="font-mono">DATABASE_URL</code>)</span>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    onclick={() => toggleReveal(db.id)}
                    class="text-[11px] font-bold text-neutral-secondary hover:text-neutral-dark cursor-pointer"
                  >
                    {revealPasswords[db.id] ? 'Sembunyikan' : 'Lihat URI'}
                  </button>
                  <button
                    type="button"
                    onclick={() => copyURI(db.connection_uri, `URI ${db.name}`)}
                    class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border hover:border-brand-red text-[11px] font-bold text-neutral-dark cursor-pointer"
                  >
                    Salin URI
                  </button>
                </div>
              </div>
              <div class="font-mono text-[11px] text-neutral-dark break-all bg-white px-3 py-2 rounded-xl border border-neutral-border">
                {#if revealPasswords[db.id]}
                  {db.connection_uri}
                {:else}
                  {db.engine}://{db.db_user}:••••••••••••@{db.host}:{db.port}/{db.db_name}
                {/if}
              </div>
            </div>

            <div class="pt-3 border-t border-neutral-border flex flex-wrap items-center justify-between gap-3">
              <div class="flex flex-wrap items-center gap-2">
                {#if linkedProject}
                  <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                    <span class="material-symbols-outlined text-[15px]" aria-hidden="true">link</span>
                    <span>Terhubung ke {linkedProject.name}</span>
                  </span>
                {/if}
                {#if sspanelStore.projects.length > 0}
                  <div class="flex items-center gap-1.5">
                    <select
                      aria-label={`Pilih project untuk ${db.name}`}
                      bind:value={attachTargets[db.id]}
                      class="px-3 py-1.5 rounded-xl bg-neutral-subtle border border-neutral-border text-xs font-semibold text-neutral-dark"
                    >
                      <option value="">Attach ke project...</option>
                      {#each sspanelStore.projects as prj (prj.id)}
                        <option value={prj.id}>{prj.name}</option>
                      {/each}
                    </select>
                    <button
                      type="button"
                      disabled={!attachTargets[db.id]}
                      onclick={() => attachTargets[db.id] && sspanelStore.attachDatabase(db.id, attachTargets[db.id])}
                      class="px-3 py-1.5 rounded-xl bg-neutral-dark hover:bg-brand-red disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
                    >
                      Inject Env
                    </button>
                  </div>
                {/if}
              </div>

              <button
                type="button"
                onclick={() => sspanelStore.deleteDatabase(db.id)}
                class="px-3 py-1.5 rounded-xl border border-red-200 bg-brand-red-subtle hover:bg-red-100 text-red-800 text-xs font-bold cursor-pointer"
              >
                Hapus DB
              </button>
            </div>
          </article>
        {/each}
      {/if}
    </section>
  </div>
</div>
