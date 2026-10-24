<script lang="ts">
  let { onNavigate = (page: string) => {} }: { onNavigate?: (page: string) => void } = $props();

  // Active Menu: matching user screenshot menu structure
  type MenuKey = "home" | "vm" | "catalog" | "keystore" | "billing" | "helpdesk" | "announcement";
  let activeMenu = $state<MenuKey>("home");

  // User Profile from screenshot
  let user = $state({
    name: "Dimas Putra Perdana",
    email: "dimasputraperdana294@gmail.com",
    balance: "Rp 345.000",
    activeVms: 2
  });

  // User dropdown toggle
  let isUserDropdownOpen = $state(false);
  let isMobileSidebarOpen = $state(false);

  // Sidebar collapse/expand states
  let sidebarPinned = $state(false);
  let sidebarHovered = $state(false);
  let sidebarExpanded = $derived(sidebarPinned || sidebarHovered);

  // Toast feedback
  let toastMessage = $state("");
  let copiedIp = $state<string | null>(null);

  function showToast(msg: string) {
    toastMessage = msg;
    setTimeout(() => {
      toastMessage = "";
    }, 3200);
  }

  function copyToClipboard(text: string, id: string) {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(text);
    }
    copiedIp = id;
    showToast(`IP ${text} berhasil disalin ke clipboard!`);
    setTimeout(() => {
      copiedIp = null;
    }, 2000);
  }

  // Virtual Machine Instances State
  interface ServerInstance {
    id: string;
    name: string;
    os: string;
    osIcon: string;
    ip: string;
    cpu: string;
    ram: string;
    disk: string;
    status: "running" | "stopped" | "rebooting";
    uptime: string;
  }

  let instances = $state<ServerInstance[]>([
    {
      id: "srv-01",
      name: "prod-api-jakarta-01",
      os: "Ubuntu 24.04 LTS",
      osIcon: "terminal",
      ip: "103.18.24.89",
      cpu: "4 vCPU",
      ram: "8 GB RAM",
      disk: "100 GB NVMe Gen4",
      status: "running",
      uptime: "28 hari 14 jam"
    },
    {
      id: "srv-02",
      name: "database-cluster-master",
      os: "Debian 12 Bookworm",
      osIcon: "database",
      ip: "103.18.24.112",
      cpu: "2 vCPU",
      ram: "4 GB RAM",
      disk: "50 GB NVMe Gen4",
      status: "running",
      uptime: "14 hari 8 jam"
    },
    {
      id: "srv-03",
      name: "dev-sandbox-staging",
      os: "Rocky Linux 9",
      osIcon: "dns",
      ip: "103.18.25.45",
      cpu: "1 vCPU",
      ram: "2 GB RAM",
      disk: "25 GB NVMe Gen4",
      status: "stopped",
      uptime: "-"
    }
  ]);

  function toggleServerStatus(id: string) {
    const srv = instances.find(i => i.id === id);
    if (!srv) return;

    if (srv.status === "running") {
      srv.status = "stopped";
      srv.uptime = "-";
      showToast(`Server ${srv.name} berhasil dimatikan.`);
    } else {
      srv.status = "rebooting";
      showToast(`Memulai server ${srv.name}...`);
      setTimeout(() => {
        srv.status = "running";
        srv.uptime = "Baru saja aktif";
        showToast(`Server ${srv.name} sekarang aktif.`);
      }, 1400);
    }
  }

  function rebootServer(id: string) {
    const srv = instances.find(i => i.id === id);
    if (!srv) return;
    srv.status = "rebooting";
    showToast(`Merestart server ${srv.name}...`);
    setTimeout(() => {
      srv.status = "running";
      srv.uptime = "Baru saja restart";
      showToast(`Server ${srv.name} selesai direstart.`);
    }, 1600);
  }

  // App Catalog Mock Items
  let appCatalog = [
    { id: "docker", name: "Docker CE", cat: "Container", desc: "Docker Engine + Docker Compose di Ubuntu 24.04", icon: "deployed_code" },
    { id: "node", name: "Node.js Stack", cat: "Developer", desc: "Node.js LTS, PM2, Nginx Reverse Proxy siap pakai", icon: "code" },
    { id: "lemp", name: "LEMP Stack", cat: "Web Server", desc: "Linux, Nginx, MariaDB, dan PHP 8.3 teroptimasi", icon: "dns" },
    { id: "wp", name: "WordPress Fast", cat: "CMS", desc: "WordPress dengan Redis Object Cache & SSL otomatis", icon: "web" },
    { id: "postgres", name: "PostgreSQL 16", cat: "Database", desc: "Database relational enterprise dengan tuning NVMe", icon: "database" },
    { id: "vpn", name: "WireGuard VPN", cat: "Security", desc: "High-speed encrypted tunnel server siap konfigurasi", icon: "shield" }
  ];

  // SSH Key Store Mock Items
  let sshKeys = $state([
    { id: "key-1", name: "MacBook Pro Dimas", type: "ED25519", fingerprint: "SHA256:4X7mQ...v9K3a", added: "12 Okt 2026" },
    { id: "key-2", name: "Office Desktop Cyber 1", type: "RSA 4096", fingerprint: "SHA256:9Z2bL...p7T1c", added: "02 Okt 2026" }
  ]);

  function handleLogout() {
    isUserDropdownOpen = false;
    showToast("Berhasil keluar dari akun.");
    setTimeout(() => {
      onNavigate("landing");
    }, 350);
  }
</script>

<div class="min-h-screen bg-[#fcfcfd] text-neutral-dark flex antialiased font-sans selection:bg-brand-red selection:text-white relative">
  
  <!-- Notification Toast -->
  {#if toastMessage}
    <div class="fixed top-5 right-5 z-50 animate-in fade-in slide-in-from-top-3 duration-200">
      <div class="bg-neutral-dark text-white text-xs px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-neutral-700">
        <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
        <span class="font-medium">{toastMessage}</span>
      </div>
    </div>
  {/if}

  <!-- Mobile Sidebar Backdrop -->
  {#if isMobileSidebarOpen}
    <button
      type="button"
      onclick={() => (isMobileSidebarOpen = false)}
      class="fixed inset-0 bg-neutral-dark/40 backdrop-blur-sm z-30 lg:hidden"
      aria-label="Tutup Menu"
    ></button>
  {/if}

  <!-- ================= LEFT SIDEBAR (Collapsible: Hover + Pin Toggle) ================= -->
  <aside
    onmouseenter={() => (sidebarHovered = true)}
    onmouseleave={() => (sidebarHovered = false)}
    class="bg-white border-r border-neutral-200/90 flex flex-col justify-between flex-shrink-0 fixed inset-y-0 left-0 h-screen h-[100dvh] z-40 transition-all duration-300 ease-in-out {isMobileSidebarOpen ? 'translate-x-0 shadow-2xl w-64' : '-translate-x-full lg:translate-x-0'} {sidebarPinned ? 'lg:w-64' : sidebarHovered ? 'lg:w-64 lg:shadow-2xl' : 'lg:w-[72px]'}"
  >
    <div class="flex-1 {sidebarExpanded ? 'p-6' : 'p-3'} pb-2 overflow-y-auto overflow-x-hidden transition-all duration-300">
      
      <!-- Brand Logo Header -->
      <div class="flex items-center {sidebarExpanded ? 'justify-between' : 'justify-center'} mb-8">
        <button
          type="button"
          onclick={() => { sidebarPinned = !sidebarPinned; }}
          class="flex items-center gap-2.5 group cursor-pointer focus:outline-none"
          title={sidebarPinned ? 'Kunci sidebar (Unpin)' : 'Kunci sidebar (Pin)'}
        >
          <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-red to-brand-orange flex items-center justify-center shadow-md shadow-brand-red/20 group-hover:scale-105 transition-transform flex-shrink-0 relative">
            <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2.5C12 2.5 7.5 6 7.5 12C7.5 14.5 8.5 17 9.5 18.5L7 21.5H10L12 19L14 21.5H17L14.5 18.5C15.5 17 16.5 14.5 16.5 12C16.5 6 12 2.5 12 2.5ZM12 10.5C11.17 10.5 10.5 9.83 10.5 9C10.5 8.17 11.17 7.5 12 7.5C12.83 7.5 13.5 8.17 13.5 9C13.5 9.83 12.83 10.5 12 10.5Z"></path>
            </svg>
            {#if sidebarPinned}
              <span class="absolute -top-1 -right-1 w-3 h-3 bg-brand-red rounded-full border-2 border-white"></span>
            {/if}
          </div>
          {#if sidebarExpanded}
            <div class="flex flex-col text-left whitespace-nowrap overflow-hidden">
              <span class="font-extrabold text-xl tracking-tight text-neutral-dark leading-none">
                STARSHIP<span class="text-brand-red">.</span>
              </span>
              <span class="text-[9px] font-bold text-neutral-400 tracking-widest uppercase mt-0.5">Cloud Portal</span>
            </div>
          {/if}
        </button>

        {#if sidebarExpanded}
          <button
            type="button"
            onclick={() => (isMobileSidebarOpen = false)}
            class="lg:hidden p-1.5 text-neutral-400 hover:text-neutral-dark rounded-lg"
            aria-label="Tutup"
          >
            <span class="material-symbols-outlined text-[20px]">close</span>
          </button>
        {/if}
      </div>

      <!-- Navigation Links -->
      <nav class="space-y-6">
        
        <!-- Primary Navigation: Home -->
        <div>
          <button
            type="button"
            onclick={() => { activeMenu = 'home'; isMobileSidebarOpen = false; }}
            class="w-full flex items-center {sidebarExpanded ? 'gap-3 px-4' : 'justify-center px-0'} py-2.5 rounded-2xl text-xs sm:text-sm font-bold transition-all text-left cursor-pointer {activeMenu === 'home' ? 'bg-brand-red-subtle text-brand-red font-extrabold shadow-sm' : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-dark'}"
            title="Home"
          >
            <span class="material-symbols-outlined text-[20px] flex-shrink-0 {activeMenu === 'home' ? 'text-brand-red' : 'text-neutral-500'}">home</span>
            {#if sidebarExpanded}<span class="whitespace-nowrap overflow-hidden">Home</span>{/if}
          </button>
        </div>

        <!-- Section: Services -->
        <div class="space-y-1">
          {#if sidebarExpanded}
            <p class="px-4 text-[11px] font-medium text-neutral-400 mb-2 whitespace-nowrap overflow-hidden">
              Services
            </p>
          {:else}
            <div class="w-8 mx-auto border-t border-neutral-200 mb-3"></div>
          {/if}

          <!-- Virtual Machine -->
          <button
            type="button"
            onclick={() => { activeMenu = 'vm'; isMobileSidebarOpen = false; }}
            class="w-full flex items-center {sidebarExpanded ? 'justify-between px-4' : 'justify-center px-0'} py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-all text-left cursor-pointer {activeMenu === 'vm' ? 'bg-brand-red-subtle text-brand-red font-extrabold shadow-sm' : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-dark'}"
            title="Virtual Machine"
          >
            {#if sidebarExpanded}
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-[20px] flex-shrink-0 {activeMenu === 'vm' ? 'text-brand-red' : 'text-neutral-500'}">dns</span>
                <span class="whitespace-nowrap overflow-hidden">Virtual Machine</span>
              </div>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-100 text-neutral-600 border border-neutral-200">
                {instances.length}
              </span>
            {:else}
              <span class="material-symbols-outlined text-[20px] flex-shrink-0 {activeMenu === 'vm' ? 'text-brand-red' : 'text-neutral-500'}">dns</span>
            {/if}
          </button>

          <!-- App Catalog -->
          <button
            type="button"
            onclick={() => { activeMenu = 'catalog'; isMobileSidebarOpen = false; }}
            class="w-full flex items-center {sidebarExpanded ? 'gap-3 px-4' : 'justify-center px-0'} py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-all text-left cursor-pointer {activeMenu === 'catalog' ? 'bg-brand-red-subtle text-brand-red font-extrabold shadow-sm' : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-dark'}"
            title="App Catalog"
          >
            <span class="material-symbols-outlined text-[20px] flex-shrink-0 {activeMenu === 'catalog' ? 'text-brand-red' : 'text-neutral-500'}">grid_view</span>
            {#if sidebarExpanded}<span class="whitespace-nowrap overflow-hidden">App Catalog</span>{/if}
          </button>

          <!-- Key Store -->
          <button
            type="button"
            onclick={() => { activeMenu = 'keystore'; isMobileSidebarOpen = false; }}
            class="w-full flex items-center {sidebarExpanded ? 'gap-3 px-4' : 'justify-center px-0'} py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-all text-left cursor-pointer {activeMenu === 'keystore' ? 'bg-brand-red-subtle text-brand-red font-extrabold shadow-sm' : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-dark'}"
            title="Key Store"
          >
            <span class="material-symbols-outlined text-[20px] flex-shrink-0 {activeMenu === 'keystore' ? 'text-brand-red' : 'text-neutral-500'}">key</span>
            {#if sidebarExpanded}<span class="whitespace-nowrap overflow-hidden">Key Store</span>{/if}
          </button>
        </div>

        <!-- Section: Account -->
        <div class="space-y-1">
          {#if sidebarExpanded}
            <p class="px-4 text-[11px] font-medium text-neutral-400 mb-2 whitespace-nowrap overflow-hidden">
              Account
            </p>
          {:else}
            <div class="w-8 mx-auto border-t border-neutral-200 mb-3"></div>
          {/if}

          <!-- Billing -->
          <button
            type="button"
            onclick={() => { activeMenu = 'billing'; isMobileSidebarOpen = false; }}
            class="w-full flex items-center {sidebarExpanded ? 'gap-3 px-4' : 'justify-center px-0'} py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-all text-left cursor-pointer {activeMenu === 'billing' ? 'bg-brand-red-subtle text-brand-red font-extrabold shadow-sm' : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-dark'}"
            title="Billing"
          >
            <span class="material-symbols-outlined text-[20px] flex-shrink-0 {activeMenu === 'billing' ? 'text-brand-red' : 'text-neutral-500'}">credit_card</span>
            {#if sidebarExpanded}<span class="whitespace-nowrap overflow-hidden">Billing</span>{/if}
          </button>

          <!-- Helpdesk -->
          <button
            type="button"
            onclick={() => { activeMenu = 'helpdesk'; isMobileSidebarOpen = false; }}
            class="w-full flex items-center {sidebarExpanded ? 'gap-3 px-4' : 'justify-center px-0'} py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-all text-left cursor-pointer {activeMenu === 'helpdesk' ? 'bg-brand-red-subtle text-brand-red font-extrabold shadow-sm' : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-dark'}"
            title="Helpdesk"
          >
            <span class="material-symbols-outlined text-[20px] flex-shrink-0 {activeMenu === 'helpdesk' ? 'text-brand-red' : 'text-neutral-500'}">headphones</span>
            {#if sidebarExpanded}<span class="whitespace-nowrap overflow-hidden">Helpdesk</span>{/if}
          </button>

          <!-- Announcement -->
          <button
            type="button"
            onclick={() => { activeMenu = 'announcement'; isMobileSidebarOpen = false; }}
            class="w-full flex items-center {sidebarExpanded ? 'justify-between px-4' : 'justify-center px-0'} py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-all text-left cursor-pointer {activeMenu === 'announcement' ? 'bg-brand-red-subtle text-brand-red font-extrabold shadow-sm' : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-dark'}"
            title="Announcement"
          >
            {#if sidebarExpanded}
              <div class="flex items-center gap-3">
                <span class="material-symbols-outlined text-[20px] flex-shrink-0 {activeMenu === 'announcement' ? 'text-brand-red' : 'text-neutral-500'}">notifications</span>
                <span class="whitespace-nowrap overflow-hidden">Announcement</span>
              </div>
              <span class="w-2 h-2 rounded-full bg-brand-red"></span>
            {:else}
              <span class="relative">
                <span class="material-symbols-outlined text-[20px] flex-shrink-0 {activeMenu === 'announcement' ? 'text-brand-red' : 'text-neutral-500'}">notifications</span>
                <span class="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-brand-red"></span>
              </span>
            {/if}
          </button>
        </div>

      </nav>
    </div>

    <!-- Bottom User Profile Pill with Dropdown Popup -->
    <div class="{sidebarExpanded ? 'p-4' : 'p-2'} border-t border-neutral-200/90 relative transition-all duration-300 flex-shrink-0">
      
      {#if isUserDropdownOpen && sidebarExpanded}
        <div class="absolute bottom-full left-4 right-4 mb-2 bg-white rounded-2xl border border-neutral-200 shadow-xl p-2 z-50 animate-in fade-in slide-in-from-bottom-2 duration-150">
          <button
            type="button"
            onclick={() => onNavigate('landing')}
            class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-neutral-600 hover:bg-neutral-50 hover:text-brand-red transition-all cursor-pointer text-left"
          >
            <span class="material-symbols-outlined text-[17px]">home</span>
            <span>Kembali ke Web Utama</span>
          </button>
          
          <button
            type="button"
            onclick={() => { activeMenu = 'billing'; isUserDropdownOpen = false; }}
            class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-neutral-600 hover:bg-neutral-50 hover:text-brand-red transition-all cursor-pointer text-left"
          >
            <span class="material-symbols-outlined text-[17px]">account_balance_wallet</span>
            <span>Saldo: {user.balance}</span>
          </button>

          <div class="my-1 border-t border-neutral-100"></div>

          <button
            type="button"
            onclick={handleLogout}
            class="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 transition-all cursor-pointer text-left"
          >
            <span class="material-symbols-outlined text-[17px]">logout</span>
            <span>Keluar (Logout)</span>
          </button>
        </div>
      {/if}

      <!-- User Profile Card Trigger Button -->
      <button
        type="button"
        onclick={() => (isUserDropdownOpen = !isUserDropdownOpen)}
        class="w-full {sidebarExpanded ? 'p-2.5' : 'p-2 justify-center'} rounded-2xl hover:bg-neutral-100/90 transition-all flex items-center {sidebarExpanded ? 'justify-between' : 'justify-center'} cursor-pointer group text-left"
        title={user.name}
      >
        <div class="flex items-center {sidebarExpanded ? 'gap-3' : ''} min-w-0">
          <div class="w-9 h-9 rounded-full bg-neutral-200 text-neutral-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
            DP
          </div>
          {#if sidebarExpanded}
            <div class="min-w-0 flex-1">
              <p class="text-xs font-bold text-neutral-dark truncate leading-tight">{user.name}</p>
              <p class="text-[11px] text-neutral-400 truncate leading-tight mt-0.5">{user.email}</p>
            </div>
          {/if}
        </div>
        {#if sidebarExpanded}
          <span class="material-symbols-outlined text-[18px] text-neutral-400 group-hover:text-neutral-dark transition-transform {isUserDropdownOpen ? 'rotate-180' : ''}">
            keyboard_arrow_up
          </span>
        {/if}
      </button>

    </div>
  </aside>

  <!-- ================= RIGHT MAIN CONTENT CONTAINER ================= -->
  <div class="flex-1 flex flex-col min-w-0 transition-[margin] duration-300 ease-in-out page-enter-active {sidebarPinned ? 'lg:ml-64' : 'lg:ml-[72px]'}">
    
    <!-- Mobile Header Bar (< lg) -->
    <header class="lg:hidden bg-white border-b border-neutral-200 px-6 py-4 flex items-center justify-between sticky top-0 z-30">
      <button
        type="button"
        onclick={() => (isMobileSidebarOpen = true)}
        class="p-2 -ml-2 rounded-xl text-neutral-600 hover:bg-neutral-100"
      >
        <span class="material-symbols-outlined text-[24px]">menu</span>
      </button>
      
      <span class="font-extrabold text-base tracking-tight text-neutral-dark">
        STARSHIP<span class="text-brand-red">.</span>
      </span>

      <button
        type="button"
        onclick={() => onNavigate('landing')}
        class="text-xs font-bold text-brand-red"
      >
        Web Utama
      </button>
    </header>

    <!-- Content Body Router based on activeMenu -->
    <main class="flex-1 p-6 sm:p-10 lg:p-14 max-w-6xl w-full mx-auto">
      
      <!-- ================= 1. HOME VIEW (Dashboard Overview with Stats, Balance, Promo) ================= -->
      {#if activeMenu === "home"}
        <div class="animate-in fade-in duration-300 space-y-6 sm:space-y-8">
          
          <!-- Greeting Header -->
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p class="text-xs font-bold text-brand-red uppercase tracking-widest mb-1">Dashboard Overview</p>
              <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight flex items-center gap-2">
                <span>Selamat Datang, {user.name.split(' ')[0]}!</span>
                <span class="material-symbols-outlined text-amber-500 text-[26px] sm:text-[30px] inline-block">waving_hand</span>
              </h1>
              <p class="text-xs sm:text-sm text-neutral-secondary mt-1 font-normal">
                Ringkasan akun dan layanan cloud Anda di Datacenter Gd. Cyber 1 Jakarta.
              </p>
            </div>
            <div class="flex items-center gap-2 text-xs text-neutral-400">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span class="font-medium text-neutral-600">All Systems Operational</span>
            </div>
          </div>

          <!-- ===== Stat Cards Row ===== -->
          <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            
            <!-- Stat 1: Active VMs -->
            <div class="bg-white rounded-[22px] border border-neutral-200/90 shadow-sm p-5 sm:p-6 hover:shadow-md transition-shadow group relative overflow-hidden">
              <div class="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-emerald-50 to-transparent rounded-bl-[40px] opacity-80"></div>
              <div class="relative">
                <div class="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3">
                  <span class="material-symbols-outlined text-[22px]">dns</span>
                </div>
                <p class="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">Active VMs</p>
                <div class="flex items-end gap-1.5">
                  <span class="text-2xl sm:text-3xl font-extrabold text-neutral-dark leading-none">{instances.filter(i => i.status === 'running').length}</span>
                  <span class="text-xs text-neutral-400 font-medium mb-0.5">/ {instances.length} total</span>
                </div>
              </div>
            </div>

            <!-- Stat 2: Saldo / Balance -->
            <div class="bg-white rounded-[22px] border border-neutral-200/90 shadow-sm p-5 sm:p-6 hover:shadow-md transition-shadow group relative overflow-hidden">
              <div class="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-blue-50 to-transparent rounded-bl-[40px] opacity-80"></div>
              <div class="relative">
                <div class="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                  <span class="material-symbols-outlined text-[22px]">account_balance_wallet</span>
                </div>
                <p class="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">Saldo</p>
                <div class="flex items-end gap-1.5">
                  <span class="text-lg sm:text-xl font-extrabold text-neutral-dark leading-none">{user.balance}</span>
                </div>
              </div>
            </div>

            <!-- Stat 3: Bandwidth Usage -->
            <div class="bg-white rounded-[22px] border border-neutral-200/90 shadow-sm p-5 sm:p-6 hover:shadow-md transition-shadow group relative overflow-hidden">
              <div class="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-purple-50 to-transparent rounded-bl-[40px] opacity-80"></div>
              <div class="relative">
                <div class="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-3">
                  <span class="material-symbols-outlined text-[22px]">speed</span>
                </div>
                <p class="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">Bandwidth</p>
                <div class="flex items-end gap-1.5">
                  <span class="text-2xl sm:text-3xl font-extrabold text-neutral-dark leading-none">128</span>
                  <span class="text-xs text-neutral-400 font-medium mb-0.5">GB / bulan ini</span>
                </div>
              </div>
            </div>

            <!-- Stat 4: Uptime -->
            <div class="bg-white rounded-[22px] border border-neutral-200/90 shadow-sm p-5 sm:p-6 hover:shadow-md transition-shadow group relative overflow-hidden">
              <div class="absolute top-0 right-0 w-20 h-20 bg-gradient-to-bl from-amber-50 to-transparent rounded-bl-[40px] opacity-80"></div>
              <div class="relative">
                <div class="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-3">
                  <span class="material-symbols-outlined text-[22px]">timer</span>
                </div>
                <p class="text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">Avg. Uptime</p>
                <div class="flex items-end gap-1.5">
                  <span class="text-2xl sm:text-3xl font-extrabold text-neutral-dark leading-none">99.98</span>
                  <span class="text-xs text-neutral-400 font-medium mb-0.5">%</span>
                </div>
              </div>
            </div>

          </div>

          <!-- ===== Balance + Promo Row ===== -->
          <div class="grid grid-cols-1 lg:grid-cols-5 gap-5 sm:gap-6">

            <!-- Balance Management Card (3 col) -->
            <div class="lg:col-span-3 bg-white rounded-[24px] border border-neutral-200/90 shadow-sm p-6 sm:p-7">
              <div class="flex items-center justify-between mb-5">
                <h2 class="text-base sm:text-lg font-extrabold text-neutral-dark tracking-tight flex items-center gap-2">
                  <span class="material-symbols-outlined text-[20px] text-blue-600">account_balance_wallet</span>
                  STARSHIP Wallet
                </h2>
                <button
                  type="button"
                  onclick={() => { activeMenu = 'billing'; }}
                  class="text-xs font-bold text-brand-red hover:underline cursor-pointer"
                >
                  Lihat Riwayat →
                </button>
              </div>

              <!-- Balance Display -->
              <div class="bg-gradient-to-br from-neutral-900 via-neutral-800 to-neutral-900 rounded-2xl p-5 sm:p-6 text-white mb-5 relative overflow-hidden">
                <div class="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-brand-red/15 to-transparent rounded-bl-[60px]"></div>
                <div class="absolute bottom-0 left-0 w-24 h-24 bg-gradient-to-tr from-brand-orange/10 to-transparent rounded-tr-[50px]"></div>
                <div class="relative">
                  <p class="text-[11px] font-bold uppercase tracking-widest text-neutral-400 mb-2">Saldo Tersedia</p>
                  <div class="text-3xl sm:text-4xl font-extrabold tracking-tight">{user.balance}</div>
                  <p class="text-xs text-neutral-400 mt-2 font-normal">Estimasi cukup untuk ~42 hari pemakaian aktif</p>
                </div>
              </div>

              <!-- Quick Actions -->
              <div class="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onclick={() => showToast("Membuka menu Top-Up via QRIS / BCA Virtual Account...")}
                  class="flex flex-col items-center gap-2 p-3 rounded-xl bg-brand-red-subtle hover:bg-red-100 text-brand-red transition-all cursor-pointer group"
                >
                  <span class="material-symbols-outlined text-[22px] group-hover:scale-110 transition-transform">add_circle</span>
                  <span class="text-[11px] font-bold">Top-Up</span>
                </button>
                <button
                  type="button"
                  onclick={() => showToast("Membuka riwayat transaksi wallet...")}
                  class="flex flex-col items-center gap-2 p-3 rounded-xl bg-neutral-50 hover:bg-neutral-100 text-neutral-600 transition-all cursor-pointer group"
                >
                  <span class="material-symbols-outlined text-[22px] group-hover:scale-110 transition-transform">receipt_long</span>
                  <span class="text-[11px] font-bold">Transaksi</span>
                </button>
                <button
                  type="button"
                  onclick={() => showToast("Membuka pengaturan auto-renewal...")}
                  class="flex flex-col items-center gap-2 p-3 rounded-xl bg-neutral-50 hover:bg-neutral-100 text-neutral-600 transition-all cursor-pointer group"
                >
                  <span class="material-symbols-outlined text-[22px] group-hover:scale-110 transition-transform">autorenew</span>
                  <span class="text-[11px] font-bold">Auto-Pay</span>
                </button>
              </div>
            </div>

            <!-- Promo / Event Banner (2 col) -->
            <div class="lg:col-span-2 space-y-5">
              
              <!-- Active Promo -->
              <div class="bg-gradient-to-br from-brand-red via-red-600 to-brand-orange rounded-[24px] p-6 text-white relative overflow-hidden shadow-lg shadow-brand-red/15">
                <div class="absolute top-0 right-0 w-28 h-28 bg-white/5 rounded-bl-[50px]"></div>
                <div class="absolute -bottom-4 -left-4 w-20 h-20 bg-white/5 rounded-full"></div>
                <div class="relative">
                  <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 text-[10px] font-bold uppercase tracking-wider mb-3 backdrop-blur-sm">
                    <span class="w-1.5 h-1.5 rounded-full bg-yellow-300 animate-pulse"></span>
                    Promo Aktif
                  </div>
                  <h3 class="text-lg sm:text-xl font-extrabold leading-tight mb-2 flex items-center gap-2">
                    <span class="material-symbols-outlined text-[22px] text-yellow-300">rocket_launch</span>
                    <span>Diskon 30% VPS Baru!</span>
                  </h3>
                  <p class="text-xs text-white/80 leading-relaxed font-normal mb-4">
                    Deploy VPS baru dan dapatkan diskon 30% untuk 3 bulan pertama. Berlaku sampai 31 Oktober 2026.
                  </p>
                  <button
                    type="button"
                    onclick={() => { activeMenu = 'vm'; showToast("Promo 30% diterapkan otomatis saat deploy VM baru!"); }}
                    class="px-4 py-2 rounded-xl bg-white text-brand-red font-bold text-xs shadow-md hover:shadow-lg transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Klaim Sekarang
                  </button>
                </div>
              </div>

              <!-- Event Card -->
              <div class="bg-white rounded-[24px] border border-neutral-200/90 shadow-sm p-5 sm:p-6 relative overflow-hidden">
                <div class="absolute top-0 right-0 w-16 h-16 bg-gradient-to-bl from-amber-50 to-transparent rounded-bl-[30px]"></div>
                <div class="relative">
                  <div class="flex items-center gap-2 mb-3">
                    <span class="material-symbols-outlined text-[18px] text-amber-500">event</span>
                    <span class="text-[10px] font-bold uppercase tracking-wider text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">Upcoming Event</span>
                  </div>
                  <h3 class="text-sm font-extrabold text-neutral-dark mb-1">STARSHIP Webinar: Cloud Security</h3>
                  <p class="text-xs text-neutral-secondary leading-relaxed font-normal mb-3">
                    Pelajari best practices keamanan server dan cloud infrastructure bersama engineer kami.
                  </p>
                  <div class="flex items-center justify-between">
                    <span class="text-[11px] font-bold text-neutral-400 flex items-center gap-1.5">
                      <span class="material-symbols-outlined text-[15px] text-neutral-400">calendar_today</span>
                      <span>5 November 2026 • 19:00 WIB</span>
                    </span>
                    <button
                      type="button"
                      onclick={() => showToast("Berhasil mendaftar webinar! Link Zoom akan dikirim via email.")}
                      class="text-xs font-bold text-brand-red hover:underline cursor-pointer"
                    >
                      Daftar →
                    </button>
                  </div>
                </div>
              </div>

            </div>

          </div>

          <!-- ===== Active Servers Quick View ===== -->
          <div class="bg-white rounded-[24px] border border-neutral-200/90 shadow-sm p-6 sm:p-7">
            <div class="flex items-center justify-between mb-5">
              <h2 class="text-base sm:text-lg font-extrabold text-neutral-dark tracking-tight flex items-center gap-2">
                <span class="material-symbols-outlined text-[20px] text-emerald-600">dns</span>
                Server Aktif
              </h2>
              <button
                type="button"
                onclick={() => { activeMenu = 'vm'; }}
                class="text-xs font-bold text-brand-red hover:underline cursor-pointer"
              >
                Lihat Semua →
              </button>
            </div>
            
            <div class="space-y-3">
              {#each instances as server (server.id)}
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-neutral-50/70 border border-neutral-100 hover:border-neutral-200 transition-colors">
                  <div class="flex items-center gap-3.5">
                    <div class="w-10 h-10 rounded-xl {server.status === 'running' ? 'bg-emerald-50 text-emerald-600' : server.status === 'rebooting' ? 'bg-amber-50 text-amber-600' : 'bg-neutral-100 text-neutral-400'} flex items-center justify-center flex-shrink-0">
                      <span class="material-symbols-outlined text-[20px]">{server.osIcon}</span>
                    </div>
                    <div>
                      <span class="text-sm font-bold text-neutral-dark block">{server.name}</span>
                      <span class="text-[11px] text-neutral-400">{server.os} • {server.ip}</span>
                    </div>
                  </div>
                  <div class="flex items-center gap-3">
                    <span class="text-xs text-neutral-400 font-medium">{server.cpu} • {server.ram}</span>
                    {#if server.status === "running"}
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        Running
                      </span>
                    {:else if server.status === "rebooting"}
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                        <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                        Rebooting
                      </span>
                    {:else}
                      <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-neutral-100 text-neutral-500 border border-neutral-200">
                        <span class="w-1.5 h-1.5 rounded-full bg-neutral-400"></span>
                        Stopped
                      </span>
                    {/if}
                  </div>
                </div>
              {/each}
            </div>
          </div>

          <!-- ===== Quick Actions Grid ===== -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <button
              type="button"
              onclick={() => (activeMenu = 'vm')}
              class="bg-white rounded-[20px] border border-neutral-200/90 shadow-sm p-5 flex flex-col items-center gap-3 hover:shadow-md hover:border-brand-red/30 transition-all cursor-pointer group"
            >
              <div class="w-11 h-11 rounded-xl bg-brand-red-subtle text-brand-red flex items-center justify-center group-hover:scale-110 transition-transform">
                <span class="material-symbols-outlined text-[22px]">add_circle</span>
              </div>
              <span class="text-xs font-bold text-neutral-dark">Deploy VM Baru</span>
            </button>
            <button
              type="button"
              onclick={() => (activeMenu = 'catalog')}
              class="bg-white rounded-[20px] border border-neutral-200/90 shadow-sm p-5 flex flex-col items-center gap-3 hover:shadow-md hover:border-purple-300 transition-all cursor-pointer group"
            >
              <div class="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <span class="material-symbols-outlined text-[22px]">grid_view</span>
              </div>
              <span class="text-xs font-bold text-neutral-dark">App Catalog</span>
            </button>
            <button
              type="button"
              onclick={() => (activeMenu = 'keystore')}
              class="bg-white rounded-[20px] border border-neutral-200/90 shadow-sm p-5 flex flex-col items-center gap-3 hover:shadow-md hover:border-amber-300 transition-all cursor-pointer group"
            >
              <div class="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <span class="material-symbols-outlined text-[22px]">key</span>
              </div>
              <span class="text-xs font-bold text-neutral-dark">SSH Keys</span>
            </button>
            <button
              type="button"
              onclick={() => (activeMenu = 'helpdesk')}
              class="bg-white rounded-[20px] border border-neutral-200/90 shadow-sm p-5 flex flex-col items-center gap-3 hover:shadow-md hover:border-blue-300 transition-all cursor-pointer group"
            >
              <div class="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-110 transition-transform">
                <span class="material-symbols-outlined text-[22px]">headphones</span>
              </div>
              <span class="text-xs font-bold text-neutral-dark">Helpdesk</span>
            </button>
          </div>

          <!-- Live Infrastructure Status Footer -->
          <div class="pt-4 border-t border-neutral-200/60 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-neutral-400">
            <div class="flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span class="font-medium text-neutral-600">Datacenter Gd. Cyber 1 Jakarta (Tier-3) • OpenIXP &amp; IIX Operational</span>
            </div>
            <div>
              <span>SLA Uptime: 99.98% Terjamin</span>
            </div>
          </div>

        </div>

      <!-- ================= 2. VIRTUAL MACHINE VIEW ================= -->
      {:else if activeMenu === "vm"}
        <div class="animate-in fade-in duration-300 space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Virtual Machine</h1>
              <p class="text-xs sm:text-sm text-neutral-secondary mt-1">Daftar instance Cloud VPS aktif Anda di Datacenter Gd. Cyber 1.</p>
            </div>
            <button
              type="button"
              onclick={() => showToast("Membuka form pembuatan Virtual Machine baru...")}
              class="px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold shadow-md shadow-brand-red/25 transition-all flex items-center gap-2 cursor-pointer"
            >
              <span class="material-symbols-outlined text-[18px]">add</span>
              <span>Deploy VM Baru</span>
            </button>
          </div>

          <!-- VM Table -->
          <div class="bg-white rounded-3xl border border-neutral-200/90 shadow-sm overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="bg-neutral-50 text-[11px] font-extrabold uppercase tracking-wider text-neutral-400 border-b border-neutral-200/80">
                    <th class="py-3.5 px-6">Nama Server &amp; OS</th>
                    <th class="py-3.5 px-6">Dedicated IPv4</th>
                    <th class="py-3.5 px-6">Spesifikasi</th>
                    <th class="py-3.5 px-6">Status</th>
                    <th class="py-3.5 px-6 text-right">Kontrol</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-neutral-100 text-xs font-medium text-neutral-body">
                  {#each instances as server (server.id)}
                    <tr class="hover:bg-neutral-50/70 transition-colors">
                      <td class="py-4 px-6">
                        <div class="flex items-center gap-3">
                          <div class="w-9 h-9 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-600">
                            <span class="material-symbols-outlined text-[19px]">{server.osIcon}</span>
                          </div>
                          <div>
                            <span class="font-extrabold text-neutral-dark text-sm block">{server.name}</span>
                            <span class="text-[11px] text-neutral-400">{server.os}</span>
                          </div>
                        </div>
                      </td>

                      <td class="py-4 px-6">
                        <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-neutral-100 font-mono text-[11px]">
                          <span>{server.ip}</span>
                          <button
                            type="button"
                            onclick={() => copyToClipboard(server.ip, server.id)}
                            class="text-neutral-400 hover:text-brand-red cursor-pointer"
                            title="Salin IP"
                          >
                            <span class="material-symbols-outlined text-[15px]">
                              {copiedIp === server.id ? 'check' : 'content_copy'}
                            </span>
                          </button>
                        </div>
                      </td>

                      <td class="py-4 px-6">
                        <div class="font-bold text-neutral-dark">{server.cpu} • {server.ram}</div>
                        <div class="text-[11px] text-neutral-400">{server.disk}</div>
                      </td>

                      <td class="py-4 px-6">
                        {#if server.status === "running"}
                          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                            Running
                          </span>
                        {:else if server.status === "rebooting"}
                          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
                            Rebooting...
                          </span>
                        {:else}
                          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-neutral-100 text-neutral-600 border border-neutral-200">
                            <span class="w-1.5 h-1.5 rounded-full bg-neutral-400"></span>
                            Stopped
                          </span>
                        {/if}
                      </td>

                      <td class="py-4 px-6 text-right">
                        <div class="inline-flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onclick={() => toggleServerStatus(server.id)}
                            class="p-1.5 rounded-lg border border-neutral-200 hover:border-neutral-300 text-neutral-600 transition-colors cursor-pointer"
                            title={server.status === 'running' ? 'Matikan server' : 'Hidupkan server'}
                          >
                            <span class="material-symbols-outlined text-[17px] {server.status === 'running' ? 'text-emerald-600' : 'text-neutral-400'}">power_settings_new</span>
                          </button>
                          <button
                            type="button"
                            disabled={server.status !== 'running'}
                            onclick={() => rebootServer(server.id)}
                            class="p-1.5 rounded-lg border border-neutral-200 hover:border-neutral-300 text-neutral-600 hover:text-brand-red transition-colors disabled:opacity-40 cursor-pointer"
                            title="Reboot server"
                          >
                            <span class="material-symbols-outlined text-[17px]">restart_alt</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  {/each}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      <!-- ================= 3. APP CATALOG VIEW ================= -->
      {:else if activeMenu === "catalog"}
        <div class="animate-in fade-in duration-300 space-y-6">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">App Catalog</h1>
            <p class="text-xs sm:text-sm text-neutral-secondary mt-1">Deploy aplikasi dan stack siap pakai dalam 1 klik pada Cloud VPS Anda.</p>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {#each appCatalog as app (app.id)}
              <div class="bg-white rounded-3xl border border-neutral-200/90 shadow-sm p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                <div>
                  <div class="flex items-center justify-between mb-4">
                    <div class="w-10 h-10 rounded-xl bg-neutral-100 text-brand-red flex items-center justify-center">
                      <span class="material-symbols-outlined text-[22px]">{app.icon}</span>
                    </div>
                    <span class="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-600">
                      {app.cat}
                    </span>
                  </div>
                  <h3 class="text-base font-extrabold text-neutral-dark mb-1">{app.name}</h3>
                  <p class="text-xs text-neutral-secondary leading-relaxed font-normal">{app.desc}</p>
                </div>
                <div class="mt-6 pt-4 border-t border-neutral-100 flex items-center justify-between">
                  <span class="text-xs font-bold text-neutral-dark">1-Click Deploy</span>
                  <button
                    type="button"
                    onclick={() => showToast(`Memulai deployment template ${app.name}...`)}
                    class="px-3.5 py-1.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                  >
                    Deploy
                  </button>
                </div>
              </div>
            {/each}
          </div>
        </div>

      <!-- ================= 4. KEY STORE VIEW ================= -->
      {:else if activeMenu === "keystore"}
        <div class="animate-in fade-in duration-300 space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Key Store (SSH Keys)</h1>
              <p class="text-xs sm:text-sm text-neutral-secondary mt-1">Kelola Public Key SSH untuk autentikasi terminal root yang aman.</p>
            </div>
            <button
              type="button"
              onclick={() => showToast("Membuka modal tambah SSH Key baru...")}
              class="px-4 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold shadow-md shadow-brand-red/25 transition-all flex items-center gap-2 cursor-pointer"
            >
              <span class="material-symbols-outlined text-[18px]">add</span>
              <span>Tambah SSH Key</span>
            </button>
          </div>

          <div class="bg-white rounded-3xl border border-neutral-200/90 shadow-sm p-6 space-y-4">
            {#each sshKeys as key (key.id)}
              <div class="p-4 rounded-2xl bg-neutral-50 border border-neutral-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="flex items-center gap-3.5">
                  <div class="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0">
                    <span class="material-symbols-outlined text-[20px]">key</span>
                  </div>
                  <div>
                    <div class="flex items-center gap-2">
                      <span class="text-sm font-bold text-neutral-dark">{key.name}</span>
                      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700">{key.type}</span>
                    </div>
                    <p class="font-mono text-xs text-neutral-400 mt-0.5">{key.fingerprint}</p>
                  </div>
                </div>

                <div class="flex items-center gap-3 text-xs text-neutral-400">
                  <span>Ditambahkan: {key.added}</span>
                  <button
                    type="button"
                    onclick={() => showToast(`Kunci ${key.name} dihapus.`)}
                    class="p-1 text-neutral-400 hover:text-red-600 transition-colors cursor-pointer"
                    title="Hapus Kunci"
                  >
                    <span class="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
              </div>
            {/each}
          </div>
        </div>

      <!-- ================= 5. BILLING VIEW ================= -->
      {:else if activeMenu === "billing"}
        <div class="animate-in fade-in duration-300 space-y-6">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Billing &amp; Invoices</h1>
            <p class="text-xs sm:text-sm text-neutral-secondary mt-1">Saldo STARSHIP Wallet dan riwayat pembayaran invoice cloud Anda.</p>
          </div>

          <!-- Balance Card -->
          <div class="bg-white rounded-3xl border border-neutral-200/90 shadow-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-neutral-400">Sisa Saldo STARSHIP Wallet</span>
              <div class="text-3xl font-extrabold text-neutral-dark mt-1">{user.balance}</div>
              <p class="text-xs text-neutral-secondary mt-1 font-normal">Mencukupi untuk kebutuhan ~42 hari pemakaian aktif.</p>
            </div>
            <button
              type="button"
              onclick={() => showToast("Membuka menu Top-Up via QRIS / BCA Virtual Account...")}
              class="px-6 py-3 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white font-bold text-xs shadow-md shadow-brand-red/25 transition-all cursor-pointer"
            >
              + Top-Up Saldo
            </button>
          </div>
        </div>

      <!-- ================= 6. HELPDESK VIEW ================= -->
      {:else if activeMenu === "helpdesk"}
        <div class="animate-in fade-in duration-300 space-y-6">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Helpdesk &amp; Support</h1>
            <p class="text-xs sm:text-sm text-neutral-secondary mt-1">Bantuan teknis 24/7 langsung dari engineer kami di Datacenter Gd. Cyber 1 Jakarta.</p>
          </div>

          <div class="bg-white rounded-3xl border border-neutral-200/90 shadow-sm p-8 max-w-xl space-y-4">
            <h3 class="font-extrabold text-base text-neutral-dark">Kirim Tiket Gangguan / Pertanyaan</h3>
            <div class="space-y-3">
              <div>
                <label for="ticket-subject" class="block text-xs font-bold text-neutral-dark mb-1">Subjek Masalah</label>
                <input id="ticket-subject" type="text" placeholder="Contoh: Bantuan setting Reverse DNS..." class="w-full px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs focus:outline-none focus:border-brand-red"/>
              </div>
              <div>
                <label for="ticket-body" class="block text-xs font-bold text-neutral-dark mb-1">Deskripsi Kendala</label>
                <textarea id="ticket-body" rows="4" placeholder="Jelaskan kendala teknis atau IP server yang bersangkutan..." class="w-full px-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs focus:outline-none focus:border-brand-red"></textarea>
              </div>
              <button
                type="button"
                onclick={() => showToast("Tiket berhasil dikirim ke teknisi support.")}
                class="px-6 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold transition-all shadow-md cursor-pointer"
              >
                Kirim Tiket
              </button>
            </div>
          </div>
        </div>

      <!-- ================= 7. ANNOUNCEMENT VIEW ================= -->
      {:else if activeMenu === "announcement"}
        <div class="animate-in fade-in duration-300 space-y-6">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">Pengumuman &amp; Maintenance</h1>
            <p class="text-xs sm:text-sm text-neutral-secondary mt-1">Pemberitahuan pemeliharaan jaringan, rilis fitur baru, dan status infrastruktur.</p>
          </div>

          <div class="space-y-4">
            <div class="bg-white rounded-3xl border border-neutral-200/90 shadow-sm p-6">
              <div class="flex items-center gap-2 mb-2">
                <span class="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">System Update</span>
                <span class="text-xs text-neutral-400">22 Oktober 2026</span>
              </div>
              <h3 class="font-extrabold text-base text-neutral-dark mb-1">Upgrade Storage NVMe Gen4 di Gd. Cyber 1 Selesai</h3>
              <p class="text-xs text-neutral-secondary leading-relaxed font-normal">
                Peningkatan performa storage pool Gen4 telah selesai dilakukan tanpa downtime. IOPS server meningkat hingga 35%.
              </p>
            </div>
          </div>
        </div>
      {/if}

    </main>

  </div>

</div>
