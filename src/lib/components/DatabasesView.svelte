<script lang="ts">
  import { onMount } from 'svelte';
  import { starshipStore } from '../store.svelte';
  import {
    formatIDR,
    type DatabaseEngine,
    type ManagedDatabase,
    type SQLExecutionResult,
    type SQLTableSummary,
    type UpdateDatabaseInput
  } from '../types';
  import StatusBadge from './StatusBadge.svelte';

  let {
    onGoToBilling
  }: {
    onGoToBilling?: () => void;
  } = $props();

  let name = $state('');
  let engine = $state<DatabaseEngine>('postgres');
  let projectId = $state('');
  let storageGb = $state(1);
  let selectedAddonPlanId = $state<string>('');
  let billingMode = $state<'payg' | 'monthly'>('payg');
  let formError = $state('');
  let isCreating = $state(false);
  let revealPasswords = $state<Record<string, boolean>>({});
  let attachTargets = $state<Record<string, string>>({});
  let redeployNoticeByDb = $state<Record<string, string>>({});

  // Edit Database Modal state
  let editingDb = $state<ManagedDatabase | null>(null);
  let editName = $state('');
  let editStorageGb = $state(1);
  let editProjectId = $state('');
  let editSyncPlanQuota = $state(false);
  let editAddonPlanId = $state('');
  let editError = $state('');
  let isSavingEdit = $state(false);

  // SQL Editor Workspace state
  let activeDbId = $state<string>('');
  let sqlQuery = $state<string>(
    "CREATE TABLE IF NOT EXISTS products (\n  id SERIAL PRIMARY KEY,\n  name VARCHAR(120) NOT NULL,\n  price INT NOT NULL\n);\nINSERT INTO products (name, price) VALUES ('Paket Cloud', 20000);\nSELECT * FROM products ORDER BY id DESC;"
  );
  let sqlTables = $state<SQLTableSummary[]>([]);
  let engineMode = $state<string>('managed-sandbox');
  let sqlResult = $state<SQLExecutionResult | null>(null);
  let sqlError = $state<string>('');
  let isLoadingSchema = $state(false);
  let isRunningSQL = $state(false);
  let queryHistory = $state<string[]>([]);
  let editorTextarea = $state<HTMLTextAreaElement | null>(null);

  let eligibilityError = $derived(starshipStore.hostingEligibilityError);
  let canCreateDB = $derived(starshipStore.canCreateHostingResource);

  let databasePlaceholderSlots = $derived.by(() => {
    if (!starshipStore.hasActiveHostingPlan || starshipStore.databaseQuotaMax <= 0) {
      return [];
    }
    const count = Math.max(1, Math.min(starshipStore.databaseQuotaMax, 5));
    return Array.from({ length: count }, (_, idx) => idx + 1);
  });

  let activePlan = $derived(
    starshipStore.activeHostingPlan ? starshipStore.activeHostingPlan.toUpperCase() : 'BELUM AKTIF'
  );
  let isBundledFull = $derived(
    starshipStore.databaseQuotaMax > 0 && starshipStore.databaseQuotaUsed >= starshipStore.databaseQuotaMax
  );
  let selectedAddonPlan = $derived(
    starshipStore.databaseAddonPlans.find((p) => p.id === selectedAddonPlanId) ?? null
  );
  let quotaPct = $derived(
    starshipStore.databaseQuotaMax > 0
      ? Math.min(100, Math.round((starshipStore.databaseQuotaUsed / starshipStore.databaseQuotaMax) * 100))
      : 0
  );
  let selectedDb = $derived<ManagedDatabase | undefined>(
    starshipStore.databases.find((d) => d.id === activeDbId) ?? starshipStore.databases[0]
  );

  $effect(() => {
    const firstId = starshipStore.databases[0]?.id ?? '';
    if (!activeDbId && firstId) {
      activeDbId = firstId;
      void loadSchema(firstId);
    } else if (activeDbId && !starshipStore.databases.some((d) => d.id === activeDbId)) {
      activeDbId = firstId;
      if (firstId) {
        void loadSchema(firstId);
      } else {
        sqlTables = [];
        sqlResult = null;
      }
    }
  });

  onMount(() => {
    void Promise.allSettled([starshipStore.refreshDatabases(), starshipStore.refreshDatabasePlans()]);
  });

  async function handleCreateDB(e: SubmitEvent) {
    e.preventDefault();
    if (isCreating) return;
    formError = '';

    if (!starshipStore.canCreateHostingResource) {
      formError = starshipStore.hostingEligibilityError;
      return;
    }

    const cleanName = name.trim();
    if (!cleanName) {
      formError = 'Nama database wajib diisi (contoh: db_toko).';
      return;
    }

    if (isBundledFull && !selectedAddonPlanId) {
      formError = 'Kuota DB bawaan paket sudah penuh. Pilih Paket Add-On DBaaS di bawah atau upgrade paket hosting.';
      return;
    }

    isCreating = true;
    const res = await starshipStore.createDatabase({
      name: cleanName,
      engine,
      version: engine === 'postgres' ? '17' : '8.0',
      project_id: projectId || undefined,
      storage_gb: Number(storageGb) || 1,
      ...(selectedAddonPlanId
        ? {
            addon_plan_id: selectedAddonPlanId,
            billing_mode: billingMode
          }
        : {})
    });
    isCreating = false;

    if (res.error) {
      formError = res.error;
      return;
    }

    name = '';
    projectId = '';
    selectedAddonPlanId = '';
    if (res.db) {
      await openSQLEditor(res.db);
    }
  }

  async function loadSchema(dbId: string) {
    if (!dbId) return;
    isLoadingSchema = true;
    const res = await starshipStore.getDatabaseSchema(dbId);
    isLoadingSchema = false;
    if (res.data) {
      sqlError = '';
      sqlTables = res.data.tables ?? [];
      engineMode = res.data.engine_mode || 'managed-sandbox';
    } else if (res.error) {
      sqlError = res.error;
    }
  }

  async function openSQLEditor(db: ManagedDatabase) {
    activeDbId = db.id;
    sqlError = '';
    sqlResult = null;
    applyDefaultSnippetForEngine(db.engine);
    await loadSchema(db.id);
    if (typeof document !== 'undefined') {
      document.getElementById('sql-editor-workspace')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start'
      });
    }
    editorTextarea?.focus();
  }

  function applyDefaultSnippetForEngine(eng: DatabaseEngine) {
    if (eng === 'mysql') {
      sqlQuery =
        "CREATE TABLE IF NOT EXISTS products (\n  id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,\n  name VARCHAR(120) NOT NULL,\n  price INT NOT NULL\n) ENGINE=InnoDB;\nINSERT INTO products (name, price) VALUES ('Paket Cloud', 20000);\nSELECT * FROM products ORDER BY id DESC;";
    } else {
      sqlQuery =
        "CREATE TABLE IF NOT EXISTS products (\n  id SERIAL PRIMARY KEY,\n  name VARCHAR(120) NOT NULL,\n  price INT NOT NULL\n);\nINSERT INTO products (name, price) VALUES ('Paket Cloud', 20000);\nSELECT * FROM products ORDER BY id DESC;";
    }
  }

  async function runSQL(queryOverride?: string) {
    if (!selectedDb || isRunningSQL) return;
    const q = (queryOverride ?? sqlQuery).trim();
    if (!q) {
      sqlError = 'Masukkan perintah SQL terlebih dahulu.';
      return;
    }
    if (queryOverride) {
      sqlQuery = queryOverride;
    }

    sqlError = '';
    isRunningSQL = true;
    const res = await starshipStore.executeDatabaseSQL(selectedDb.id, q);
    isRunningSQL = false;

    if (res.error) {
      sqlError = res.error;
      starshipStore.notify(res.error, 'error');
      return;
    }
    if (res.result) {
      sqlResult = res.result;
      if (Array.isArray(res.result.tables)) {
        sqlTables = res.result.tables;
      } else {
        await loadSchema(selectedDb.id);
      }
      engineMode = res.result.engine_mode || engineMode;
      queryHistory = [q, ...queryHistory.filter((item) => item !== q)].slice(0, 6);
      const summary = res.result.message || `Query ${res.result.command || 'SQL'} selesai`;
      starshipStore.notify(
        `SQL berhasil dijalankan: ${summary} (${res.result.duration_ms.toFixed(1)} ms)`,
        'success'
      );
    }
  }

  function runInspectTableColumns(tableName: string) {
    if (!selectedDb) return;
    if (selectedDb.engine === 'postgres') {
      const safeName = tableName.replace(/'/g, "''");
      void runSQL(
        `SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'public' AND table_name = '${safeName}' ORDER BY ordinal_position;`
      );
      return;
    }
    void runSQL(`DESCRIBE \`${tableName.replace(/`/g, '``')}\`;`);
  }

  function runShowTables() {
    if (!selectedDb) return;
    if (selectedDb.engine === 'postgres') {
      void runSQL(
        `SELECT tablename AS table_name FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename;`
      );
      return;
    }
    void runSQL('SHOW TABLES;');
  }

  function handleEditorKeydown(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      void runSQL();
    }
  }

  function selectTablePreview(tableName: string) {
    void runSQL(`SELECT * FROM ${tableName} ORDER BY 1 DESC LIMIT 50;`);
  }

  function formatCellValue(val: unknown): string {
    if (val === null || val === undefined) return 'NULL';
    if (typeof val === 'object') return JSON.stringify(val);
    return String(val);
  }

  function copyResultJSON() {
    if (!sqlResult) return;
    const objs = (sqlResult.rows ?? []).map((r) => {
      const entry: Record<string, unknown> = {};
      (sqlResult?.columns ?? []).forEach((col, i) => {
        entry[col] = r[i];
      });
      return entry;
    });
    navigator.clipboard?.writeText(JSON.stringify(objs, null, 2)).catch(() => {});
    starshipStore.notify('Hasil query (JSON) disalin ke clipboard.', 'success');
  }

  function downloadResultCSV() {
    if (!sqlResult || !sqlResult.columns.length) return;
    const esc = (v: unknown) => {
      const s = v === null || v === undefined ? '' : String(v);
      return `"${s.replaceAll('"', '""')}"`;
    };
    const header = sqlResult.columns.map(esc).join(',');
    const body = (sqlResult.rows ?? []).map((row) => row.map(esc).join(',')).join('\n');
    const blob = new Blob([`${header}\n${body}`], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${selectedDb?.db_name || 'query'}-result.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function copyURI(uri: string, label: string) {
    navigator.clipboard?.writeText(uri).catch(() => {});
    starshipStore.notify(`${label} berhasil disalin ke clipboard.`, 'success');
  }

  function formatAppEnvBlock(db: ManagedDatabase, maskSecret = false): string {
    const driver = db.engine === 'mysql' ? 'mysql' : 'pgsql';
    const pwd = maskSecret ? '••••••••••••' : db.db_password || '';
    return [
      `DB_CONNECTION=${driver}`,
      `DB_HOST=${db.host}`,
      `DB_PORT=${db.port}`,
      `DB_DATABASE=${db.db_name}`,
      `DB_USERNAME=${db.db_user}`,
      `DB_PASSWORD=${pwd}`
    ].join('\n');
  }

  function toggleReveal(id: string) {
    revealPasswords = {
      ...revealPasswords,
      [id]: !revealPasswords[id]
    };
  }

  function openEditModal(db: ManagedDatabase) {
    editingDb = db;
    editName = db.name;
    editStorageGb = db.storage_gb || 1;
    editProjectId = db.project_id ?? '';
    editSyncPlanQuota = false;
    editAddonPlanId = db.addon_plan_id ?? '';
    editError = '';
  }

  function closeEditModal() {
    if (isSavingEdit) return;
    editingDb = null;
    editError = '';
  }

  async function handleSaveEdit(e: SubmitEvent) {
    e.preventDefault();
    if (!editingDb || isSavingEdit) return;
    editError = '';

    const cleanName = editName.trim();
    if (!cleanName) {
      editError = 'Nama database tidak boleh kosong.';
      return;
    }

    const nextStorage = Math.round(Number(editStorageGb));
    if (!Number.isFinite(nextStorage) || nextStorage < 1 || nextStorage > 50) {
      editError = 'Kapasitas storage harus antara 1 sampai 50 GB.';
      return;
    }

    const payload: UpdateDatabaseInput = {};
    if (cleanName !== editingDb.name) {
      payload.name = cleanName;
    }
    if (nextStorage !== editingDb.storage_gb) {
      payload.storage_gb = nextStorage;
    }

    const prevProjectId = editingDb.project_id ?? '';
    if (editProjectId !== prevProjectId) {
      payload.project_id = editProjectId;
    }

    if (editSyncPlanQuota) {
      payload.sync_plan_quota = true;
    }
    if (editAddonPlanId && editAddonPlanId !== (editingDb.addon_plan_id ?? '')) {
      payload.addon_plan_id = editAddonPlanId;
    }

    if (Object.keys(payload).length === 0) {
      editError = 'Belum ada perubahan yang dipilih.';
      return;
    }

    isSavingEdit = true;
    const targetDbId = editingDb.id;
    const res = await starshipStore.updateDatabase(targetDbId, payload);
    isSavingEdit = false;

    if (res.error) {
      editError = res.error;
      return;
    }

    const projectChanged = editProjectId !== prevProjectId;
    if (res.db && projectChanged) {
      redeployNoticeByDb = {
        ...redeployNoticeByDb,
        [res.db.id]:
          editProjectId === '' && prevProjectId
            ? 'Database di-detach & env DB_* dibersihkan dari project lama. Klik Redeploy pada project tersebut agar container berhenti memakai kredensial lama.'
            : 'Env DATABASE_URL & DB_* pada project terkait diperbarui. Klik Redeploy pada project tersebut agar container mendapat env terbaru.'
      };
    }

    editingDb = null;
  }

  async function handleAttachProject(dbId: string) {
    const targetProjectId = attachTargets[dbId];
    if (!targetProjectId) return;
    const ok = await starshipStore.attachDatabase(dbId, targetProjectId);
    if (ok) {
      redeployNoticeByDb = {
        ...redeployNoticeByDb,
        [dbId]:
          'DATABASE_URL & DB_* sudah disuntikkan ke project. Klik Redeploy pada project tersebut agar container aplikasi membaca env terbaru.'
      };
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (e.key === 'Escape' && editingDb) {
      closeEditModal();
    }
  }}
/>

<div class="space-y-8 panel-enter">
  <!-- Header & Quota Summary -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div class="min-w-0">
      <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">
        Managed Databases &amp; SQL Editor
      </h1>
      <p class="text-sm text-neutral-secondary mt-1 max-w-2xl">
        Buat database PostgreSQL 17 atau MySQL 8.0, kelola schema tabel lewat SQL Editor, dan hubungkan <code class="font-mono">DATABASE_URL</code> langsung ke project kamu.
      </p>
    </div>

    <div class="flex items-center justify-between gap-4 shrink-0 bg-white border border-neutral-border rounded-2xl px-4 py-3 shadow-subtle">
      <div class="text-left">
        <div class="text-[11px] font-bold uppercase tracking-wider text-neutral-secondary whitespace-nowrap">
          Kuota DB ({activePlan})
        </div>
        <div class="text-sm sm:text-base font-extrabold text-neutral-dark tabular-nums whitespace-nowrap mt-0.5">
          {starshipStore.databaseQuotaUsed} / {starshipStore.databaseQuotaMax} DB
          {#if starshipStore.databaseAddonCount > 0}
            <span class="text-xs font-mono font-bold text-brand-red">
              + {starshipStore.databaseAddonCount} Add-On
            </span>
          {/if}
        </div>
      </div>
      <button
        type="button"
        onclick={() => {
          void starshipStore.refreshDatabases();
          void starshipStore.refreshDatabasePlans();
        }}
        disabled={starshipStore.isLoadingDatabases}
        aria-label="Refresh daftar database"
        class="w-9 h-9 inline-flex items-center justify-center shrink-0 rounded-xl border border-neutral-border hover:bg-neutral-subtle text-neutral-dark cursor-pointer disabled:opacity-50 transition-colors"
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
          Starter mendapat 2 DB bawaan, Menengah 5 DB, atau tambah Add-On DBaaS terpisah per database.
        </p>
        {#if starshipStore.databasePlanQuota}
          <p class="text-[11px] font-mono text-neutral-secondary mt-1.5 bg-neutral-subtle border border-neutral-border rounded-xl px-2.5 py-1.5">
            Spec bawaan: {starshipStore.databasePlanQuota.cpu_milli}m CPU • {starshipStore.databasePlanQuota.memory_mb} MB RAM • {Math.max(1, Math.round(starshipStore.databasePlanQuota.disk_mb / 1024))} GB Disk • {starshipStore.databasePlanQuota.max_connections} conn
          </p>
        {/if}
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

      {#if eligibilityError}
        <div role="status" class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2.5">
          <div class="flex items-start gap-2">
            <span class="material-symbols-outlined text-[18px] text-amber-700 flex-shrink-0" aria-hidden="true">lock</span>
            <div class="leading-relaxed">
              <strong class="block font-extrabold">Pembuatan Database Terkunci</strong>
              <span>{eligibilityError}</span>
            </div>
          </div>
          {#if onGoToBilling}
            <button
              type="button"
              onclick={onGoToBilling}
              class="px-3 py-1.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-[11px] font-bold cursor-pointer"
            >
              Cek Saldo &amp; Aktifkan Paket →
            </button>
          {/if}
        </div>
      {/if}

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
            <div class="text-[11px] font-mono text-neutral-secondary mt-0.5">v17 • Port 5432</div>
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
            {#each starshipStore.projects as prj (prj.id)}
              <option value={prj.id}>{prj.name}</option>
            {/each}
          </select>
        </div>
      </div>

      {#if starshipStore.databaseAddonPlans.length > 0}
        <div class="space-y-2">
          <div class="flex items-center justify-between gap-2">
            <label for="db-addon-plan" class="block text-xs font-bold text-neutral-dark">Sumber Kuota / Add-On DBaaS</label>
            {#if isBundledFull}
              <span class="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                Kuota Bawaan Penuh
              </span>
            {/if}
          </div>
          <select
            id="db-addon-plan"
            bind:value={selectedAddonPlanId}
            class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-xs font-semibold text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          >
            <option value="" disabled={isBundledFull}>
              {isBundledFull
                ? 'Kuota Bawaan Paket (Penuh — pilih Add-On di bawah)'
                : `Kuota Bawaan Paket ${activePlan} (Gratis dalam paket)`}
            </option>
            {#each starshipStore.databaseAddonPlans as addon (addon.id)}
              <option value={addon.id}>
                Add-On {addon.name} • {formatIDR(addon.hourly_rate_idr)}/jam (Cap {formatIDR(addon.monthly_cap_idr)}/bln)
              </option>
            {/each}
          </select>

          {#if selectedAddonPlan}
            <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-neutral-dark">{selectedAddonPlan.name}</span>
                <span class="font-mono font-bold text-brand-red">
                  {formatIDR(selectedAddonPlan.hourly_rate_idr)}/jam • Maks. {formatIDR(selectedAddonPlan.monthly_cap_idr)}/bln
                </span>
              </div>
              <div class="font-mono text-[11px] text-neutral-secondary">
                {selectedAddonPlan.quota.cpu_milli}m CPU • {selectedAddonPlan.quota.memory_mb} MB RAM • {Math.max(1, Math.round(selectedAddonPlan.quota.disk_mb / 1024))} GB Disk • {selectedAddonPlan.quota.max_connections} conn
              </div>
              <div class="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onclick={() => (billingMode = 'payg')}
                  class="px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer {billingMode === 'payg'
                    ? 'border-brand-red bg-white text-brand-red'
                    : 'border-neutral-border text-neutral-secondary'}"
                >
                  PAYG ({formatIDR(selectedAddonPlan.hourly_rate_idr)}/jam)
                </button>
                <button
                  type="button"
                  onclick={() => (billingMode = 'monthly')}
                  class="px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer {billingMode === 'monthly'
                    ? 'border-brand-red bg-white text-brand-red'
                    : 'border-neutral-border text-neutral-secondary'}"
                >
                  Bulanan ({formatIDR(selectedAddonPlan.price_idr)})
                </button>
              </div>
            </div>
          {/if}
        </div>
      {/if}

      <button
        type="submit"
        disabled={isCreating || !canCreateDB || (isBundledFull && !selectedAddonPlanId)}
        class="w-full py-3 rounded-2xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 disabled:cursor-not-allowed text-white text-sm font-bold shadow-md shadow-brand-red/20 transition-colors cursor-pointer"
      >
        {isCreating
          ? 'Menyiapkan Database...'
          : !canCreateDB
            ? 'Aktifkan Paket & Saldo Dahulu'
            : isBundledFull && !selectedAddonPlanId
              ? 'Kuota Bawaan Penuh — Pilih Add-On'
              : selectedAddonPlan
                ? `Buat DB Add-On (${selectedAddonPlan.name})`
                : `Buat ${engine === 'postgres' ? 'PostgreSQL' : 'MySQL'} Database`}
      </button>
    </form>

    <!-- Right: Provisioned Databases List -->
    <section class="lg:col-span-7 space-y-4">
      {#if starshipStore.databases.length === 0}
        <div class="bg-white rounded-3xl border border-dashed border-neutral-border p-10 text-center space-y-3">
          <div class="w-12 h-12 rounded-2xl bg-brand-red-subtle text-brand-red mx-auto flex items-center justify-center">
            <span class="material-symbols-outlined text-[24px]" aria-hidden="true">database</span>
          </div>
          <h3 class="text-base font-extrabold text-neutral-dark">Belum ada Managed Database</h3>
          <p class="text-sm text-neutral-secondary max-w-md mx-auto">
            Pilih PostgreSQL atau MySQL di sebelah kiri untuk membuat database, membuka SQL Editor, dan menyuntikkan <code class="font-mono">DATABASE_URL</code> ke aplikasi.
          </p>
        </div>

        <div class="space-y-2.5 pt-1">
          <div class="flex items-center justify-between gap-2 px-1">
            <span class="text-xs font-extrabold uppercase tracking-wider text-neutral-secondary">
              Slot Kuota Database
            </span>
            <span class="text-[11px] font-medium text-neutral-secondary tabular-nums">
              {starshipStore.databaseQuotaMax} slot tersedia ({activePlan})
            </span>
          </div>

          {#if databasePlaceholderSlots.length === 0}
            <div class="rounded-3xl border border-dashed border-amber-300 bg-amber-50/70 px-5 py-4 text-xs text-amber-950">
              Belum ada kuota database aktif. Isi saldo dan pilih paket Hosting (Starter / Menengah) di menu <strong>Saldo &amp; Paket</strong> untuk membuka kuota database.
            </div>
          {:else}
            {#each databasePlaceholderSlots as slot (slot)}
              <div
                aria-label={`Slot kuota database ${slot} kosong`}
                class="rounded-3xl border border-dashed border-neutral-border bg-white/65 px-5 py-4 flex items-center justify-between gap-4 select-none"
              >
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-10 h-10 rounded-2xl bg-neutral-muted/70 text-neutral-secondary flex items-center justify-center shrink-0">
                    <span class="material-symbols-outlined text-[20px]" aria-hidden="true">database</span>
                  </div>
                  <div class="min-w-0">
                    <div class="text-sm font-bold text-neutral-dark">Slot Database #{slot}</div>
                    <p class="text-xs text-neutral-secondary mt-0.5 truncate">
                      Kuota tersedia · Belum ada database
                    </p>
                  </div>
                </div>
                <span class="px-2.5 py-1 rounded-full border border-dashed border-neutral-border bg-neutral-subtle text-[11px] font-bold text-neutral-secondary whitespace-nowrap shrink-0">
                  Kosong
                </span>
              </div>
            {/each}
          {/if}
        </div>
      {:else}
        {#each starshipStore.databases as db (db.id)}
          {@const linkedProject = starshipStore.projects.find((p) => p.id === db.project_id)}
          <article class="bg-white rounded-3xl border {selectedDb?.id === db.id ? 'border-brand-red' : 'border-neutral-border'} p-6 shadow-subtle space-y-4 transition-colors">
            <div class="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="text-base font-extrabold text-neutral-dark font-mono">{db.name}</h3>
                  <span
                    class="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase font-mono border {db.engine === 'postgres'
                      ? 'bg-sky-50 text-sky-900 border-sky-200'
                      : 'bg-amber-50 text-amber-900 border-amber-200'}"
                  >
                    {db.engine} {db.version}
                  </span>
                  {#if db.is_addon}
                    <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase font-mono bg-purple-50 text-purple-900 border border-purple-200">
                      Add-On {db.addon_plan_id || 'DBaaS'}
                    </span>
                  {/if}
                </div>
                <p class="text-xs font-mono text-neutral-secondary mt-1">
                  {db.host}:{db.port} • schema <strong class="text-neutral-dark">{db.db_name}</strong> • {db.storage_gb} GB
                  {#if db.cpu_milli || db.memory_mb || db.max_connections}
                    • {db.cpu_milli ?? 250}m CPU • {db.memory_mb ?? 256} MB • {db.max_connections ?? 20} conn
                  {/if}
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={db.status === 'suspended'}
                  onclick={() => openEditModal(db)}
                  class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-neutral-border bg-white hover:border-brand-red disabled:opacity-45 disabled:cursor-not-allowed text-xs font-bold text-neutral-dark cursor-pointer transition-colors whitespace-nowrap shrink-0"
                >
                  <span class="material-symbols-outlined text-[15px]" aria-hidden="true">edit</span>
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  disabled={db.status === 'suspended'}
                  onclick={() => openSQLEditor(db)}
                  class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl disabled:opacity-45 disabled:cursor-not-allowed text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 {selectedDb?.id === db.id
                    ? 'bg-brand-red text-white'
                    : 'bg-brand-red-subtle text-brand-red hover:bg-brand-red hover:text-white'} transition-colors"
                >
                  <span class="material-symbols-outlined text-[15px]" aria-hidden="true">terminal</span>
                  <span>SQL Editor</span>
                </button>
                <StatusBadge status={db.status} />
              </div>
            </div>

            {#if db.status === 'suspended'}
              <div role="alert" class="p-3.5 rounded-2xl bg-red-50 border border-red-200 space-y-1 text-xs text-red-900">
                <div class="font-extrabold">Database di-suspend sementara ({starshipStore.suspensionDeadline?.remainingText || 'batas 72 jam'})</div>
                <p class="break-words">{db.suspended_reason || 'Saldo habis — isi saldo via WhatsApp Admin dalam 3 hari agar database otomatis aktif kembali.'}</p>
              </div>
            {:else if db.status === 'provisioning'}
              <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-xs font-semibold text-amber-900">
                <span class="material-symbols-outlined text-[17px] animate-spin text-amber-700 flex-shrink-0" aria-hidden="true">progress_activity</span>
                <span>Permintaan pembuatan database sedang diproses — menyiapkan instance &amp; kredensial...</span>
              </div>
            {:else if db.status === 'updating'}
              <div class="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 flex items-center gap-2.5 text-xs font-semibold text-blue-900">
                <span class="material-symbols-outlined text-[17px] animate-spin text-blue-700 flex-shrink-0" aria-hidden="true">progress_activity</span>
                <span>Permintaan pembaruan database sedang diproses — menyesuaikan spesifikasi &amp; kuota...</span>
              </div>
            {:else if db.status === 'error'}
              <div class="p-3.5 rounded-2xl bg-red-50 border border-red-200 space-y-1 text-xs">
                <div class="font-extrabold text-red-900">Gagal menyiapkan / memperbarui database</div>
                <p class="font-mono text-red-800 break-words">{db.last_error || 'Operasi database gagal.'}</p>
              </div>
            {/if}

            <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-2 text-xs">
              <div class="flex items-center justify-between gap-2">
                <span class="font-bold text-neutral-dark">Connection URI (<code class="font-mono">DATABASE_URL</code>)</span>
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    onclick={() => toggleReveal(db.id)}
                    class="text-[11px] font-bold text-neutral-secondary hover:text-neutral-dark cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {revealPasswords[db.id] ? 'Sembunyikan' : 'Lihat Kredensial'}
                  </button>
                  <button
                    type="button"
                    onclick={() => copyURI(db.connection_uri, `URI ${db.name}`)}
                    class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border hover:border-brand-red text-[11px] font-bold text-neutral-dark cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Salin URI
                  </button>
                </div>
              </div>
              <div class="font-mono text-[11px] text-neutral-dark break-all bg-white px-3 py-2 rounded-xl border border-neutral-border">
                {#if revealPasswords[db.id]}
                  {db.connection_uri || `${db.engine}://${db.db_user}:${db.db_password || ''}@${db.host}:${db.port}/${db.db_name}`}
                {:else}
                  {db.engine}://{db.db_user}:••••••••••••@{db.host}:{db.port}/{db.db_name}
                {/if}
              </div>

              <div class="pt-1 flex items-center justify-between gap-2">
                <span class="font-bold text-neutral-dark">Env Laravel / App (<code class="font-mono">DB_*</code> — disuntik otomatis saat Attach)</span>
                <button
                  type="button"
                  onclick={() => copyURI(formatAppEnvBlock(db, false), `Env DB_* ${db.name}`)}
                  class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border hover:border-brand-red text-[11px] font-bold text-neutral-dark cursor-pointer whitespace-nowrap shrink-0"
                >
                  Salin .env DB
                </button>
              </div>
              <pre class="font-mono text-[11px] text-neutral-dark bg-white px-3 py-2 rounded-xl border border-neutral-border overflow-x-auto leading-relaxed">{formatAppEnvBlock(db, !revealPasswords[db.id])}</pre>
            </div>

            <div class="pt-3 border-t border-neutral-border flex flex-wrap items-center justify-between gap-3">
              <div class="flex flex-wrap items-center gap-2">
                {#if linkedProject}
                  <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
                    <span class="material-symbols-outlined text-[15px]" aria-hidden="true">link</span>
                    <span>Terhubung ke {linkedProject.name}</span>
                  </span>
                {/if}
                {#if starshipStore.projects.length > 0}
                  <div class="flex items-center gap-1.5">
                    <select
                      aria-label={`Pilih project untuk ${db.name}`}
                      bind:value={attachTargets[db.id]}
                      class="px-3 py-1.5 rounded-xl bg-neutral-subtle border border-neutral-border text-xs font-semibold text-neutral-dark"
                    >
                      <option value="">Attach ke project...</option>
                      {#each starshipStore.projects as prj (prj.id)}
                        <option value={prj.id}>{prj.name}</option>
                      {/each}
                    </select>
                    <button
                      type="button"
                      disabled={!attachTargets[db.id]}
                      onclick={() => handleAttachProject(db.id)}
                      class="px-3 py-1.5 rounded-xl bg-neutral-dark hover:bg-brand-red disabled:opacity-45 text-white text-xs font-bold cursor-pointer"
                    >
                      Inject Env
                    </button>
                  </div>
                {/if}
              </div>

              <button
                type="button"
                onclick={() => starshipStore.deleteDatabase(db.id)}
                class="px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-800 text-xs font-bold cursor-pointer"
              >
                Hapus DB
              </button>
            </div>

            {#if db.is_addon && (db.hourly_rate_idr ?? 0) > 0}
              {@const dbCapReached = (db.monthly_cap_idr ?? 0) > 0 && (db.current_spend_idr ?? 0) >= (db.monthly_cap_idr ?? 0)}
              <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="font-mono text-neutral-secondary">
                  PAYG Add-On: <strong class="text-neutral-dark">{formatIDR(db.hourly_rate_idr ?? 0)}/jam</strong> •
                  Terpakai <strong class="text-neutral-dark">{formatIDR(db.current_spend_idr ?? 0)}</strong> / {formatIDR(db.monthly_cap_idr ?? 0)} ({db.hours_billed ?? 0} jam)
                </div>
                {#if dbCapReached}
                  <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-[10.5px] font-bold text-emerald-800">
                    Cap bulanan tercapai
                  </span>
                {:else if (db.cycle_interval_minutes ?? 0) > 0}
                  <span class="px-2.5 py-0.5 rounded-full bg-white border border-neutral-border text-[10.5px] font-bold font-mono text-neutral-dark">
                    Menit berjalan: {db.running_minutes ?? 0}/{db.cycle_interval_minutes ?? 60}m (~{db.next_bill_in_minutes ?? 60}m lagi)
                  </span>
                {:else}
                  <span class="px-2.5 py-0.5 rounded-full bg-white border border-neutral-border text-[10.5px] font-bold text-neutral-secondary">
                    Potong saldo otomatis / jam
                  </span>
                {/if}
              </div>
            {/if}

            {#if redeployNoticeByDb[db.id]}
              <div class="p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2 text-xs text-amber-950 font-medium">
                <span class="material-symbols-outlined text-[16px] text-amber-700 flex-shrink-0 mt-0.5" aria-hidden="true">info</span>
                <span>{redeployNoticeByDb[db.id]}</span>
              </div>
            {:else if linkedProject}
              <p class="text-[11px] text-neutral-secondary flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[14px] text-neutral-secondary flex-shrink-0" aria-hidden="true">tips_and_updates</span>
                <span>Setelah attach, resize kuota, atau detach, klik <strong class="text-neutral-dark">Redeploy</strong> pada project <strong class="text-neutral-dark">{linkedProject.name}</strong> agar container memakai env terbaru.</span>
              </p>
            {/if}
          </article>
        {/each}
      {/if}
    </section>
  </div>

  <!-- SQL Editor Workspace -->
  {#if selectedDb}
    <section
      id="sql-editor-workspace"
      class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-5"
      aria-label="SQL Editor Managed Database"
    >
      <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-neutral-border pb-4">
        <div>
          <h2 class="text-xl font-extrabold text-neutral-dark tracking-tight">
            SQL Editor &amp; Schema Explorer
          </h2>
          <p class="text-xs text-neutral-secondary mt-1">
            Jalankan DDL, query data, dan inspeksi tabel pada database <code class="font-mono text-neutral-dark">{selectedDb.db_name}</code> ({selectedDb.engine.toUpperCase()} {selectedDb.version}).
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-2.5">
          <label for="sql-db-select" class="sr-only">Pilih database target SQL Editor</label>
          <select
            id="sql-db-select"
            value={selectedDb.id}
            onchange={(e) => {
              const found = starshipStore.databases.find((d) => d.id === e.currentTarget.value);
              if (found) void openSQLEditor(found);
            }}
            class="px-3.5 py-2 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs font-bold text-neutral-dark"
          >
            {#each starshipStore.databases as dbOption (dbOption.id)}
              <option value={dbOption.id}>{dbOption.name} ({dbOption.engine})</option>
            {/each}
          </select>

          <span
            class="px-3 py-1.5 rounded-xl border font-mono text-[11px] font-bold {engineMode.startsWith('direct-') || engineMode.startsWith('redis-live')
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-neutral-subtle border-neutral-border text-neutral-dark'}"
          >
            mode: {engineMode}
          </span>
          {#if selectedDb.status !== 'ready'}
            <StatusBadge status={selectedDb.status} />
          {/if}
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <!-- Schema Browser -->
        <aside class="lg:col-span-4 rounded-2xl border border-neutral-border bg-neutral-subtle p-4 space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-xs font-extrabold uppercase tracking-wider text-neutral-dark">
              Daftar Tabel ({sqlTables.length})
            </h3>
            <button
              type="button"
              onclick={() => loadSchema(selectedDb.id)}
              disabled={isLoadingSchema}
              class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border hover:bg-neutral-muted text-[11px] font-bold text-neutral-dark cursor-pointer disabled:opacity-50"
            >
              {isLoadingSchema ? 'Memuat...' : 'Refresh'}
            </button>
          </div>

          {#if sqlTables.length === 0}
            <div class="p-4 rounded-xl bg-white border border-dashed border-neutral-border text-xs text-neutral-secondary space-y-2.5">
              <p>Belum ada tabel di <code class="font-mono text-neutral-dark">{selectedDb.db_name}</code>.</p>
              <button
                type="button"
                onclick={() => applyDefaultSnippetForEngine(selectedDb.engine)}
                class="w-full py-2 px-3 rounded-lg bg-brand-red-subtle text-brand-red hover:bg-brand-red hover:text-white text-xs font-bold transition-colors cursor-pointer"
              >
                Isi Contoh CREATE TABLE
              </button>
            </div>
          {:else}
            <div class="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {#each sqlTables as tbl (tbl.name)}
                <div class="rounded-xl bg-white border border-neutral-border p-3 space-y-2">
                  <div class="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onclick={() => selectTablePreview(tbl.name)}
                      class="font-mono text-xs font-extrabold text-neutral-dark hover:text-brand-red truncate text-left cursor-pointer"
                      title="Klik untuk SELECT * LIMIT 50"
                    >
                      {tbl.name}
                    </button>
                    <div class="flex items-center gap-1.5 flex-shrink-0">
                      <span class="px-2 py-0.5 rounded-md bg-neutral-subtle font-mono text-[10px] font-bold text-neutral-secondary tabular-nums">
                        {tbl.row_count} rows
                      </span>
                      <button
                        type="button"
                        onclick={() => runInspectTableColumns(tbl.name)}
                        class="px-2 py-0.5 rounded-md border border-neutral-border hover:border-brand-red text-[10px] font-bold text-neutral-dark cursor-pointer"
                        title={`Inspect struktur ${tbl.name}`}
                      >
                        Cols
                      </button>
                    </div>
                  </div>
                  <div class="space-y-1 border-t border-neutral-border/70 pt-2">
                    {#each tbl.columns as col (col.name)}
                      <div class="flex items-center justify-between text-[11px] font-mono">
                        <span class="text-neutral-dark truncate">
                          {col.name}
                          {#if col.primary_key}
                            <span class="text-brand-red font-bold"> PK</span>
                          {/if}
                        </span>
                        <span class="text-neutral-secondary flex-shrink-0">{col.type}</span>
                      </div>
                    {/each}
                  </div>
                </div>
              {/each}
            </div>
          {/if}
        </aside>

        <!-- Query Box + Output -->
        <div class="lg:col-span-8 space-y-4">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onclick={() => applyDefaultSnippetForEngine(selectedDb.engine)}
              class="px-3 py-1.5 rounded-xl border border-neutral-border bg-neutral-subtle hover:bg-neutral-muted font-mono text-[11px] font-bold text-neutral-dark cursor-pointer"
            >
              + CREATE &amp; SEED
            </button>
            <button
              type="button"
              onclick={runShowTables}
              class="px-3 py-1.5 rounded-xl border border-neutral-border bg-neutral-subtle hover:bg-neutral-muted font-mono text-[11px] font-bold text-neutral-dark cursor-pointer"
            >
              SHOW TABLES
            </button>
            <button
              type="button"
              onclick={() => runSQL('SELECT version(), current_database(), now();')}
              class="px-3 py-1.5 rounded-xl border border-neutral-border bg-neutral-subtle hover:bg-neutral-muted font-mono text-[11px] font-bold text-neutral-dark cursor-pointer"
            >
              SELECT version()
            </button>
            {#if sqlTables.length > 0}
              <button
                type="button"
                onclick={() => selectTablePreview(sqlTables[0].name)}
                class="px-3 py-1.5 rounded-xl border border-neutral-border bg-neutral-subtle hover:bg-neutral-muted font-mono text-[11px] font-bold text-neutral-dark cursor-pointer"
              >
                SELECT * {sqlTables[0].name}
              </button>
            {/if}
          </div>

          <div class="rounded-2xl border border-slate-800 bg-neutral-dark overflow-hidden shadow-subtle">
            <div class="px-4 py-2.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-300">
              <span>{selectedDb.db_name} ({selectedDb.engine}) — Ctrl+Enter untuk eksekusi</span>
              <button
                type="button"
                onclick={() => {
                  sqlQuery = '';
                  sqlError = '';
                }}
                class="text-slate-300 hover:text-white cursor-pointer"
              >
                Kosongkan
              </button>
            </div>
            <label for="sql-query-editor" class="sr-only">Editor perintah SQL</label>
            <textarea
              id="sql-query-editor"
              bind:this={editorTextarea}
              bind:value={sqlQuery}
              onkeydown={handleEditorKeydown}
              rows={7}
              spellcheck="false"
              placeholder="Ketik query SQL (CREATE TABLE, INSERT, SELECT, UPDATE, DELETE, SHOW TABLES)..."
              class="w-full p-4 bg-neutral-dark text-slate-100 font-mono text-xs leading-relaxed focus:outline-none placeholder:text-slate-400 terminal-scroll resize-y"
            ></textarea>
            <div class="px-4 py-2.5 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <span class="text-[11px] text-slate-300 font-mono">
                Mendukung multi-statement dipisah titik koma (<code class="text-emerald-300">;</code>)
              </span>
              <button
                type="button"
                disabled={isRunningSQL}
                onclick={() => runSQL()}
                class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 text-white text-xs font-bold cursor-pointer"
              >
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">play_arrow</span>
                <span>{isRunningSQL ? 'Menjalankan...' : 'Jalankan SQL'}</span>
              </button>
            </div>
          </div>

          {#if queryHistory.length > 0}
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[11px] font-bold text-neutral-secondary mr-1">Riwayat:</span>
              {#each queryHistory as hist (hist)}
                <button
                  type="button"
                  onclick={() => (sqlQuery = hist)}
                  class="max-w-[240px] truncate px-2.5 py-1 rounded-lg bg-neutral-subtle border border-neutral-border hover:border-brand-red font-mono text-[11px] text-neutral-dark cursor-pointer"
                  title={hist}
                >
                  {hist.replace(/\s+/g, ' ')}
                </button>
              {/each}
            </div>
          {/if}

          {#if sqlError}
            <div role="alert" class="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs font-mono text-red-900 flex items-start gap-2">
              <span class="material-symbols-outlined text-[18px] text-red-700 flex-shrink-0" aria-hidden="true">error</span>
              <span>{sqlError}</span>
            </div>
          {/if}

          {#if sqlResult}
            <div class="rounded-2xl border border-neutral-border bg-white overflow-hidden">
              <div class="px-4 py-3 bg-neutral-subtle border-b border-neutral-border flex flex-wrap items-center justify-between gap-2 text-xs">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 font-mono text-[11px] font-bold">
                    {sqlResult.command || 'OK'}
                  </span>
                  <span class="font-semibold text-neutral-dark">{sqlResult.message}</span>
                  <span class="font-mono text-[11px] text-neutral-secondary tabular-nums">
                    • {sqlResult.duration_ms.toFixed(2)} ms
                  </span>
                  {#if sqlResult.affected_rows > 0}
                    <span class="font-mono text-[11px] text-neutral-secondary tabular-nums">
                      • {sqlResult.affected_rows} affected
                    </span>
                  {/if}
                </div>

                {#if sqlResult.columns && sqlResult.columns.length > 0}
                  <div class="flex items-center gap-2">
                    <button
                      type="button"
                      onclick={copyResultJSON}
                      class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border hover:border-brand-red text-[11px] font-bold text-neutral-dark cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Salin JSON
                    </button>
                    <button
                      type="button"
                      onclick={downloadResultCSV}
                      class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border hover:border-brand-red text-[11px] font-bold text-neutral-dark cursor-pointer whitespace-nowrap shrink-0"
                    >
                      Unduh CSV
                    </button>
                  </div>
                {/if}
              </div>

              {#if sqlResult.columns && sqlResult.columns.length > 0}
                <div class="overflow-x-auto max-h-[340px] overflow-y-auto">
                  <table class="w-full text-left border-collapse font-mono text-xs">
                    <thead class="bg-neutral-subtle sticky top-0 border-b border-neutral-border">
                      <tr>
                        {#each sqlResult.columns as col (col)}
                          <th class="px-3.5 py-2.5 font-extrabold text-neutral-dark whitespace-nowrap">{col}</th>
                        {/each}
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-neutral-border/70">
                      {#if sqlResult.rows.length === 0}
                        <tr>
                          <td colspan={sqlResult.columns.length} class="px-4 py-6 text-center text-neutral-secondary">
                            (0 baris dikembalikan)
                          </td>
                        </tr>
                      {:else}
                        {#each sqlResult.rows as row, rIdx (rIdx)}
                          <tr class="hover:bg-neutral-subtle/70">
                            {#each row as cell, cIdx (cIdx)}
                              <td class="px-3.5 py-2 whitespace-nowrap tabular-nums {cell === null ? 'text-neutral-secondary italic' : 'text-neutral-dark'}">
                                {formatCellValue(cell)}
                              </td>
                            {/each}
                          </tr>
                        {/each}
                      {/if}
                    </tbody>
                  </table>
                </div>
              {/if}
            </div>
          {/if}
        </div>
      </div>
    </section>
  {/if}
</div>

{#if editingDb}
  <div
    class="fixed inset-0 z-50 bg-neutral-dark/55 backdrop-blur-sm flex items-center justify-center p-4"
    role="presentation"
    onclick={(e) => {
      if (e.target === e.currentTarget) closeEditModal();
    }}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-db-modal-title"
      class="w-full max-w-lg bg-white rounded-3xl border border-neutral-border shadow-2xl p-6 space-y-5 panel-enter"
    >
      <div class="flex items-start justify-between gap-3 border-b border-neutral-border pb-4">
        <div>
          <h2 id="edit-db-modal-title" class="text-lg font-extrabold text-neutral-dark">
            Edit Database <span class="font-mono text-brand-red">{editingDb.name}</span>
          </h2>
          <p class="text-xs text-neutral-secondary mt-0.5">
            {editingDb.engine.toUpperCase()} {editingDb.version} • hanya perubahan yang Anda ubah yang akan disimpan.
          </p>
        </div>
        <button
          type="button"
          onclick={closeEditModal}
          disabled={isSavingEdit}
          aria-label="Tutup modal edit database"
          class="p-1.5 rounded-xl text-neutral-secondary hover:text-neutral-dark hover:bg-neutral-subtle cursor-pointer"
        >
          <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
        </button>
      </div>

      <form onsubmit={handleSaveEdit} class="space-y-4" novalidate>
        {#if editError}
          <div role="alert" class="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-800 flex items-start gap-2">
            <span class="material-symbols-outlined text-[18px] flex-shrink-0" aria-hidden="true">error</span>
            <span>{editError}</span>
          </div>
        {/if}

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div class="sm:col-span-2">
            <label for="edit-db-name" class="block text-xs font-bold text-neutral-dark mb-1.5">Nama Database</label>
            <input
              id="edit-db-name"
              type="text"
              bind:value={editName}
              class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
            />
          </div>
          <div>
            <label for="edit-db-storage" class="block text-xs font-bold text-neutral-dark mb-1.5">Kapasitas (GB)</label>
            <input
              id="edit-db-storage"
              type="number"
              min="1"
              max="50"
              bind:value={editStorageGb}
              class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
            />
          </div>
        </div>

        <div>
          <label for="edit-db-project" class="block text-xs font-bold text-neutral-dark mb-1.5">Koneksi Project</label>
          <select
            id="edit-db-project"
            bind:value={editProjectId}
            class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-xs font-semibold text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          >
            <option value="">Standalone (Lepas koneksi project)</option>
            {#each starshipStore.projects as prj (prj.id)}
              <option value={prj.id}>{prj.name}</option>
            {/each}
          </select>
          <p class="text-[11px] text-neutral-secondary mt-1">
            Memilih <em>Standalone</em> akan melepas DB dari project dan membersihkan <code class="font-mono">DATABASE_URL</code> &amp; <code class="font-mono">DB_*</code> dari env project lama.
          </p>
        </div>

        {#if starshipStore.databaseAddonPlans.length > 0}
          <div>
            <label for="edit-db-addon" class="block text-xs font-bold text-neutral-dark mb-1.5">Upgrade ke Paket Add-On DBaaS (Opsional)</label>
            <select
              id="edit-db-addon"
              bind:value={editAddonPlanId}
              class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-xs font-semibold text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
            >
              <option value="">Tetap ({editingDb.addon_plan_id || 'Kuota Paket Bawaan'})</option>
              {#each starshipStore.databaseAddonPlans as addon (addon.id)}
                <option value={addon.id}>
                  {addon.name} • {addon.quota.cpu_milli}m CPU / {addon.quota.memory_mb}MB RAM / {Math.max(1, Math.round(addon.quota.disk_mb / 1024))}GB ({formatIDR(addon.hourly_rate_idr)}/jam)
                </option>
              {/each}
            </select>
          </div>
        {/if}

        <label class="flex items-start gap-2.5 p-3 rounded-2xl bg-neutral-subtle border border-neutral-border text-xs cursor-pointer">
          <input
            type="checkbox"
            bind:checked={editSyncPlanQuota}
            class="w-4 h-4 mt-0.5 rounded accent-brand-red"
          />
          <span>
            <strong class="block text-neutral-dark">Sinkronkan Kuota dengan Paket Aktif</strong>
            <span class="text-[11px] text-neutral-secondary">Sesuaikan batas CPU, RAM, &amp; koneksi database ini dengan paket akun terbaru.</span>
          </span>
        </label>

        <div class="flex items-center justify-end gap-2.5 pt-2 border-t border-neutral-border">
          <button
            type="button"
            onclick={closeEditModal}
            disabled={isSavingEdit}
            class="px-4 py-2 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSavingEdit}
            class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            {isSavingEdit ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </form>
    </div>
  </div>
{/if}
