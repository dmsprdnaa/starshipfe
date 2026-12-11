export type Framework = 'nextjs' | 'vite' | 'svelte' | 'golang' | 'static';

export type DeploymentStatus =
  | 'QUEUED'
  | 'BUILDING'
  | 'DEPLOYING'
  | 'READY'
  | 'ERROR'
  | 'CANCELED';

export type PlanType = 'hobby' | 'pro' | 'team';

export type NodeStatus = 'ONLINE' | 'HEALTHY' | 'DEGRADED' | 'OFFLINE';

export interface User {
  id: string;
  name: string;
  email: string;
  githubUsername?: string;
  githubConnected: boolean;
  avatarInitials: string;
}

export interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  private: boolean;
  htmlUrl: string;
  description: string;
  defaultBranch: string;
  detectedFramework: Framework;
  updatedAt: string;
}

export interface Project {
  id: string;
  userId: string;
  name: string;
  slug: string;
  repoUrl: string;
  branch: string;
  framework: Framework;
  envVars: Record<string, string>;
  liveUrl: string;
  isPrivateRepo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Deployment {
  id: string;
  projectId: string;
  nodeId: string;
  buildId: string;
  branch: string;
  commitHash: string;
  commitMessage: string;
  triggerSource: 'manual' | 'git_push' | 'initial';
  status: DeploymentStatus;
  url?: string;
  buildLogs: string;
  errorMessage?: string;
  buildDurationSeconds: number;
  createdAt: string;
  updatedAt: string;
}

export interface WorkerNode {
  nodeId: string;
  role: string;
  status: NodeStatus;
  isReady: boolean;
  url: string;
  cpuUsagePercent: number;
  memoryFreeMb: number;
  diskFreeMb: number;
  activeDeployments: number;
  activeSitesCount: number;
  lastHeartbeat: string;
}

export interface BillingState {
  plan: PlanType;
  buildMinutesUsed: number;
  buildMinutesLimit: number | null;
  bandwidthGb: number;
  bandwidthLimitGb: number;
}

export const FRAMEWORK_META: Record<
  Framework,
  { label: string; buildCommand: string; outputDir: string; note: string }
> = {
  nextjs: {
    label: 'Next.js',
    buildCommand: 'npm run build',
    outputDir: 'out/',
    note: "Pastikan next.config.* menyertakan output: 'export' untuk static export."
  },
  vite: {
    label: 'Vite / React / Vue',
    buildCommand: 'npm run build',
    outputDir: 'dist/',
    note: 'Menjalankan npm ci / npm install lalu menyajikan folder dist/.'
  },
  svelte: {
    label: 'Svelte / SvelteKit',
    buildCommand: 'npm run build',
    outputDir: 'build/',
    note: 'Mendukung hasil build SvelteKit static adapter atau Vite SPA.'
  },
  golang: {
    label: 'Go + Static Web',
    buildCommand: 'go build ./...',
    outputDir: 'dist/ / public/',
    note: 'Memverifikasi kompilasi Go dan menyajikan aset web statis.'
  },
  static: {
    label: 'Static HTML / CSS / JS',
    buildCommand: 'Langsung sajikan aset',
    outputDir: 'root / dist / public',
    note: 'Tanpa step build — clone langsung dari Git dan sajikan seketika.'
  }
};

export const RESERVED_ENV_KEYS = new Set([
  'PATH',
  'HOME',
  'USERPROFILE',
  'SHELL',
  'IFS',
  'LD_PRELOAD',
  'LD_LIBRARY_PATH',
  'DYLD_INSERT_LIBRARIES',
  'DYLD_LIBRARY_PATH',
  'GIT_SSH_COMMAND',
  'GIT_EXEC_PATH',
  'GIT_TEMPLATE_DIR',
  'GIT_CONFIG_PARAMETERS',
  'GIT_CONFIG_COUNT',
  'GIT_ASKPASS'
]);

export function validateEnvKey(key: string): string | null {
  const trimmed = key.trim();
  if (!trimmed) return 'Nama key tidak boleh kosong.';
  if (RESERVED_ENV_KEYS.has(trimmed.toUpperCase())) {
    return `Key "${trimmed}" diblokir sistem (reserved environment key).`;
  }
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(trimmed)) {
    return `Key "${trimmed}" harus diawali huruf/underscore dan hanya boleh alfanumerik atau "_".`;
  }
  return null;
}

export function isTerminalStatus(status: DeploymentStatus): boolean {
  return status === 'READY' || status === 'ERROR' || status === 'CANCELED';
}
