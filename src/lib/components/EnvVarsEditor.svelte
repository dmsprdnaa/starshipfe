<script lang="ts">
  import { validateEnvKey } from '../types';

  interface EnvEntry {
    id: string;
    key: string;
    value: string;
  }

  let {
    envVars = $bindable<Record<string, string>>({}),
    onValidationChange = (_hasError: boolean) => {}
  }: {
    envVars: Record<string, string>;
    onValidationChange?: (hasError: boolean) => void;
  } = $props();

  let entries = $state<EnvEntry[]>([]);
  let showValues = $state(false);
  let showBulkPaste = $state(false);
  let bulkText = $state('');
  let bulkError = $state('');

  // Initialize rows from initial prop
  let syncedSignature = '';
  $effect(() => {
    const incomingSig = JSON.stringify(envVars);
    if (incomingSig !== syncedSignature) {
      syncedSignature = incomingSig;
      entries = Object.entries(envVars).map(([k, v], i) => ({
        id: `env-${i}-${k}`,
        key: k,
        value: v
      }));
    }
  });

  let keyErrors = $derived(
    entries.map((row) => (row.key.trim() === '' && row.value.trim() === '' ? null : validateEnvKey(row.key)))
  );

  $effect(() => {
    const hasErr = keyErrors.some((err) => err !== null);
    onValidationChange(hasErr);
  });

  function commitToParent() {
    const next: Record<string, string> = {};
    for (const row of entries) {
      const k = row.key.trim();
      if (!k) continue;
      if (validateEnvKey(k) === null) {
        next[k] = row.value;
      }
    }
    syncedSignature = JSON.stringify(next);
    envVars = next;
  }

  function addRow() {
    entries = [...entries, { id: `env-${Date.now()}-${Math.random()}`, key: '', value: '' }];
  }

  function removeRow(id: string) {
    entries = entries.filter((e) => e.id !== id);
    commitToParent();
  }

  function applyDotEnvContent(raw: string): { importedCount: number; errorMsg: string } {
    const lines = raw.split(/\r?\n/);
    const imported: EnvEntry[] = [];
    const invalidKeys: string[] = [];

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const cleanLine = trimmed.startsWith('export ') ? trimmed.slice(7).trim() : trimmed;
      const eqIndex = cleanLine.indexOf('=');
      if (eqIndex <= 0) continue;

      const k = cleanLine.slice(0, eqIndex).trim();
      let v = cleanLine.slice(eqIndex + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }

      const err = validateEnvKey(k);
      if (err) {
        invalidKeys.push(k);
        continue;
      }
      imported.push({ id: `env-${Date.now()}-${k}-${Math.random().toString(36).slice(2, 6)}`, key: k, value: v });
    }

    const errorMsg =
      invalidKeys.length > 0
        ? `Key diabaikan karena tidak valid/reserved: ${invalidKeys.join(', ')}`
        : '';

    if (imported.length > 0) {
      const merged = new Map<string, EnvEntry>();
      for (const existing of entries) {
        if (existing.key.trim()) merged.set(existing.key.trim(), existing);
      }
      for (const item of imported) {
        merged.set(item.key, item);
      }
      entries = Array.from(merged.values());
      commitToParent();
    }

    return { importedCount: imported.length, errorMsg };
  }

  function importBulkEnv() {
    const { importedCount, errorMsg } = applyDotEnvContent(bulkText);
    bulkError = errorMsg || (importedCount === 0 ? 'Tidak ada pasangan KEY=VALUE yang valid ditemukan.' : '');
    if (importedCount > 0 && !errorMsg) {
      bulkText = '';
      showBulkPaste = false;
    }
  }

  async function handleEnvFileUpload(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const text = await file.text();
    const { importedCount, errorMsg } = applyDotEnvContent(text);
    if (errorMsg) {
      bulkError = errorMsg;
      showBulkPaste = true;
    } else if (importedCount === 0) {
      bulkError = `File "${file.name}" tidak berisi pasangan KEY=VALUE yang valid.`;
      showBulkPaste = true;
    }
    input.value = '';
  }
</script>

<div class="space-y-3">
  <div class="flex flex-wrap items-center justify-between gap-2">
    <div>
      <h4 class="text-sm font-bold text-neutral-dark">Environment Variables</h4>
      <p class="text-xs text-neutral-secondary">
        Hanya disuntikkan saat build. File <code class="font-mono">.env*</code> tidak pernah disalin ke situs publik.
      </p>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onclick={() => (showValues = !showValues)}
        class="px-3 py-1.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-semibold text-neutral-dark cursor-pointer"
      >
        {showValues ? 'Sembunyikan Nilai' : 'Tampilkan Nilai'}
      </button>
      <label class="px-3 py-1.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-semibold text-neutral-dark cursor-pointer inline-flex items-center gap-1.5">
        <span class="material-symbols-outlined text-[15px]" aria-hidden="true">upload_file</span>
        <span>Upload .env</span>
        <input type="file" accept=".env,text/plain,.txt" onchange={handleEnvFileUpload} class="sr-only" />
      </label>
      <button
        type="button"
        onclick={() => (showBulkPaste = !showBulkPaste)}
        class="px-3 py-1.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-semibold text-neutral-dark cursor-pointer"
      >
        {showBulkPaste ? 'Tutup Paste .env' : 'Paste isi .env'}
      </button>
    </div>
  </div>

  {#if showBulkPaste}
    <div class="p-4 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-3 panel-enter">
      <label for="bulk-env-input" class="block text-xs font-bold text-neutral-dark">
        Tempel baris dari file <code class="font-mono">.env</code> (format KEY=VALUE)
      </label>
      <textarea
        id="bulk-env-input"
        rows="4"
        bind:value={bulkText}
        placeholder={"NEXT_PUBLIC_API_URL=https://api.example.com\nPUBLIC_APP_NAME=\"Starship App\""}
        class="w-full rounded-xl bg-white border border-neutral-border px-3.5 py-2.5 font-mono text-xs text-neutral-dark focus:border-brand-red focus:ring-2 focus:ring-brand-red/15"
      ></textarea>
      {#if bulkError}
        <p class="text-xs font-semibold text-red-700">{bulkError}</p>
      {/if}
      <div class="flex justify-end gap-2">
        <button
          type="button"
          onclick={importBulkEnv}
          class="px-4 py-2 rounded-xl bg-neutral-dark hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
        >
          Terapkan ke Daftar
        </button>
      </div>
    </div>
  {/if}

  {#if entries.length === 0}
    <div class="p-4 rounded-2xl border border-dashed border-neutral-border bg-neutral-subtle/60 text-center text-xs text-neutral-secondary">
      Belum ada environment variable. Tambahkan manual atau paste file <code class="font-mono">.env</code>.
    </div>
  {:else}
    <div class="space-y-2.5">
      {#each entries as entry, i (entry.id)}
        <div class="space-y-1">
          <div class="flex flex-col sm:flex-row gap-2">
            <div class="flex-1">
              <label for={`env-key-${entry.id}`} class="sr-only">Nama Variable</label>
              <input
                id={`env-key-${entry.id}`}
                type="text"
                bind:value={entry.key}
                oninput={commitToParent}
                placeholder="KEY (mis. NEXT_PUBLIC_API_URL)"
                class="w-full px-3.5 py-2 rounded-xl bg-white border {keyErrors[i]
                  ? 'border-red-400 focus:ring-red-200'
                  : 'border-neutral-border focus:border-brand-red focus:ring-brand-red/15'} font-mono text-xs text-neutral-dark focus:ring-2"
              />
            </div>
            <div class="flex-1">
              <label for={`env-val-${entry.id}`} class="sr-only">Nilai Variable</label>
              <input
                id={`env-val-${entry.id}`}
                type={showValues ? 'text' : 'password'}
                bind:value={entry.value}
                oninput={commitToParent}
                placeholder="VALUE"
                class="w-full px-3.5 py-2 rounded-xl bg-white border border-neutral-border focus:border-brand-red focus:ring-2 focus:ring-brand-red/15 font-mono text-xs text-neutral-dark"
              />
            </div>
            <button
              type="button"
              onclick={() => removeRow(entry.id)}
              aria-label={`Hapus variable ${entry.key || 'kosong'}`}
              class="min-w-[40px] min-h-[38px] px-2.5 rounded-xl border border-neutral-border bg-white hover:bg-brand-red-subtle hover:text-brand-red text-neutral-secondary transition-colors cursor-pointer flex items-center justify-center"
            >
              <span class="material-symbols-outlined text-[18px]" aria-hidden="true">delete</span>
            </button>
          </div>
          {#if keyErrors[i]}
            <p class="text-[11px] font-semibold text-red-700 pl-1">{keyErrors[i]}</p>
          {/if}
        </div>
      {/each}
    </div>
  {/if}

  <button
    type="button"
    onclick={addRow}
    class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
  >
    <span class="material-symbols-outlined text-[16px]" aria-hidden="true">add</span>
    <span>Tambah Variable</span>
  </button>
</div>
