export type Framework = 'nextjs' | 'vite' | 'svelte' | 'golang' | 'static';

export type DeploymentStatus =
  | 'QUEUED'
  | 'BUILDING'
  | 'DEPLOYING'
  | 'READY'
  | 'ERROR'
  | 'FAILED'
  | 'CANCELED';

export type PlanType = '' | 'none' | 'hobby' | 'starter' | 'pemula' | 'menengah' | 'pro' | 'team';

export type NodeStatus = 'ONLINE' | 'HEALTHY' | 'DEGRADED' | 'OFFLINE';

export type VPSStatus =
  | 'pending_payment'
  | 'pending'
  | 'creating'
  | 'running'
  | 'stopping'
  | 'stopped'
  | 'rebooting'
  | 'deleting'
  | 'deleted'
  | 'error';

export type VPSAction = 'start' | 'stop' | 'reboot';

export interface APIResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface HealthStatus {
  status: string;
  service: string;
  redis?: string;
  timestamp: string;
}

export interface VPSPlan {
  id: string;
  name: string;
  description: string;
  cores: number;
  memory_mb: number;
  disk_gb: number;
  bandwidth_tb: number;
  price_idr: number;
  hourly_rate_idr?: number;
  monthly_cap_idr?: number;
  popular?: boolean;
}

export interface VPSTemplate {
  id: string;
  label: string;
  template_id: number;
  default_user?: string;
  is_default?: boolean;
  active?: boolean;
  sort_order?: number;
}

export interface VPSInstance {
  id: string;
  user_id: string;
  vmid: number;
  plan_id: string;
  name: string;
  template: string;
  cores: number;
  memory_mb: number;
  disk_gb: number;
  price_idr: number;
  node: string;
  ip_address?: string;
  ssh_keys: string[];
  cloud_init_user?: string;
  ip_config?: string;
  nameserver?: string;
  public_host?: string;
  ssh_port?: number;
  ssh_command?: string;
  billing_mode?: string;
  hourly_rate_idr?: number;
  monthly_cap_idr?: number;
  current_spend_idr?: number;
  hours_billed?: number;
  running_minutes?: number;
  cycle_interval_minutes?: number;
  next_bill_in_minutes?: number;
  last_billed_at?: string;
  billing_period_end?: string;
  suspended_at?: string;
  suspend_reason?: string;
  payment_status: string;
  status: VPSStatus;
  active_job_id?: string;
  active_step?: string;
  last_action?: string;
  attempt?: number;
  last_error?: string;
  created_at: string;
  updated_at: string;
}

export interface VPSOrder {
  id: string;
  user_id: string;
  vps_id: string;
  plan_id: string;
  amount_idr: number;
  payment_method: string;
  payment_status: string;
  created_at: string;
}

export interface PurchaseVPSResult {
  vps: VPSInstance;
  order: VPSOrder;
  job_id?: string;
  stream?: string;
  payment_required?: boolean;
}

export interface User {
  id: string;
  email: string;
  name: string;
  avatar_url: string;
  github_connected: boolean;
  google_connected?: boolean;
  balance_idr: number;
  default_ssh_key?: string;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
  html_url: string;
  description: string;
  default_branch: string;
}

export interface GitHubBranch {
  name: string;
  commit_sha: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  repo_url: string;
  branch: string;
  framework: string;
  source_type?: string;
  artifact_name?: string;
  env_vars: Record<string, string>;
  is_addon?: boolean;
  addon_plan_id?: string;
  billing_mode?: string;
  hourly_rate_idr?: number;
  monthly_cap_idr?: number;
  current_spend_idr?: number;
  hours_billed?: number;
  running_minutes?: number;
  cycle_interval_minutes?: number;
  next_bill_in_minutes?: number;
  last_billed_at?: string;
  billing_period_end?: string;
  status?: string;
  suspended_at?: string;
  suspend_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface ProjectAddonPlan {
  id: string;
  name: string;
  description: string;
  billing_note?: string;
  price_idr: number;
  hourly_rate_idr: number;
  monthly_cap_idr: number;
  cores: number;
  cpu_milli: number;
  memory_mb: number;
  storage_gb: number;
  disk_mb: number;
  popular?: boolean;
}

export interface ProjectQuotaLimitDetails {
  quota_exceeded: boolean;
  current_plan: string;
  current_plan_name: string;
  current_websites: number;
  max_websites: number;
  addon_count: number;
  upgrade_required: boolean;
  suggested_upgrade_plan?: string;
  suggested_upgrade_name?: string;
  addon_allowed: boolean;
  addon_plans?: ProjectAddonPlan[];
}

export interface ProjectDomain {
  id: string;
  project_id: string;
  user_id: string;
  domain: string;
  verification_token: string;
  dns_target: string;
  status: string; // pending_dns | active
  ssl_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface TerminalResult {
  command: string;
  output: string;
  exit_code: number;
  authorized: boolean;
  plan: string;
  cwd?: string;
  container_name?: string;
  mode?: string;
  duration_ms?: number;
}

export type DatabaseEngine = 'postgres' | 'mysql';

export interface DatabaseQuota {
  cpu_milli: number;
  memory_mb: number;
  disk_mb: number;
  max_connections: number;
}

export interface DatabaseAddonPlan {
  id: string;
  name: string;
  description: string;
  price_idr: number;
  hourly_rate_idr: number;
  monthly_cap_idr: number;
  quota: DatabaseQuota;
  popular?: boolean;
}

export interface ManagedDatabase {
  id: string;
  user_id: string;
  project_id?: string;
  name: string;
  engine: DatabaseEngine;
  version: string;
  host: string;
  port: number;
  db_name: string;
  db_user: string;
  db_password?: string;
  connection_uri: string;
  storage_gb: number;
  cpu_milli?: number;
  memory_mb?: number;
  disk_mb?: number;
  max_connections?: number;
  is_addon?: boolean;
  addon_plan_id?: string;
  billing_mode?: string;
  hourly_rate_idr?: number;
  monthly_cap_idr?: number;
  current_spend_idr?: number;
  hours_billed?: number;
  running_minutes?: number;
  cycle_interval_minutes?: number;
  next_bill_in_minutes?: number;
  last_billed_at?: string;
  billing_period_end?: string;
  status: string;
  last_error?: string;
  suspended_at?: string;
  suspended_reason?: string;
  created_at: string;
  updated_at: string;
}

export interface UpdateDatabaseInput {
  name?: string;
  storage_gb?: number;
  cpu_milli?: number;
  memory_mb?: number;
  disk_mb?: number;
  max_connections?: number;
  sync_plan_quota?: boolean;
  addon_plan_id?: string;
  project_id?: string;
}

export interface DatabaseListResult {
  databases: ManagedDatabase[];
  quota_used: number;
  quota_max: number;
  addon_count?: number;
  plan: string;
  plan_quota?: DatabaseQuota;
  addon_plans?: DatabaseAddonPlan[];
}

export interface WhatsAppTopUpRedirect {
  enabled: boolean;
  mode: string;
  whatsapp_number: string;
  whatsapp_url: string;
  message_template: string;
  amount_idr?: number;
  manual_admin_only: boolean;
}

export interface DowngradeProjectCandidate {
  id: string;
  name: string;
  repo_url: string;
  framework: string;
  status?: string;
}

export interface DowngradeDatabaseCandidate {
  id: string;
  name: string;
  engine: DatabaseEngine;
  version: string;
  storage_gb: number;
  project_id?: string;
  status: string;
}

export interface DowngradeSelectionDetails {
  downgrade_required: boolean;
  target_plan: string;
  max_websites: number;
  max_databases: number;
  current_websites: number;
  current_databases: number;
  excess_websites: number;
  excess_databases: number;
  projects: DowngradeProjectCandidate[];
  databases: DowngradeDatabaseCandidate[];
}

export interface SQLColumnSchema {
  name: string;
  type: string;
  primary_key?: boolean;
  nullable: boolean;
  auto_increment?: boolean;
  default_val?: string;
}

export interface SQLTableSummary {
  name: string;
  columns: SQLColumnSchema[];
  row_count: number;
}

export interface DatabaseSchemaResult {
  database: ManagedDatabase;
  engine_mode: string;
  tables: SQLTableSummary[];
}

export interface SQLExecutionResult {
  database_id: string;
  engine: DatabaseEngine;
  engine_mode: string;
  query: string;
  command: string;
  columns: string[];
  rows: unknown[][];
  row_count: number;
  affected_rows: number;
  duration_ms: number;
  message: string;
  tables: SQLTableSummary[];
}

export interface HostingPackage {
  id: string;
  name: string;
  tagline: string;
  category: string;
  price_idr: number;
  hourly_rate_idr: number;
  monthly_cap_idr: number;
  billing_cycle_hours: number;
  ram_mb: number;
  cores: number;
  storage_gb: number;
  max_websites?: number;
  max_databases: number;
  terminal_access: boolean;
  popular?: boolean;
  billing_note?: string;
}

export interface WalletTransaction {
  id: string;
  user_id: string;
  type: string;
  amount_idr: number;
  balance_after: number;
  payment_method: string;
  description: string;
  status: string;
  created_at: string;
}

export interface WalletOverview {
  balance_idr: number;
  transactions: WalletTransaction[];
  manual_topup?: WhatsAppTopUpRedirect;
}

export interface DashboardStats {
  balance_idr: number;
  active_plan: string;
  plan_active?: boolean;
  database_limit: number;
  projects_count: number;
  deployments_count: number;
  databases_count: number;
  vps_count: number;
  vps_running_count: number;
  vps_unpaid_count: number;
}

export interface Deployment {
  id: string;
  project_id: string;
  node_id?: string;
  build_id?: string;
  commit_hash: string;
  branch: string;
  status: DeploymentStatus;
  url?: string;
  build_logs?: string;
  error_code?: string;
  error_message?: string;
  container_deployed?: boolean;
  container_name?: string;
  image_name?: string;
  docker_status?: string;
  /** Folders kept on a persistent volume across redeploys (e.g. "uploads"). */
  persist_paths?: string[];
  build_duration_seconds?: number;
  created_at: string;
  updated_at: string;
}

export interface WorkerNode {
  node_id: string;
  role: string;
  stream?: string;
  status: NodeStatus;
  is_ready: boolean;
  port: string;
  url: string;
  advertise_url?: string;
  cpu_usage_percent: number;
  memory_free_mb: number;
  disk_free_mb: number;
  active_deployments: number;
  active_sites_count: number;
  last_heartbeat: string;
  registered_at: string;
  updated_at: string;
}

export interface NodeListResult {
  nodes: WorkerNode[];
  total: number;
}

export type StreamProduct = 'serverless' | 'vps' | 'dbaas';

export interface StreamRoute {
  id: string;
  product: StreamProduct;
  node_key: string;
  cmd_stream: string;
  evt_stream: string;
  dlq_stream: string;
  worker_group: string;
  panel_group: string;
  is_default: boolean;
  enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateStreamRouteInput {
  product: StreamProduct;
  node_key: string;
  cmd_stream: string;
  evt_stream: string;
  dlq_stream: string;
  worker_group?: string;
  panel_group?: string;
  is_default: boolean;
  enabled?: boolean;
}

export interface UpdateStreamRouteInput {
  product?: StreamProduct;
  node_key?: string;
  cmd_stream?: string;
  evt_stream?: string;
  dlq_stream?: string;
  worker_group?: string;
  panel_group?: string;
  is_default?: boolean;
  enabled?: boolean;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan: PlanType;
  status: string;
  billing_mode?: string;
  hourly_rate_idr?: number;
  cycle_hourly_rate_idr?: number;
  monthly_cap_idr?: number;
  current_spend_idr?: number;
  hours_billed?: number;
  active_seconds?: number;
  running_minutes?: number;
  last_billed_at?: string;
  last_ticked_at?: string;
  current_period_end: string;
  suspended_at?: string;
  suspend_reason?: string;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
}

export interface UsageStats {
  user_id: string;
  bandwidth_bytes: number;
  build_minutes_used: number;
  active_deployments: number;
}

export interface BillingOverview {
  subscription: Subscription;
  usage: UsageStats;
  balance_idr?: number;
  billing_paused?: boolean;
  billing_status?: string;
  manual_topup?: WhatsAppTopUpRedirect;
  running_minutes?: number;
  running_seconds?: number;
  cycle_interval_minutes?: number;
  next_bill_in_minutes?: number;
}

export const FRAMEWORK_META: Record<
  Framework,
  { label: string; buildCommand: string; outputDir: string; note: string }
> = {
  nextjs: {
    label: 'Next.js',
    buildCommand: 'npm run build',
    outputDir: 'out/',
    note: "Menjalankan build Next.js; sistem juga mendukung export statis (output: 'export')."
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
    note: 'Mendukung hasil build SvelteKit atau Vite SPA.'
  },
  golang: {
    label: 'Go Backend / Web',
    buildCommand: 'go build ./...',
    outputDir: '.starship-bin / dist',
    note: 'Mengompilasi project Go beserta aset web yang disertakan.'
  },
  static: {
    label: 'Static HTML / CSS / JS',
    buildCommand: 'Langsung sajikan aset',
    outputDir: 'root / dist / public',
    note: 'Tanpa step build — clone langsung dari Git dan sajikan seketika.'
  }
};

export function getFrameworkMeta(framework: string): {
  label: string;
  buildCommand: string;
  outputDir: string;
  note: string;
} {
  const raw = (framework || '').toLowerCase().trim();
  if (!raw || raw === 'auto') {
    return {
      label: 'Auto-Detect',
      buildCommand: 'Deteksi otomatis (package.json / go.mod / static)',
      outputDir: 'Otomatis oleh sistem',
      note: 'Framework & package manager (npm / pnpm / yarn / go) dideteksi otomatis saat build.'
    };
  }
  const key = raw as Framework;
  if (key in FRAMEWORK_META) {
    return FRAMEWORK_META[key];
  }
  return {
    label: framework || 'Auto-Detect',
    buildCommand: 'auto-detect',
    outputDir: 'dist/ / build/ / out/',
    note: 'Dideteksi otomatis saat build dijalankan.'
  };
}

export function inferFrameworkFromRepo(repo: GitHubRepo): Framework {
  const text = `${repo.name} ${repo.description}`.toLowerCase();
  if (text.includes('next')) return 'nextjs';
  if (text.includes('svelte')) return 'svelte';
  if (text.includes('go') || text.includes('golang')) return 'golang';
  if (text.includes('vite') || text.includes('react') || text.includes('vue')) return 'vite';
  return 'static';
}

export function parseRepoOwnerAndName(input: string): { owner: string; repo: string } | null {
  const cleaned = input
    .trim()
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/^git@github\.com:/i, '')
    .replace(/\.git$/i, '');
  const parts = cleaned.split('/').filter(Boolean);
  if (parts.length < 2) return null;
  return { owner: parts[0], repo: parts[1] };
}

export function slugifyName(name: string): string {
  return (
    name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'starship-app'
  );
}

export function getUserInitials(name?: string, email?: string): string {
  const source = (name || email || 'SS').trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase() || 'SS';
}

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
  'GIT_ASKPASS',
  'NODE_OPTIONS',
  'GOMEMLIMIT',
  'GOMAXPROCS',
  'GOGC',
  'NPM_CONFIG_USERCONFIG'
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

export function isTerminalStatus(status: DeploymentStatus | string): boolean {
  const norm = status.toUpperCase();
  return norm === 'READY' || norm === 'ERROR' || norm === 'FAILED' || norm === 'CANCELED';
}

export function isDeploymentFailed(
  dep?: Pick<Deployment, 'status' | 'docker_status' | 'error_code'> | null
): boolean {
  if (!dep) return false;
  const norm = dep.status.toUpperCase();
  return norm === 'ERROR' || norm === 'FAILED';
}

export function isDeploymentLiveReady(
  dep?: Pick<Deployment, 'status' | 'url' | 'container_deployed'> | null
): boolean {
  if (!dep) return false;
  return (
    dep.status.toUpperCase() === 'READY' &&
    dep.container_deployed === true &&
    Boolean(dep.url?.trim())
  );
}

export function isVPSTransitioning(status: VPSStatus | string): boolean {
  return (
    status === 'pending' ||
    status === 'creating' ||
    status === 'stopping' ||
    status === 'rebooting' ||
    status === 'deleting'
  );
}

export function isDatabaseTransitioning(status: string): boolean {
  const norm = status.toLowerCase();
  return norm === 'provisioning' || norm === 'updating';
}

export function formatIDR(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

export const MAX_PROJECT_ARCHIVE_BYTES = 25 * 1024 * 1024;
export const ALLOWED_ARCHIVE_EXTENSIONS = [
  '.zip',
  '.tar.gz',
  '.tgz',
  '.tar',
  '.html',
  '.htm'
] as const;
export const PROJECT_ARCHIVE_ACCEPT = '.zip,.tar,.gz,.tgz,.html,.htm';
export const MISSING_ARCHIVE_FILE_ERROR =
  'Pilih file archive project (.zip, .tar.gz, .tgz, .tar, atau .html) terlebih dahulu.';

/** Validates client-side archive extension and 25 MB max size before upload. */
export function validateProjectArchiveFile(file: File | null | undefined): string | null {
  if (!file) {
    return MISSING_ARCHIVE_FILE_ERROR;
  }
  const lowerName = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_ARCHIVE_EXTENSIONS.some(
    (ext) => lowerName.endsWith(ext) && lowerName.length > ext.length
  );
  if (!hasAllowedExt) {
    return `Format file "${file.name}" tidak didukung. Gunakan file .zip, .tar.gz, .tgz, .tar, .html, atau .htm.`;
  }
  if (file.size <= 0) {
    return `File "${file.name}" kosong (0 bytes). Pilih file archive project yang valid.`;
  }
  if (file.size > MAX_PROJECT_ARCHIVE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return `Ukuran file "${file.name}" (${sizeMb} MB) melebihi batas maksimal 25 MB.`;
  }
  return null;
}

export function formatArchiveSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export const DEFAULT_HOSTING_PACKAGES: HostingPackage[] = [
  {
    id: 'starter',
    name: 'Starter',
    tagline: 'Cocok untuk project belajar, portofolio, landing page, dan 1 website UMKM.',
    category: 'hosting',
    price_idr: 20000,
    hourly_rate_idr: 28,
    monthly_cap_idr: 20000,
    billing_cycle_hours: 720,
    ram_mb: 512,
    cores: 1,
    storage_gb: 1,
    max_websites: 1,
    max_databases: 2,
    terminal_access: true
  },
  {
    id: 'menengah',
    name: 'Menengah',
    tagline: 'Ideal untuk hingga 3 website fullstack dan aplikasi dengan kuota 5 database.',
    category: 'hosting',
    price_idr: 45000,
    hourly_rate_idr: 63,
    monthly_cap_idr: 45000,
    billing_cycle_hours: 720,
    ram_mb: 2048,
    cores: 2,
    storage_gb: 5,
    max_websites: 3,
    max_databases: 5,
    terminal_access: true,
    popular: true
  },
  {
    id: 'vps_120',
    name: 'Cloud VPS Standard',
    tagline: 'Virtual machine terisolasi dengan akses SSH DNAT publik dan pilihan OS dinamis.',
    category: 'vps',
    price_idr: 120000,
    hourly_rate_idr: 167,
    monthly_cap_idr: 120000,
    billing_cycle_hours: 720,
    ram_mb: 1024,
    cores: 1,
    storage_gb: 15,
    max_websites: 0,
    max_databases: 0,
    terminal_access: true,
    billing_note: 'Bayar via saldo wallet atau per jam (PAYG)'
  }
];

export const DEFAULT_VPS_PLANS: VPSPlan[] = [
  {
    id: 'vps_120',
    name: 'VPS Standard',
    description: '1 vCPU, 1 GB RAM, 15 GB NVMe disk dengan akses SSH DNAT publik dan cap bulanan.',
    cores: 1,
    memory_mb: 1024,
    disk_gb: 15,
    bandwidth_tb: 1,
    price_idr: 120000,
    hourly_rate_idr: 167,
    monthly_cap_idr: 120000,
    popular: true
  }
];

export const DEFAULT_VPS_TEMPLATES: VPSTemplate[] = [
  {
    id: 'debian-13',
    label: 'Debian 13 (Trixie Cloud-Init)',
    template_id: 9010,
    default_user: 'debian',
    is_default: true,
    active: true,
    sort_order: 1
  }
];
