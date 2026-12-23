import { ApiError, controlPlaneApi, DEFAULT_CONTROL_PLANE_URL, normalizeBaseUrl } from './api';
import type {
  BillingOverview,
  CreateStreamRouteInput,
  DashboardStats,
  DatabaseAddonPlan,
  DatabaseEngine,
  DatabaseQuota,
  DatabaseSchemaResult,
  Deployment,
  DowngradeSelectionDetails,
  GitHubBranch,
  GitHubRepo,
  HealthStatus,
  HostingPackage,
  ManagedDatabase,
  PlanType,
  Project,
  ProjectAddonPlan,
  ProjectDomain,
  ProjectQuotaLimitDetails,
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
  WalletTransaction,
  WhatsAppTopUpRedirect,
  WorkerNode
} from './types';
import {
  DEFAULT_HOSTING_PACKAGES,
  DEFAULT_VPS_PLANS,
  DEFAULT_VPS_TEMPLATES,
  isDatabaseTransitioning,
  isTerminalStatus,
  isVPSTransitioning,
  MISSING_ARCHIVE_FILE_ERROR,
  validateProjectArchiveFile
} from './types';

const SESSION_KEY = 'starship_session_v1';

interface PersistedSession {
  apiBaseUrl: string;
  token: string | null;
  githubAccessToken: string;
  user: User | null;
}

function loadSession(): PersistedSession {
  if (typeof window === 'undefined') {
    return {
      apiBaseUrl: DEFAULT_CONTROL_PLANE_URL,
      token: null,
      githubAccessToken: '',
      user: null
    };
  }
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) {
      return {
        apiBaseUrl: DEFAULT_CONTROL_PLANE_URL,
        token: null,
        githubAccessToken: '',
        user: null
      };
    }
    const parsed = JSON.parse(raw) as Partial<PersistedSession>;
    return {
      apiBaseUrl:
        typeof parsed.apiBaseUrl === 'string' && parsed.apiBaseUrl.trim() !== ''
          ? normalizeBaseUrl(parsed.apiBaseUrl)
          : DEFAULT_CONTROL_PLANE_URL,
      token: typeof parsed.token === 'string' ? parsed.token : null,
      githubAccessToken: typeof parsed.githubAccessToken === 'string' ? parsed.githubAccessToken : '',
      user: parsed.user ?? null
    };
  } catch {
    return {
      apiBaseUrl: DEFAULT_CONTROL_PLANE_URL,
      token: null,
      githubAccessToken: '',
      user: null
    };
  }
}

class StarShipStore {
  apiBaseUrl = $state<string>(DEFAULT_CONTROL_PLANE_URL);
  token = $state<string | null>(null);
  githubAccessToken = $state<string>('');
  user = $state<User | null>(null);

  healthState = $state<'unknown' | 'checking' | 'online' | 'offline'>('unknown');
  healthInfo = $state<HealthStatus | null>(null);
  healthError = $state<string>('');

  projects = $state<Project[]>([]);
  deploymentsByProject = $state<Record<string, Deployment[]>>({});
  projectDomainsByProject = $state<Record<string, ProjectDomain[]>>({});
  nodes = $state<WorkerNode[]>([]);
  streamRoutes = $state<StreamRoute[]>([]);
  billing = $state<BillingOverview | null>(null);
  manualTopUp = $state<WhatsAppTopUpRedirect | null>(null);
  hostingPackages = $state<HostingPackage[]>(DEFAULT_HOSTING_PACKAGES);
  dashboardStats = $state<DashboardStats | null>(null);
  walletBalance = $state<number>(0);
  walletTransactions = $state<WalletTransaction[]>([]);
  databases = $state<ManagedDatabase[]>([]);
  databaseQuotaUsed = $state<number>(0);
  databaseQuotaMax = $state<number>(0);
  databaseAddonCount = $state<number>(0);
  databasePlanQuota = $state<DatabaseQuota | null>(null);
  databaseAddonPlans = $state<DatabaseAddonPlan[]>([]);
  projectAddonPlans = $state<ProjectAddonPlan[]>([]);
  githubRepos = $state<GitHubRepo[]>([]);
  vpsPlans = $state<VPSPlan[]>(DEFAULT_VPS_PLANS);
  vpsTemplates = $state<VPSTemplate[]>(DEFAULT_VPS_TEMPLATES);
  vpsInstances = $state<VPSInstance[]>([]);
  vpsOrders = $state<VPSOrder[]>([]);

  isBootstrapping = $state<boolean>(false);
  isLoadingDashboard = $state<boolean>(false);
  isLoadingRepos = $state<boolean>(false);
  isLoadingVPS = $state<boolean>(false);
  isLoadingDatabases = $state<boolean>(false);
  isLoadingStreamRoutes = $state<boolean>(false);
  toast = $state<{ message: string; tone: 'success' | 'error' | 'info' } | null>(null);

  private toastTimer: number | null = null;
  private pollTimers = new Map<string, number>();
  private vpsPollTimer: number | null = null;
  private dbPollTimer: number | null = null;

  constructor() {
    const session = loadSession();
    this.apiBaseUrl = session.apiBaseUrl;
    this.token = session.token;
    this.githubAccessToken = session.githubAccessToken;
    this.user = session.user;
  }

  get allDeployments(): Deployment[] {
    const combined: Deployment[] = [];
    for (const list of Object.values(this.deploymentsByProject)) {
      combined.push(...list);
    }
    return combined.sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  get hasActiveHostingPlan(): boolean {
    const sub = this.billing?.subscription;
    if (sub) {
      const plan = (sub.plan || '').trim().toLowerCase();
      return (
        (sub.status || '').trim().toLowerCase() === 'active' &&
        plan !== '' &&
        plan !== 'none' &&
        plan !== 'sub_none' &&
        sub.id !== 'sub_none'
      );
    }
    if (this.dashboardStats) {
      if (this.dashboardStats.plan_active !== undefined) {
        return Boolean(this.dashboardStats.plan_active);
      }
      const ap = (this.dashboardStats.active_plan || '').trim().toLowerCase();
      return ap !== '' && ap !== 'none' && ap !== 'sub_none';
    }
    return false;
  }

  get activeHostingPlan(): string {
    if (!this.hasActiveHostingPlan) return '';
    return (this.billing?.subscription?.plan || this.dashboardStats?.active_plan || '').trim();
  }

  get activeHostingPackage(): HostingPackage | undefined {
    const active = this.activeHostingPlan.toLowerCase();
    if (!active) return undefined;
    return this.hostingPackages.find(
      (pkg) =>
        pkg.id === active ||
        (pkg.id === 'starter' && active === 'pemula') ||
        (pkg.id === 'pemula' && active === 'starter')
    );
  }

  get bundledProjects(): Project[] {
    return this.projects.filter((p) => !p.is_addon);
  }

  get addonProjects(): Project[] {
    return this.projects.filter((p) => Boolean(p.is_addon));
  }

  get hostingProjectMax(): number {
    return this.activeHostingPackage?.max_websites ?? 0;
  }

  get isProjectBundledQuotaFull(): boolean {
    return (
      this.hasActiveHostingPlan &&
      this.hostingProjectMax > 0 &&
      this.bundledProjects.length >= this.hostingProjectMax
    );
  }

  get minimumRequiredBalance(): number {
    const hourly = this.billing?.subscription?.hourly_rate_idr ?? 0;
    return hourly > 0 ? hourly : 1;
  }

  get hasSufficientBalance(): boolean {
    return this.walletBalance > 0 && this.walletBalance >= this.minimumRequiredBalance;
  }

  get isAccountSuspended(): boolean {
    const subStatus = (this.billing?.subscription?.status || '').trim().toLowerCase();
    if (subStatus === 'suspended') return true;
    return (
      this.projects.some((p) => (p.status || '').toLowerCase() === 'suspended') ||
      this.databases.some((d) => (d.status || '').toLowerCase() === 'suspended') ||
      this.vpsInstances.some(
        (v) => Boolean(v.suspended_at) && !String(v.suspended_at).startsWith('0001-01-01')
      )
    );
  }

  get suspensionDeadline(): {
    suspendedAt?: string;
    deadline?: Date;
    reason?: string;
    remainingText: string;
  } | null {
    const candidates: Array<{ at: string; reason?: string }> = [];
    const sub = this.billing?.subscription;
    if (sub?.status?.toLowerCase() === 'suspended' && sub.suspended_at && !sub.suspended_at.startsWith('0001-01-01')) {
      candidates.push({ at: sub.suspended_at, reason: sub.suspend_reason });
    }
    for (const p of this.projects) {
      if (p.suspended_at && !p.suspended_at.startsWith('0001-01-01')) {
        candidates.push({ at: p.suspended_at, reason: p.suspend_reason });
      }
    }
    for (const d of this.databases) {
      if (d.suspended_at && !d.suspended_at.startsWith('0001-01-01')) {
        candidates.push({ at: d.suspended_at, reason: d.suspended_reason });
      }
    }
    for (const v of this.vpsInstances) {
      if (v.suspended_at && !v.suspended_at.startsWith('0001-01-01')) {
        candidates.push({ at: v.suspended_at, reason: v.suspend_reason });
      }
    }
    if (candidates.length === 0) {
      if (!this.isAccountSuspended) return null;
      return {
        reason: sub?.suspend_reason || 'Saldo habis — layanan di-suspend sementara',
        remainingText: 'maksimal 3 hari (72 jam) sejak suspend'
      };
    }
    candidates.sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
    const earliest = candidates[0];
    const suspendedMs = new Date(earliest.at).getTime();
    const deadlineMs = suspendedMs + 72 * 3600 * 1000;
    const diffMs = deadlineMs - Date.now();
    let remainingText = 'batas waktu 3 hari telah lewat — segera isi saldo';
    if (diffMs > 0) {
      const totalMins = Math.floor(diffMs / 60_000);
      const days = Math.floor(totalMins / (24 * 60));
      const hours = Math.floor((totalMins % (24 * 60)) / 60);
      const mins = totalMins % 60;
      if (days > 0) {
        remainingText = `${days} hari ${hours} jam lagi`;
      } else if (hours > 0) {
        remainingText = `${hours} jam ${mins} menit lagi`;
      } else {
        remainingText = `${Math.max(1, mins)} menit lagi`;
      }
    }
    return {
      suspendedAt: earliest.at,
      deadline: new Date(deadlineMs),
      reason: earliest.reason,
      remainingText
    };
  }

  get canCreateHostingResource(): boolean {
    return this.hasActiveHostingPlan && this.hasSufficientBalance;
  }

  get hostingEligibilityError(): string {
    if (this.billing?.subscription?.status?.toLowerCase() === 'suspended') {
      const dl = this.suspensionDeadline;
      return `Paket hosting sedang di-suspend karena saldo habis. Isi saldo via WhatsApp Admin (${dl?.remainingText || 'maks. 3 hari'}) agar layanan aktif kembali dan tidak terhapus otomatis.`;
    }
    if (!this.hasActiveHostingPlan) {
      if (this.walletBalance <= 0) {
        return 'Saldo akun masih Rp 0 dan belum ada paket hosting aktif. Pastikan saldo terisi lalu pilih & aktifkan paket (Starter atau Menengah) di menu Saldo & Paket.';
      }
      return 'Paket hosting belum aktif. Pilih dan aktifkan paket (Starter atau Menengah) di menu Saldo & Paket sebelum membuat project atau database.';
    }
    if (!this.hasSufficientBalance) {
      const min = this.minimumRequiredBalance;
      return min > 1
        ? `Saldo tidak mencukupi (tersedia Rp ${this.walletBalance.toLocaleString('id-ID')}, minimal Rp ${min.toLocaleString('id-ID')}). Pastikan saldo terisi terlebih dahulu di menu Saldo & Paket.`
        : 'Saldo akun masih Rp 0. Pastikan saldo terisi terlebih dahulu di menu Saldo & Paket sebelum membuat project atau database.';
    }
    return '';
  }

  private persistSession() {
    if (typeof window === 'undefined') return;
    try {
      const payload: PersistedSession = {
        apiBaseUrl: this.apiBaseUrl,
        token: this.token,
        githubAccessToken: this.githubAccessToken,
        user: this.user
      };
      window.localStorage.setItem(SESSION_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage failures in private browsing
    }
  }

  notify(message: string, tone: 'success' | 'error' | 'info' = 'info') {
    this.toast = { message, tone };
    if (typeof window !== 'undefined') {
      if (this.toastTimer !== null) window.clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.toast = null;
      }, 4200);
    }
  }

  dismissToast() {
    this.toast = null;
  }

  async setApiBaseUrl(nextUrl: string): Promise<boolean> {
    this.apiBaseUrl = normalizeBaseUrl(nextUrl || DEFAULT_CONTROL_PLANE_URL);
    this.persistSession();
    return this.checkHealth();
  }

  async checkHealth(): Promise<boolean> {
    this.healthState = 'checking';
    this.healthError = '';
    try {
      const data = await controlPlaneApi.checkHealth(this.apiBaseUrl);
      this.healthInfo = data;
      this.healthState = 'online';
      return true;
    } catch (err) {
      this.healthInfo = null;
      this.healthState = 'offline';
      this.healthError = err instanceof Error ? err.message : 'Server layanan tidak merespons.';
      return false;
    }
  }

  async bootstrap(): Promise<void> {
    if (this.isBootstrapping) return;
    this.isBootstrapping = true;
    try {
      await Promise.allSettled([
        this.checkHealth(),
        this.refreshVPSPlans(),
        this.refreshPackages(),
        this.refreshDatabasePlans()
      ]);
      if (this.token) {
        try {
          const me = await controlPlaneApi.getMe(this.apiBaseUrl, this.token);
          this.user = me;
          this.walletBalance = me.balance_idr ?? 0;
          this.persistSession();
          await this.refreshDashboard();
        } catch (err) {
          if (err instanceof ApiError && (err.status === 401 || err.status === 404)) {
            this.clearAuthState();
            this.notify(
              'Sesi login sudah tidak valid. Silakan masuk kembali.',
              'info'
            );
          }
        }
      }
    } finally {
      this.isBootstrapping = false;
    }
  }

  private clearAuthState() {
    this.stopAllPollers();
    this.token = null;
    this.user = null;
    this.githubAccessToken = '';
    this.projects = [];
    this.deploymentsByProject = {};
    this.projectDomainsByProject = {};
    this.billing = null;
    this.manualTopUp = null;
    this.dashboardStats = null;
    this.walletBalance = 0;
    this.walletTransactions = [];
    this.databases = [];
    this.databaseQuotaUsed = 0;
    this.databaseQuotaMax = 0;
    this.databaseAddonCount = 0;
    this.databasePlanQuota = null;
    this.streamRoutes = [];
    this.githubRepos = [];
    this.vpsInstances = [];
    this.vpsOrders = [];
    this.persistSession();
  }

  async signUpWithEmail(input: {
    email: string;
    password: string;
    name: string;
  }): Promise<{ ok: boolean; error?: string }> {
    try {
      const auth = await controlPlaneApi.register(this.apiBaseUrl, input);
      this.token = auth.token;
      this.user = auth.user;
      this.walletBalance = auth.user.balance_idr ?? 0;
      this.githubAccessToken = '';
      this.persistSession();
      this.notify(`Akun StarShip terdaftar: ${auth.user.name}`, 'success');
      await this.refreshDashboard();
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Registrasi gagal.';
      return { ok: false, error: msg };
    }
  }

  async signInWithEmail(input: {
    email: string;
    password: string;
  }): Promise<{ ok: boolean; error?: string }> {
    try {
      const auth = await controlPlaneApi.login(this.apiBaseUrl, input);
      this.token = auth.token;
      this.user = auth.user;
      this.walletBalance = auth.user.balance_idr ?? 0;
      this.githubAccessToken = '';
      this.persistSession();
      this.notify(`Selamat datang kembali, ${auth.user.name}!`, 'success');
      await this.refreshDashboard();
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login gagal.';
      return { ok: false, error: msg };
    }
  }

  async signInWithGitHub(input: {
    code: string;
  }): Promise<{ ok: boolean; error?: string }> {
    try {
      const auth = await controlPlaneApi.loginWithGitHub(this.apiBaseUrl, input);
      this.token = auth.token;
      this.user = auth.user;
      this.walletBalance = auth.user.balance_idr ?? 0;
      this.githubAccessToken = '';
      this.persistSession();
      this.notify(`Terhubung via GitHub sebagai ${auth.user.name}!`, 'success');
      await this.refreshDashboard();
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'GitHub login gagal.';
      return { ok: false, error: msg };
    }
  }

  async getGoogleOAuthURL(state = 'starship_google_oauth'): Promise<{ url?: string; error?: string }> {
    try {
      const res = await controlPlaneApi.getGoogleAuthUrl(this.apiBaseUrl, state);
      return { url: res.auth_url };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Gagal mengambil Google Auth URL.' };
    }
  }

  async signInWithGoogle(input: { code: string }): Promise<{ ok: boolean; error?: string }> {
    try {
      const auth = await controlPlaneApi.loginWithGoogle(this.apiBaseUrl, input);
      this.token = auth.token;
      this.user = auth.user;
      this.walletBalance = auth.user.balance_idr ?? 0;
      this.githubAccessToken = '';
      this.persistSession();
      this.notify(`Terhubung via Google sebagai ${auth.user.name}!`, 'success');
      await this.refreshDashboard();
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google login gagal.';
      return { ok: false, error: msg };
    }
  }

  async refreshProfile(): Promise<User | null> {
    if (!this.token) return null;
    try {
      const profile = await controlPlaneApi.getProfile(this.apiBaseUrl, this.token);
      this.user = profile;
      this.persistSession();
      return profile;
    } catch {
      return this.user;
    }
  }

  async updateProfile(input: {
    name?: string;
    avatar_url?: string;
    default_ssh_key?: string;
    current_password?: string;
    new_password?: string;
  }): Promise<{ ok: boolean; error?: string }> {
    if (!this.token) return { ok: false, error: 'Sesi login tidak ditemukan.' };
    try {
      const updated = await controlPlaneApi.updateProfile(this.apiBaseUrl, this.token, input);
      this.user = updated;
      this.persistSession();
      this.notify('Profil & keamanan akun berhasil diperbarui.', 'success');
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui profil.';
      this.notify(msg, 'error');
      return { ok: false, error: msg };
    }
  }

  async getGitHubOAuthURL(state = 'starship_gh_login'): Promise<{ url?: string; error?: string }> {
    try {
      const res = await controlPlaneApi.getGitHubAuthUrl(this.apiBaseUrl, state);
      return { url: res.auth_url };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Gagal mengambil Auth URL.' };
    }
  }

  async handleOAuthRedirectCallback(): Promise<{
    handled: boolean;
    page?: 'login' | 'dashboard';
    tab?: 'overview' | 'projects';
    error?: string;
  }> {
    if (typeof window === 'undefined' || !window.location.search) {
      return { handled: false };
    }
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state') ?? '';
    const oauthError = params.get('error');
    const oauthErrorDesc = params.get('error_description');

    if (!code && !oauthError) {
      return { handled: false };
    }

    // Clear one-time OAuth query parameters immediately so refreshes won't re-submit them
    const cleanTarget =
      state === 'starship_gh_connect'
        ? '#/dashboard/projects'
        : oauthError
          ? '#/login'
          : '#/dashboard';
    window.history.replaceState({}, document.title, `${window.location.pathname}${cleanTarget}`);

    if (oauthError) {
      const msg = oauthErrorDesc || `Otorisasi OAuth ditolak (${oauthError}).`;
      this.notify(msg, 'error');
      return { handled: true, page: 'login', error: msg };
    }

    if (!code) {
      return { handled: false };
    }

    if (state === 'starship_gh_connect' && this.token) {
      const res = await this.connectGitHubIntegration(code);
      if (!res.ok) {
        const msg = res.error || 'Gagal menghubungkan akun GitHub.';
        this.notify(msg, 'error');
        return { handled: true, page: 'dashboard', tab: 'projects', error: msg };
      }
      return { handled: true, page: 'dashboard', tab: 'projects' };
    }

    if (state.startsWith('starship_google')) {
      const res = await this.signInWithGoogle({ code });
      if (!res.ok) {
        const msg = res.error || 'Autentikasi Google OAuth gagal.';
        this.notify(msg, 'error');
        return { handled: true, page: 'login', error: msg };
      }
      return { handled: true, page: 'dashboard', tab: 'overview' };
    }

    const res = await this.signInWithGitHub({ code });
    if (!res.ok) {
      const msg = res.error || 'Autentikasi GitHub OAuth gagal.';
      this.notify(msg, 'error');
      return { handled: true, page: 'login', error: msg };
    }
    return { handled: true, page: 'dashboard', tab: 'overview' };
  }

  async connectGitHubIntegration(code: string): Promise<{ ok: boolean; error?: string }> {
    const clean = code.trim();
    if (!clean) return { ok: false, error: 'Masukkan GitHub OAuth code yang valid.' };
    try {
      const res = await controlPlaneApi.exchangeGitHubCallback(
        this.apiBaseUrl,
        clean,
        this.token
      );
      this.githubAccessToken = res.access_token;
      this.persistSession();
      if (this.token) {
        this.user = await controlPlaneApi.getMe(this.apiBaseUrl, this.token);
      }
      await this.fetchGitHubRepos();
      this.notify('Integrasi GitHub berhasil terhubung.', 'success');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Gagal menghubungkan GitHub.' };
    }
  }

  signOut() {
    this.clearAuthState();
    this.notify('Kamu telah keluar dari StarShip.', 'info');
  }

  latestDeploymentFor(projectId: string): Deployment | undefined {
    return this.deploymentsByProject[projectId]?.[0];
  }

  deploymentsFor(projectId: string): Deployment[] {
    return this.deploymentsByProject[projectId] ?? [];
  }

  async refreshPackages(): Promise<void> {
    try {
      const [pkgs, prjPlans] = await Promise.allSettled([
        controlPlaneApi.listPackages(this.apiBaseUrl),
        controlPlaneApi.listProjectPlans(this.apiBaseUrl)
      ]);
      if (pkgs.status === 'fulfilled' && pkgs.value?.length) {
        this.hostingPackages = pkgs.value;
      }
      if (prjPlans.status === 'fulfilled' && prjPlans.value?.plans?.length) {
        this.projectAddonPlans = prjPlans.value.plans;
      }
    } catch {
      // Fallback to static package catalog when offline
    }
  }

  async refreshDashboard(): Promise<void> {
    if (!this.token) return;
    this.isLoadingDashboard = true;
    try {
      const [
        projectsRes,
        billingRes,
        vpsRes,
        ordersRes,
        plansRes,
        packagesRes,
        projectPlansRes,
        statsRes,
        walletRes,
        dbRes
      ] = await Promise.allSettled([
        controlPlaneApi.listProjects(this.apiBaseUrl, this.token),
        controlPlaneApi.getBilling(this.apiBaseUrl, this.token),
        controlPlaneApi.listVPSInstances(this.apiBaseUrl, this.token),
        controlPlaneApi.listVPSOrders(this.apiBaseUrl, this.token),
        controlPlaneApi.listVPSPlans(this.apiBaseUrl),
        controlPlaneApi.listPackages(this.apiBaseUrl),
        controlPlaneApi.listProjectPlans(this.apiBaseUrl),
        controlPlaneApi.getDashboardStats(this.apiBaseUrl, this.token),
        controlPlaneApi.getWallet(this.apiBaseUrl, this.token),
        controlPlaneApi.listDatabases(this.apiBaseUrl, this.token)
      ]);

      if (projectsRes.status === 'fulfilled') {
        this.projects = projectsRes.value ?? [];
      } else if (projectsRes.reason instanceof ApiError && projectsRes.reason.status === 401) {
        this.clearAuthState();
        this.notify('Token sesi kedaluwarsa. Silakan login ulang.', 'error');
        return;
      }

      if (billingRes.status === 'fulfilled') {
        this.billing = billingRes.value;
        if (typeof billingRes.value.balance_idr === 'number') {
          this.walletBalance = billingRes.value.balance_idr;
        }
        if (billingRes.value.manual_topup) {
          this.manualTopUp = billingRes.value.manual_topup;
        }
      }
      if (vpsRes.status === 'fulfilled') {
        this.vpsInstances = vpsRes.value ?? [];
        this.syncVPSPolling();
      }
      if (ordersRes.status === 'fulfilled') {
        this.vpsOrders = ordersRes.value ?? [];
      }
      if (plansRes.status === 'fulfilled') {
        if (plansRes.value.plans?.length) this.vpsPlans = plansRes.value.plans;
        if (plansRes.value.templates?.length) this.vpsTemplates = plansRes.value.templates;
      }
      if (packagesRes.status === 'fulfilled' && packagesRes.value?.length) {
        this.hostingPackages = packagesRes.value;
      }
      if (projectPlansRes.status === 'fulfilled' && projectPlansRes.value?.plans?.length) {
        this.projectAddonPlans = projectPlansRes.value.plans;
      }
      if (statsRes.status === 'fulfilled') {
        this.dashboardStats = statsRes.value;
        this.walletBalance = statsRes.value.balance_idr;
      }
      if (walletRes.status === 'fulfilled') {
        this.walletBalance = walletRes.value.balance_idr;
        this.walletTransactions = walletRes.value.transactions ?? [];
        if (walletRes.value.manual_topup) {
          this.manualTopUp = walletRes.value.manual_topup;
        }
      }
      if (dbRes.status === 'fulfilled') {
        this.databases = dbRes.value.databases ?? [];
        this.databaseQuotaUsed = dbRes.value.quota_used;
        this.databaseQuotaMax = dbRes.value.quota_max;
        this.databaseAddonCount = dbRes.value.addon_count ?? 0;
        this.databasePlanQuota = dbRes.value.plan_quota ?? null;
        if (dbRes.value.addon_plans?.length) {
          this.databaseAddonPlans = dbRes.value.addon_plans;
        }
      }

      if (this.projects.length > 0) {
        await Promise.allSettled(
          this.projects.map((p) => this.fetchProjectDeployments(p.id))
        );
      }
    } finally {
      this.isLoadingDashboard = false;
    }
  }

  async refreshNodes(): Promise<void> {
    try {
      this.nodes = await controlPlaneApi.listNodes(this.apiBaseUrl);
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal mengambil daftar worker node.', 'error');
    }
  }

  async refreshNode(nodeId: string): Promise<WorkerNode | null> {
    try {
      const node = await controlPlaneApi.getNode(this.apiBaseUrl, nodeId);
      const exists = this.nodes.some(
        (n) => n.node_id === node.node_id && (n.stream ?? '') === (node.stream ?? '')
      );
      this.nodes = exists
        ? this.nodes.map((n) =>
            n.node_id === node.node_id && (n.stream ?? '') === (node.stream ?? '') ? node : n
          )
        : [node, ...this.nodes];
      return node;
    } catch {
      return null;
    }
  }

  async refreshStreamRoutes(): Promise<void> {
    if (!this.token) return;
    this.isLoadingStreamRoutes = true;
    try {
      this.streamRoutes = (await controlPlaneApi.listStreamRoutes(this.apiBaseUrl, this.token)) ?? [];
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal memuat daftar stream route.', 'error');
    } finally {
      this.isLoadingStreamRoutes = false;
    }
  }

  async createStreamRoute(
    input: CreateStreamRouteInput
  ): Promise<{ route?: StreamRoute; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const route = await controlPlaneApi.createStreamRoute(this.apiBaseUrl, this.token, input);
      await this.refreshStreamRoutes();
      this.notify(`Stream route "${route.product}:${route.node_key}" berhasil disimpan.`, 'success');
      return { route };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan stream route.';
      return { error: msg };
    }
  }

  async updateStreamRoute(
    routeId: string,
    input: UpdateStreamRouteInput
  ): Promise<{ route?: StreamRoute; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const route = await controlPlaneApi.updateStreamRoute(
        this.apiBaseUrl,
        this.token,
        routeId,
        input
      );
      this.streamRoutes = this.streamRoutes.map((r) => (r.id === route.id ? route : r));
      if (input.is_default) {
        await this.refreshStreamRoutes();
      }
      this.notify(`Stream route "${route.node_key}" diperbarui.`, 'success');
      return { route };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui stream route.';
      return { error: msg };
    }
  }

  async deleteStreamRoute(routeId: string): Promise<void> {
    if (!this.token) return;
    try {
      await controlPlaneApi.deleteStreamRoute(this.apiBaseUrl, this.token, routeId);
      this.streamRoutes = this.streamRoutes.filter((r) => r.id !== routeId);
      this.notify('Stream route berhasil dihapus.', 'success');
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal menghapus stream route.', 'error');
    }
  }

  async refreshBilling(): Promise<void> {
    if (!this.token) return;
    try {
      const b = await controlPlaneApi.getBilling(this.apiBaseUrl, this.token);
      this.billing = b;
      if (b.manual_topup) {
        this.manualTopUp = b.manual_topup;
      }
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal memuat data billing.', 'error');
    }
  }

  async fetchGitHubRepos(): Promise<{ ok: boolean; error?: string; needsReconnect?: boolean }> {
    if (!this.token) return { ok: false, error: 'Silakan login terlebih dahulu.' };
    this.isLoadingRepos = true;
    try {
      const repos = await controlPlaneApi.listGitHubRepos(
        this.apiBaseUrl,
        this.token,
        this.githubAccessToken || undefined
      );
      this.githubRepos = repos ?? [];
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat repository GitHub.';
      const isAuthFailure =
        (err instanceof ApiError && (err.status === 424 || err.status === 401 || err.status === 400)) ||
        /(kedaluwarsa|tidak valid|otorisasi GitHub|belum terhubung)/i.test(msg);
      if (isAuthFailure && this.githubAccessToken) {
        this.githubAccessToken = '';
        this.persistSession();
      }
      return { ok: false, error: msg, needsReconnect: isAuthFailure };
    } finally {
      this.isLoadingRepos = false;
    }
  }

  async fetchRepoBranches(owner: string, repo: string): Promise<GitHubBranch[]> {
    if (!this.token) return [];
    try {
      return await controlPlaneApi.listGitHubBranches(
        this.apiBaseUrl,
        this.token,
        owner,
        repo,
        this.githubAccessToken || undefined
      );
    } catch {
      return [];
    }
  }

  async fetchProjectDeployments(projectId: string): Promise<Deployment[]> {
    if (!this.token) return [];
    try {
      const list = await controlPlaneApi.listProjectDeployments(
        this.apiBaseUrl,
        this.token,
        projectId
      );
      const sorted = [...(list ?? [])].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
      this.deploymentsByProject = {
        ...this.deploymentsByProject,
        [projectId]: sorted
      };
      const hasActive = sorted.some((d) => !isTerminalStatus(d.status));
      if (hasActive) {
        this.scheduleProjectPoll(projectId);
      } else {
        this.stopProjectPoll(projectId);
      }
      return sorted;
    } catch {
      return this.deploymentsByProject[projectId] ?? [];
    }
  }

  async refreshDeployment(deploymentId: string): Promise<Deployment | null> {
    if (!this.token) return null;
    try {
      const dep = await controlPlaneApi.getDeployment(this.apiBaseUrl, this.token, deploymentId);
      const current = this.deploymentsByProject[dep.project_id] ?? [];
      const exists = current.some((d) => d.id === dep.id);
      const updated = exists
        ? current.map((d) => (d.id === dep.id ? dep : d))
        : [dep, ...current];
      this.deploymentsByProject = {
        ...this.deploymentsByProject,
        [dep.project_id]: updated
      };
      return dep;
    } catch {
      return null;
    }
  }

  private scheduleProjectPoll(projectId: string) {
    if (typeof window === 'undefined' || this.pollTimers.has(projectId)) return;
    const timerId = window.setInterval(async () => {
      if (!this.token) {
        this.stopProjectPoll(projectId);
        return;
      }
      await this.fetchProjectDeployments(projectId);
    }, 2000);
    this.pollTimers.set(projectId, timerId);
  }

  private stopProjectPoll(projectId: string) {
    const id = this.pollTimers.get(projectId);
    if (id !== undefined && typeof window !== 'undefined') {
      window.clearInterval(id);
      this.pollTimers.delete(projectId);
    }
  }

  stopAllPollers() {
    if (typeof window !== 'undefined') {
      for (const id of this.pollTimers.values()) {
        window.clearInterval(id);
      }
      if (this.vpsPollTimer !== null) {
        window.clearInterval(this.vpsPollTimer);
        this.vpsPollTimer = null;
      }
      if (this.dbPollTimer !== null) {
        window.clearInterval(this.dbPollTimer);
        this.dbPollTimer = null;
      }
    }
    this.pollTimers.clear();
  }

  async refreshProjectPlans(): Promise<void> {
    try {
      const data = await controlPlaneApi.listProjectPlans(this.apiBaseUrl);
      if (data.plans?.length) {
        this.projectAddonPlans = data.plans;
      }
    } catch {
      // Keep cached catalog if offline
    }
  }

  async refreshDatabasePlans(): Promise<void> {
    try {
      const data = await controlPlaneApi.listDatabasePlans(this.apiBaseUrl);
      if (data.plans?.length) {
        this.databaseAddonPlans = data.plans;
      }
    } catch {
      // Keep cached catalog if offline
    }
  }

  async refreshVPSPlans(): Promise<void> {
    try {
      const data = await controlPlaneApi.listVPSPlans(this.apiBaseUrl);
      if (data.plans?.length) this.vpsPlans = data.plans;
      if (data.templates?.length) this.vpsTemplates = data.templates;
    } catch {
      // Keep default catalog if Control Plane is offline while viewing public landing
    }
  }

  async refreshVPS(): Promise<void> {
    if (!this.token) return;
    this.isLoadingVPS = true;
    try {
      const [instances, orders] = await Promise.all([
        controlPlaneApi.listVPSInstances(this.apiBaseUrl, this.token),
        controlPlaneApi.listVPSOrders(this.apiBaseUrl, this.token)
      ]);
      this.vpsInstances = instances ?? [];
      this.vpsOrders = orders ?? [];
      this.syncVPSPolling();
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal memuat daftar VPS.', 'error');
    } finally {
      this.isLoadingVPS = false;
    }
  }

  async refreshVPSInstance(vpsId: string): Promise<VPSInstance | null> {
    if (!this.token) return null;
    try {
      const vps = await controlPlaneApi.getVPS(this.apiBaseUrl, this.token, vpsId);
      this.vpsInstances = this.vpsInstances.some((v) => v.id === vps.id)
        ? this.vpsInstances.map((v) => (v.id === vps.id ? vps : v))
        : [vps, ...this.vpsInstances];
      this.syncVPSPolling();
      return vps;
    } catch {
      return null;
    }
  }

  private async pollTransitioningVPS(): Promise<void> {
    if (!this.token) return;
    const transitioning = this.vpsInstances.filter((v) => isVPSTransitioning(v.status));
    if (transitioning.length === 0) {
      this.syncVPSPolling();
      return;
    }
    const results = await Promise.allSettled(
      transitioning.map((v) => controlPlaneApi.getVPS(this.apiBaseUrl, this.token as string, v.id))
    );
    let anyCompleted = false;
    const updates = new Map<string, VPSInstance>();
    const removedIds = new Set<string>();
    for (let i = 0; i < results.length; i++) {
      const res = results[i];
      const target = transitioning[i];
      if (res.status === 'fulfilled') {
        updates.set(res.value.id, res.value);
        if (!isVPSTransitioning(res.value.status)) {
          anyCompleted = true;
        }
      } else if (res.reason instanceof ApiError && res.reason.status === 404) {
        removedIds.add(target.id);
        anyCompleted = true;
      }
    }
    if (updates.size > 0 || removedIds.size > 0) {
      this.vpsInstances = this.vpsInstances
        .filter((v) => !removedIds.has(v.id))
        .map((v) => updates.get(v.id) ?? v);
    }
    this.syncVPSPolling();
    if (anyCompleted) {
      await this.refreshVPS();
    }
  }

  private syncVPSPolling() {
    if (typeof window === 'undefined') return;
    const needsPoll = this.vpsInstances.some((v) => isVPSTransitioning(v.status));
    if (needsPoll && this.vpsPollTimer === null) {
      this.vpsPollTimer = window.setInterval(() => {
        if (!this.token) {
          this.stopAllPollers();
          return;
        }
        void this.pollTransitioningVPS();
      }, 2500);
    } else if (!needsPoll && this.vpsPollTimer !== null) {
      window.clearInterval(this.vpsPollTimer);
      this.vpsPollTimer = null;
    }
  }

  async refreshWalletAndStats(): Promise<void> {
    if (!this.token) return;
    const [walletRes, statsRes, billingRes] = await Promise.allSettled([
      controlPlaneApi.getWallet(this.apiBaseUrl, this.token),
      controlPlaneApi.getDashboardStats(this.apiBaseUrl, this.token),
      controlPlaneApi.getBilling(this.apiBaseUrl, this.token)
    ]);
    if (walletRes.status === 'fulfilled') {
      this.walletBalance = walletRes.value.balance_idr;
      this.walletTransactions = walletRes.value.transactions ?? [];
      if (walletRes.value.manual_topup) {
        this.manualTopUp = walletRes.value.manual_topup;
      }
    }
    if (statsRes.status === 'fulfilled') {
      this.dashboardStats = statsRes.value;
      this.walletBalance = statsRes.value.balance_idr;
    }
    if (billingRes.status === 'fulfilled') {
      this.billing = billingRes.value;
      if (billingRes.value.manual_topup) {
        this.manualTopUp = billingRes.value.manual_topup;
      }
    }
  }

  async getWhatsAppTopUpRedirect(input?: {
    amount_idr?: number;
    note?: string;
  }): Promise<{ redirect?: WhatsAppTopUpRedirect; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const redirect = await controlPlaneApi.getWhatsAppTopUpRedirect(
        this.apiBaseUrl,
        this.token,
        input
      );
      if (!input?.amount_idr && !input?.note) {
        this.manualTopUp = redirect;
      }
      return { redirect };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyiapkan tautan WhatsApp Top Up.';
      this.notify(msg, 'error');
      return { error: msg };
    }
  }

  async subscribePackage(
    plan: PlanType,
    billingMode: 'payg' | 'monthly' = 'payg',
    options?: { keep_project_ids?: string[]; keep_database_ids?: string[] }
  ): Promise<{ ok: boolean; downgrade?: DowngradeSelectionDetails; error?: string }> {
    if (!this.token) return { ok: false, error: 'Sesi login tidak ditemukan.' };
    try {
      const overview = await controlPlaneApi.subscribePackage(
        this.apiBaseUrl,
        this.token,
        plan,
        billingMode,
        options
      );
      this.billing = overview;
      if (typeof overview.balance_idr === 'number') {
        this.walletBalance = overview.balance_idr;
      }
      if (overview.manual_topup) {
        this.manualTopUp = overview.manual_topup;
      }
      await Promise.allSettled([
        this.refreshWalletAndStats(),
        this.refreshDatabases(),
        this.refreshVPS()
      ]);
      if (options?.keep_project_ids !== undefined) {
        try {
          const freshProjects = await controlPlaneApi.listProjects(this.apiBaseUrl, this.token);
          this.projects = freshProjects ?? [];
        } catch {
          // ignore refresh errors
        }
      }
      const hourly = overview.subscription?.hourly_rate_idr ?? 0;
      const cap = overview.subscription?.monthly_cap_idr ?? 0;
      const pausedText = overview.billing_paused
        ? ' (pemotongan saldo dijeda sampai ada project deploy/DB aktif)'
        : '';
      this.notify(
        billingMode === 'payg' && hourly > 0
          ? `Paket ${plan.toUpperCase()} aktif (Pay-As-You-Go Rp ${hourly}/jam • cap maks. Rp ${cap.toLocaleString('id-ID')}/bln)${pausedText}.`
          : `Paket ${plan.toUpperCase()} aktif.`,
        'success'
      );
      return { ok: true };
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 409 &&
        err.data &&
        typeof err.data === 'object' &&
        (err.data as Partial<DowngradeSelectionDetails>).downgrade_required
      ) {
        return {
          ok: false,
          downgrade: err.data as DowngradeSelectionDetails,
          error: err.message
        };
      }
      const msg = err instanceof Error ? err.message : 'Gagal mengaktifkan paket hosting.';
      this.notify(msg, 'error');
      return { ok: false, error: msg };
    }
  }

  private async syncProjectsByIds(projectIds: Array<string | undefined>): Promise<Project[]> {
    if (!this.token) return [];
    const uniqueIds = Array.from(new Set(projectIds.filter((id): id is string => Boolean(id))));
    if (uniqueIds.length === 0) return [];
    const results = await Promise.allSettled(
      uniqueIds.map((pid) => controlPlaneApi.getProject(this.apiBaseUrl, this.token as string, pid))
    );
    const refreshed: Project[] = [];
    for (const res of results) {
      if (res.status === 'fulfilled') {
        const prj = res.value;
        refreshed.push(prj);
        this.projects = this.projects.map((p) => (p.id === prj.id ? prj : p));
      }
    }
    return refreshed;
  }

  async refreshDatabase(dbId: string): Promise<ManagedDatabase | null> {
    if (!this.token) return null;
    try {
      const db = await controlPlaneApi.getDatabase(this.apiBaseUrl, this.token, dbId);
      const exists = this.databases.some((d) => d.id === db.id);
      this.databases = exists
        ? this.databases.map((d) => (d.id === db.id ? db : d))
        : [db, ...this.databases];
      this.syncDatabasePolling();
      return db;
    } catch {
      return null;
    }
  }

  async refreshDatabases(): Promise<void> {
    if (!this.token) return;
    this.isLoadingDatabases = true;
    try {
      const prevTransitioning = new Map(
        this.databases
          .filter((d) => isDatabaseTransitioning(d.status))
          .map((d) => [d.id, d.project_id])
      );
      const res = await controlPlaneApi.listDatabases(this.apiBaseUrl, this.token);
      this.databases = res.databases ?? [];
      this.databaseQuotaUsed = res.quota_used;
      this.databaseQuotaMax = res.quota_max;
      this.databaseAddonCount = res.addon_count ?? 0;
      this.databasePlanQuota = res.plan_quota ?? null;
      if (res.addon_plans?.length) {
        this.databaseAddonPlans = res.addon_plans;
      }
      this.syncDatabasePolling();

      const completedProjectIds: Array<string | undefined> = [];
      for (const db of this.databases) {
        if (prevTransitioning.has(db.id) && !isDatabaseTransitioning(db.status)) {
          completedProjectIds.push(prevTransitioning.get(db.id), db.project_id);
        }
      }
      if (completedProjectIds.length > 0) {
        await this.syncProjectsByIds(completedProjectIds);
      }
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal memuat daftar database.', 'error');
    } finally {
      this.isLoadingDatabases = false;
    }
  }

  private syncDatabasePolling() {
    if (typeof window === 'undefined') return;
    const needsPoll = this.databases.some((d) => isDatabaseTransitioning(d.status));
    if (needsPoll && this.dbPollTimer === null) {
      this.dbPollTimer = window.setInterval(() => {
        if (!this.token) {
          this.stopAllPollers();
          return;
        }
        void this.refreshDatabases();
      }, 2000);
    } else if (!needsPoll && this.dbPollTimer !== null) {
      window.clearInterval(this.dbPollTimer);
      this.dbPollTimer = null;
    }
  }

  async createDatabase(input: {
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
  }): Promise<{ db?: ManagedDatabase; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const db = await controlPlaneApi.createDatabase(this.apiBaseUrl, this.token, input);
      this.databases = [db, ...this.databases];
      this.databaseQuotaUsed = this.databases.filter((d) => !d.is_addon).length;
      this.databaseAddonCount = this.databases.filter((d) => Boolean(d.is_addon)).length;
      this.syncDatabasePolling();
      if (input.project_id) {
        const refreshedPrj = await controlPlaneApi.getProject(
          this.apiBaseUrl,
          this.token,
          input.project_id
        );
        this.projects = this.projects.map((p) => (p.id === refreshedPrj.id ? refreshedPrj : p));
      }
      await this.refreshWalletAndStats();
      this.notify(
        db.status === 'provisioning'
          ? `Database "${db.name}" sedang disiapkan...${input.project_id ? ' Env DB_* & DATABASE_URL siap di project.' : ''}`
          : `Database ${db.engine.toUpperCase()} "${db.name}" siap dipakai!${input.project_id ? ' Env DB_* & DATABASE_URL disuntikkan ke project.' : ''}`,
        db.status === 'provisioning' ? 'info' : 'success'
      );
      return { db };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat database.';
      this.notify(msg, 'error');
      return { error: msg };
    }
  }

  async attachDatabase(dbId: string, projectId: string): Promise<boolean> {
    if (!this.token) return false;
    try {
      const prevProjectId = this.databases.find((d) => d.id === dbId)?.project_id;
      const updated = await controlPlaneApi.attachDatabase(
        this.apiBaseUrl,
        this.token,
        dbId,
        projectId
      );
      this.databases = this.databases.map((d) => (d.id === dbId ? updated : d));
      const refreshed = await this.syncProjectsByIds([prevProjectId, projectId]);
      const targetPrj = refreshed.find((p) => p.id === projectId) ?? this.projects.find((p) => p.id === projectId);
      this.notify(
        `DATABASE_URL & DB_* disuntikkan ke "${targetPrj?.name ?? projectId}". Klik Redeploy agar container memakai env terbaru.`,
        'success'
      );
      return true;
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal menghubungkan database.', 'error');
      return false;
    }
  }

  async updateDatabase(
    dbId: string,
    input: UpdateDatabaseInput
  ): Promise<{ db?: ManagedDatabase; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const prevProjectId = this.databases.find((d) => d.id === dbId)?.project_id;
      const updated = await controlPlaneApi.updateDatabase(
        this.apiBaseUrl,
        this.token,
        dbId,
        input
      );
      this.databases = this.databases.map((d) => (d.id === dbId ? updated : d));
      this.syncDatabasePolling();

      await this.syncProjectsByIds([prevProjectId, updated.project_id]);

      const detachedProject = input.project_id === '' && Boolean(prevProjectId);
      const changedProject =
        input.project_id !== undefined && input.project_id !== '' && input.project_id !== prevProjectId;
      const needsRedeployReminder = detachedProject || changedProject;

      if (updated.status.toLowerCase() === 'updating') {
        this.notify(
          `Pembaruan database "${updated.name}" sedang diproses.${needsRedeployReminder ? ' Klik Redeploy pada project terkait setelah selesai.' : ''}`,
          'info'
        );
      } else {
        this.notify(
          `Database "${updated.name}" diperbarui.${needsRedeployReminder ? ' Klik Redeploy pada project terkait agar container memakai env terbaru.' : ''}`,
          'success'
        );
      }
      return { db: updated };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui database.';
      this.notify(msg, 'error');
      return { error: msg };
    }
  }

  async deleteDatabase(dbId: string): Promise<boolean> {
    if (!this.token) return false;
    try {
      const prevProjectId = this.databases.find((d) => d.id === dbId)?.project_id;
      await controlPlaneApi.deleteDatabase(this.apiBaseUrl, this.token, dbId);
      this.databases = this.databases.filter((d) => d.id !== dbId);
      this.databaseQuotaUsed = this.databases.filter((d) => !d.is_addon).length;
      this.databaseAddonCount = this.databases.filter((d) => Boolean(d.is_addon)).length;
      await Promise.allSettled([
        this.syncProjectsByIds([prevProjectId]),
        this.refreshWalletAndStats()
      ]);
      this.notify(
        prevProjectId
          ? 'Database dihapus & env DB_* dibersihkan dari project terkait. Klik Redeploy jika container masih berjalan.'
          : 'Database berhasil dihapus.',
        'info'
      );
      return true;
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal menghapus database.', 'error');
      return false;
    }
  }

  async uploadProjectAndDeploy(input: {
    name: string;
    framework: string;
    branch?: string;
    env_vars: Record<string, string>;
    file?: File | null;
    artifact_name?: string;
    addon_plan_id?: string;
    billing_mode?: 'payg' | 'monthly' | string;
  }): Promise<{
    project?: Project;
    deployment?: Deployment;
    error?: string;
    quotaLimit?: ProjectQuotaLimitDetails;
  }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    const fileError = validateProjectArchiveFile(input.file);
    if (fileError || !input.file) {
      return { error: fileError ?? MISSING_ARCHIVE_FILE_ERROR };
    }
    try {
      const fd = new FormData();
      fd.append('name', input.name.trim());
      fd.append('framework', input.framework);
      fd.append('branch', input.branch?.trim() || 'main');
      if (input.artifact_name?.trim()) {
        fd.append('artifact_name', input.artifact_name.trim());
      }
      if (input.addon_plan_id?.trim()) {
        fd.append('addon_plan_id', input.addon_plan_id.trim());
      }
      if (input.billing_mode?.trim()) {
        fd.append('billing_mode', input.billing_mode.trim());
      }
      fd.append('env_vars', JSON.stringify(input.env_vars));
      fd.append('auto_deploy', 'true');
      fd.append('file', input.file);

      const uploadResp = await controlPlaneApi.uploadProject(this.apiBaseUrl, this.token, fd);
      const { deployment: inlineDeployment, deploy_error: inlineDeployError, ...project } = uploadResp;
      this.projects = [project, ...this.projects.filter((p) => p.id !== project.id)];
      if (project.is_addon) {
        void this.refreshWalletAndStats();
      }

      if (inlineDeployError && !inlineDeployment) {
        this.notify(`Project terupload, tetapi deploy gagal: ${inlineDeployError}`, 'error');
        return { project, error: inlineDeployError };
      }

      try {
        const deployment =
          inlineDeployment ??
          (await controlPlaneApi.triggerDeployment(
            this.apiBaseUrl,
            this.token,
            project.id,
            { branch: project.branch }
          ));
        this.upsertDeployment(project.id, deployment);
        if (!isTerminalStatus(deployment.status)) {
          this.scheduleProjectPoll(project.id);
        }
        void this.refreshWalletAndStats();
        this.notify(
          `Bundle "${project.artifact_name || input.file.name}" diupload & deployment dimulai!`,
          'success'
        );
        return { project, deployment };
      } catch (depErr) {
        const msg =
          depErr instanceof Error ? depErr.message : 'Upload berhasil, namun deploy gagal.';
        this.notify(`Project terupload, tetapi deploy gagal: ${msg}`, 'error');
        return { project, error: msg };
      }
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 403 &&
        err.data &&
        typeof err.data === 'object' &&
        (err.data as Partial<ProjectQuotaLimitDetails>).quota_exceeded
      ) {
        const quotaLimit = err.data as ProjectQuotaLimitDetails;
        if (quotaLimit.addon_plans?.length) {
          this.projectAddonPlans = quotaLimit.addon_plans;
        }
        return { error: err.message, quotaLimit };
      }
      return { error: err instanceof Error ? err.message : 'Gagal mengunggah project.' };
    }
  }

  async reuploadProjectAndDeploy(
    projectId: string,
    file: File
  ): Promise<{ project?: Project; deployment?: Deployment; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    const fileError = validateProjectArchiveFile(file);
    if (fileError) {
      return { error: fileError };
    }
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('artifact_name', file.name);
      fd.append('auto_deploy', 'true');

      const uploadResp = await controlPlaneApi.reuploadProjectArchive(
        this.apiBaseUrl,
        this.token,
        projectId,
        fd
      );
      const { deployment: inlineDeployment, deploy_error: inlineDeployError, ...updatedProject } =
        uploadResp;
      this.projects = this.projects.map((p) => (p.id === projectId ? updatedProject : p));

      if (inlineDeployError && !inlineDeployment) {
        this.notify(`Archive terunggah, tetapi deploy gagal: ${inlineDeployError}`, 'error');
        return { project: updatedProject, error: inlineDeployError };
      }

      if (inlineDeployment) {
        this.upsertDeployment(projectId, inlineDeployment);
        if (!isTerminalStatus(inlineDeployment.status)) {
          this.scheduleProjectPoll(projectId);
        }
        void this.refreshWalletAndStats();
        this.notify(
          `Archive "${updatedProject.artifact_name || file.name}" diunggah ulang & deployment dimulai!`,
          'success'
        );
        return {
          project: updatedProject,
          deployment: inlineDeployment
        };
      }

      const depRes = await this.triggerDeployment(projectId, {
        branch: updatedProject.branch || 'main'
      });
      if (depRes.deployment) {
        void this.refreshWalletAndStats();
        this.notify(
          `Archive "${updatedProject.artifact_name || file.name}" diunggah ulang & deployment dimulai!`,
          'success'
        );
      }
      return {
        project: updatedProject,
        deployment: depRes.deployment,
        error: depRes.error
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah ulang archive project.';
      this.notify(msg, 'error');
      return { error: msg };
    }
  }

  async fetchProjectDomains(projectId: string): Promise<ProjectDomain[]> {
    if (!this.token) return [];
    try {
      const list = await controlPlaneApi.listProjectDomains(
        this.apiBaseUrl,
        this.token,
        projectId
      );
      this.projectDomainsByProject = {
        ...this.projectDomainsByProject,
        [projectId]: list ?? []
      };
      return list ?? [];
    } catch {
      return this.projectDomainsByProject[projectId] ?? [];
    }
  }

  async addProjectDomain(
    projectId: string,
    domain: string
  ): Promise<{ domain?: ProjectDomain; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const created = await controlPlaneApi.addProjectDomain(
        this.apiBaseUrl,
        this.token,
        projectId,
        domain
      );
      const existing = this.projectDomainsByProject[projectId] ?? [];
      this.projectDomainsByProject = {
        ...this.projectDomainsByProject,
        [projectId]: [created, ...existing]
      };
      this.notify(`Domain "${created.domain}" ditambahkan (status: menunggu verifikasi DNS).`, 'success');
      return { domain: created };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menambah domain.';
      this.notify(msg, 'error');
      return { error: msg };
    }
  }

  async verifyProjectDomain(projectId: string, domainId: string): Promise<void> {
    if (!this.token) return;
    try {
      const updated = await controlPlaneApi.verifyProjectDomain(
        this.apiBaseUrl,
        this.token,
        projectId,
        domainId
      );
      const existing = this.projectDomainsByProject[projectId] ?? [];
      this.projectDomainsByProject = {
        ...this.projectDomainsByProject,
        [projectId]: existing.map((d) => (d.id === domainId ? updated : d))
      };
      this.notify(`DNS domain "${updated.domain}" terverifikasi & SSL aktif!`, 'success');
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal verifikasi domain.', 'error');
    }
  }

  async deleteProjectDomain(projectId: string, domainId: string): Promise<void> {
    if (!this.token) return;
    try {
      await controlPlaneApi.deleteProjectDomain(
        this.apiBaseUrl,
        this.token,
        projectId,
        domainId
      );
      const existing = this.projectDomainsByProject[projectId] ?? [];
      this.projectDomainsByProject = {
        ...this.projectDomainsByProject,
        [projectId]: existing.filter((d) => d.id !== domainId)
      };
      this.notify('Custom domain dihapus.', 'info');
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal menghapus domain.', 'error');
    }
  }

  async getDatabaseSchema(
    dbId: string
  ): Promise<{ data?: DatabaseSchemaResult; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const data = await controlPlaneApi.getDatabaseSchema(this.apiBaseUrl, this.token, dbId);
      return { data };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Gagal memuat schema database.' };
    }
  }

  async executeDatabaseSQL(
    dbId: string,
    query: string
  ): Promise<{ result?: SQLExecutionResult; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const result = await controlPlaneApi.executeDatabaseSQL(
        this.apiBaseUrl,
        this.token,
        dbId,
        query
      );
      return { result };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Eksekusi SQL gagal.' };
    }
  }

  async execProjectTerminal(
    projectId: string,
    command: string,
    opts?: { cwd?: string; stdin?: string; timeout_seconds?: number }
  ): Promise<{ result?: TerminalResult; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const result = await controlPlaneApi.execProjectTerminal(
        this.apiBaseUrl,
        this.token,
        projectId,
        command,
        opts
      );
      return { result };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Perintah terminal ditolak.' };
    }
  }

  async purchaseVPS(input: {
    plan_id: string;
    name: string;
    template: string;
    node?: string;
    ssh_keys: string[];
    cloud_init_user?: string;
    ip_config?: string;
    nameserver?: string;
    payment_method?: string;
    pay_after_create?: boolean;
  }): Promise<{ result?: PurchaseVPSResult; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const result = await controlPlaneApi.purchaseVPS(this.apiBaseUrl, this.token, input);
      this.vpsInstances = [result.vps, ...this.vpsInstances.filter((v) => v.id !== result.vps.id)];
      this.vpsOrders = [result.order, ...this.vpsOrders];
      this.syncVPSPolling();
      await this.refreshWalletAndStats();
      if (result.payment_required) {
        this.notify(
          `VM "${result.vps.name}" (#${result.vps.vmid}) tersimpan sebagai belum dibayar. Selesaikan pembayaran untuk mulai provisioning.`,
          'info'
        );
      } else {
        this.notify(
          `Order ${result.order.id} berhasil! VPS #${result.vps.vmid} sedang disiapkan.`,
          'success'
        );
      }
      return { result };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat/provisioning VPS.';
      this.notify(msg, 'error');
      return { error: msg };
    }
  }

  async payVPS(
    vpsId: string,
    paymentMethod = 'wallet_balance'
  ): Promise<{ result?: PurchaseVPSResult; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const result = await controlPlaneApi.payVPS(this.apiBaseUrl, this.token, vpsId, paymentMethod);
      this.vpsInstances = this.vpsInstances.map((v) => (v.id === vpsId ? result.vps : v));
      await this.refreshVPS();
      await this.refreshWalletAndStats();
      this.notify(
        `Pembayaran VPS #${result.vps.vmid} berhasil! VPS Anda mulai disiapkan.`,
        'success'
      );
      return { result };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Pembayaran VPS gagal.';
      this.notify(msg, 'error');
      return { error: msg };
    }
  }

  async vpsAction(vpsId: string, action: VPSAction): Promise<void> {
    if (!this.token) return;
    try {
      const updated = await controlPlaneApi.vpsAction(this.apiBaseUrl, this.token, vpsId, action);
      this.vpsInstances = this.vpsInstances.map((v) => (v.id === vpsId ? updated : v));
      this.syncVPSPolling();
      this.notify(`Permintaan ${action} untuk VPS #${updated.vmid} sedang diproses.`, 'info');
    } catch (err) {
      this.notify(err instanceof Error ? err.message : `Gagal mengirim aksi ${action}.`, 'error');
    }
  }

  async deleteVPS(vpsId: string): Promise<void> {
    if (!this.token) return;
    try {
      const updated = await controlPlaneApi.deleteVPS(this.apiBaseUrl, this.token, vpsId);
      this.vpsInstances = this.vpsInstances.map((v) => (v.id === vpsId ? updated : v));
      this.syncVPSPolling();
      this.notify(`Permintaan penghapusan VPS #${updated.vmid} sedang diproses.`, 'info');
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal menghapus VPS.', 'error');
    }
  }

  async createProjectAndDeploy(input: {
    name: string;
    repo_url: string;
    branch: string;
    framework: string;
    env_vars: Record<string, string>;
    addon_plan_id?: string;
    billing_mode?: 'payg' | 'monthly' | string;
  }): Promise<{
    project?: Project;
    deployment?: Deployment;
    error?: string;
    quotaLimit?: ProjectQuotaLimitDetails;
  }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const project = await controlPlaneApi.createProject(this.apiBaseUrl, this.token, {
        name: input.name.trim(),
        repo_url: input.repo_url.trim(),
        branch: input.branch.trim() || 'main',
        framework: input.framework,
        env_vars: input.env_vars,
        ...(input.addon_plan_id?.trim() ? { addon_plan_id: input.addon_plan_id.trim() } : {}),
        ...(input.billing_mode?.trim() ? { billing_mode: input.billing_mode.trim() } : {})
      });
      this.projects = [project, ...this.projects];
      if (project.is_addon) {
        void this.refreshWalletAndStats();
      }

      try {
        const deployment = await controlPlaneApi.triggerDeployment(
          this.apiBaseUrl,
          this.token,
          project.id,
          { branch: project.branch }
        );
        this.upsertDeployment(project.id, deployment);
        if (!isTerminalStatus(deployment.status)) {
          this.scheduleProjectPoll(project.id);
        }
        this.notify(`Project "${project.name}" dibuat & deployment dimulai!`, 'success');
        return { project, deployment };
      } catch (depErr) {
        const msg =
          depErr instanceof Error ? depErr.message : 'Project terbuat, namun trigger deploy gagal.';
        this.notify(`Project dibuat, tetapi deploy gagal: ${msg}`, 'error');
        return { project, error: msg };
      }
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 403 &&
        err.data &&
        typeof err.data === 'object' &&
        (err.data as Partial<ProjectQuotaLimitDetails>).quota_exceeded
      ) {
        const quotaLimit = err.data as ProjectQuotaLimitDetails;
        if (quotaLimit.addon_plans?.length) {
          this.projectAddonPlans = quotaLimit.addon_plans;
        }
        return { error: err.message, quotaLimit };
      }
      return { error: err instanceof Error ? err.message : 'Gagal membuat project.' };
    }
  }

  async triggerDeployment(
    projectId: string,
    opts?: { branch?: string; commit_hash?: string }
  ): Promise<{ deployment?: Deployment; error?: string }> {
    if (!this.token) return { error: 'Sesi login tidak ditemukan.' };
    try {
      const deployment = await controlPlaneApi.triggerDeployment(
        this.apiBaseUrl,
        this.token,
        projectId,
        opts
      );
      this.upsertDeployment(projectId, deployment);
      if (!isTerminalStatus(deployment.status)) {
        this.scheduleProjectPoll(projectId);
      }
      // Pull after short delay to catch immediate dispatch fallback error if Data Plane is offline
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          void this.fetchProjectDeployments(projectId);
        }, 700);
      }
      this.notify(`Deployment ${deployment.id} masuk antrean build.`, 'info');
      return { deployment };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memicu deployment.';
      this.notify(msg, 'error');
      return { error: msg };
    }
  }

  async cancelDeployment(deploymentId: string, projectId: string): Promise<void> {
    if (!this.token) return;
    try {
      const updated = await controlPlaneApi.cancelDeployment(
        this.apiBaseUrl,
        this.token,
        deploymentId
      );
      this.upsertDeployment(projectId, updated);
      this.notify('Deployment dibatalkan (CANCELED).', 'info');
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal membatalkan deployment.', 'error');
    }
  }

  async updateProjectConfig(
    projectId: string,
    patch: { name?: string; branch?: string; framework?: string; env_vars?: Record<string, string> }
  ): Promise<boolean> {
    if (!this.token) return false;
    try {
      const updated = await controlPlaneApi.updateProject(
        this.apiBaseUrl,
        this.token,
        projectId,
        patch
      );
      this.projects = this.projects.map((p) => (p.id === projectId ? updated : p));
      this.notify('Konfigurasi & Environment Variables berhasil disimpan.', 'success');
      return true;
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi.', 'error');
      return false;
    }
  }

  async deleteProject(projectId: string): Promise<boolean> {
    if (!this.token) return false;
    try {
      this.stopProjectPoll(projectId);
      await controlPlaneApi.deleteProject(this.apiBaseUrl, this.token, projectId);
      const name = this.projects.find((p) => p.id === projectId)?.name ?? projectId;
      this.projects = this.projects.filter((p) => p.id !== projectId);
      const nextMap = { ...this.deploymentsByProject };
      delete nextMap[projectId];
      this.deploymentsByProject = nextMap;
      void this.refreshWalletAndStats();
      this.notify(`Project "${name}" berhasil dihapus.`, 'info');
      return true;
    } catch (err) {
      this.notify(err instanceof Error ? err.message : 'Gagal menghapus project.', 'error');
      return false;
    }
  }

  private upsertDeployment(projectId: string, dep: Deployment) {
    const existing = this.deploymentsByProject[projectId] ?? [];
    const filtered = existing.filter((d) => d.id !== dep.id);
    const updated = [dep, ...filtered].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    this.deploymentsByProject = {
      ...this.deploymentsByProject,
      [projectId]: updated
    };
  }
}

export const starshipStore = new StarShipStore();
