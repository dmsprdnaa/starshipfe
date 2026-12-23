<script lang="ts">
  import { onMount } from 'svelte';
  import { starshipStore } from '../store.svelte';
  import {
    formatArchiveSize,
    formatIDR,
    MISSING_ARCHIVE_FILE_ERROR,
    parseRepoOwnerAndName,
    PROJECT_ARCHIVE_ACCEPT,
    slugifyName,
    validateProjectArchiveFile,
    type GitHubBranch,
    type GitHubRepo,
    type ProjectQuotaLimitDetails
  } from '../types';
  import { packFolderAsZip } from '../utils/folderZip';
  import EnvVarsEditor from './EnvVarsEditor.svelte';

  let {
    onCancel,
    onDeployed,
    onUpgradePlan
  }: {
    onCancel: () => void;
    onDeployed: (projectId: string, deploymentId?: string) => void;
    onUpgradePlan?: () => void;
  } = $props();

  let sourceTab = $state<'github' | 'upload' | 'url'>('github');
  let repoSearch = $state('');
  let selectedRepo = $state<GitHubRepo | null>(null);
  let repoBranches = $state<GitHubBranch[]>([]);
  let reposError = $state('');
  let reposNeedsReconnect = $state(false);
  let uploadedFile = $state<File | null>(null);
  let artifactName = $state('');
  let uploadError = $state('');
  let folderPackInfo = $state('');
  let isPackingFolder = $state(false);
  let isDraggingArchive = $state(false);
  let archiveDragDepth = 0;
  let uploadInputEl = $state<HTMLInputElement | null>(null);
  let folderInputEl = $state<HTMLInputElement | null>(null);
  let lastAutoProjectName = '';
  let envResetKey = $state(0);

  let projectName = $state('');
  let repoUrl = $state('');
  let branch = $state('main');
  let framework = 'auto';
  let envVars = $state<Record<string, string>>({});
  let envHasError = $state(false);
  let formError = $state('');
  let quotaLimitDetails = $state<ProjectQuotaLimitDetails | null>(null);
  let selectedAddonPlanId = $state('');
  let addonBillingMode = $state<'payg' | 'monthly'>('payg');
  let eligibilityError = $derived(starshipStore.hostingEligibilityError);
  let canCreateProject = $derived(starshipStore.canCreateHostingResource);
  let activePlanLabel = $derived(
    starshipStore.activeHostingPackage?.name || starshipStore.activeHostingPlan.toUpperCase() || 'Starter'
  );
  let bundledProjectCount = $derived(starshipStore.bundledProjects.length);
  let maxBundledWebsites = $derived(starshipStore.hostingProjectMax);
  let isBundledFull = $derived(starshipStore.isProjectBundledQuotaFull);
  let hasUpgradePlanForProjects = $derived(
    starshipStore.hostingPackages.some(
      (pkg) => pkg.category === 'hosting' && (pkg.max_websites ?? 0) > maxBundledWebsites
    )
  );
  let availableAddonPlans = $derived(
    quotaLimitDetails?.addon_plans?.length
      ? quotaLimitDetails.addon_plans
      : starshipStore.projectAddonPlans
  );
  let selectedAddonPlan = $derived(
    availableAddonPlans.find((a) => a.id === selectedAddonPlanId) ?? null
  );
  let showUpgradePrompt = $derived(
    Boolean(quotaLimitDetails?.upgrade_required) || (isBundledFull && hasUpgradePlanForProjects)
  );
  let showAddonSelector = $derived(
    !hasUpgradePlanForProjects &&
      (Boolean(quotaLimitDetails?.addon_allowed) || (isBundledFull && availableAddonPlans.length > 0))
  );
  let isQuotaLimitError = $derived(
    Boolean(quotaLimitDetails) ||
      (Boolean(formError) &&
        /(kuota|batas|maks|limit|website|upgrade|saldo|paket|belum aktif|add-on)/i.test(formError))
  );
  let isSubmitting = $state(false);

  onMount(() => {
    void loadRepos();
    if (starshipStore.projectAddonPlans.length === 0) {
      void starshipStore.refreshProjectPlans();
    }
  });

  async function loadRepos() {
    reposError = '';
    reposNeedsReconnect = false;
    const res = await starshipStore.fetchGitHubRepos();
    if (!res.ok) {
      reposError = res.error ?? 'Gagal memuat daftar repository GitHub.';
      reposNeedsReconnect = Boolean(res.needsReconnect);
    }
  }

  let filteredRepos = $derived(
    starshipStore.githubRepos.filter(
      (r) =>
        r.name.toLowerCase().includes(repoSearch.toLowerCase()) ||
        r.full_name.toLowerCase().includes(repoSearch.toLowerCase()) ||
        (r.description ?? '').toLowerCase().includes(repoSearch.toLowerCase())
    )
  );

  async function pickGitHubRepo(repo: GitHubRepo) {
    selectedRepo = repo;
    projectName = repo.name;
    repoUrl = repo.html_url;
    branch = repo.default_branch || 'main';
    formError = '';

    const parsed = parseRepoOwnerAndName(repo.full_name || repo.html_url);
    if (parsed) {
      repoBranches = await starshipStore.fetchRepoBranches(parsed.owner, parsed.repo);
    } else {
      repoBranches = [];
    }
  }

  function handleCustomUrlInput() {
    selectedRepo = null;
    repoBranches = [];
    if (!projectName && repoUrl.includes('github.com/')) {
      const seg = repoUrl.replace(/\.git$/, '').split('/').filter(Boolean).pop();
      if (seg) projectName = slugifyName(seg);
    }
  }

  async function handleRedirectGitHubConnect() {
    reposError = '';
    const urlRes = await starshipStore.getGitHubOAuthURL('starship_gh_connect');
    if (urlRes.error || !urlRes.url) {
      reposError = urlRes.error ?? 'Gagal mengambil GitHub Auth URL.';
      return;
    }
    if (typeof window !== 'undefined') {
      window.location.href = urlRes.url;
    }
  }

  function applySelectedArchive(file: File | null) {
    if (!file) return;
    const validationError = validateProjectArchiveFile(file);
    if (validationError) {
      uploadedFile = null;
      uploadError = validationError;
      if (uploadInputEl) uploadInputEl.value = '';
      return;
    }
    uploadError = '';
    formError = '';
    uploadedFile = file;
    artifactName = file.name;
    const derivedName = slugifyName(file.name.replace(/\.(tar\.gz|zip|tgz|tar|html|htm)$/i, ''));
    if (!projectName.trim() || projectName.trim() === lastAutoProjectName) {
      projectName = derivedName;
      lastAutoProjectName = derivedName;
    }
  }

  function clearSelectedArchive() {
    uploadedFile = null;
    artifactName = '';
    uploadError = '';
    folderPackInfo = '';
    projectName = '';
    lastAutoProjectName = '';
    branch = 'main';
    envVars = {};
    envHasError = false;
    envResetKey += 1;
    formError = '';
    if (uploadInputEl) uploadInputEl.value = '';
    if (folderInputEl) folderInputEl.value = '';
  }

  function handleBundleFileChange(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    folderPackInfo = '';
    applySelectedArchive(input.files?.[0] ?? null);
  }

  async function handleFolderChange(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const files = input.files;
    if (!files || files.length === 0) return;

    uploadError = '';
    formError = '';
    folderPackInfo = '';
    isPackingFolder = true;
    try {
      const packed = await packFolderAsZip(files, projectName.trim() || 'project-bundle');
      applySelectedArchive(packed.file);
      if (!uploadError) {
        const skippedNote =
          packed.skippedCount > 0 ? ` (${packed.skippedCount} file cache/node_modules/.git dilewati)` : '';
        folderPackInfo = `${packed.includedCount} file dikemas otomatis ke ${packed.file.name}${skippedNote}`;
      }
    } catch (err) {
      uploadedFile = null;
      uploadError = err instanceof Error ? err.message : 'Gagal mengemas folder menjadi .zip.';
    } finally {
      isPackingFolder = false;
      if (folderInputEl) folderInputEl.value = '';
    }
  }

  function handleArchiveDragEnter(e: DragEvent) {
    e.preventDefault();
    archiveDragDepth += 1;
    isDraggingArchive = true;
  }

  function handleArchiveDragOver(e: DragEvent) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
    isDraggingArchive = true;
  }

  function handleArchiveDragLeave(e: DragEvent) {
    e.preventDefault();
    archiveDragDepth = Math.max(0, archiveDragDepth - 1);
    if (archiveDragDepth === 0) {
      isDraggingArchive = false;
    }
  }

  function handleArchiveDrop(e: DragEvent) {
    e.preventDefault();
    archiveDragDepth = 0;
    isDraggingArchive = false;
    const file = e.dataTransfer?.files?.[0] ?? null;
    if (file) {
      applySelectedArchive(file);
    }
  }

  async function submitProjectFlow(overrideAddonId?: string) {
    if (isSubmitting) return;
    formError = '';
    quotaLimitDetails = null;

    if (!starshipStore.canCreateHostingResource) {
      formError = starshipStore.hostingEligibilityError;
      return;
    }

    if (envHasError) {
      formError = 'Perbaiki nama Environment Variable yang tidak valid sebelum deploy.';
      return;
    }

    if (sourceTab === 'upload') {
      const fileError = validateProjectArchiveFile(uploadedFile);
      if (fileError || !uploadedFile) {
        const msg = uploadedFile ? fileError! : MISSING_ARCHIVE_FILE_ERROR;
        uploadError = msg;
        formError = msg;
        return;
      }
    }

    if (!projectName.trim()) {
      formError = 'Nama project wajib diisi.';
      return;
    }

    const effectiveAddonId = (overrideAddonId ?? selectedAddonPlanId).trim() || undefined;
    const effectiveMode = effectiveAddonId ? addonBillingMode : undefined;

    if (sourceTab === 'upload' && uploadedFile) {
      isSubmitting = true;
      const res = await starshipStore.uploadProjectAndDeploy({
        name: projectName,
        framework,
        branch,
        env_vars: envVars,
        file: uploadedFile,
        artifact_name: artifactName.trim() || uploadedFile.name,
        addon_plan_id: effectiveAddonId,
        billing_mode: effectiveMode
      });
      isSubmitting = false;

      if (res.project) {
        onDeployed(res.project.id, res.deployment?.id);
        return;
      }
      if (res.quotaLimit) {
        quotaLimitDetails = res.quotaLimit;
      }
      if (res.error) {
        formError = res.error;
      }
      return;
    }

    if (!/^https?:\/\/.+/i.test(repoUrl.trim())) {
      formError = 'URL repository harus diawali http:// atau https:// (contoh: https://github.com/user/app).';
      return;
    }

    isSubmitting = true;
    const res = await starshipStore.createProjectAndDeploy({
      name: projectName,
      repo_url: repoUrl,
      branch,
      framework,
      env_vars: envVars,
      addon_plan_id: effectiveAddonId,
      billing_mode: effectiveMode
    });
    isSubmitting = false;

    if (res.project) {
      onDeployed(res.project.id, res.deployment?.id);
      return;
    }

    if (res.quotaLimit) {
      quotaLimitDetails = res.quotaLimit;
    }
    if (res.error) {
      formError = res.error;
    }
  }

  async function handleDeploySubmit(e: SubmitEvent) {
    e.preventDefault();
    await submitProjectFlow();
  }

  async function handleQuickAddonDeploy() {
    const firstAddon = availableAddonPlans[0]?.id || 'project_addon';
    selectedAddonPlanId = firstAddon;
    addonBillingMode = 'payg';
    await submitProjectFlow(firstAddon);
  }
</script>

<div class="space-y-6 panel-enter">
  <div class="flex flex-wrap items-center justify-between gap-4">
    <div>
      <button
        type="button"
        onclick={onCancel}
        class="inline-flex items-center gap-1.5 text-xs font-bold text-neutral-secondary hover:text-brand-red mb-2 cursor-pointer"
      >
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_back</span>
        <span>Kembali ke Daftar Projects</span>
      </button>
      <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">
        Deploy Project Baru
      </h1>
      <p class="text-sm text-neutral-secondary mt-1">
        Pilih repository GitHub, unggah archive (<code class="font-mono">.zip / .tar.gz / .html</code>), atau tempel URL Git — lalu simpan &amp; deploy otomatis.
      </p>
    </div>
  </div>

  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
    <!-- Left Column: Source Picker -->
    <section class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-5">
      <div class="grid grid-cols-3 rounded-2xl bg-neutral-muted p-1 border border-neutral-border" role="tablist" aria-label="Sumber kode project">
        <button
          type="button"
          role="tab"
          aria-selected={sourceTab === 'github'}
          onclick={() => (sourceTab = 'github')}
          class="py-2 text-xs font-bold rounded-xl transition-all cursor-pointer {sourceTab === 'github'
            ? 'bg-white text-neutral-dark shadow-sm'
            : 'text-neutral-secondary'}"
        >
          Repo GitHub
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sourceTab === 'upload'}
          onclick={() => (sourceTab = 'upload')}
          class="py-2 text-xs font-bold rounded-xl transition-all cursor-pointer {sourceTab === 'upload'
            ? 'bg-white text-neutral-dark shadow-sm'
            : 'text-neutral-secondary'}"
        >
          Upload File
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sourceTab === 'url'}
          onclick={() => (sourceTab = 'url')}
          class="py-2 text-xs font-bold rounded-xl transition-all cursor-pointer {sourceTab === 'url'
            ? 'bg-white text-neutral-dark shadow-sm'
            : 'text-neutral-secondary'}"
        >
          URL Git
        </button>
      </div>

      {#if sourceTab === 'github'}
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold text-neutral-dark">
              {starshipStore.user?.github_connected ? 'Repository GitHub Akun' : 'Hubungkan Akun GitHub'}
            </span>
            <button
              type="button"
              onclick={loadRepos}
              disabled={starshipStore.isLoadingRepos}
              class="text-xs font-bold text-brand-red hover:underline cursor-pointer disabled:opacity-50"
            >
              {starshipStore.isLoadingRepos ? 'Memuat...' : 'Muat Ulang'}
            </button>
          </div>

          {#if !starshipStore.user?.github_connected}
            <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border flex flex-wrap items-center justify-between gap-2">
              <p class="text-[11px] text-neutral-secondary leading-snug">
                Akun GitHub belum terhubung. Hubungkan melalui OAuth untuk menampilkan repository Anda:
              </p>
              <button
                type="button"
                onclick={handleRedirectGitHubConnect}
                class="px-3 py-1.5 rounded-lg bg-brand-red hover:bg-brand-red-hover text-white text-[11px] font-bold cursor-pointer shrink-0"
              >
                Hubungkan via GitHub OAuth →
              </button>
            </div>
          {/if}

          {#if reposError}
            <div role="alert" class="p-3 rounded-xl bg-brand-red-subtle border border-red-200 text-xs text-red-800 space-y-2">
              <p>{reposError}</p>
              {#if starshipStore.user?.github_connected && (reposNeedsReconnect || /(502|kedaluwarsa|tidak valid|otorisasi|terhubung)/i.test(reposError))}
                <button
                  type="button"
                  onclick={handleRedirectGitHubConnect}
                  class="px-3 py-1.5 rounded-lg bg-brand-red hover:bg-brand-red-hover text-white text-[11px] font-bold cursor-pointer"
                >
                  Hubungkan Ulang Akun GitHub →
                </button>
              {/if}
            </div>
          {/if}

          <div>
            <label for="repo-search" class="sr-only">Cari repository GitHub</label>
            <input
              id="repo-search"
              type="search"
              bind:value={repoSearch}
              placeholder="Cari repository GitHub..."
              class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-sm text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
            />
          </div>

          <div class="space-y-2 max-h-[360px] overflow-y-auto pr-1">
            {#if starshipStore.isLoadingRepos && filteredRepos.length === 0}
              <p class="py-6 text-center text-xs text-neutral-secondary">Memuat daftar repository GitHub...</p>
            {:else if filteredRepos.length === 0}
              <p class="py-6 text-center text-xs text-neutral-secondary">Tidak ada repository yang cocok.</p>
            {:else}
              {#each filteredRepos as repo (repo.id)}
                <div
                  class="p-3.5 rounded-2xl border transition-colors flex items-center justify-between gap-3 {selectedRepo?.id === repo.id
                    ? 'border-brand-red bg-brand-red-subtle/40'
                    : 'border-neutral-border bg-white hover:bg-neutral-subtle'}"
                >
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="text-sm font-bold text-neutral-dark truncate">{repo.name}</span>
                      {#if repo.private}
                        <span class="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                          Private
                        </span>
                      {/if}
                    </div>
                    <p class="text-xs text-neutral-secondary truncate mt-0.5">{repo.description || repo.full_name}</p>
                    <p class="text-[11px] font-mono text-neutral-secondary mt-1">
                      branch {repo.default_branch} • auto-detect
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!canCreateProject}
                    title={eligibilityError || undefined}
                    onclick={() => pickGitHubRepo(repo)}
                    class="px-3.5 py-2 rounded-xl text-xs font-bold flex-shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed {selectedRepo?.id === repo.id
                      ? 'bg-brand-red text-white'
                      : 'bg-neutral-dark hover:bg-brand-red text-white'}"
                  >
                    {selectedRepo?.id === repo.id ? 'Terpilih' : 'Import'}
                  </button>
                </div>
              {/each}
            {/if}
          </div>
        </div>
      {:else if sourceTab === 'upload'}
        <div class="space-y-4">
          <div
            role="region"
            aria-label="Area unggah archive project"
            ondragenter={handleArchiveDragEnter}
            ondragover={handleArchiveDragOver}
            ondragleave={handleArchiveDragLeave}
            ondrop={handleArchiveDrop}
            class="p-5 rounded-2xl border-2 border-dashed text-center space-y-3 transition-all {isDraggingArchive
              ? 'border-brand-red bg-brand-red-subtle/50 ring-4 ring-brand-red/10 scale-[1.01]'
              : uploadError
                ? 'border-red-300 bg-brand-red-subtle/20'
                : 'border-neutral-border bg-neutral-subtle/70'}"
          >
            <div class="w-11 h-11 rounded-2xl bg-brand-red-subtle text-brand-red mx-auto flex items-center justify-center">
              <span class="material-symbols-outlined text-[22px]" aria-hidden="true">
                {isDraggingArchive ? 'file_download' : 'upload_file'}
              </span>
            </div>
            <div>
              <h3 class="text-sm font-extrabold text-neutral-dark">
                {isDraggingArchive
                  ? 'Lepaskan file di sini untuk mengunggah'
                  : 'Unggah Archive Project (.zip / .tar.gz / .html)'}
              </h3>
              <p class="text-xs text-neutral-secondary mt-1 leading-relaxed">
                Tarik &amp; lepas (drag &amp; drop) file ke area ini atau pilih file dari perangkat Anda (maks. 25 MB) untuk deploy langsung tanpa GitHub.
              </p>
            </div>
            <div class="flex flex-wrap items-center justify-center gap-2">
              <label
                for="upload-project-file"
                class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-dark hover:bg-brand-red text-white text-xs font-bold cursor-pointer transition-colors"
              >
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">upload_file</span>
                <span>{uploadedFile ? 'Ganti File' : 'Pilih File (.zip)'}</span>
                <input
                  bind:this={uploadInputEl}
                  id="upload-project-file"
                  type="file"
                  accept={PROJECT_ARCHIVE_ACCEPT}
                  onchange={handleBundleFileChange}
                  class="sr-only"
                />
              </label>
              <label
                for="upload-project-folder"
                class="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-neutral-border bg-white hover:border-brand-red hover:text-brand-red text-neutral-dark text-xs font-bold cursor-pointer transition-colors"
              >
                <span class="material-symbols-outlined text-[16px]" aria-hidden="true">folder_open</span>
                <span>{isPackingFolder ? 'Mengemas Folder...' : 'Pilih Folder Langsung'}</span>
                <input
                  bind:this={folderInputEl}
                  id="upload-project-folder"
                  type="file"
                  webkitdirectory
                  multiple
                  onchange={handleFolderChange}
                  class="sr-only"
                />
              </label>
              {#if uploadedFile}
                <button
                  type="button"
                  onclick={clearSelectedArchive}
                  class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-neutral-border bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-xs font-bold text-neutral-dark cursor-pointer transition-colors"
                >
                  <span class="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
                  <span>Hapus File</span>
                </button>
              {/if}
            </div>
            <p class="text-[11px] font-mono text-neutral-secondary">
              Format didukung: .zip, .tar.gz, .tgz, .tar, .html, atau Pilih Folder (otomatis melewati <code class="text-neutral-dark">node_modules</code> &amp; <code class="text-neutral-dark">.git</code>, maks. 25 MB)
            </p>
            {#if folderPackInfo}
              <div class="p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-[11px] font-medium text-sky-900 text-left">
                {folderPackInfo}
              </div>
            {/if}
            {#if uploadError}
              <div role="alert" class="p-2.5 rounded-xl bg-brand-red-subtle border border-red-200 text-xs font-semibold text-red-800 text-left">
                {uploadError}
              </div>
            {/if}
            {#if uploadedFile}
              <div class="mt-2 p-2.5 rounded-xl bg-white border border-emerald-200 text-xs font-mono text-neutral-dark flex items-center justify-between gap-2 text-left">
                <span class="truncate">
                  Terpilih: <strong>{uploadedFile.name}</strong> ({formatArchiveSize(uploadedFile.size)})
                </span>
                <span class="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 text-[10px] font-bold flex-shrink-0">
                  Siap Upload
                </span>
              </div>
            {/if}
          </div>

          <div>
            <label for="upload-artifact-name" class="block text-xs font-bold text-neutral-dark mb-1.5">
              Nama File / Paket (Opsional)
            </label>
            <input
              id="upload-artifact-name"
              type="text"
              bind:value={artifactName}
              placeholder="landing-umkm-v1.zip"
              class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
            />
          </div>
        </div>
      {:else}
        <div class="space-y-3">
          <label for="custom-git-url" class="block text-xs font-bold text-neutral-dark">
            URL Repository Git (HTTPS)
          </label>
          <input
            id="custom-git-url"
            type="url"
            bind:value={repoUrl}
            oninput={handleCustomUrlInput}
            placeholder="https://github.com/username/project-kamu"
            class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          />
          <p class="text-xs text-neutral-secondary leading-relaxed">
            Cocok untuk quick deploy repository publik mana pun tanpa perlu setup OAuth.
          </p>
        </div>
      {/if}
    </section>

    <!-- Right Column: Configure & Deploy -->
    <form
      onsubmit={handleDeploySubmit}
      class="lg:col-span-7 bg-white rounded-3xl border border-neutral-border p-6 sm:p-7 shadow-subtle space-y-6"
      novalidate
    >
      <div class="flex items-center justify-between gap-2 pb-4 border-b border-neutral-border">
        <h2 class="text-lg font-extrabold text-neutral-dark">Konfigurasi Project &amp; Deploy</h2>
        {#if projectName}
          <span class="font-mono text-xs text-neutral-secondary">
            {slugifyName(projectName)}.starship.local
          </span>
        {/if}
      </div>

      {#if eligibilityError}
        <div role="status" class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2.5">
          <div class="flex items-start gap-2.5">
            <span class="material-symbols-outlined text-[18px] text-amber-700 flex-shrink-0" aria-hidden="true">lock</span>
            <div class="leading-relaxed">
              <strong class="block font-extrabold">Deploy &amp; Import Project Terkunci</strong>
              <span>{eligibilityError}</span>
            </div>
          </div>
          {#if onUpgradePlan}
            <div class="pl-7">
              <button
                type="button"
                onclick={onUpgradePlan}
                class="px-3 py-1.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-[11px] font-bold cursor-pointer"
              >
                Cek Saldo &amp; Aktifkan Paket →
              </button>
            </div>
          {/if}
        </div>
      {/if}

      {#if formError}
        <div role="alert" class="p-3.5 rounded-2xl bg-brand-red-subtle border border-red-200 text-xs font-semibold text-red-800 space-y-2.5">
          <div class="flex items-start gap-2.5">
            <span class="material-symbols-outlined text-[18px] flex-shrink-0" aria-hidden="true">error</span>
            <span>{formError}</span>
          </div>
          {#if quotaLimitDetails?.upgrade_required && onUpgradePlan}
            <div class="pl-7 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onclick={onUpgradePlan}
                class="px-3.5 py-1.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-[11px] font-bold cursor-pointer"
              >
                Upgrade ke Paket {quotaLimitDetails.suggested_upgrade_name || 'Menengah'} →
              </button>
            </div>
          {:else if quotaLimitDetails?.addon_allowed && availableAddonPlans.length > 0}
            <div class="pl-7 flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isSubmitting}
                onclick={handleQuickAddonDeploy}
                class="px-3.5 py-1.5 rounded-xl bg-neutral-dark hover:bg-brand-red disabled:opacity-55 text-white text-[11px] font-bold cursor-pointer"
              >
                {isSubmitting
                  ? 'Memproses Add-On...'
                  : `Tambah sebagai Project Add-On (${formatIDR(availableAddonPlans[0].hourly_rate_idr)}/jam)`}
              </button>
            </div>
          {:else if isQuotaLimitError && onUpgradePlan}
            <div class="pl-7">
              <button
                type="button"
                onclick={onUpgradePlan}
                class="px-3 py-1 rounded-lg bg-brand-red hover:bg-brand-red-hover text-white text-[11px] font-bold cursor-pointer"
              >
                Upgrade Paket Hosting →
              </button>
            </div>
          {/if}
        </div>
      {/if}

      {#if showUpgradePrompt && !quotaLimitDetails}
        <div role="status" class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
          <div class="leading-relaxed">
            <strong class="block font-extrabold">
              Kuota Website Paket {activePlanLabel} Penuh ({bundledProjectCount}/{maxBundledWebsites})
            </strong>
            <span>
              Untuk menambah deploy baru melebihi batas {activePlanLabel}, silakan upgrade ke paket <strong>Menengah</strong> (maks. 3 website aktif).
            </span>
          </div>
          {#if onUpgradePlan}
            <button
              type="button"
              onclick={onUpgradePlan}
              class="px-3.5 py-1.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-[11px] font-bold cursor-pointer shrink-0"
            >
              Upgrade ke Menengah →
            </button>
          {/if}
        </div>
      {:else if showAddonSelector}
        <div class="p-4 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <label for="project-addon-plan" class="block text-xs font-extrabold text-neutral-dark">
                Sumber Kuota / Project Add-On
              </label>
              <p class="text-[11px] text-neutral-secondary mt-0.5">
                Kuota bawaan paket {activePlanLabel} ({bundledProjectCount}/{maxBundledWebsites}) sudah penuh. Aktifkan Add-On per 1 app tambahan di luar paket.
              </p>
            </div>
            <span class="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full shrink-0">
              Kuota Bawaan Penuh
            </span>
          </div>

          <select
            id="project-addon-plan"
            bind:value={selectedAddonPlanId}
            class="w-full px-3.5 py-2.5 rounded-xl bg-white border border-neutral-border text-xs font-semibold text-neutral-dark focus:border-brand-red focus:ring-2 focus:ring-brand-red/15"
          >
            <option value="">
              Pilih Project Add-On (kuota bawaan {bundledProjectCount}/{maxBundledWebsites} penuh)
            </option>
            {#each availableAddonPlans as addon (addon.id)}
              <option value={addon.id}>
                {addon.name} • {formatIDR(addon.hourly_rate_idr)}/jam (Cap {formatIDR(addon.monthly_cap_idr)}/bln)
              </option>
            {/each}
          </select>

          {#if selectedAddonPlan}
            <div class="p-3 rounded-xl bg-white border border-neutral-border space-y-2 text-xs">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-bold text-neutral-dark">{selectedAddonPlan.name}</span>
                <span class="font-mono font-bold text-brand-red">
                  {formatIDR(selectedAddonPlan.hourly_rate_idr)}/jam • Maks. {formatIDR(selectedAddonPlan.monthly_cap_idr)}/bln
                </span>
              </div>
              <p class="text-[11px] text-neutral-secondary">{selectedAddonPlan.description}</p>
              <div class="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onclick={() => (addonBillingMode = 'payg')}
                  class="px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer {addonBillingMode === 'payg'
                    ? 'border-brand-red bg-brand-red-subtle/40 text-brand-red'
                    : 'border-neutral-border text-neutral-secondary'}"
                >
                  PAYG ({formatIDR(selectedAddonPlan.hourly_rate_idr)}/jam)
                </button>
                <button
                  type="button"
                  onclick={() => (addonBillingMode = 'monthly')}
                  class="px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer {addonBillingMode === 'monthly'
                    ? 'border-brand-red bg-brand-red-subtle/40 text-brand-red'
                    : 'border-neutral-border text-neutral-secondary'}"
                >
                  Bulanan ({formatIDR(selectedAddonPlan.price_idr)})
                </button>
              </div>
            </div>
          {/if}
        </div>
      {/if}

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="prj-name" class="block text-xs font-bold text-neutral-dark mb-1.5">Nama Project</label>
          <input
            id="prj-name"
            type="text"
            bind:value={projectName}
            placeholder="tokoku-web"
            class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-sm text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          />
        </div>

        <div>
          <label for="prj-branch" class="block text-xs font-bold text-neutral-dark mb-1.5">Production Branch</label>
          <input
            id="prj-branch"
            type="text"
            list="repo-branch-options"
            bind:value={branch}
            placeholder="main"
            class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-sm text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          />
          {#if repoBranches.length > 0}
            <datalist id="repo-branch-options">
              {#each repoBranches as b (b.name)}
                <option value={b.name}></option>
              {/each}
            </datalist>
            <div class="mt-1.5 flex flex-wrap gap-1.5">
              {#each repoBranches as b (b.name)}
                <button
                  type="button"
                  onclick={() => (branch = b.name)}
                  class="px-2 py-0.5 rounded-md font-mono text-[10px] font-bold border cursor-pointer {branch === b.name
                    ? 'bg-neutral-dark text-white border-neutral-dark'
                    : 'bg-neutral-subtle text-neutral-secondary border-neutral-border hover:text-neutral-dark'}"
                >
                  {b.name}
                </button>
              {/each}
            </div>
          {/if}
        </div>
      </div>

      {#if sourceTab !== 'upload'}
        <div>
          <label for="prj-repo" class="block text-xs font-bold text-neutral-dark mb-1.5">Repository URL</label>
          <input
            id="prj-repo"
            type="url"
            bind:value={repoUrl}
            oninput={handleCustomUrlInput}
            placeholder="https://github.com/developer/tokoku-storefront"
            class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          />
        </div>
      {/if}

      <div class="rounded-2xl bg-neutral-subtle border border-neutral-border px-4 py-3 flex items-start gap-2.5">
        <span class="material-symbols-outlined text-[18px] text-emerald-600 flex-shrink-0 mt-0.5" aria-hidden="true">auto_awesome</span>
        <div class="text-xs text-neutral-secondary leading-relaxed">
          <strong class="text-neutral-dark block">Framework &amp; Build Output: Auto-Detect</strong>
          Tidak perlu memilih framework manual. Baik import GitHub, URL Git, maupun upload archive (<code class="font-mono">.zip / .tar.gz / .html</code>) melewati pipeline build otomatis yang sama dengan memeriksa <code class="font-mono">package.json</code>, <code class="font-mono">go.mod</code>, lockfile, atau aset statis.
        </div>
      </div>

      <div class="pt-2 border-t border-neutral-border">
        {#key envResetKey}
          <EnvVarsEditor bind:envVars onValidationChange={(err) => (envHasError = err)} />
        {/key}
      </div>

      <div class="pt-3 border-t border-neutral-border flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onclick={onCancel}
          class="px-5 py-2.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={isSubmitting || !canCreateProject}
          class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 disabled:cursor-not-allowed text-white text-sm font-bold shadow-md shadow-brand-red/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-red"
        >
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">rocket_launch</span>
          <span>
            {isSubmitting
              ? 'Menyimpan & Deploy...'
              : !canCreateProject
                ? 'Aktifkan Paket & Saldo Dahulu'
                : selectedAddonPlan
                  ? `Deploy Add-On (${formatIDR(selectedAddonPlan.hourly_rate_idr)}/jam)`
                  : 'Buat Project & Deploy'}
          </span>
        </button>
      </div>
    </form>
  </div>
</div>
