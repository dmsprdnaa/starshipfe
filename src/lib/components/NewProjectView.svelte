<script lang="ts">
  import { onMount } from 'svelte';
  import { starshipStore } from '../store.svelte';
  import {
    parseRepoOwnerAndName,
    slugifyName,
    type GitHubBranch,
    type GitHubRepo
  } from '../types';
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
  let linkCredential = $state('gho_mock_developer_token');
  let isLinkingGitHub = $state(false);
  let uploadedFile = $state<File | null>(null);
  let artifactName = $state('');

  let projectName = $state('');
  let repoUrl = $state('');
  let branch = $state('main');
  let framework = 'auto';
  let envVars = $state<Record<string, string>>({});
  let envHasError = $state(false);
  let formError = $state('');
  let eligibilityError = $derived(starshipStore.hostingEligibilityError);
  let canCreateProject = $derived(starshipStore.canCreateHostingResource);
  let isQuotaLimitError = $derived(
    Boolean(formError) &&
      /(kuota|batas|maks|limit|website|upgrade|saldo|paket|belum aktif)/i.test(formError)
  );
  let isSubmitting = $state(false);

  onMount(() => {
    void loadRepos();
  });

  async function loadRepos() {
    reposError = '';
    const res = await starshipStore.fetchGitHubRepos();
    if (!res.ok) {
      reposError = res.error ?? 'Gagal memuat daftar repository GitHub.';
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

  async function handleLinkGitHub() {
    isLinkingGitHub = true;
    reposError = '';
    const res = await starshipStore.connectGitHubIntegration(linkCredential);
    isLinkingGitHub = false;
    if (!res.ok) {
      reposError = res.error ?? 'Gagal menghubungkan GitHub.';
    }
  }

  async function handleRedirectGitHubConnect() {
    reposError = '';
    const urlRes = await starshipStore.getGitHubOAuthURL('starship_gh_connect');
    if (urlRes.error || !urlRes.url) {
      reposError = urlRes.error ?? 'Gagal mengambil GitHub Auth URL.';
      return;
    }
    if (!urlRes.url.includes('client_id=mock_client_id') && typeof window !== 'undefined') {
      window.location.href = urlRes.url;
      return;
    }
    await handleLinkGitHub();
  }

  function handleBundleFileChange(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    uploadedFile = file;
    if (file) {
      artifactName = file.name;
      if (!projectName.trim()) {
        projectName = slugifyName(file.name.replace(/\.(zip|tar\.gz|tgz|html|js)$/i, ''));
      }
    }
  }

  async function handleDeploySubmit(e: SubmitEvent) {
    e.preventDefault();
    if (isSubmitting) return;
    formError = '';

    if (!starshipStore.canCreateHostingResource) {
      formError = starshipStore.hostingEligibilityError;
      return;
    }

    if (envHasError) {
      formError = 'Perbaiki nama Environment Variable yang tidak valid sebelum deploy.';
      return;
    }
    if (!projectName.trim()) {
      formError = 'Nama project wajib diisi.';
      return;
    }

    if (sourceTab === 'upload') {
      isSubmitting = true;
      const res = await starshipStore.uploadProjectAndDeploy({
        name: projectName,
        framework,
        branch,
        env_vars: envVars,
        file: uploadedFile,
        artifact_name: artifactName || uploadedFile?.name || `${slugifyName(projectName)}.zip`
      });
      isSubmitting = false;

      if (res.project) {
        onDeployed(res.project.id, res.deployment?.id);
        return;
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
      env_vars: envVars
    });
    isSubmitting = false;

    if (res.project) {
      onDeployed(res.project.id, res.deployment?.id);
      return;
    }

    if (res.error) {
      formError = res.error;
    }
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
        Ambil repository dari <code class="font-mono">/api/v1/integrations/github/repos</code> atau tempel URL Git, lalu simpan &amp; deploy lewat Control Plane.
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
              {starshipStore.user?.github_connected ? 'Repository GitHub Akun' : 'Mock / Token GitHub Repos'}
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
            <div class="p-3.5 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-2.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <p class="text-[11px] text-neutral-secondary leading-snug">
                  Hubungkan akun GitHub asli atau tempel PAT (<code class="font-mono">ghp_...</code>):
                </p>
                <button
                  type="button"
                  onclick={handleRedirectGitHubConnect}
                  class="px-3 py-1 rounded-lg bg-brand-red hover:bg-brand-red-hover text-white text-[11px] font-bold cursor-pointer"
                >
                  OAuth GitHub →
                </button>
              </div>
              <div class="flex gap-2">
                <label for="link-gh-input" class="sr-only">Token atau OAuth Code GitHub</label>
                <input
                  id="link-gh-input"
                  type="text"
                  bind:value={linkCredential}
                  placeholder="gho_mock_... / ghp_..."
                  class="flex-1 px-3 py-1.5 rounded-lg bg-white border border-neutral-border font-mono text-xs text-neutral-dark"
                />
                <button
                  type="button"
                  disabled={isLinkingGitHub}
                  onclick={handleLinkGitHub}
                  class="px-3 py-1.5 rounded-lg bg-neutral-dark hover:bg-brand-red text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {isLinkingGitHub ? '...' : 'Tautkan'}
                </button>
              </div>
            </div>
          {/if}

          {#if reposError}
            <div role="alert" class="p-3 rounded-xl bg-brand-red-subtle border border-red-200 text-xs text-red-800">
              {reposError}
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
              <p class="py-6 text-center text-xs text-neutral-secondary">Memuat repository dari Control Plane...</p>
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
                      branch {repo.default_branch} • auto-detect Data Plane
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
          <div class="p-5 rounded-2xl border-2 border-dashed border-neutral-border bg-neutral-subtle/70 text-center space-y-3">
            <div class="w-11 h-11 rounded-2xl bg-brand-red-subtle text-brand-red mx-auto flex items-center justify-center">
              <span class="material-symbols-outlined text-[22px]" aria-hidden="true">upload_file</span>
            </div>
            <div>
              <h3 class="text-sm font-extrabold text-neutral-dark">Unggah Archive Project (.zip / .tar.gz / .html)</h3>
              <p class="text-xs text-neutral-secondary mt-1">
                Dikirim langsung via <code class="font-mono">POST /api/v1/projects/upload</code> (maks 25 MB) untuk deploy tanpa GitHub.
              </p>
            </div>
            <label class="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-neutral-dark hover:bg-brand-red text-white text-xs font-bold cursor-pointer transition-colors">
              <span class="material-symbols-outlined text-[16px]" aria-hidden="true">folder_open</span>
              <span>Pilih File Project</span>
              <input
                id="upload-project-file"
                type="file"
                accept=".zip,.tar,.gz,.tgz,.html,.js"
                onchange={handleBundleFileChange}
                class="sr-only"
              />
            </label>
            {#if uploadedFile}
              <div class="mt-2 p-2.5 rounded-xl bg-white border border-neutral-border text-xs font-mono text-neutral-dark">
                Terpilih: <strong>{uploadedFile.name}</strong> ({Math.max(1, Math.round(uploadedFile.size / 1024))} KB)
              </div>
            {/if}
          </div>

          <div>
            <label for="upload-artifact-name" class="block text-xs font-bold text-neutral-dark mb-1.5">
              Nama File / Paket (Opsional untuk demo)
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
        <div role="alert" class="p-3.5 rounded-2xl bg-brand-red-subtle border border-red-200 text-xs font-semibold text-red-800 space-y-2">
          <div class="flex items-start gap-2.5">
            <span class="material-symbols-outlined text-[18px] flex-shrink-0" aria-hidden="true">error</span>
            <span>{formError}</span>
          </div>
          {#if isQuotaLimitError && onUpgradePlan}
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
          <strong class="text-neutral-dark block">Framework &amp; Build Output: Auto-Detect (Data Plane)</strong>
          Tidak perlu memilih framework manual. Saat build berjalan, Data Plane otomatis memeriksa <code class="font-mono">package.json</code>, <code class="font-mono">go.mod</code>, lockfile, atau aset statis.
        </div>
      </div>

      <div class="pt-2 border-t border-neutral-border">
        <EnvVarsEditor bind:envVars onValidationChange={(err) => (envHasError = err)} />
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
                : 'Buat Project & Deploy'}
          </span>
        </button>
      </div>
    </form>
  </div>
</div>
