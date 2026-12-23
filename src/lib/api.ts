import type {
  APIResponse,
  AuthResponse,
  BillingOverview,
  CreateStreamRouteInput,
  DashboardStats,
  DatabaseAddonPlan,
  DatabaseEngine,
  DatabaseListResult,
  DatabaseSchemaResult,
  Deployment,
  GitHubBranch,
  GitHubRepo,
  HealthStatus,
  HostingPackage,
  ManagedDatabase,
  NodeListResult,
  PlanType,
  Project,
  ProjectAddonPlan,
  ProjectDomain,
  PurchaseVPSResult,
  SQLExecutionResult,
  StreamRoute,
  TerminalResult,
  UpdateDatabaseInput,
  UpdateStreamRouteInput,
  User,
  VPSAction,
  VPSInstance,
  VPSOrder,
  VPSPlan,
  VPSTemplate,
  WalletOverview,
  WhatsAppTopUpRedirect,
  WorkerNode
} from './types';

export const DEFAULT_CONTROL_PLANE_URL =
  import.meta.env.VITE_CONTROL_PLANE_URL || 'http://localhost:9090';

export class ApiError extends Error {
  status: number;
  data?: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function normalizeBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  return trimmed;
}

async function request<T>(
  baseUrl: string,
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    token?: string | null;
    headers?: Record<string, string>;
    body?: unknown;
  } = {}
): Promise<T> {
  const normalizedBase = normalizeBaseUrl(baseUrl);
  const url = `${normalizedBase}${path}`;

  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(options.headers ?? {})
  };
  if (options.body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body:
        options.body === undefined
          ? undefined
          : isFormData
            ? (options.body as FormData)
            : JSON.stringify(options.body)
    });
  } catch {
    const targetLabel = normalizedBase || window.location.origin;
    throw new ApiError(
      0,
      `Tidak dapat terhubung ke Control Plane (${targetLabel}). Pastikan server Go control-plan berjalan.`
    );
  }

  let payload: APIResponse<T> | null = null;
  try {
    payload = (await response.json()) as APIResponse<T>;
  } catch {
    if (response.status === 502 || response.status === 503 || response.status === 504) {
      throw new ApiError(
        response.status,
        `Server API sedang sibuk atau dalam proses restart (HTTP ${response.status}). Tunggu beberapa detik lalu coba lagi.`
      );
    }
    if (response.status === 413) {
      throw new ApiError(
        response.status,
        'Ukuran file melebihi batas maksimal yang diizinkan server (maks 25 MB).'
      );
    }
    throw new ApiError(
      response.status,
      `Respons server bukan JSON valid (HTTP ${response.status}).`
    );
  }

  if (!response.ok || !payload.success) {
    throw new ApiError(
      response.status,
      payload.error || `Request gagal dengan status HTTP ${response.status}`,
      payload.data
    );
  }

  return payload.data as T;
}

export const controlPlaneApi = {
  checkHealth(baseUrl: string): Promise<HealthStatus> {
    return request<HealthStatus>(baseUrl, '/healthz');
  },

  register(
    baseUrl: string,
    input: { email: string; password: string; name: string }
  ): Promise<AuthResponse> {
    return request<AuthResponse>(baseUrl, '/api/v1/auth/register', {
      method: 'POST',
      body: input
    });
  },

  login(
    baseUrl: string,
    input: { email: string; password: string }
  ): Promise<AuthResponse> {
    return request<AuthResponse>(baseUrl, '/api/v1/auth/login', {
      method: 'POST',
      body: input
    });
  },

  loginWithGitHub(
    baseUrl: string,
    input: { code: string }
  ): Promise<AuthResponse> {
    return request<AuthResponse>(baseUrl, '/api/v1/auth/github', {
      method: 'POST',
      body: input
    });
  },

  getGoogleAuthUrl(
    baseUrl: string,
    state = 'starship_google_oauth'
  ): Promise<{ auth_url: string }> {
    const q = encodeURIComponent(state);
    return request<{ auth_url: string }>(baseUrl, `/api/v1/auth/google/url?state=${q}`);
  },

  loginWithGoogle(
    baseUrl: string,
    input: { code: string }
  ): Promise<AuthResponse> {
    return request<AuthResponse>(baseUrl, '/api/v1/auth/google', {
      method: 'POST',
      body: input
    });
  },

  getMe(baseUrl: string, token: string): Promise<User> {
    return request<User>(baseUrl, '/api/v1/auth/me', { token });
  },

  getProfile(baseUrl: string, token: string): Promise<User> {
    return request<User>(baseUrl, '/api/v1/profile', { token });
  },

  updateProfile(
    baseUrl: string,
    token: string,
    input: {
      name?: string;
      avatar_url?: string;
      default_ssh_key?: string;
      current_password?: string;
      new_password?: string;
    }
  ): Promise<User> {
    return request<User>(baseUrl, '/api/v1/profile', {
      method: 'PATCH',
      token,
      body: input
    });
  },

  getDashboardStats(baseUrl: string, token: string): Promise<DashboardStats> {
    return request<DashboardStats>(baseUrl, '/api/v1/dashboard/stats', { token });
  },

  getGitHubAuthUrl(
    baseUrl: string,
    state = 'starship_oauth_state'
  ): Promise<{ auth_url: string }> {
    const q = encodeURIComponent(state);
    return request<{ auth_url: string }>(
      baseUrl,
      `/api/v1/integrations/github/auth-url?state=${q}`
    );
  },

  exchangeGitHubCallback(
    baseUrl: string,
    code: string,
    token?: string | null
  ): Promise<{ access_token: string; token_type: string }> {
    return request<{ access_token: string; token_type: string }>(
      baseUrl,
      '/api/v1/integrations/github/callback',
      {
        method: 'POST',
        token,
        body: { code }
      }
    );
  },

  listGitHubRepos(
    baseUrl: string,
    token: string,
    githubToken?: string
  ): Promise<GitHubRepo[]> {
    const headers: Record<string, string> = {};
    if (githubToken) headers['X-GitHub-Token'] = githubToken;
    return request<GitHubRepo[]>(baseUrl, '/api/v1/integrations/github/repos', {
      token,
      headers
    });
  },

  listGitHubBranches(
    baseUrl: string,
    token: string,
    owner: string,
    repo: string,
    githubToken?: string
  ): Promise<GitHubBranch[]> {
    const headers: Record<string, string> = {};
    if (githubToken) headers['X-GitHub-Token'] = githubToken;
    return request<GitHubBranch[]>(
      baseUrl,
      `/api/v1/integrations/github/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/branches`,
      { token, headers }
    );
  },

  listProjectPlans(baseUrl: string): Promise<{ plans: ProjectAddonPlan[] }> {
    return request<{ plans: ProjectAddonPlan[] }>(baseUrl, '/api/v1/projects/plans');
  },

  listProjects(baseUrl: string, token: string): Promise<Project[]> {
    return request<Project[]>(baseUrl, '/api/v1/projects', { token });
  },

  createProject(
    baseUrl: string,
    token: string,
    input: {
      name: string;
      repo_url?: string;
      branch?: string;
      framework: string;
      source_type?: string;
      artifact_name?: string;
      env_vars: Record<string, string>;
      addon_plan_id?: string;
      billing_mode?: 'payg' | 'monthly' | string;
    }
  ): Promise<Project> {
    return request<Project>(baseUrl, '/api/v1/projects', {
      method: 'POST',
      token,
      body: input
    });
  },

  uploadProject(
    baseUrl: string,
    token: string,
    input:
      | FormData
      | {
          name: string;
          framework: string;
          branch?: string;
          artifact_name?: string;
          env_vars?: Record<string, string>;
          addon_plan_id?: string;
          billing_mode?: 'payg' | 'monthly' | string;
        }
  ): Promise<Project & { deployment?: Deployment; deploy_error?: string }> {
    return request<Project & { deployment?: Deployment; deploy_error?: string }>(
      baseUrl,
      '/api/v1/projects/upload',
      {
        method: 'POST',
        token,
        body: input
      }
    );
  },

  reuploadProjectArchive(
    baseUrl: string,
    token: string,
    projectId: string,
    formData: FormData
  ): Promise<Project & { deployment?: Deployment; deploy_error?: string }> {
    return request<Project & { deployment?: Deployment; deploy_error?: string }>(
      baseUrl,
      `/api/v1/projects/${encodeURIComponent(projectId)}/upload`,
      {
        method: 'POST',
        token,
        body: formData
      }
    );
  },

  listProjectDomains(baseUrl: string, token: string, projectId: string): Promise<ProjectDomain[]> {
    return request<ProjectDomain[]>(
      baseUrl,
      `/api/v1/projects/${encodeURIComponent(projectId)}/domains`,
      { token }
    );
  },

  addProjectDomain(
    baseUrl: string,
    token: string,
    projectId: string,
    domain: string
  ): Promise<ProjectDomain> {
    return request<ProjectDomain>(
      baseUrl,
      `/api/v1/projects/${encodeURIComponent(projectId)}/domains`,
      {
        method: 'POST',
        token,
        body: { domain }
      }
    );
  },

  verifyProjectDomain(
    baseUrl: string,
    token: string,
    projectId: string,
    domainId: string
  ): Promise<ProjectDomain> {
    return request<ProjectDomain>(
      baseUrl,
      `/api/v1/projects/${encodeURIComponent(projectId)}/domains/${encodeURIComponent(domainId)}/verify`,
      {
        method: 'POST',
        token
      }
    );
  },

  deleteProjectDomain(
    baseUrl: string,
    token: string,
    projectId: string,
    domainId: string
  ): Promise<{ message: string }> {
    return request<{ message: string }>(
      baseUrl,
      `/api/v1/projects/${encodeURIComponent(projectId)}/domains/${encodeURIComponent(domainId)}`,
      {
        method: 'DELETE',
        token
      }
    );
  },

  execProjectTerminal(
    baseUrl: string,
    token: string,
    projectId: string,
    command: string,
    opts?: { cwd?: string; stdin?: string; timeout_seconds?: number }
  ): Promise<TerminalResult> {
    return request<TerminalResult>(
      baseUrl,
      `/api/v1/projects/${encodeURIComponent(projectId)}/terminal`,
      {
        method: 'POST',
        token,
        body: {
          command,
          ...(opts?.cwd ? { cwd: opts.cwd } : {}),
          ...(opts?.stdin ? { stdin: opts.stdin } : {}),
          ...(opts?.timeout_seconds ? { timeout_seconds: opts.timeout_seconds } : {})
        }
      }
    );
  },

  listDatabasePlans(baseUrl: string): Promise<{ plans: DatabaseAddonPlan[] }> {
    return request<{ plans: DatabaseAddonPlan[] }>(baseUrl, '/api/v1/databases/plans');
  },

  listDatabases(baseUrl: string, token: string): Promise<DatabaseListResult> {
    return request<DatabaseListResult>(baseUrl, '/api/v1/databases', { token });
  },

  createDatabase(
    baseUrl: string,
    token: string,
    input: {
      name: string;
      engine: DatabaseEngine;
      version?: string;
      project_id?: string;
      storage_gb?: number;
      cpu_milli?: number;
      memory_mb?: number;
      disk_mb?: number;
      max_connections?: number;
      addon_plan_id?: string;
      billing_mode?: 'payg' | 'monthly' | string;
    }
  ): Promise<ManagedDatabase> {
    return request<ManagedDatabase>(baseUrl, '/api/v1/databases', {
      method: 'POST',
      token,
      body: input
    });
  },

  getDatabase(baseUrl: string, token: string, dbId: string): Promise<ManagedDatabase> {
    return request<ManagedDatabase>(
      baseUrl,
      `/api/v1/databases/${encodeURIComponent(dbId)}`,
      { token }
    );
  },

  updateDatabase(
    baseUrl: string,
    token: string,
    dbId: string,
    input: UpdateDatabaseInput
  ): Promise<ManagedDatabase> {
    return request<ManagedDatabase>(
      baseUrl,
      `/api/v1/databases/${encodeURIComponent(dbId)}`,
      {
        method: 'PATCH',
        token,
        body: input
      }
    );
  },

  attachDatabase(
    baseUrl: string,
    token: string,
    dbId: string,
    projectId: string
  ): Promise<ManagedDatabase> {
    return request<ManagedDatabase>(
      baseUrl,
      `/api/v1/databases/${encodeURIComponent(dbId)}/attach`,
      {
        method: 'POST',
        token,
        body: { project_id: projectId }
      }
    );
  },

  deleteDatabase(
    baseUrl: string,
    token: string,
    dbId: string
  ): Promise<{ message: string }> {
    return request<{ message: string }>(
      baseUrl,
      `/api/v1/databases/${encodeURIComponent(dbId)}`,
      {
        method: 'DELETE',
        token
      }
    );
  },

  getDatabaseSchema(
    baseUrl: string,
    token: string,
    dbId: string
  ): Promise<DatabaseSchemaResult> {
    return request<DatabaseSchemaResult>(
      baseUrl,
      `/api/v1/databases/${encodeURIComponent(dbId)}/schema`,
      { token }
    );
  },

  executeDatabaseSQL(
    baseUrl: string,
    token: string,
    dbId: string,
    query: string
  ): Promise<SQLExecutionResult> {
    return request<SQLExecutionResult>(
      baseUrl,
      `/api/v1/databases/${encodeURIComponent(dbId)}/sql`,
      {
        method: 'POST',
        token,
        body: { query }
      }
    );
  },

  getProject(baseUrl: string, token: string, projectId: string): Promise<Project> {
    return request<Project>(baseUrl, `/api/v1/projects/${encodeURIComponent(projectId)}`, {
      token
    });
  },

  updateProject(
    baseUrl: string,
    token: string,
    projectId: string,
    input: {
      name?: string;
      branch?: string;
      framework?: string;
      env_vars?: Record<string, string>;
    }
  ): Promise<Project> {
    return request<Project>(baseUrl, `/api/v1/projects/${encodeURIComponent(projectId)}`, {
      method: 'PATCH',
      token,
      body: input
    });
  },

  deleteProject(
    baseUrl: string,
    token: string,
    projectId: string
  ): Promise<{ message: string }> {
    return request<{ message: string }>(
      baseUrl,
      `/api/v1/projects/${encodeURIComponent(projectId)}`,
      {
        method: 'DELETE',
        token
      }
    );
  },

  triggerDeployment(
    baseUrl: string,
    token: string,
    projectId: string,
    input: { branch?: string; commit_hash?: string } = {}
  ): Promise<Deployment> {
    return request<Deployment>(
      baseUrl,
      `/api/v1/projects/${encodeURIComponent(projectId)}/deployments`,
      {
        method: 'POST',
        token,
        body: input
      }
    );
  },

  listProjectDeployments(
    baseUrl: string,
    token: string,
    projectId: string
  ): Promise<Deployment[]> {
    return request<Deployment[]>(
      baseUrl,
      `/api/v1/projects/${encodeURIComponent(projectId)}/deployments`,
      { token }
    );
  },

  getDeployment(
    baseUrl: string,
    token: string,
    deploymentId: string
  ): Promise<Deployment> {
    return request<Deployment>(
      baseUrl,
      `/api/v1/deployments/${encodeURIComponent(deploymentId)}`,
      { token }
    );
  },

  cancelDeployment(
    baseUrl: string,
    token: string,
    deploymentId: string
  ): Promise<Deployment> {
    return request<Deployment>(
      baseUrl,
      `/api/v1/deployments/${encodeURIComponent(deploymentId)}/cancel`,
      {
        method: 'POST',
        token
      }
    );
  },

  async listNodes(baseUrl: string): Promise<WorkerNode[]> {
    const res = await request<NodeListResult | WorkerNode[]>(baseUrl, '/api/v1/nodes');
    if (Array.isArray(res)) return res;
    return Array.isArray(res?.nodes) ? res.nodes : [];
  },

  getNode(baseUrl: string, nodeId: string): Promise<WorkerNode> {
    return request<WorkerNode>(
      baseUrl,
      `/api/v1/nodes/${encodeURIComponent(nodeId)}`
    );
  },

  listPackages(baseUrl: string): Promise<HostingPackage[]> {
    return request<HostingPackage[]>(baseUrl, '/api/v1/billing/packages');
  },

  getBilling(baseUrl: string, token: string): Promise<BillingOverview> {
    return request<BillingOverview>(baseUrl, '/api/v1/billing', { token });
  },

  getWallet(baseUrl: string, token: string): Promise<WalletOverview> {
    return request<WalletOverview>(baseUrl, '/api/v1/billing/wallet', { token });
  },

  getWhatsAppTopUpRedirect(
    baseUrl: string,
    token: string,
    input?: { amount_idr?: number; note?: string }
  ): Promise<WhatsAppTopUpRedirect> {
    const params = new URLSearchParams();
    if (input?.amount_idr && input.amount_idr > 0) {
      params.set('amount_idr', String(Math.round(input.amount_idr)));
    }
    if (input?.note?.trim()) {
      params.set('note', input.note.trim());
    }
    const qs = params.toString();
    return request<WhatsAppTopUpRedirect>(
      baseUrl,
      `/api/v1/billing/topup/whatsapp${qs ? `?${qs}` : ''}`,
      { token }
    );
  },

  subscribePackage(
    baseUrl: string,
    token: string,
    plan: PlanType,
    billingMode: 'payg' | 'monthly' = 'payg',
    options?: { keep_project_ids?: string[]; keep_database_ids?: string[] }
  ): Promise<BillingOverview> {
    const body: Record<string, unknown> = { plan, billing_mode: billingMode };
    if (options?.keep_project_ids !== undefined) {
      body.keep_project_ids = options.keep_project_ids;
    }
    if (options?.keep_database_ids !== undefined) {
      body.keep_database_ids = options.keep_database_ids;
    }
    return request<BillingOverview>(baseUrl, '/api/v1/billing/subscribe', {
      method: 'POST',
      token,
      body
    });
  },

  listVPSPlans(
    baseUrl: string
  ): Promise<{ plans: VPSPlan[]; templates: VPSTemplate[] }> {
    return request<{ plans: VPSPlan[]; templates: VPSTemplate[] }>(
      baseUrl,
      '/api/v1/vps/plans'
    );
  },

  listVPSInstances(baseUrl: string, token: string): Promise<VPSInstance[]> {
    return request<VPSInstance[]>(baseUrl, '/api/v1/vps', { token });
  },

  listVPSOrders(baseUrl: string, token: string): Promise<VPSOrder[]> {
    return request<VPSOrder[]>(baseUrl, '/api/v1/vps/orders', { token });
  },

  getVPS(baseUrl: string, token: string, vpsId: string): Promise<VPSInstance> {
    return request<VPSInstance>(
      baseUrl,
      `/api/v1/vps/${encodeURIComponent(vpsId)}`,
      { token }
    );
  },

  purchaseVPS(
    baseUrl: string,
    token: string,
    input: {
      plan_id: string;
      name: string;
      hostname?: string;
      template: string;
      node?: string;
      ssh_keys: string[];
      ssh_public_key?: string;
      cloud_init_user?: string;
      ip_config?: string;
      nameserver?: string;
      payment_method?: string;
      pay_after_create?: boolean;
    }
  ): Promise<PurchaseVPSResult> {
    return request<PurchaseVPSResult>(baseUrl, '/api/v1/vps', {
      method: 'POST',
      token,
      body: input
    });
  },

  payVPS(
    baseUrl: string,
    token: string,
    vpsId: string,
    paymentMethod = 'wallet_balance'
  ): Promise<PurchaseVPSResult> {
    return request<PurchaseVPSResult>(
      baseUrl,
      `/api/v1/vps/${encodeURIComponent(vpsId)}/pay`,
      {
        method: 'POST',
        token,
        body: { payment_method: paymentMethod }
      }
    );
  },

  vpsAction(
    baseUrl: string,
    token: string,
    vpsId: string,
    action: VPSAction
  ): Promise<VPSInstance> {
    return request<VPSInstance>(
      baseUrl,
      `/api/v1/vps/${encodeURIComponent(vpsId)}/actions`,
      {
        method: 'POST',
        token,
        body: { action }
      }
    );
  },

  deleteVPS(
    baseUrl: string,
    token: string,
    vpsId: string
  ): Promise<VPSInstance> {
    return request<VPSInstance>(
      baseUrl,
      `/api/v1/vps/${encodeURIComponent(vpsId)}`,
      {
        method: 'DELETE',
        token
      }
    );
  },

  listStreamRoutes(baseUrl: string, token: string): Promise<StreamRoute[]> {
    return request<StreamRoute[]>(baseUrl, '/api/v1/stream-routes', { token });
  },

  createStreamRoute(
    baseUrl: string,
    token: string,
    input: CreateStreamRouteInput
  ): Promise<StreamRoute> {
    return request<StreamRoute>(baseUrl, '/api/v1/stream-routes', {
      method: 'POST',
      token,
      body: input
    });
  },

  updateStreamRoute(
    baseUrl: string,
    token: string,
    routeId: string,
    input: UpdateStreamRouteInput
  ): Promise<StreamRoute> {
    return request<StreamRoute>(
      baseUrl,
      `/api/v1/stream-routes/${encodeURIComponent(routeId)}`,
      {
        method: 'PATCH',
        token,
        body: input
      }
    );
  },

  deleteStreamRoute(
    baseUrl: string,
    token: string,
    routeId: string
  ): Promise<{ message: string }> {
    return request<{ message: string }>(
      baseUrl,
      `/api/v1/stream-routes/${encodeURIComponent(routeId)}`,
      {
        method: 'DELETE',
        token
      }
    );
  }
};
