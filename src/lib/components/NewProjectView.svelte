<script lang="ts">
  import { starshipStore, slugifyName } from '../store.svelte';
  import { FRAMEWORK_META, type Framework, type GitHubRepo } from '../types';
  import EnvVarsEditor from './EnvVarsEditor.svelte';

  let {
    onCancel,
    onDeployed
  }: {
    onCancel: () => void;
    onDeployed: (projectId: string, deploymentId: string) => void;
  } = $props();

  let sourceTab = $state<'github' | 'url'>('github');
  let repoSearch = $state('');
  let selectedRepo = $state<GitHubRepo | null>(null);

  let projectName = $state('');
  let repoUrl = $state('');
  let branch = $state('main');
  let framework = $state<Framework>('nextjs');
  let isPrivateRepo = $state(false);
  let envVars = $state<Record<string, string>>({});
  let envHasError = $state(false);
  let simulateFailure = $state(false);
  let formError = $state('');

  let filteredRepos = $derived(
    starshipStore.githubRepos.filter(
      (r) =>
        r.name.toLowerCase().includes(repoSearch.toLowerCase()) ||
        r.description.toLowerCase().includes(repoSearch.toLowerCase())
    )
  );

  function pickGitHubRepo(repo: GitHubRepo) {
    selectedRepo = repo;
    projectName = repo.name;
    repoUrl = repo.htmlUrl;
    branch = repo.defaultBranch;
    framework = repo.detectedFramework;
    isPrivateRepo = repo.private;
    formError = '';
  }

  function handleCustomUrlInput() {
    selectedRepo = null;
    if (!projectName && repoUrl.includes('github.com/')) {
      const seg = repoUrl.replace(/\.git$/, '').split('/').filter(Boolean).pop();
      if (seg) projectName = slugifyName(seg);
    }
  }

  function handleDeploySubmit(e: SubmitEvent) {
    e.preventDefault();
    formError = '';

    if (envHasError) {
      formError = 'Perbaiki nama Environment Variable yang tidak valid sebelum deploy.';
      return;
    }
    if (!projectName.trim()) {
      formError = 'Nama project wajib diisi.';
      return;
    }
    if (!/^https?:\/\/.+/i.test(repoUrl.trim())) {
      formError = 'URL repository harus diawali http:// atau https:// (contoh: https://github.com/user/app).';
      return;
    }

    const res = starshipStore.createProjectAndDeploy({
      name: projectName,
      repoUrl,
      branch,
      framework,
      envVars,
      isPrivateRepo,
      simulateFailure
    });

    if (res.error) {
      formError = res.error;
      return;
    }

    if (res.project && res.deployment) {
      onDeployed(res.project.id, res.deployment.id);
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
        Import repository dari GitHub atau tempel URL Git, atur framework &amp; env vars, lalu deploy instan.
      </p>
    </div>
  </div>

  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
    <!-- Left Column: Source Picker -->
    <section class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-5">
      <div class="grid grid-cols-2 rounded-2xl bg-neutral-muted p-1 border border-neutral-border" role="tablist" aria-label="Sumber repository">
        <button
          type="button"
          role="tab"
          aria-selected={sourceTab === 'github'}
          onclick={() => (sourceTab = 'github')}
          class="py-2 text-xs font-bold rounded-xl transition-all cursor-pointer {sourceTab === 'github'
            ? 'bg-white text-neutral-dark shadow-sm'
            : 'text-neutral-secondary'}"
        >
          Import GitHub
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
          URL Git Publik
        </button>
      </div>

      {#if sourceTab === 'github'}
        {#if !starshipStore.user?.githubConnected}
          <div class="p-5 rounded-2xl bg-neutral-subtle border border-neutral-border text-center space-y-3">
            <p class="text-sm font-bold text-neutral-dark">Akun GitHub belum terhubung</p>
            <p class="text-xs text-neutral-secondary">
              Hubungkan akun GitHub untuk melihat daftar repository publik &amp; private secara otomatis.
            </p>
            <button
              type="button"
              onclick={() => starshipStore.connectGitHubAccount('developer')}
              class="px-5 py-2.5 rounded-xl bg-neutral-dark hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
            >
              Hubungkan GitHub (@developer)
            </button>
          </div>
        {:else}
          <div class="space-y-3">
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
                    <p class="text-xs text-neutral-secondary truncate mt-0.5">{repo.description}</p>
                    <p class="text-[11px] font-mono text-neutral-secondary mt-1">
                      {FRAMEWORK_META[repo.detectedFramework].label} • {repo.updatedAt}
                    </p>
                  </div>
                  <button
                    type="button"
                    onclick={() => pickGitHubRepo(repo)}
                    class="px-3.5 py-2 rounded-xl text-xs font-bold flex-shrink-0 cursor-pointer {selectedRepo?.id === repo.id
                      ? 'bg-brand-red text-white'
                      : 'bg-neutral-dark hover:bg-brand-red text-white'}"
                  >
                    {selectedRepo?.id === repo.id ? 'Terpilih' : 'Import'}
                  </button>
                </div>
              {/each}
            </div>
          </div>
        {/if}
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
        <h2 class="text-lg font-extrabold text-neutral-dark">Konfigurasi Build &amp; Deploy</h2>
        {#if projectName}
          <span class="font-mono text-xs text-neutral-secondary">
            {slugifyName(projectName)}.starship.id
          </span>
        {/if}
      </div>

      {#if formError}
        <div role="alert" class="p-3.5 rounded-2xl bg-brand-red-subtle border border-red-200 text-xs font-semibold text-red-800 flex items-start gap-2.5">
          <span class="material-symbols-outlined text-[18px] flex-shrink-0" aria-hidden="true">error</span>
          <span>{formError}</span>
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
            bind:value={branch}
            placeholder="main"
            class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-sm text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          />
        </div>
      </div>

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

      <div class="space-y-2">
        <label for="prj-framework" class="block text-xs font-bold text-neutral-dark">Framework Preset</label>
        <select
          id="prj-framework"
          bind:value={framework}
          class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-sm font-semibold text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
        >
          {#each (Object.keys(FRAMEWORK_META) as Framework[]) as fw (fw)}
            <option value={fw}>{FRAMEWORK_META[fw].label} — {FRAMEWORK_META[fw].buildCommand}</option>
          {/each}
        </select>
        <p class="text-xs text-neutral-secondary bg-neutral-subtle border border-neutral-border rounded-xl px-3.5 py-2">
          <strong class="text-neutral-dark">Output dir:</strong> <code class="font-mono">{FRAMEWORK_META[framework].outputDir}</code> — {FRAMEWORK_META[framework].note}
        </p>
      </div>

      <div class="pt-2 border-t border-neutral-border">
        <EnvVarsEditor bind:envVars onValidationChange={(err) => (envHasError = err)} />
      </div>

      <!-- Review helper: simulate failure toggle -->
      <label class="flex items-center gap-2.5 text-xs text-neutral-secondary pt-1 cursor-pointer">
        <input
          type="checkbox"
          bind:checked={simulateFailure}
          class="rounded border-neutral-border text-brand-red focus:ring-brand-red"
        />
        <span>Mode uji review: simulasikan build error agar bisa melihat tampilan error log</span>
      </label>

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
          class="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-sm font-bold shadow-md shadow-brand-red/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-red"
        >
          <span class="material-symbols-outlined text-[18px]" aria-hidden="true">rocket_launch</span>
          <span>Deploy Sekarang</span>
        </button>
      </div>
    </form>
  </div>
</div>
