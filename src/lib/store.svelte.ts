import {
  FRAMEWORK_META,
  isTerminalStatus,
  type BillingState,
  type Deployment,
  type Framework,
  type GitHubRepo,
  type PlanType,
  type Project,
  type User,
  type WorkerNode
} from './types';

const STORAGE_KEY = 'starship_paas_demo_v1';

interface PersistedState {
  user: User | null;
  projects: Project[];
  deployments: Deployment[];
  nodes: WorkerNode[];
  billing: BillingState;
}

const DEFAULT_REPOS: GitHubRepo[] = [
  {
    id: 101,
    name: 'tokoku-storefront',
    fullName: 'developer/tokoku-storefront',
    private: false,
    htmlUrl: 'https://github.com/developer/tokoku-storefront',
    description: 'Etalase e-commerce UMKM dengan Next.js static export & Tailwind',
    defaultBranch: 'main',
    detectedFramework: 'nextjs',
    updatedAt: '2 jam lalu'
  },
  {
    id: 102,
    name: 'landing-kopi-senja',
    fullName: 'developer/landing-kopi-senja',
    private: false,
    htmlUrl: 'https://github.com/developer/landing-kopi-senja',
    description: 'Website profil & menu interaktif berbasis Vite + Svelte 5',
    defaultBranch: 'main',
    detectedFramework: 'svelte',
    updatedAt: 'Kemarin'
  },
  {
    id: 103,
    name: 'internal-admin-portal',
    fullName: 'developer/internal-admin-portal',
    private: true,
    htmlUrl: 'https://github.com/developer/internal-admin-portal',
    description: 'Dashboard internal private repo menggunakan Vite + TypeScript',
    defaultBranch: 'main',
    detectedFramework: 'vite',
    updatedAt: '3 hari lalu'
  },
  {
    id: 104,
    name: 'docs-api-gateway',
    fullName: 'developer/docs-api-gateway',
    private: false,
    htmlUrl: 'https://github.com/developer/docs-api-gateway',
    description: 'Dokumentasi layanan Go + portal web statis',
    defaultBranch: 'main',
    detectedFramework: 'golang',
    updatedAt: '1 minggu lalu'
  },
  {
    id: 105,
    name: 'portofolio-minimal',
    fullName: 'developer/portofolio-minimal',
    private: false,
    htmlUrl: 'https://github.com/developer/portofolio-minimal',
    description: 'Halaman statis HTML/CSS/JS ringan tanpa build step',
    defaultBranch: 'main',
    detectedFramework: 'static',
    updatedAt: '2 minggu lalu'
  }
];

function createSeedState(): PersistedState {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

  return {
    user: null,
    projects: [
      {
        id: 'prj_8a4f2c19',
        userId: 'usr_demo_01',
        name: 'tokoku-storefront',
        slug: 'prj-8a4f2c19',
        repoUrl: 'https://github.com/developer/tokoku-storefront',
        branch: 'main',
        framework: 'nextjs',
        envVars: {
          NEXT_PUBLIC_SITE_NAME: 'TokoKu Indonesia',
          NEXT_PUBLIC_API_URL: 'https://api.tokoku.id/v1',
          STRIPE_PUBLIC_KEY: 'pk_live_sample_redacted_9876'
        },
        liveUrl: 'https://prj-8a4f2c19.starship.id',
        isPrivateRepo: false,
        createdAt: minsAgo(1440),
        updatedAt: minsAgo(18)
      },
      {
        id: 'prj_3d91b7e0',
        userId: 'usr_demo_01',
        name: 'landing-kopi-senja',
        slug: 'prj-3d91b7e0',
        repoUrl: 'https://github.com/developer/landing-kopi-senja',
        branch: 'main',
        framework: 'svelte',
        envVars: {
          VITE_LOCALE: 'id-ID'
        },
        liveUrl: 'https://prj-3d91b7e0.starship.id',
        isPrivateRepo: false,
        createdAt: minsAgo(2880),
        updatedAt: minsAgo(125)
      },
      {
        id: 'prj_5c02e8a4',
        userId: 'usr_demo_01',
        name: 'portofolio-minimal',
        slug: 'prj-5c02e8a4',
        repoUrl: 'https://github.com/developer/portofolio-minimal',
        branch: 'main',
        framework: 'static',
        envVars: {},
        liveUrl: 'https://prj-5c02e8a4.starship.id',
        isPrivateRepo: false,
        createdAt: minsAgo(4320),
        updatedAt: minsAgo(600)
      }
    ],
    deployments: [
      {
        id: 'dpl_9f12a4b8',
        projectId: 'prj_8a4f2c19',
        nodeId: 'starship-worker-01',
        buildId: 'bld_4a8c12f0',
        branch: 'main',
        commitHash: 'c7d8e9f',
        commitMessage: 'feat: optimasi checkout QRIS & katalog produk',
        triggerSource: 'git_push',
        status: 'READY',
        url: 'https://prj-8a4f2c19.starship.id',
        buildLogs: [
          '[10:02:11] Build bld_4a8c12f0 queued for project prj_8a4f2c19',
          '[10:02:11] Cloning https://github.com/developer/tokoku-storefront (branch: main)...',
          '[10:02:13] Checking out commit c7d8e9f...',
          '[10:02:14] Framework resolved: nextjs',
          '[10:02:14] Running npm ci...',
          '[10:02:26] added 312 packages in 12s',
          '[10:02:26] Running npm run build...',
          '[10:02:38] Route (app) / -> static export generated in out/',
          '[10:02:39] Staging site artifacts from out...',
          '[10:02:40] Deployed successfully at https://prj-8a4f2c19.starship.id'
        ].join('\n'),
        buildDurationSeconds: 29,
        createdAt: minsAgo(19),
        updatedAt: minsAgo(18)
      },
      {
        id: 'dpl_6b21e0c3',
        projectId: 'prj_3d91b7e0',
        nodeId: 'starship-worker-02',
        buildId: 'bld_8e19d2a1',
        branch: 'main',
        commitHash: 'a1b2c3d',
        commitMessage: 'style: update daftar menu seasonal & jam buka',
        triggerSource: 'manual',
        status: 'READY',
        url: 'https://prj-3d91b7e0.starship.id',
        buildLogs: [
          '[08:15:02] Build bld_8e19d2a1 queued for project prj_3d91b7e0',
          '[08:15:02] Cloning https://github.com/developer/landing-kopi-senja (branch: main)...',
          '[08:15:04] Framework resolved: svelte',
          '[08:15:05] Running npm ci...',
          '[08:15:14] Running npm run build...',
          '[08:15:19] vite v8.3.4 building for production -> dist/',
          '[08:15:20] Deployed successfully at https://prj-3d91b7e0.starship.id'
        ].join('\n'),
        buildDurationSeconds: 18,
        createdAt: minsAgo(126),
        updatedAt: minsAgo(125)
      },
      {
        id: 'dpl_1e44d5f9',
        projectId: 'prj_5c02e8a4',
        nodeId: 'starship-worker-01',
        buildId: 'bld_0c22f9b3',
        branch: 'main',
        commitHash: '88f1a09',
        commitMessage: 'chore: perbarui CV & link proyek terbaru',
        triggerSource: 'initial',
        status: 'READY',
        url: 'https://prj-5c02e8a4.starship.id',
        buildLogs: [
          '[00:20:04] Build bld_0c22f9b3 queued for project prj_5c02e8a4',
          '[00:20:04] Cloning https://github.com/developer/portofolio-minimal (branch: main)...',
          '[00:20:05] Framework resolved: static',
          '[00:20:06] Staging site artifacts from root (filtering .env* & .git)...',
          '[00:20:06] Deployed successfully at https://prj-5c02e8a4.starship.id'
        ].join('\n'),
        buildDurationSeconds: 2,
        createdAt: minsAgo(601),
        updatedAt: minsAgo(600)
      }
    ],
    nodes: [
      {
        nodeId: 'starship-worker-01',
        role: 'data-plane',
        status: 'HEALTHY',
        isReady: true,
        url: 'http://localhost:8085',
        cpuUsagePercent: 18.4,
        memoryFreeMb: 3120,
        diskFreeMb: 42800,
        activeDeployments: 2,
        activeSitesCount: 2,
        lastHeartbeat: minsAgo(0)
      },
      {
        nodeId: 'starship-worker-02',
        role: 'data-plane',
        status: 'HEALTHY',
        isReady: true,
        url: 'http://localhost:8086',
        cpuUsagePercent: 11.2,
        memoryFreeMb: 3640,
        diskFreeMb: 48200,
        activeDeployments: 1,
        activeSitesCount: 1,
        lastHeartbeat: minsAgo(0)
      }
    ],
    billing: {
      plan: 'hobby',
      buildMinutesUsed: 14,
      buildMinutesLimit: 100,
      bandwidthGb: 4.2,
      bandwidthLimitGb: 50
    }
  };
}

function loadInitialState(): PersistedState {
  if (typeof window === 'undefined') return createSeedState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedState();
    const parsed = JSON.parse(raw) as PersistedState;
    if (!Array.isArray(parsed.projects) || !Array.isArray(parsed.deployments)) {
      return createSeedState();
    }
    // Recover any interrupted builds from a page reload cleanly
    parsed.deployments = parsed.deployments.map((d) =>
      isTerminalStatus(d.status)
        ? d
        : {
            ...d,
            status: 'ERROR',
            errorMessage: 'Simulasi build terputus saat halaman dimuat ulang.',
            buildLogs: `${d.buildLogs}\n[ERROR] Build interrupted on browser reload`
          }
    );
    return parsed;
  } catch {
    return createSeedState();
  }
}

function randomHex(len: number): string {
  const chars = '0123456789abcdef';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function formatClock(): string {
  const d = new Date();
  return d.toTimeString().slice(0, 8);
}

export function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'starship-app';
}

class StarshipStore {
  user = $state<User | null>(null);
  projects = $state<Project[]>([]);
  deployments = $state<Deployment[]>([]);
  nodes = $state<WorkerNode[]>([]);
  billing = $state<BillingState>({
    plan: 'hobby',
    buildMinutesUsed: 14,
    buildMinutesLimit: 100,
    bandwidthGb: 4.2,
    bandwidthLimitGb: 50
  });
  githubRepos = $state<GitHubRepo[]>(DEFAULT_REPOS);
  toast = $state<{ message: string; tone: 'success' | 'error' | 'info' } | null>(null);

  private activeTimers = new Map<string, number[]>();
  private toastTimer: number | null = null;

  constructor() {
    const initial = loadInitialState();
    this.user = initial.user;
    this.projects = initial.projects;
    this.deployments = initial.deployments;
    this.nodes = initial.nodes;
    this.billing = initial.billing;
  }

  private persist() {
    if (typeof window === 'undefined') return;
    try {
      const snapshot: PersistedState = {
        user: this.user,
        projects: this.projects,
        deployments: this.deployments,
        nodes: this.nodes,
        billing: this.billing
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore quota/storage issues in private mode
    }
  }

  notify(message: string, tone: 'success' | 'error' | 'info' = 'info') {
    this.toast = { message, tone };
    if (typeof window !== 'undefined') {
      if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.toast = null;
      }, 3600);
    }
  }

  dismissToast() {
    this.toast = null;
  }

  signInWithGitHub(username = 'developer') {
    const clean = username.trim() || 'developer';
    this.user = {
      id: 'usr_demo_01',
      name: 'Dimas Putra',
      email: `${clean}@users.noreply.github.com`,
      githubUsername: clean,
      githubConnected: true,
      avatarInitials: 'DP'
    };
    this.persist();
    this.notify(`Terhubung ke GitHub (@${clean}). Repo siap di-import!`, 'success');
  }

  signInWithEmail(email: string, name?: string) {
    const cleanEmail = email.trim().toLowerCase();
    const display = name?.trim() || cleanEmail.split('@')[0] || 'Developer';
    const initials = display
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');
    this.user = {
      id: 'usr_demo_01',
      name: display,
      email: cleanEmail,
      githubConnected: false,
      avatarInitials: initials || 'ST'
    };
    this.persist();
    this.notify(`Selamat datang kembali, ${display}!`, 'success');
  }

  connectGitHubAccount(username = 'developer') {
    if (!this.user) return;
    this.user = {
      ...this.user,
      githubConnected: true,
      githubUsername: username
    };
    this.persist();
    this.notify(`Akun GitHub @${username} berhasil dihubungkan.`, 'success');
  }

  signOut() {
    this.user = null;
    this.persist();
    this.notify('Kamu telah keluar dari STARSHIP Portal.', 'info');
  }

  resetDemoData() {
    for (const timers of this.activeTimers.values()) {
      timers.forEach((id) => window.clearTimeout(id));
    }
    this.activeTimers.clear();
    const currentUser = this.user;
    const fresh = createSeedState();
    this.projects = fresh.projects;
    this.deployments = fresh.deployments;
    this.nodes = fresh.nodes;
    this.billing = fresh.billing;
    this.user = currentUser;
    this.persist();
    this.notify('Data demo berhasil di-reset ke kondisi awal.', 'info');
  }

  latestDeploymentFor(projectId: string): Deployment | undefined {
    return this.deployments.find((d) => d.projectId === projectId);
  }

  deploymentsFor(projectId: string): Deployment[] {
    return this.deployments.filter((d) => d.projectId === projectId);
  }

  selectHealthyNode(): WorkerNode | null {
    const eligible = this.nodes
      .filter((n) => n.isReady && (n.status === 'HEALTHY' || n.status === 'ONLINE'))
      .sort((a, b) => a.activeDeployments - b.activeDeployments || a.cpuUsagePercent - b.cpuUsagePercent);
    return eligible[0] ?? null;
  }

  toggleNodeReady(nodeId: string) {
    this.nodes = this.nodes.map((n) => {
      if (n.nodeId !== nodeId) return n;
      const nextReady = !n.isReady;
      return {
        ...n,
        isReady: nextReady,
        status: nextReady ? 'HEALTHY' : 'DEGRADED',
        lastHeartbeat: new Date().toISOString()
      };
    });
    this.persist();
    const target = this.nodes.find((n) => n.nodeId === nodeId);
    if (target) {
      this.notify(
        `${target.nodeId} sekarang ${target.isReady ? 'HEALTHY (/readyz 200)' : 'DEGRADED (/readyz 503)'}.`,
        target.isReady ? 'success' : 'info'
      );
    }
  }

  createProjectAndDeploy(input: {
    name: string;
    repoUrl: string;
    branch: string;
    framework: Framework;
    envVars: Record<string, string>;
    isPrivateRepo?: boolean;
    simulateFailure?: boolean;
  }): { project?: Project; deployment?: Deployment; error?: string } {
    if (
      this.billing.plan === 'hobby' &&
      this.billing.buildMinutesLimit !== null &&
      this.billing.buildMinutesUsed >= this.billing.buildMinutesLimit
    ) {
      return {
        error: 'Kuota 100 menit build paket Hobby telah habis. Upgrade ke Pro untuk melanjutkan deploy.'
      };
    }

    const healthyNode = this.selectHealthyNode();
    if (!healthyNode) {
      return {
        error: 'Tidak ada worker node sehat (semua /readyz 503). Aktifkan kembali salah satu node di tab Worker Nodes.'
      };
    }

    const id = `prj_${randomHex(8)}`;
    const slug = slugifyName(input.name);
    const now = new Date().toISOString();
    const liveUrl = `https://${slug}.starship.id`;

    const project: Project = {
      id,
      userId: this.user?.id ?? 'usr_demo_01',
      name: input.name.trim(),
      slug,
      repoUrl: input.repoUrl.trim(),
      branch: input.branch.trim() || 'main',
      framework: input.framework,
      envVars: { ...input.envVars },
      liveUrl,
      isPrivateRepo: Boolean(input.isPrivateRepo),
      createdAt: now,
      updatedAt: now
    };

    this.projects = [project, ...this.projects];
    const res = this.triggerDeployment(project.id, {
      branch: project.branch,
      triggerSource: 'initial',
      commitMessage: 'chore: initial deployment via STARSHIP',
      simulateFailure: input.simulateFailure
    });

    if (res.error) {
      return { error: res.error };
    }
    return { project, deployment: res.deployment };
  }

  triggerDeployment(
    projectId: string,
    opts?: {
      branch?: string;
      commitHash?: string;
      commitMessage?: string;
      triggerSource?: 'manual' | 'git_push' | 'initial';
      simulateFailure?: boolean;
    }
  ): { deployment?: Deployment; error?: string } {
    const project = this.projects.find((p) => p.id === projectId);
    if (!project) return { error: 'Project tidak ditemukan.' };

    if (
      this.billing.plan === 'hobby' &&
      this.billing.buildMinutesLimit !== null &&
      this.billing.buildMinutesUsed >= this.billing.buildMinutesLimit
    ) {
      return {
        error: 'Kuota 100 menit build paket Hobby sudah penuh. Upgrade paket untuk deploy ulang.'
      };
    }

    const node = this.selectHealthyNode();
    if (!node) {
      return {
        error: '503 Service Unavailable — semua Worker Node sedang DEGRADED/OFFLINE.'
      };
    }

    const depId = `dpl_${randomHex(8)}`;
    const buildId = `bld_${randomHex(8)}`;
    const commitHash = opts?.commitHash || randomHex(7);
    const branch = opts?.branch || project.branch || 'main';
    const now = new Date().toISOString();

    const deployment: Deployment = {
      id: depId,
      projectId: project.id,
      nodeId: node.nodeId,
      buildId,
      branch,
      commitHash,
      commitMessage:
        opts?.commitMessage ||
        (opts?.triggerSource === 'git_push'
          ? 'feat: auto-deploy dari push ke branch ' + branch
          : 'chore: manual redeploy dari STARSHIP Portal'),
      triggerSource: opts?.triggerSource || 'manual',
      status: 'QUEUED',
      buildLogs: `[${formatClock()}] Build ${buildId} queued on ${node.nodeId} (${project.id})`,
      buildDurationSeconds: 0,
      createdAt: now,
      updatedAt: now
    };

    this.deployments = [deployment, ...this.deployments];
    this.bumpNodeDeployCount(node.nodeId, 1);
    this.persist();

    this.runBuildSimulation(deployment, project, Boolean(opts?.simulateFailure));
    return { deployment };
  }

  private runBuildSimulation(deployment: Deployment, project: Project, simulateFailure: boolean) {
    if (typeof window === 'undefined') return;
    const meta = FRAMEWORK_META[project.framework];
    const envKeys = Object.keys(project.envVars);
    const envSummary =
      envKeys.length > 0
        ? `Injecting ${envKeys.length} build env var(s) (${envKeys.join(', ')}) — values redacted`
        : 'No custom env vars configured';

    const appendLine = (line: string, patch?: Partial<Deployment>) => {
      const current = this.deployments.find((d) => d.id === deployment.id);
      if (!current || isTerminalStatus(current.status)) return;
      this.deployments = this.deployments.map((d) =>
        d.id === deployment.id
          ? {
              ...d,
              ...patch,
              buildLogs: `${d.buildLogs}\n[${formatClock()}] ${line}`,
              updatedAt: new Date().toISOString()
            }
          : d
      );
      this.persist();
    };

    const timers: number[] = [];

    timers.push(
      window.setTimeout(() => {
        const authNote = project.isPrivateRepo
          ? 'Using encrypted git_token header (token [REDACTED])'
          : 'Public repository access';
        appendLine(`Cloning ${project.repoUrl} (branch: ${deployment.branch})... ${authNote}`, {
          status: 'BUILDING'
        });
      }, 450)
    );

    timers.push(
      window.setTimeout(() => {
        appendLine(`Checking out commit ${deployment.commitHash}...`);
        appendLine(`Framework resolved: ${project.framework} (${meta.label}) • ${envSummary}`);
      }, 1350)
    );

    if (simulateFailure) {
      timers.push(
        window.setTimeout(() => {
          const errMsg =
            project.framework === 'nextjs'
              ? "nextjs produced '.next' without static 'out/' directory; set output: 'export' in next.config.*"
              : `Build command "${meta.buildCommand}" exited with status 1`;
          this.finishDeployment(deployment.id, project, {
            status: 'ERROR',
            errorMessage: errMsg,
            logLine: `[ERROR] ${errMsg}`,
            durationSec: 12
          });
        }, 2500)
      );
      this.activeTimers.set(deployment.id, timers);
      return;
    }

    timers.push(
      window.setTimeout(() => {
        if (project.framework === 'static') {
          appendLine('Skipping package install for static bundle...');
        } else {
          appendLine(`Running ${meta.buildCommand}...`);
        }
      }, 2200)
    );

    timers.push(
      window.setTimeout(() => {
        appendLine(`Staging artifacts from ${meta.outputDir} (filtering .env* & .git)...`, {
          status: 'DEPLOYING'
        });
      }, 3300)
    );

    timers.push(
      window.setTimeout(() => {
        const durationSec = project.framework === 'static' ? 4 : 24;
        this.finishDeployment(deployment.id, project, {
          status: 'READY',
          url: project.liveUrl,
          logLine: `Deployed successfully at ${project.liveUrl}`,
          durationSec
        });
      }, 4300)
    );

    this.activeTimers.set(deployment.id, timers);
  }

  private finishDeployment(
    deploymentId: string,
    project: Project,
    outcome: {
      status: 'READY' | 'ERROR';
      url?: string;
      errorMessage?: string;
      logLine: string;
      durationSec: number;
    }
  ) {
    const existing = this.deployments.find((d) => d.id === deploymentId);
    if (!existing || isTerminalStatus(existing.status)) return;

    this.clearTimers(deploymentId);
    this.bumpNodeDeployCount(existing.nodeId, -1, outcome.status === 'READY' ? 1 : 0);

    const now = new Date().toISOString();
    this.deployments = this.deployments.map((d) =>
      d.id === deploymentId
        ? {
            ...d,
            status: outcome.status,
            url: outcome.url ?? d.url,
            errorMessage: outcome.errorMessage,
            buildDurationSeconds: outcome.durationSec,
            buildLogs: `${d.buildLogs}\n[${formatClock()}] ${outcome.logLine}`,
            updatedAt: now
          }
        : d
    );

    this.projects = this.projects.map((p) =>
      p.id === project.id ? { ...p, updatedAt: now, liveUrl: outcome.url ?? p.liveUrl } : p
    );

    const minutes = Math.max(1, Math.ceil(outcome.durationSec / 60));
    this.billing = {
      ...this.billing,
      buildMinutesUsed: this.billing.buildMinutesUsed + minutes
    };

    this.persist();
    this.notify(
      outcome.status === 'READY'
        ? `${project.name} live di ${outcome.url}`
        : `Build ${project.name} gagal — cek log error.`,
      outcome.status === 'READY' ? 'success' : 'error'
    );
  }

  cancelDeployment(deploymentId: string) {
    const dep = this.deployments.find((d) => d.id === deploymentId);
    if (!dep || isTerminalStatus(dep.status)) return;

    this.clearTimers(deploymentId);
    this.bumpNodeDeployCount(dep.nodeId, -1);

    this.deployments = this.deployments.map((d) =>
      d.id === deploymentId
        ? {
            ...d,
            status: 'CANCELED',
            errorMessage: 'Build dibatalkan oleh user.',
            buildLogs: `${d.buildLogs}\n[${formatClock()}] [ERROR] build canceled by request`,
            updatedAt: new Date().toISOString()
          }
        : d
    );
    this.persist();
    this.notify('Deployment berhasil dibatalkan (CANCELED).', 'info');
  }

  updateProjectConfig(
    projectId: string,
    patch: { framework: Framework; branch: string; envVars: Record<string, string> }
  ) {
    this.projects = this.projects.map((p) =>
      p.id === projectId
        ? {
            ...p,
            framework: patch.framework,
            branch: patch.branch.trim() || 'main',
            envVars: { ...patch.envVars },
            updatedAt: new Date().toISOString()
          }
        : p
    );
    this.persist();
    this.notify('Konfigurasi & Environment Variables tersimpan (berlaku pada deploy berikutnya).', 'success');
  }

  deleteProject(projectId: string) {
    const active = this.deployments.filter(
      (d) => d.projectId === projectId && !isTerminalStatus(d.status)
    );
    active.forEach((d) => {
      this.clearTimers(d.id);
      this.bumpNodeDeployCount(d.nodeId, -1);
    });

    const hadReadySite = this.deployments.some((d) => d.projectId === projectId && d.status === 'READY');
    if (hadReadySite) {
      this.nodes = this.nodes.map((n, idx) =>
        idx === 0 && n.activeSitesCount > 0 ? { ...n, activeSitesCount: n.activeSitesCount - 1 } : n
      );
    }

    const name = this.projects.find((p) => p.id === projectId)?.name ?? projectId;
    this.projects = this.projects.filter((p) => p.id !== projectId);
    this.deployments = this.deployments.filter((d) => d.projectId !== projectId);
    this.persist();
    this.notify(`Project "${name}" dan file hosting di worker node telah dibersihkan.`, 'info');
  }

  upgradePlan(plan: PlanType) {
    this.billing = {
      ...this.billing,
      plan,
      buildMinutesLimit: plan === 'hobby' ? 100 : null,
      bandwidthLimitGb: plan === 'hobby' ? 50 : plan === 'pro' ? 500 : 2000
    };
    this.persist();
    this.notify(`Paket berhasil diperbarui ke ${plan.toUpperCase()}!`, 'success');
  }

  private bumpNodeDeployCount(nodeId: string, deployDelta: number, siteDelta = 0) {
    this.nodes = this.nodes.map((n) =>
      n.nodeId === nodeId
        ? {
            ...n,
            activeDeployments: Math.max(0, n.activeDeployments + deployDelta),
            activeSitesCount: Math.max(0, n.activeSitesCount + siteDelta),
            lastHeartbeat: new Date().toISOString()
          }
        : n
    );
  }

  private clearTimers(deploymentId: string) {
    const timers = this.activeTimers.get(deploymentId);
    if (timers) {
      timers.forEach((id) => window.clearTimeout(id));
      this.activeTimers.delete(deploymentId);
    }
  }
}

export const starshipStore = new StarshipStore();
