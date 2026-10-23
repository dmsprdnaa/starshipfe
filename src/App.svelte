<script lang="ts">
  import Login from "./lib/Login.svelte";
  import Dashboard from "./lib/Dashboard.svelte";

  // Reactive routing state ('landing' | 'login' | 'dashboard')
  let currentPage = $state<"landing" | "login" | "dashboard">("landing");

  function navigateTo(page: "landing" | "login" | "dashboard") {
    currentPage = page;
    if (typeof window !== "undefined") {
      if (page === "login") {
        window.location.hash = "#/login";
      } else if (page === "dashboard") {
        window.location.hash = "#/dashboard";
      } else {
        window.location.hash = "#/";
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function syncHashRoute() {
    if (typeof window === "undefined") return;
    const hash = window.location.hash;
    if (hash === "#/login" || hash === "#login") {
      currentPage = "login";
    } else if (hash === "#/dashboard" || hash === "#dashboard" || hash === "#portal") {
      currentPage = "dashboard";
    } else {
      currentPage = "landing";
    }
  }

  $effect(() => {
    syncHashRoute();
    window.addEventListener("hashchange", syncHashRoute);
    return () => {
      window.removeEventListener("hashchange", syncHashRoute);
    };
  });

  // Reactive state for FAQ accordion (Svelte 5)
  let openFaq = $state<number | null>(0); // Default open first FAQ

  // Reactive state for Floating Navbar (hide on scroll down, show on scroll up & idle)
  let isNavbarVisible = $state(true);
  let scrollTimeout: any = null;
  let lastScrollY = 0;

  // Reactive state for Produk Mega Menu Dropdown & Mobile Navigation
  let isProductMenuOpen = $state(false);
  let isMobileNavOpen = $state(false);
  let isMobileProductOpen = $state(false);
  let productMenuTimeout: any = null;

  function handleProductMouseEnter() {
    if (productMenuTimeout) clearTimeout(productMenuTimeout);
    isProductMenuOpen = true;
  }

  function handleProductMouseLeave() {
    productMenuTimeout = setTimeout(() => {
      isProductMenuOpen = false;
    }, 180);
  }

  function toggleProductMenu() {
    isProductMenuOpen = !isProductMenuOpen;
  }

  function closeAllMenus() {
    isProductMenuOpen = false;
    isMobileNavOpen = false;
    isMobileProductOpen = false;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      closeAllMenus();
    }
  }

  $effect(() => {
    if (typeof document !== "undefined") {
      if (isMobileNavOpen) {
        document.body.style.overflow = "hidden";
      } else {
        document.body.style.overflow = "";
      }
    }
  });

  function handleScroll() {
    if (typeof window === "undefined") return;
    if (isMobileNavOpen) return;

    const currentScrollY = window.scrollY;

    // 1. Near the top: Always visible
    if (currentScrollY < 40) {
      isNavbarVisible = true;
      if (scrollTimeout) clearTimeout(scrollTimeout);
      lastScrollY = currentScrollY;
      return;
    }

    // 2. Scrolling UP: Show immediately!
    if (currentScrollY < lastScrollY - 6) {
      isNavbarVisible = true;
      if (scrollTimeout) clearTimeout(scrollTimeout);
      lastScrollY = currentScrollY;
      return;
    }

    // 3. Scrolling DOWN: Hide while actively scrolling down
    if (currentScrollY > lastScrollY + 6) {
      isNavbarVisible = false;
    }

    lastScrollY = currentScrollY;

    // 4. When scrolling stops / user is idle: Show navbar!
    if (scrollTimeout) clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      isNavbarVisible = true;
    }, 280);
  }

  $effect(() => {
    if (typeof window === "undefined") return;
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  });

  function toggleFaq(index: number) {
    openFaq = openFaq === index ? null : index;
  }

  interface Plan {
    id: string;
    name: string;
    tier?: string;
    price: string;
    badge?: string;
    badgeGradient?: boolean;
    ringColor?: string;
    note?: string;
    cpu: string;
    ram: string;
    ssd: string;
    ip: string;
  }

  const plans: Plan[] = [
    {
      id: "v1",
      name: "STARSHIP V1",
      tier: "Entry",
      price: "Rp25.000",
      badge: "Best Seller",
      ringColor: "ring-brand-red",
      note: "Cocok untuk website statis, tunneling & VPN personal",
      cpu: "1 Core vCPU Dedicated",
      ram: "1 GB RAM DDR4",
      ssd: "20 GB NVMe High Speed",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v2",
      name: "STARSHIP V2",
      tier: "Micro",
      price: "Rp50.000",
      cpu: "2 Core vCPU",
      ram: "2 GB RAM DDR4",
      ssd: "40 GB NVMe High Speed",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v3",
      name: "STARSHIP V3",
      tier: "Standard",
      price: "Rp80.000",
      badge: "Most Popular",
      badgeGradient: true,
      ringColor: "ring-brand-orange",
      cpu: "4 Core vCPU",
      ram: "4 GB RAM DDR4",
      ssd: "60 GB NVMe High Speed",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v4",
      name: "STARSHIP V4",
      price: "Rp130.000",
      cpu: "4 Core vCPU",
      ram: "8 GB RAM DDR4",
      ssd: "80 GB NVMe",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v5",
      name: "STARSHIP V5",
      price: "Rp195.000",
      cpu: "6 Core vCPU",
      ram: "12 GB RAM DDR4",
      ssd: "100 GB NVMe",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v6",
      name: "STARSHIP V6",
      price: "Rp255.000",
      cpu: "8 Core vCPU",
      ram: "16 GB RAM DDR4",
      ssd: "120 GB NVMe",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v7",
      name: "STARSHIP V7",
      price: "Rp315.000",
      cpu: "10 Core vCPU",
      ram: "20 GB RAM DDR4",
      ssd: "140 GB NVMe",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v8",
      name: "STARSHIP V8",
      price: "Rp375.000",
      cpu: "12 Core vCPU",
      ram: "24 GB RAM DDR4",
      ssd: "160 GB NVMe",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v9",
      name: "STARSHIP V9",
      price: "Rp465.000",
      cpu: "16 Core vCPU",
      ram: "32 GB RAM DDR4",
      ssd: "180 GB NVMe",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v10",
      name: "STARSHIP V10",
      price: "Rp595.000",
      cpu: "20 Core vCPU",
      ram: "40 GB RAM DDR4",
      ssd: "220 GB NVMe",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v11",
      name: "STARSHIP V11",
      price: "Rp765.000",
      cpu: "24 Core vCPU",
      ram: "48 GB RAM DDR4",
      ssd: "260 GB NVMe",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v12",
      name: "STARSHIP V12",
      price: "Rp1.020.000",
      cpu: "32 Core vCPU",
      ram: "64 GB RAM DDR4",
      ssd: "340 GB NVMe",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v13",
      name: "STARSHIP V13",
      price: "Rp1.445.000",
      cpu: "40 Core vCPU",
      ram: "96 GB RAM DDR4",
      ssd: "500 GB NVMe",
      ip: "1 IP Publik Dedicated IPv4",
    },
    {
      id: "v14",
      name: "STARSHIP V14",
      tier: "Enterprise Compute",
      price: "Rp1.870.000",
      cpu: "48 Core vCPU Dedicated",
      ram: "128 GB RAM DDR4",
      ssd: "650 GB NVMe High Speed",
      ip: "1 IP Publik Dedicated IPv4",
    },
  ];

  const faqs = [
    {
      q: "Apakah sudah termasuk IP publik?",
      a: "Ya! Setiap paket VPS di STARSHIP sudah dilengkapi dengan 1 Dedicated IP Publik IPv4 statis tanpa ada biaya tambahan bulanan.",
    },
    {
      q: "Sistem operasi apa saja yang tersedia?",
      a: "Tersedia distro Linux modern termasuk Ubuntu (20.04, 22.04, 24.04), Debian 11 & 12, AlmaLinux 9, dan Rocky Linux 9. Kamu juga bisa me-request custom ISO sesuai kebutuhan arsitekturmu.",
    },
    {
      q: "Bisakah upgrade paket nanti?",
      a: "Bisa kapan saja. Kamu dapat menaikkan spesifikasi vCPU, RAM, dan kapasitas penyimpanan NVMe langsung dari STARSHIP Portal dengan reboot singkat tanpa risiko kehilangan konfigurasi.",
    },
    {
      q: "Apakah ada backup otomatis?",
      a: "Ya, kami menyediakan fitur Automated Daily/Weekly Backup dan Instant Snapshot mandiri di STARSHIP Portal yang disimpan di cluster storage terpisah demi redundansi data.",
    },
    {
      q: "Bagaimana cara pembayarannya?",
      a: "STARSHIP menerima berbagai metode pembayaran instan Indonesia: QRIS (GoPay, OVO, Dana, ShopeePay), Transfer Virtual Account (BCA, Mandiri, BNI, BRI), serta Kartu Kredit/Debit.",
    },
    {
      q: "Ada garansi SLA atau refund?",
      a: "Kami memberikan jaminan Service Level Agreement (SLA) 99.98% serta garansi refund saldo dalam 48 jam jika performa komputasi atau jaringan tidak sesuai dengan standar teknis STARSHIP.",
    },
  ];

  // Interactive state for Pricing Filter and Security Tab
  let pricingFilter = $state<"all" | "starter" | "pro" | "enterprise">("all");
  let activeSecurityTab = $state<"ssh" | "2fa" | "hypervisor">("ssh");

  let filteredPlans = $derived(
    pricingFilter === "all"
      ? plans
      : pricingFilter === "starter"
        ? plans.filter((p) => ["v1", "v2", "v3", "v4"].includes(p.id))
        : pricingFilter === "pro"
          ? plans.filter((p) => ["v5", "v6", "v7", "v8", "v9"].includes(p.id))
          : plans.filter((p) =>
              ["v10", "v11", "v12", "v13", "v14"].includes(p.id)
            )
  );

  // Hero Interactive Server Card State (Svelte 5)
  let heroSelectedOs = $state<"ubuntu" | "debian" | "almalinux">("ubuntu");
  let heroCopied = $state(false);

  function copyHeroSsh() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText("ssh root@103.18.24.89");
    }
    heroCopied = true;
    setTimeout(() => {
      heroCopied = false;
    }, 2000);
  }
</script>

<svelte:window onscroll={handleScroll} onkeydown={handleKeydown} />

{#if currentPage === "dashboard"}
  <Dashboard onNavigate={(page) => navigateTo(page as any)} />
{:else if currentPage === "login"}
  <Login onNavigate={(page) => navigateTo(page as any)} />
{:else}
  <!-- Floating Navigation Bar: Top-level fixed to browser viewport! -->
  <header
    class="fixed left-0 right-0 z-50 flex flex-col items-center px-4 sm:px-6 {isMobileNavOpen
      ? 'inset-0 pt-4 sm:pt-5 overflow-y-auto pb-8'
      : 'top-4 sm:top-5 floating-nav-enter ' +
        (isNavbarVisible
          ? 'translate-y-0 opacity-100 scale-100'
          : '-translate-y-28 opacity-0 scale-[0.96] pointer-events-none')}"
  >
    <div
      class="w-full max-w-7xl bg-white/95 backdrop-blur-md border border-neutral-200/90 shadow-lg shadow-neutral-900/5 rounded-2xl sm:rounded-full px-5 sm:px-7 py-2.5 sm:py-3 flex items-center justify-between gap-4 relative"
    >
      <!-- Left: STARSHIP Brand Logo -->
      <a class="flex items-center gap-2.5 group flex-shrink-0" href="#top" onclick={closeAllMenus}>
        <div
          class="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-red to-brand-orange flex items-center justify-center shadow-md shadow-brand-red/20 group-hover:scale-105 transition-transform"
        >
          <svg
            class="w-5 h-5 text-white"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              d="M12 2.5C12 2.5 7.5 6 7.5 12C7.5 14.5 8.5 17 9.5 18.5L7 21.5H10L12 19L14 21.5H17L14.5 18.5C15.5 17 16.5 14.5 16.5 12C16.5 6 12 2.5 12 2.5ZM12 10.5C11.17 10.5 10.5 9.83 10.5 9C10.5 8.17 11.17 7.5 12 7.5C12.83 7.5 13.5 8.17 13.5 9C13.5 9.83 12.83 10.5 12 10.5Z"
            ></path>
          </svg>
        </div>
        <span class="font-extrabold text-xl tracking-tight text-neutral-dark"
          >STARSHIP<span class="text-brand-red">.</span></span
        >
      </a>

      <!-- Right: Navigation Menu Links + Action Buttons -->
      <div class="flex items-center gap-6 xl:gap-8">
        <!-- Desktop Navigation Links (positioned to the right, adjacent to action buttons) -->
        <nav
          class="hidden lg:flex items-center gap-6 xl:gap-7 text-[14px] font-semibold text-neutral-secondary"
        >
          <!-- PRODUK MEGA MENU DROPDOWN -->
          <div
            class="relative py-2"
            role="none"
            onmouseenter={handleProductMouseEnter}
            onmouseleave={handleProductMouseLeave}
          >
            <button
              type="button"
              class="inline-flex items-center gap-1.5 transition-colors focus:outline-none cursor-pointer {isProductMenuOpen
                ? 'text-brand-red'
                : 'hover:text-brand-red'}"
              onclick={toggleProductMenu}
              aria-expanded={isProductMenuOpen}
            >
              <span>Produk</span>
              <span
                class="material-symbols-outlined text-[18px] transition-transform duration-200 {isProductMenuOpen
                  ? 'rotate-180 text-brand-red'
                  : 'text-neutral-secondary'}"
              >
                keyboard_arrow_down
              </span>
            </button>

            <!-- Mega Menu Popover -->
            {#if isProductMenuOpen}
              <div
                class="absolute top-full -left-20 xl:-left-12 pt-3 w-[660px] max-w-[90vw] z-50 animate-in fade-in slide-in-from-top-2 duration-150"
              >
                <div
                  class="bg-white/98 backdrop-blur-xl border border-neutral-200/90 rounded-2xl shadow-2xl shadow-neutral-900/15 overflow-hidden"
                >
                  <!-- Accent top bar -->
                  <div
                    class="h-1 w-full bg-gradient-to-r from-brand-red via-brand-orange to-brand-red"
                  ></div>

                  <!-- 2-Column Mega Grid -->
                  <div class="p-6 grid grid-cols-2 gap-6 bg-white">
                    <!-- Column 1: Komputasi Cloud -->
                    <div>
                      <div class="flex items-center gap-2 mb-3 px-2">
                        <span class="w-1.5 h-1.5 rounded-full bg-brand-red"></span>
                        <span
                          class="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400"
                          >Komputasi Cloud</span
                        >
                      </div>
                      <div class="space-y-1">
                        <a
                          href="#paket-vm"
                          onclick={closeAllMenus}
                          class="group flex items-start gap-3.5 p-2.5 rounded-xl hover:bg-neutral-subtle transition-all"
                        >
                          <div
                            class="w-9 h-9 rounded-lg bg-brand-red-subtle text-brand-red flex items-center justify-center flex-shrink-0 group-hover:bg-brand-red group-hover:text-white transition-colors"
                          >
                            <span class="material-symbols-outlined text-[20px]"
                              >dns</span
                            >
                          </div>
                          <div class="flex-1 min-w-0">
                            <div class="flex items-center gap-2">
                              <span
                                class="text-sm font-bold text-neutral-dark group-hover:text-brand-red transition-colors"
                                >Standard Cloud VPS</span
                              >
                              <span
                                class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-brand-red-subtle text-brand-red"
                                >Best Seller</span
                              >
                            </div>
                            <p
                              class="text-xs text-neutral-secondary leading-snug mt-0.5"
                            >
                              Instance NVMe fleksibel mulai Rp25rb/bln untuk web & app.
                            </p>
                          </div>
                        </a>

                        <a
                          href="#paket-vm"
                          onclick={closeAllMenus}
                          class="group flex items-start gap-3.5 p-2.5 rounded-xl hover:bg-neutral-subtle transition-all"
                        >
                          <div
                            class="w-9 h-9 rounded-lg bg-orange-50 text-brand-orange flex items-center justify-center flex-shrink-0 group-hover:bg-brand-orange group-hover:text-white transition-colors"
                          >
                            <span class="material-symbols-outlined text-[20px]"
                              >memory</span
                            >
                          </div>
                          <div class="flex-1 min-w-0">
                            <div class="flex items-center gap-2">
                              <span
                                class="text-sm font-bold text-neutral-dark group-hover:text-brand-orange transition-colors"
                                >High-Memory Instance</span
                              >
                              <span
                                class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-100 text-brand-orange"
                                >RAM Besar</span
                              >
                            </div>
                            <p
                              class="text-xs text-neutral-secondary leading-snug mt-0.5"
                            >
                              Rasio RAM tinggi untuk Redis, DB & data processing.
                            </p>
                          </div>
                        </a>

                        <a
                          href="#paket-vm"
                          onclick={closeAllMenus}
                          class="group flex items-start gap-3.5 p-2.5 rounded-xl hover:bg-neutral-subtle transition-all"
                        >
                          <div
                            class="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 group-hover:bg-blue-600 group-hover:text-white transition-colors"
                          >
                            <span class="material-symbols-outlined text-[20px]"
                              >speed</span
                            >
                          </div>
                          <div class="flex-1 min-w-0">
                            <div class="flex items-center gap-2">
                              <span
                                class="text-sm font-bold text-neutral-dark group-hover:text-blue-600 transition-colors"
                                >Dedicated vCPU Server</span
                              >
                              <span
                                class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700"
                                >Dedicated</span
                              >
                            </div>
                            <p
                              class="text-xs text-neutral-secondary leading-snug mt-0.5"
                            >
                              Resource core eksklusif tanpa throttling dan noise neighbor.
                            </p>
                          </div>
                        </a>
                      </div>
                    </div>

                    <!-- Column 2: Storage & Jaringan -->
                    <div>
                      <div class="flex items-center gap-2 mb-3 px-2">
                        <span class="w-1.5 h-1.5 rounded-full bg-brand-orange"></span>
                        <span
                          class="text-[11px] font-extrabold uppercase tracking-wider text-neutral-400"
                          >Storage & Jaringan</span
                        >
                      </div>
                      <div class="space-y-1">
                        <a
                          href="#solusi"
                          onclick={closeAllMenus}
                          class="group flex items-start gap-3.5 p-2.5 rounded-xl hover:bg-neutral-subtle transition-all"
                        >
                          <div
                            class="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors"
                          >
                            <span class="material-symbols-outlined text-[20px]"
                              >hard_drive</span
                            >
                          </div>
                          <div class="flex-1 min-w-0">
                            <span
                              class="text-sm font-bold text-neutral-dark group-hover:text-emerald-600 transition-colors"
                              >NVMe High-Speed Storage</span
                            >
                            <p
                              class="text-xs text-neutral-secondary leading-snug mt-0.5"
                            >
                              IOPS tinggi dengan cluster storage terisolasi & redundan.
                            </p>
                          </div>
                        </a>

                        <a
                          href="#solusi"
                          onclick={closeAllMenus}
                          class="group flex items-start gap-3.5 p-2.5 rounded-xl hover:bg-neutral-subtle transition-all"
                        >
                          <div
                            class="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center flex-shrink-0 group-hover:bg-purple-600 group-hover:text-white transition-colors"
                          >
                            <span class="material-symbols-outlined text-[20px]"
                              >public</span
                            >
                          </div>
                          <div class="flex-1 min-w-0">
                            <div class="flex items-center gap-2">
                              <span
                                class="text-sm font-bold text-neutral-dark group-hover:text-purple-600 transition-colors"
                                >Dedicated IPv4 Publik</span
                              >
                              <span
                                class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700"
                                >Gratis</span
                              >
                            </div>
                            <p
                              class="text-xs text-neutral-secondary leading-snug mt-0.5"
                            >
                              1 Dedicated IP Publik IPv4 statis disertakan gratis.
                            </p>
                          </div>
                        </a>

                        <a
                          href="#solusi"
                          onclick={closeAllMenus}
                          class="group flex items-start gap-3.5 p-2.5 rounded-xl hover:bg-neutral-subtle transition-all"
                        >
                          <div
                            class="w-9 h-9 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center flex-shrink-0 group-hover:bg-amber-600 group-hover:text-white transition-colors"
                          >
                            <span class="material-symbols-outlined text-[20px]"
                              >apartment</span
                            >
                          </div>
                          <div class="flex-1 min-w-0">
                            <span
                              class="text-sm font-bold text-neutral-dark group-hover:text-amber-600 transition-colors"
                              >Datacenter Gd. Cyber 1</span
                            >
                            <p
                              class="text-xs text-neutral-secondary leading-snug mt-0.5"
                            >
                              Tier-3 facility Jakarta dengan interkoneksi IIX & OpenIXP.
                            </p>
                          </div>
                        </a>
                      </div>
                    </div>
                  </div>

                  <!-- Dropdown Footer Feature Bar -->
                  <div
                    class="bg-neutral-subtle px-6 py-3.5 border-t border-neutral-border/70 flex items-center justify-between text-xs"
                  >
                    <div
                      class="flex items-center gap-2 text-neutral-body font-medium"
                    >
                      <span
                        class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"
                      ></span>
                      <span
                        >SLA 99.98% Uptime di Seluruh Cluster Cloud STARSHIP</span
                      >
                    </div>
                    <a
                      href="#paket-vm"
                      onclick={closeAllMenus}
                      class="font-bold text-brand-red hover:text-brand-red-hover inline-flex items-center gap-1 group"
                    >
                      <span>Lihat Semua 14 Paket VM</span>
                      <span
                        class="material-symbols-outlined text-[16px] group-hover:translate-x-0.5 transition-transform"
                        >arrow_forward</span
                      >
                    </a>
                  </div>
                </div>
              </div>
            {/if}
          </div>

          <a class="hover:text-brand-red transition-colors" href="#paket-vm" onclick={closeAllMenus}
            >Paket VM</a
          >
          <a class="hover:text-brand-red transition-colors" href="#solusi" onclick={closeAllMenus}
            >Solusi</a
          >
          <a class="hover:text-brand-red transition-colors" href="#cara-kerja" onclick={closeAllMenus}
            >Cara Kerja</a
          >
          <a class="hover:text-brand-red transition-colors" href="#faq" onclick={closeAllMenus}>FAQ</a>
        </nav>

        <!-- Action Buttons & Mobile Hamburger -->
        <div class="flex items-center gap-2.5 sm:gap-3">
          <!-- Login Button: Red outline, white background, identical pill shape to portal button -->
          <a
            class="hidden sm:inline-flex items-center justify-center px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-white hover:bg-brand-red hover:text-white text-brand-red border border-brand-red text-xs sm:text-sm font-bold shadow-sm hover:shadow-md hover:shadow-brand-red/10 transition-all cursor-pointer"
            href="#/login"
            onclick={(e) => {
              e.preventDefault();
              closeAllMenus();
              navigateTo("login");
            }}
          >
            Masuk
          </a>

          <!-- STARSHIP Portal Button: Directly opens User Dashboard -->
          <a
            class="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-brand-red hover:bg-white text-white hover:text-brand-red border border-brand-red text-xs sm:text-sm font-bold shadow-md shadow-brand-red/20 hover:shadow-lg transition-all cursor-pointer"
            href="#/dashboard"
            onclick={(e) => {
              e.preventDefault();
              closeAllMenus();
              navigateTo("dashboard");
            }}
          >
            <span class="material-symbols-outlined text-[17px] sm:text-[18px]"
              >rocket_launch</span
            >
            <span>STARSHIP Portal</span>
          </a>

          <!-- Mobile Toggle Button (Visible on < lg) -->
          <button
            type="button"
            class="lg:hidden p-2 rounded-xl text-neutral-secondary hover:text-neutral-dark hover:bg-neutral-subtle transition-colors focus:outline-none"
            onclick={() => (isMobileNavOpen = !isMobileNavOpen)}
            aria-label="Toggle menu"
          >
            <span class="material-symbols-outlined text-[24px]">
              {isMobileNavOpen ? 'close' : 'menu'}
            </span>
          </button>
        </div>
      </div>
    </div>

    <!-- Mobile Navigation Drawer -->
    {#if isMobileNavOpen}
      <!-- Full-screen backdrop to catch taps outside menu and provide smooth tint -->
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <div
        class="fixed inset-0 bg-neutral-950/40 backdrop-blur-sm -z-10 lg:hidden transition-opacity duration-300"
        onclick={closeAllMenus}
        aria-hidden="true"
      ></div>

      <div
        class="w-full max-w-lg mt-2 bg-white border border-neutral-200/90 shadow-2xl shadow-neutral-950/25 rounded-2xl sm:rounded-3xl p-5 lg:hidden animate-in fade-in slide-in-from-top-2 duration-200 max-h-[calc(100dvh-5.5rem)] overflow-y-auto"
        style="background-color: #ffffff !important;"
      >
        <div class="space-y-3.5">
          <!-- Mobile Produk Accordion -->
          <div class="rounded-xl border border-neutral-100 bg-neutral-50/60 overflow-hidden">
            <button
              type="button"
              class="w-full flex items-center justify-between p-3 text-sm font-bold text-neutral-dark hover:text-brand-red transition-colors"
              onclick={() => (isMobileProductOpen = !isMobileProductOpen)}
            >
              <span class="flex items-center gap-2.5">
                <span class="w-7 h-7 rounded-lg bg-brand-red-subtle text-brand-red flex items-center justify-center">
                  <span class="material-symbols-outlined text-[18px]">widgets</span>
                </span>
                <span>Produk Cloud</span>
              </span>
              <span class="material-symbols-outlined text-[20px] transition-transform duration-200 {isMobileProductOpen ? 'rotate-180 text-brand-red' : 'text-neutral-400'}">
                keyboard_arrow_down
              </span>
            </button>

            {#if isMobileProductOpen}
              <div class="px-3 pb-3 space-y-1.5 border-t border-neutral-100/80 pt-2 bg-white">
                <a
                  href="#paket-vm"
                  onclick={closeAllMenus}
                  class="flex items-center gap-2.5 p-2 rounded-lg text-xs font-semibold text-neutral-dark hover:bg-neutral-subtle hover:text-brand-red transition-colors"
                >
                  <span class="material-symbols-outlined text-brand-red text-[16px]">dns</span>
                  <span>Standard Cloud VPS (Mulai Rp25rb)</span>
                </a>
                <a
                  href="#paket-vm"
                  onclick={closeAllMenus}
                  class="flex items-center gap-2.5 p-2 rounded-lg text-xs font-semibold text-neutral-dark hover:bg-neutral-subtle hover:text-brand-red transition-colors"
                >
                  <span class="material-symbols-outlined text-brand-orange text-[16px]">memory</span>
                  <span>High-Memory Instance (RAM Besar)</span>
                </a>
                <a
                  href="#paket-vm"
                  onclick={closeAllMenus}
                  class="flex items-center gap-2.5 p-2 rounded-lg text-xs font-semibold text-neutral-dark hover:bg-neutral-subtle hover:text-brand-red transition-colors"
                >
                  <span class="material-symbols-outlined text-blue-600 text-[16px]">bolt</span>
                  <span>Dedicated vCPU Server</span>
                </a>
                <a
                  href="#solusi"
                  onclick={closeAllMenus}
                  class="flex items-center gap-2.5 p-2 rounded-lg text-xs font-semibold text-neutral-dark hover:bg-neutral-subtle hover:text-brand-red transition-colors"
                >
                  <span class="material-symbols-outlined text-emerald-600 text-[16px]">hard_drive</span>
                  <span>NVMe High-Speed Storage</span>
                </a>
                <a
                  href="#solusi"
                  onclick={closeAllMenus}
                  class="flex items-center gap-2.5 p-2 rounded-lg text-xs font-semibold text-neutral-dark hover:bg-neutral-subtle hover:text-brand-red transition-colors"
                >
                  <span class="material-symbols-outlined text-purple-600 text-[16px]">public</span>
                  <span>Dedicated IPv4 Publik (Gratis)</span>
                </a>
                <a
                  href="#solusi"
                  onclick={closeAllMenus}
                  class="flex items-center gap-2.5 p-2 rounded-lg text-xs font-semibold text-neutral-dark hover:bg-neutral-subtle hover:text-brand-red transition-colors"
                >
                  <span class="material-symbols-outlined text-amber-600 text-[16px]">apartment</span>
                  <span>Datacenter Gd. Cyber 1 Jakarta</span>
                </a>
              </div>
            {/if}
          </div>

          <!-- Other Navigation Links -->
          <div class="space-y-1">
            <a
              class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-neutral-dark hover:bg-neutral-50 hover:text-brand-red transition-colors"
              href="#paket-vm"
              onclick={closeAllMenus}
            >
              <span class="material-symbols-outlined text-neutral-400 text-[20px]">tune</span>
              <span>Paket VM</span>
            </a>
            <a
              class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-neutral-dark hover:bg-neutral-50 hover:text-brand-red transition-colors"
              href="#solusi"
              onclick={closeAllMenus}
            >
              <span class="material-symbols-outlined text-neutral-400 text-[20px]">layers</span>
              <span>Solusi</span>
            </a>
            <a
              class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-neutral-dark hover:bg-neutral-50 hover:text-brand-red transition-colors"
              href="#cara-kerja"
              onclick={closeAllMenus}
            >
              <span class="material-symbols-outlined text-neutral-400 text-[20px]">schema</span>
              <span>Cara Kerja</span>
            </a>
            <a
              class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-neutral-dark hover:bg-neutral-50 hover:text-brand-red transition-colors"
              href="#faq"
              onclick={closeAllMenus}
            >
              <span class="material-symbols-outlined text-neutral-400 text-[20px]">help</span>
              <span>FAQ</span>
            </a>
          </div>

          <!-- CTA Buttons -->
          <div class="pt-3 border-t border-neutral-100 flex flex-col gap-2.5">
            <a
              class="w-full py-2.5 rounded-full border border-brand-red text-center text-xs font-bold text-brand-red bg-white hover:bg-brand-red-subtle transition-all cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
              href="#/login"
              onclick={(e) => {
                e.preventDefault();
                closeAllMenus();
                navigateTo("login");
              }}
            >
              <span class="material-symbols-outlined text-[17px]">login</span>
              <span>Login Member Area</span>
            </a>
            <a
              class="w-full py-2.5 rounded-full bg-brand-red hover:bg-white text-white hover:text-brand-red border border-brand-red text-center text-xs font-bold shadow-md shadow-brand-red/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
              href="#/dashboard"
              onclick={(e) => {
                e.preventDefault();
                closeAllMenus();
                navigateTo("dashboard");
              }}
            >
              <span class="material-symbols-outlined text-[17px]">rocket_launch</span>
              <span>Buka STARSHIP Portal</span>
            </a>
          </div>
        </div>
      </div>
    {/if}
  </header>

  <div
    class="bg-white font-sans text-neutral-body antialiased selection:bg-brand-red selection:text-white relative page-enter-active"
  >
    <!-- Background content wrapper that becomes transparent and softly blurred when mobile burger is opened -->
    <div
      class="transition-all duration-300 ease-out {isMobileNavOpen
        ? 'opacity-20 filter blur-[1.5px] pointer-events-none select-none'
        : 'opacity-100'}"
    >
    <main class="w-full pt-0 bg-white min-h-screen">
    <!-- Hero Section (Clean Centered — Jitter-style Simplicity) -->
    <section
      class="relative w-full overflow-hidden pb-16 sm:pb-20 lg:pb-24 border-b border-neutral-border/60"
      id="top"
    >
      <!-- Full-bleed Hero Background Image (preserved) -->
      <div
        class="pointer-events-none absolute top-12 sm:top-16 lg:top-14 left-0 right-0 w-full z-0 select-none overflow-hidden"
      >
        <img
          src="/icon/herobg.png"
          alt="Hero Background"
          class="w-full h-auto min-w-full object-cover object-top select-none opacity-40 sm:opacity-15"
        />
        <div
          class="absolute inset-x-0 bottom-0 h-32 sm:h-44 bg-gradient-to-t from-white via-white/90 to-transparent"
        ></div>
      </div>

      <!-- Centered Hero Content -->
      <div
        class="relative z-10 max-w-5xl mx-auto px-6 lg:px-12 pt-24 sm:pt-28 lg:pt-32 flex flex-col items-center text-center"
      >
        <!-- Small Top Announcement Pill -->
        <a
          href="#paket-vm"
          class="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-neutral-100/80 border border-neutral-200/90 text-neutral-600 text-xs font-medium hover:border-brand-red/40 hover:text-brand-red transition-colors mb-8 sm:mb-10 group"
        >
          <span class="font-semibold text-brand-red">New:</span>
          <span>Cloud VPS NVMe Gen4 — Datacenter Gd. Cyber 1 Jakarta</span>
          <span class="material-symbols-outlined text-[15px] text-neutral-400 group-hover:text-brand-red group-hover:translate-x-0.5 transition-all">arrow_forward</span>
        </a>

        <!-- Massive Bold Headline -->
        <h1
          class="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-neutral-dark leading-[1.08] max-w-4xl"
        >
          Cloud Server Cepat
          <br />untuk Semua Kebutuhan
        </h1>

        <!-- Single Prominent CTA Button -->
        <a
          class="mt-9 sm:mt-11 inline-flex items-center gap-2.5 px-8 sm:px-10 py-3.5 sm:py-4 rounded-full bg-brand-red hover:bg-brand-red-hover text-white font-bold text-sm sm:text-base shadow-lg shadow-brand-red/25 hover:shadow-xl hover:shadow-brand-red/30 transition-all group"
          href="#paket-vm"
        >
          <span>Mulai dari Rp25.000/bulan</span>
          <span class="material-symbols-outlined text-[20px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
        </a>

        <!-- Subtitle Below Button -->
        <p
          class="mt-5 text-sm sm:text-base text-neutral-secondary max-w-lg font-normal leading-relaxed"
        >
          Deploy VPS performa tinggi dengan Dedicated IPv4, NVMe Gen4, dan interkoneksi langsung ke IIX Jakarta dalam hitungan detik.
        </p>

        <!-- Trusted-By Logo Strip -->
        <div class="mt-14 sm:mt-16 pt-8 border-t border-neutral-200/80 w-full max-w-3xl">
          <p class="text-xs text-neutral-400 font-medium tracking-wide mb-5">
            Dipercaya oleh developer &amp; perusahaan di seluruh Indonesia
          </p>
          <div class="flex flex-wrap items-center justify-center gap-x-8 sm:gap-x-12 gap-y-4 text-neutral-400">
            <!-- Logo placeholders using styled text (same pattern as Jitter reference) -->
            <span class="text-base sm:text-lg font-extrabold tracking-tight opacity-50 hover:opacity-80 transition-opacity">Tokopedia</span>
            <span class="text-base sm:text-lg font-extrabold tracking-tight opacity-50 hover:opacity-80 transition-opacity">Gojek</span>
            <span class="text-base sm:text-lg font-extrabold tracking-tight opacity-50 hover:opacity-80 transition-opacity">Telkom</span>
            <span class="text-base sm:text-lg font-extrabold tracking-tight opacity-50 hover:opacity-80 transition-opacity">Bukalapak</span>
            <span class="text-base sm:text-lg font-extrabold tracking-tight opacity-50 hover:opacity-80 transition-opacity">Traveloka</span>
            <span class="text-base sm:text-lg font-extrabold tracking-tight opacity-50 hover:opacity-80 transition-opacity">Dana</span>
          </div>
        </div>
      </div>
    </section>

    <!-- Use Cases Section (Modern Asymmetric Bento Grid) -->
    <section class="w-full bg-white py-10 lg:py-14">
      <div class="max-w-7xl mx-auto px-6 lg:px-12">
        <div class="text-center max-w-2xl mx-auto mb-8 lg:mb-10">
          <div
            class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-subtle border border-neutral-border text-brand-red font-semibold text-xs mb-3"
          >
            Fleksibilitas Beban Kerja
          </div>
          <h2
            class="text-2xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight"
          >
            Untuk Kebutuhan Server Sehari-hari
          </h2>
          <p
            class="text-neutral-secondary text-sm sm:text-base mt-2"
          >
            Gunakan STARSHIP Cloud untuk menjalankan infrastruktur penting dengan
            deploy cepat, kontrol penuh, dan resource terisolasi.
          </p>
        </div>

        <!-- Asymmetric Bento Grid -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
          <!-- Bento Card 1: Wide Featured Web Hosting (Span 2) -->
          <div
            class="md:col-span-2 rounded-[2rem] bg-gradient-to-br from-white via-neutral-subtle/40 to-orange-50/20 border border-neutral-200/90 p-7 sm:p-8 shadow-subtle hover:shadow-card hover:border-brand-orange/40 transition-all flex flex-col justify-between relative overflow-hidden group"
          >
            <div
              class="pointer-events-none absolute -right-12 -top-12 w-48 h-48 bg-brand-orange/10 rounded-full blur-2xl group-hover:bg-brand-red/10 transition-colors"
            ></div>
            <div>
              <div class="flex items-center justify-between gap-4 mb-4">
                <div
                  class="w-11 h-11 rounded-2xl bg-brand-red-subtle text-brand-red flex items-center justify-center font-bold"
                >
                  <span class="material-symbols-outlined text-[24px]">language</span>
                </div>
                <span
                  class="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-xs font-semibold flex items-center gap-1.5"
                >
                  <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  100Gbps Direct IIX Peering
                </span>
              </div>
              <h3 class="text-xl sm:text-2xl font-extrabold text-neutral-dark mb-2">
                Hosting Website &amp; Portal Skala Tinggi
              </h3>
              <p class="text-xs sm:text-sm text-neutral-secondary leading-relaxed max-w-xl">
                Host website perusahaan, toko online, portal berita, dan landing page di VPS dengan dedicated resource dan akses lokal secepat kilat tanpa bottleneck.
              </p>
            </div>

            <!-- Tech Stacks Pills -->
            <div class="pt-6 mt-4 border-t border-neutral-border/70 flex flex-wrap items-center gap-2">
              <span class="text-[11px] font-bold text-neutral-dark uppercase tracking-wider mr-1">Siap Deploy:</span>
              <span class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border text-neutral-body text-xs font-medium shadow-2xs">WordPress</span>
              <span class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border text-neutral-body text-xs font-medium shadow-2xs">Laravel</span>
              <span class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border text-neutral-body text-xs font-medium shadow-2xs">Next.js / Node</span>
              <span class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border text-neutral-body text-xs font-medium shadow-2xs">Docker</span>
              <span class="px-2.5 py-1 rounded-lg bg-white border border-neutral-border text-neutral-body text-xs font-medium shadow-2xs">Nginx</span>
            </div>
          </div>

          <!-- Bento Card 2: Live Latency & Network Capsule (Dark Stat Card) -->
          <div
            class="md:col-span-1 rounded-[2rem] bg-neutral-dark text-white p-7 sm:p-8 flex flex-col justify-between relative overflow-hidden shadow-xl border border-neutral-800"
          >
            <div
              class="pointer-events-none absolute -right-10 -bottom-10 w-44 h-44 bg-brand-red/25 rounded-full blur-2xl"
            ></div>
            <div>
              <div class="flex items-center justify-between mb-4">
                <span class="text-[11px] font-extrabold tracking-widest uppercase text-neutral-400 font-mono">Gd. Cyber 1 Jakarta</span>
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              </div>
              <div class="space-y-1">
                <div class="text-4xl sm:text-5xl font-black font-mono tracking-tight text-white flex items-baseline gap-1">
                  &lt; 2<span class="text-brand-orange text-2xl font-bold">ms</span>
                </div>
                <p class="text-xs text-neutral-300 font-medium">
                  Rata-rata Latensi ISP Indonesia
                </p>
              </div>
            </div>

            <!-- Mini Ping Indicators -->
            <div class="mt-6 pt-4 border-t border-neutral-800 space-y-2 text-xs font-mono">
              <div class="flex items-center justify-between text-neutral-300">
                <span>Telkom IndiHome</span>
                <span class="text-emerald-400 font-bold">~ 2 ms</span>
              </div>
              <div class="flex items-center justify-between text-neutral-300">
                <span>Biznet Networks</span>
                <span class="text-emerald-400 font-bold">~ 1 ms</span>
              </div>
              <div class="flex items-center justify-between text-neutral-300">
                <span>MyRepublic / XL</span>
                <span class="text-emerald-400 font-bold">~ 2 ms</span>
              </div>
            </div>
          </div>

          <!-- Bento Card 3: Backend & API (Span 1) -->
          <div
            class="md:col-span-1 rounded-[2rem] bg-white border border-neutral-200/90 p-7 sm:p-8 shadow-subtle hover:shadow-card hover:border-brand-red/30 transition-all flex flex-col justify-between"
          >
            <div>
              <div
                class="w-11 h-11 rounded-2xl bg-brand-red-subtle text-brand-red flex items-center justify-center font-bold mb-4"
              >
                <span class="material-symbols-outlined text-[24px]">terminal</span>
              </div>
              <h3 class="text-lg font-bold text-neutral-dark mb-2">
                Server Aplikasi &amp; API
              </h3>
              <p class="text-xs sm:text-sm text-neutral-secondary leading-relaxed">
                Jalankan microservices, worker queue, Redis cache, dan backend database dengan resource vCPU terisolasi tanpa khawatir gangguan noisy neighbors.
              </p>
            </div>
            <div class="pt-4 mt-4 border-t border-neutral-border text-xs text-brand-red font-semibold flex items-center gap-1.5">
              <span class="material-symbols-outlined text-[16px]">verified</span>
              <span>KVM Hypervisor Isolation</span>
            </div>
          </div>

          <!-- Bento Card 4: DevOps & CI/CD Sandbox (Span 2) -->
          <div
            class="md:col-span-2 rounded-[2rem] bg-gradient-to-br from-neutral-subtle via-white to-neutral-subtle/50 border border-neutral-200/90 p-7 sm:p-8 shadow-subtle hover:shadow-card hover:border-brand-orange/40 transition-all flex flex-col justify-between"
          >
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
              <div class="flex items-center gap-3">
                <div
                  class="w-11 h-11 rounded-2xl bg-orange-50 text-brand-orange flex items-center justify-center font-bold"
                >
                  <span class="material-symbols-outlined text-[24px]">developer_mode</span>
                </div>
                <div>
                  <h3 class="text-lg sm:text-xl font-bold text-neutral-dark">
                    Development Sandbox &amp; Automated CI/CD
                  </h3>
                  <p class="text-xs text-neutral-secondary">
                    Lingkungan terpisah untuk staging, branch testing, dan automated deployment
                  </p>
                </div>
              </div>
            </div>

            <!-- Terminal Code Strip Mockup -->
            <div
              class="p-3.5 rounded-xl bg-neutral-dark text-neutral-200 font-mono text-xs flex items-center justify-between overflow-x-auto shadow-inner mt-2"
            >
              <div class="flex items-center gap-2">
                <span class="text-emerald-400">➜</span>
                <span class="text-neutral-400">git push starship main</span>
                <span class="text-neutral-500">|</span>
                <span class="text-brand-orange font-semibold">Deploy instance updated (0 downtime)</span>
              </div>
              <span class="text-emerald-400 text-[11px] font-bold">Status: OK</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Deploy VM dalam Hitungan Menit (4 Steps) -->
    <section
      class="w-full bg-neutral-subtle py-10 lg:py-14 border-y border-neutral-border"
      id="cara-kerja"
    >
      <div class="max-w-7xl mx-auto px-6 lg:px-12 text-center">
        <div
          class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-neutral-border text-brand-red font-semibold text-xs mb-3"
        >
          Workflow Instan
        </div>
        <h2
          class="text-2xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight"
        >
          Deploy VM dalam Hitungan Menit
        </h2>
        <p
          class="text-neutral-secondary text-sm sm:text-base max-w-xl mx-auto mt-2"
        >
          STARSHIP membuat proses deploy VM tetap simpel, dari memilih image
          sampai mengelola server di control panel modern.
        </p>

        <!-- Horizontal Launch Sequence Stepper Bar (Desktop) -->
        <div class="hidden lg:grid grid-cols-4 gap-4 mt-8 mb-4 relative select-none">
          <!-- Background connector line -->
          <div class="absolute top-5 left-16 right-16 h-0.5 bg-gradient-to-r from-brand-red via-brand-orange to-brand-red opacity-30 z-0"></div>
          
          <div class="relative z-10 flex flex-col items-center text-center">
            <div class="w-10 h-10 rounded-full bg-white border-2 border-brand-red text-brand-red font-mono font-bold text-xs flex items-center justify-center shadow-sm">
              01
            </div>
            <span class="text-xs font-bold text-neutral-dark mt-2 font-mono">1. PILIH IMAGE</span>
          </div>

          <div class="relative z-10 flex flex-col items-center text-center">
            <div class="w-10 h-10 rounded-full bg-white border-2 border-brand-orange text-brand-orange font-mono font-bold text-xs flex items-center justify-center shadow-sm">
              02
            </div>
            <span class="text-xs font-bold text-neutral-dark mt-2 font-mono">2. RESOURCE SPEK</span>
          </div>

          <div class="relative z-10 flex flex-col items-center text-center">
            <div class="w-10 h-10 rounded-full bg-white border-2 border-brand-red text-brand-red font-mono font-bold text-xs flex items-center justify-center shadow-sm">
              03
            </div>
            <span class="text-xs font-bold text-neutral-dark mt-2 font-mono">3. KUNCI SSH</span>
          </div>

          <div class="relative z-10 flex flex-col items-center text-center">
            <div class="w-10 h-10 rounded-full bg-gradient-to-tr from-brand-red to-brand-orange text-white font-mono font-bold text-xs flex items-center justify-center shadow-md shadow-brand-red/20">
              04
            </div>
            <span class="text-xs font-bold text-brand-red mt-2 font-mono">4. SIAP MELUNCUR</span>
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8 mt-6 lg:mt-8 text-left">
          <!-- Step 1 -->
          <div
            class="rounded-[2rem] bg-white border border-neutral-200/90 p-6 sm:p-7 shadow-subtle hover:shadow-card hover:-translate-y-1 transition-all flex flex-col justify-between relative overflow-hidden group"
          >
            <span class="absolute -top-3 -right-2 text-6xl font-black text-neutral-100 font-mono select-none pointer-events-none group-hover:text-brand-red/10 transition-colors">01</span>
            <div
              class="w-full h-44 sm:h-52 rounded-xl bg-gradient-to-b from-neutral-subtle to-white border border-neutral-border p-3 mb-6 flex flex-col justify-between overflow-hidden select-none"
            >
              <div
                class="flex items-center justify-between pb-2 border-b border-neutral-border/70"
              >
                <div class="flex items-center gap-1.5">
                  <span
                    class="material-symbols-outlined text-[16px] text-brand-red"
                    >terminal</span
                  >
                  <span
                    class="text-[11px] font-bold text-neutral-dark font-mono"
                    >Select OS &amp; Application</span
                  >
                </div>
                <span
                  class="px-2 py-0.5 rounded-full bg-brand-red-subtle text-brand-red text-[10px] font-bold font-mono"
                  >4 Choices</span
                >
              </div>
              <div class="grid grid-cols-2 gap-2 my-auto">
                <div
                  class="p-2 rounded-lg bg-white border-2 border-brand-red shadow-sm flex items-center justify-between"
                >
                  <div class="flex items-center gap-2">
                    <div
                      class="w-6 h-6 rounded bg-brand-red/10 text-brand-red flex items-center justify-center font-bold text-[11px]"
                    >
                      Ub
                    </div>
                    <div>
                      <p
                        class="text-[11px] font-bold text-neutral-dark leading-tight"
                      >
                        Ubuntu
                      </p>
                      <p class="text-[9px] text-neutral-secondary font-mono">
                        24.04 LTS
                      </p>
                    </div>
                  </div>
                  <span
                    class="material-symbols-outlined text-brand-red text-[16px]"
                    >check_circle</span
                  >
                </div>
                <div
                  class="p-2 rounded-lg bg-white border border-neutral-border hover:border-brand-orange/50 transition-colors flex items-center justify-between"
                >
                  <div class="flex items-center gap-2">
                    <div
                      class="w-6 h-6 rounded bg-neutral-subtle text-neutral-secondary flex items-center justify-center font-bold text-[11px]"
                    >
                      Db
                    </div>
                    <div>
                      <p
                        class="text-[11px] font-bold text-neutral-dark leading-tight"
                      >
                        Debian
                      </p>
                      <p class="text-[9px] text-neutral-secondary font-mono">
                        12 Bookworm
                      </p>
                    </div>
                  </div>
                  <span
                    class="w-3.5 h-3.5 rounded-full border border-neutral-border"
                  ></span>
                </div>
              </div>
            </div>

            <div class="flex items-start gap-4">
              <div
                class="w-8 h-8 rounded-full bg-brand-red-subtle text-brand-red font-bold text-sm flex items-center justify-center flex-shrink-0 border border-brand-red/20 font-mono"
              >
                1
              </div>
              <div>
                <h3 class="text-base font-bold text-neutral-dark">
                  Pilih Image
                </h3>
                <p class="text-xs text-neutral-secondary mt-1">
                  Pilih sistem operasi seperti Ubuntu, Debian, Rocky Linux atau
                  template aplikasi 1-click Docker untuk VPS-mu.
                </p>
              </div>
            </div>
          </div>

          <!-- Step 2 -->
          <div
            class="rounded-[2rem] bg-white border border-neutral-200/90 p-6 sm:p-7 shadow-subtle hover:shadow-card hover:-translate-y-1 transition-all flex flex-col justify-between relative overflow-hidden group"
          >
            <span class="absolute -top-3 -right-2 text-6xl font-black text-neutral-100 font-mono select-none pointer-events-none group-hover:text-brand-orange/10 transition-colors">02</span>
            <div
              class="w-full h-44 sm:h-52 rounded-xl bg-gradient-to-b from-neutral-subtle to-white border border-neutral-border p-3 mb-6 flex flex-col justify-between overflow-hidden select-none"
            >
              <div
                class="flex items-center justify-between pb-2 border-b border-neutral-border/70"
              >
                <div class="flex items-center gap-1.5">
                  <span
                    class="material-symbols-outlined text-[16px] text-brand-orange"
                    >tune</span
                  >
                  <span
                    class="text-[11px] font-bold text-neutral-dark font-mono"
                    >Resource Allocation</span
                  >
                </div>
                <div
                  class="flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-red text-white text-[10px] font-bold font-mono"
                >
                  Rp80.000<span class="text-[8px] font-normal opacity-90"
                    >/mo</span
                  >
                </div>
              </div>
              <div class="space-y-2 my-auto">
                <div
                  class="p-2 rounded-lg bg-white border border-neutral-border"
                >
                  <div
                    class="flex items-center justify-between text-[11px] mb-1.5"
                  >
                    <span
                      class="font-medium text-neutral-secondary flex items-center gap-1"
                    >
                      <span
                        class="material-symbols-outlined text-[14px] text-brand-red"
                        >memory</span
                      > vCPU Compute
                    </span>
                    <span class="font-bold font-mono text-neutral-dark"
                      >4 Cores Dedicated</span
                    >
                  </div>
                  <div
                    class="w-full h-1.5 bg-neutral-subtle rounded-full overflow-hidden border border-neutral-border"
                  >
                    <div
                      class="h-full bg-gradient-to-r from-brand-red to-brand-orange rounded-full"
                      style="width: 65%;"
                    ></div>
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <div
                    class="p-1.5 rounded-lg bg-white border border-brand-red/30 bg-brand-red-subtle/40"
                  >
                    <p class="text-[9px] text-neutral-secondary font-medium">
                      RAM Memory
                    </p>
                    <p class="text-[11px] font-bold font-mono text-brand-red">
                      4 GB DDR4
                    </p>
                  </div>
                  <div
                    class="p-1.5 rounded-lg bg-white border border-brand-orange/30 bg-brand-orange/5"
                  >
                    <p class="text-[9px] text-neutral-secondary font-medium">
                      High-Speed NVMe
                    </p>
                    <p
                      class="text-[11px] font-bold font-mono text-brand-orange"
                    >
                      60 GB NVMe
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div class="flex items-start gap-4">
              <div
                class="w-8 h-8 rounded-full bg-brand-red-subtle text-brand-red font-bold text-sm flex items-center justify-center flex-shrink-0 border border-brand-red/20 font-mono"
              >
                2
              </div>
              <div>
                <h3 class="text-base font-bold text-neutral-dark">
                  Pilih Paket
                </h3>
                <p class="text-xs text-neutral-secondary mt-1">
                  Pilih paket yang paling cocok dengan kebutuhan komputasi dan
                  alokasi budget bulananmu.
                </p>
              </div>
            </div>
          </div>

          <!-- Step 3 -->
          <div
            class="rounded-[2rem] bg-white border border-neutral-200/90 p-6 sm:p-7 shadow-subtle hover:shadow-card hover:-translate-y-1 transition-all flex flex-col justify-between relative overflow-hidden group"
          >
            <span class="absolute -top-3 -right-2 text-6xl font-black text-neutral-100 font-mono select-none pointer-events-none group-hover:text-brand-red/10 transition-colors">03</span>
            <div
              class="w-full h-44 sm:h-52 rounded-xl bg-gradient-to-b from-neutral-subtle to-white border border-neutral-border p-3 mb-6 flex flex-col justify-between overflow-hidden select-none"
            >
              <div
                class="flex items-center justify-between pb-2 border-b border-neutral-border/70"
              >
                <div class="flex items-center gap-1.5">
                  <span
                    class="material-symbols-outlined text-[16px] text-brand-red"
                    >settings</span
                  >
                  <span
                    class="text-[11px] font-bold text-neutral-dark font-mono"
                    >Node Configuration</span
                  >
                </div>
                <span
                  class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-bold font-mono"
                  >Secure Setup</span
                >
              </div>
              <div class="space-y-2 my-auto">
                <div
                  class="p-2 rounded-lg bg-white border border-neutral-border"
                >
                  <div
                    class="flex items-center justify-between text-[10px] text-neutral-secondary mb-1"
                  >
                    <span class="font-medium">Hostname</span>
                    <span class="font-mono text-brand-red text-[9px]"
                      >id-jkt-cyber1</span
                    >
                  </div>
                  <div
                    class="flex items-center gap-1.5 px-2 py-1 rounded bg-neutral-subtle font-mono text-[11px] text-neutral-dark font-bold border border-neutral-border/80"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-brand-red"
                    ></span>starship-node-01.id
                  </div>
                </div>
                <div
                  class="p-2 rounded-lg bg-white border border-brand-orange/40 bg-brand-orange/5"
                >
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2">
                      <span
                        class="material-symbols-outlined text-brand-orange text-[17px]"
                        >key</span
                      >
                      <div>
                        <p
                          class="text-[11px] font-bold text-neutral-dark leading-tight"
                        >
                          starship-master-ed25519
                        </p>
                        <p class="text-[9px] text-neutral-secondary font-mono">
                          SHA256:4x8k...9Lq2 (Vault Active)
                        </p>
                      </div>
                    </div>
                    <span
                      class="material-symbols-outlined text-brand-orange text-[16px]"
                      >lock</span
                    >
                  </div>
                </div>
              </div>
            </div>

            <div class="flex items-start gap-4">
              <div
                class="w-8 h-8 rounded-full bg-brand-red-subtle text-brand-red font-bold text-sm flex items-center justify-center flex-shrink-0 border border-brand-red/20 font-mono"
              >
                3
              </div>
              <div>
                <h3 class="text-base font-bold text-neutral-dark">Atur VM</h3>
                <p class="text-xs text-neutral-secondary mt-1">
                  Atur hostname, pasang SSH key dari Key Store, dan atur
                  preferensi firewall sebelum server diluncurkan.
                </p>
              </div>
            </div>
          </div>

          <!-- Step 4 -->
          <div
            class="rounded-[2rem] bg-white border border-neutral-200/90 p-6 sm:p-7 shadow-subtle hover:shadow-card hover:-translate-y-1 transition-all flex flex-col justify-between relative overflow-hidden group"
          >
            <span class="absolute -top-3 -right-2 text-6xl font-black text-neutral-100 font-mono select-none pointer-events-none group-hover:text-emerald-500/10 transition-colors">04</span>
            <div
              class="w-full h-44 sm:h-52 rounded-xl bg-neutral-dark text-white p-3 mb-6 flex flex-col justify-between overflow-hidden font-mono select-none border border-neutral-border/30"
            >
              <div
                class="flex items-center justify-between pb-2 border-b border-neutral-border/20"
              >
                <div class="flex items-center gap-1.5">
                  <span class="w-2.5 h-2.5 rounded-full bg-brand-red"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-brand-orange"></span>
                  <span class="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                  <span class="text-[11px] text-neutral-300 ml-1.5"
                    >deploy-orchestrator.log</span
                  >
                </div>
                <span
                  class="flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold"
                >
                  <span
                    class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"
                  ></span>ONLINE
                </span>
              </div>
              <div class="space-y-1.5 my-auto text-[10px]">
                <div class="flex items-center gap-2 text-neutral-300">
                  <span class="text-emerald-500 font-bold">[OK]</span>
                  <span>Network: IP Allocated 103.147.28.10</span>
                </div>
                <div class="flex items-center gap-2 text-neutral-300">
                  <span class="text-emerald-500 font-bold">[OK]</span>
                  <span>Key Store: SSH Key injected safely</span>
                </div>
                <div class="flex items-center gap-2 text-brand-orange">
                  <span class="text-brand-orange font-bold">[OK]</span>
                  <span>NVMe Storage Provisioned: 60GB Ready</span>
                </div>
                <div
                  class="flex items-center justify-between pt-1 border-t border-neutral-border/20 text-[11px] font-bold text-white"
                >
                  <span>Provisioned in 42s</span>
                  <span class="text-brand-red flex items-center gap-1">
                    <span class="material-symbols-outlined text-[13px]"
                      >rocket_launch</span
                    > Ready
                  </span>
                </div>
              </div>
            </div>

            <div class="flex items-start gap-4">
              <div
                class="w-8 h-8 rounded-full bg-brand-red-subtle text-brand-red font-bold text-sm flex items-center justify-center flex-shrink-0 border border-brand-red/20 font-mono"
              >
                4
              </div>
              <div>
                <h3 class="text-base font-bold text-neutral-dark">
                  Deploy &amp; Kelola
                </h3>
                <p class="text-xs text-neutral-secondary mt-1">
                  Luncurkan VM dan pantau performa, backup, serta billing dengan
                  mudah lewat STARSHIP Portal.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- 4 Cards Ecosystem Section (Floating Inset Island) -->
    <section class="w-full bg-white py-10 lg:py-14" id="solusi">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12">
        <div
          class="rounded-[2.5rem] bg-gradient-to-b from-neutral-subtle/80 via-white to-orange-50/20 border border-neutral-200/90 shadow-xl shadow-neutral-900/5 p-6 sm:p-10 lg:p-12 relative overflow-hidden"
        >
          <!-- Ambient glowing gradients -->
          <div
            class="pointer-events-none absolute -top-24 -right-24 w-80 h-80 bg-brand-orange/10 rounded-full blur-3xl"
          ></div>
          <div
            class="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 bg-brand-red/10 rounded-full blur-3xl"
          ></div>

          <div class="relative z-10 text-center">
            <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-neutral-border text-brand-red font-semibold text-xs mb-3 shadow-2xs">
              STARSHIP Ecosystem
            </div>
            <h2 class="text-2xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
              Infrastruktur Cloud Jadi Sederhana
            </h2>
            <p class="text-neutral-secondary text-sm sm:text-base max-w-2xl mx-auto mt-2">
              STARSHIP membantumu menjalankan VPS dan server dengan kontrol, keamanan, dan fleksibilitas penuh.
            </p>

            <!-- 4 Grid Cards matching user screenshot design -->
            <div class="grid grid-cols-1 md:grid-cols-2 auto-rows-fr gap-6 sm:gap-8 mt-8 lg:mt-10 text-left items-stretch">
              <!-- Card 1: Buat VM -->
              <div class="eco-card-v2 p-8 sm:p-10">
                <div class="eco-card-gradient"></div>
                <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 h-full">
                  <div class="flex-1 space-y-4 max-w-sm">
                    <h3 class="text-2xl font-bold text-neutral-dark tracking-tight">
                      Buat VM Pertamamu
                    </h3>
                <p class="text-sm sm:text-base text-neutral-secondary font-normal leading-relaxed">
                  Deploy virtual machine untuk aplikasi, website, atau kebutuhan bisnismu hanya dalam beberapa langkah.
                </p>
                <div class="pt-2">
                  <a class="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-sm transition-colors shadow-sm" href="#portal">
                    Buat VM
                  </a>
                </div>
              </div>
              <div class="relative flex-shrink-0 w-full sm:w-56 lg:w-64 h-52 sm:h-56 lg:h-64 flex items-center justify-center sm:justify-end">
                <img src="/icon/icon1.png" alt="Buat VM Pertamamu" class="eco-img-static w-48 h-48 sm:w-56 sm:h-56 lg:w-64 lg:h-64 object-contain" />
              </div>
            </div>
          </div>

          <!-- Card 2: App Catalog -->
          <div class="eco-card-v2 p-8 sm:p-10">
            <div class="eco-card-gradient"></div>
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 h-full">
              <div class="flex-1 space-y-4 max-w-sm">
                <h3 class="text-2xl font-bold text-neutral-dark tracking-tight">
                  Jelajahi App Catalog
                </h3>
                <p class="text-sm sm:text-base text-neutral-secondary font-normal leading-relaxed">
                  Luncurkan server lebih cepat dengan template 1-click OS, Docker, Kubernetes, dan aplikasi open-source populer.
                </p>
                <div class="pt-2">
                  <a class="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-sm transition-colors shadow-sm" href="#portal">
                    Lihat Katalog
                  </a>
                </div>
              </div>
              <div class="relative flex-shrink-0 w-full sm:w-56 lg:w-64 h-52 sm:h-56 lg:h-64 flex items-center justify-center sm:justify-end">
                <img src="/icon/icon2.png" alt="Jelajahi App Catalog" class="eco-img-static w-48 h-48 sm:w-56 sm:h-56 lg:w-64 lg:h-64 object-contain" />
              </div>
            </div>
          </div>

          <!-- Card 3: Access Key -->
          <div class="eco-card-v2 p-8 sm:p-10">
            <div class="eco-card-gradient"></div>
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 h-full">
              <div class="flex-1 space-y-4 max-w-sm">
                <h3 class="text-2xl font-bold text-neutral-dark tracking-tight">
                  Atur Access Key
                </h3>
                <p class="text-sm sm:text-base text-neutral-secondary font-normal leading-relaxed">
                  Kelola SSH key untuk mengakses dan mengontrol VPS atau server dengan aman tanpa risiko password breach.
                </p>
                <div class="pt-2">
                  <a class="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-sm transition-colors shadow-sm" href="#portal">
                    Tambah Key
                  </a>
                </div>
              </div>
              <div class="relative flex-shrink-0 w-full sm:w-56 lg:w-64 h-52 sm:h-56 lg:h-64 flex items-center justify-center sm:justify-end">
                <img src="/icon/icon3.png" alt="Atur Access Key" class="eco-img-static w-48 h-48 sm:w-56 sm:h-56 lg:w-64 lg:h-64 object-contain" />
              </div>
            </div>
          </div>

          <!-- Card 4: Backup & Snapshot -->
          <div class="eco-card-v2 p-8 sm:p-10">
            <div class="eco-card-gradient"></div>
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 h-full">
              <div class="flex-1 space-y-4 max-w-sm">
                <h3 class="text-2xl font-bold text-neutral-dark tracking-tight">
                  Lindungi dengan Backup
                </h3>
                <p class="text-sm sm:text-base text-neutral-secondary font-normal leading-relaxed">
                  Jadwalkan backup otomatis dan buat titik pemulihan instan agar data VM selalu aman sebelum pembaruan sistem.
                </p>
                <div class="pt-2">
                  <a class="inline-flex items-center justify-center px-6 py-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-medium text-sm transition-colors shadow-sm" href="#portal">
                    Atur di Portal
                  </a>
                </div>
              </div>
              <div class="relative flex-shrink-0 w-full sm:w-56 lg:w-64 h-52 sm:h-56 lg:h-64 flex items-center justify-center sm:justify-end">
                <img src="/icon/icon4.png" alt="Backup dan Snapshot" class="eco-img-static w-48 h-48 sm:w-56 sm:h-56 lg:w-64 lg:h-64 object-contain" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

    <!-- Security & Compliance Section (Interactive Developer Console) -->
    <section class="w-full bg-white py-10 lg:py-14">
      <div class="max-w-7xl mx-auto px-6 lg:px-12">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <!-- Text and Interactive Security Feature Switcher (7 Cols) -->
          <div class="lg:col-span-6 space-y-6">
            <div>
              <div
                class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-brand-red-subtle border border-brand-red/20 text-brand-red font-semibold text-xs mb-3"
              >
                <span class="material-symbols-outlined text-[16px]">lock</span>
                Proteksi &amp; Keamanan Tingkat Lanjut
              </div>
              <h2
                class="text-2xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight"
              >
                Akses Aman untuk Resource Cloud-mu
              </h2>
              <p
                class="text-sm sm:text-base text-neutral-secondary leading-relaxed mt-2"
              >
                STARSHIP membantumu mengontrol akses ke virtual machine dengan
                verifikasi 2FA ketat, manajemen SSH key mandiri, dan data VM yang
                terlindungi penuh di fasilitas ISO 27001.
              </p>
            </div>

            <!-- Interactive Tab Pills -->
            <div class="flex flex-wrap items-center gap-2 p-1.5 rounded-2xl bg-neutral-subtle border border-neutral-border">
              <button
                type="button"
                onclick={() => (activeSecurityTab = "ssh")}
                class="flex-1 min-w-[120px] py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer {activeSecurityTab === 'ssh' ? 'bg-white text-brand-red shadow-sm border border-neutral-200' : 'text-neutral-secondary hover:text-neutral-dark'}"
              >
                <span class="material-symbols-outlined text-[16px]">key</span>
                <span>SSH Key Store</span>
              </button>
              <button
                type="button"
                onclick={() => (activeSecurityTab = "2fa")}
                class="flex-1 min-w-[120px] py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer {activeSecurityTab === '2fa' ? 'bg-white text-brand-red shadow-sm border border-neutral-200' : 'text-neutral-secondary hover:text-neutral-dark'}"
              >
                <span class="material-symbols-outlined text-[16px]">security</span>
                <span>2FA Auth</span>
              </button>
              <button
                type="button"
                onclick={() => (activeSecurityTab = "hypervisor")}
                class="flex-1 min-w-[120px] py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer {activeSecurityTab === 'hypervisor' ? 'bg-white text-brand-red shadow-sm border border-neutral-200' : 'text-neutral-secondary hover:text-neutral-dark'}"
              >
                <span class="material-symbols-outlined text-[16px]">shield</span>
                <span>DDoS &amp; Isolation</span>
              </button>
            </div>

            <!-- Feature Bullet List -->
            <div class="space-y-3 pt-1">
              {#if activeSecurityTab === "ssh"}
                <div class="p-4 rounded-2xl bg-neutral-subtle/80 border border-neutral-border space-y-1.5">
                  <div class="flex items-center gap-2 text-xs font-bold text-neutral-dark">
                    <span class="material-symbols-outlined text-brand-red text-[18px]">verified</span>
                    <span>Enkripsi Kunci Ed25519 &amp; RSA 4096-bit</span>
                  </div>
                  <p class="text-xs text-neutral-secondary leading-relaxed">
                    Unggah public key sekali ke Key Store, pasang ke banyak server tanpa perlu mengekspos kata sandi plaintext.
                  </p>
                </div>
              {:else if activeSecurityTab === "2fa"}
                <div class="p-4 rounded-2xl bg-neutral-subtle/80 border border-neutral-border space-y-1.5">
                  <div class="flex items-center gap-2 text-xs font-bold text-neutral-dark">
                    <span class="material-symbols-outlined text-brand-red text-[18px]">verified</span>
                    <span>Autentikasi Dua Faktor (TOTP) Wajib</span>
                  </div>
                  <p class="text-xs text-neutral-secondary leading-relaxed">
                    Dukungan Google Authenticator, Authy, dan 1Password untuk verifikasi setiap tindakan sensitif (reboot, reset, delete).
                  </p>
                </div>
              {:else}
                <div class="p-4 rounded-2xl bg-neutral-subtle/80 border border-neutral-border space-y-1.5">
                  <div class="flex items-center gap-2 text-xs font-bold text-neutral-dark">
                    <span class="material-symbols-outlined text-brand-red text-[18px]">verified</span>
                    <span>Mitigasi DDoS 1.2 Tbps Otomatis</span>
                  </div>
                  <p class="text-xs text-neutral-secondary leading-relaxed">
                    Pembersihan trafik jahat secara instan di edge jaringan Tier-3 Gd. Cyber 1 sebelum mencapai VM kamu.
                  </p>
                </div>
              {/if}
            </div>

            <div class="pt-2">
              <a
                class="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold shadow-md shadow-brand-red/20 transition-all"
                href="#portal"
              >
                <span>Buka STARSHIP Key Store</span>
                <span class="material-symbols-outlined text-[16px]">arrow_forward</span>
              </a>
            </div>
          </div>

          <!-- Interactive Developer Console Mockup (5 Cols) -->
          <div class="lg:col-span-6">
            <div
              class="rounded-[2rem] bg-neutral-dark text-neutral-200 border border-neutral-800 shadow-2xl p-5 sm:p-6 font-mono text-xs relative overflow-hidden"
            >
              <!-- Window Chrome Header -->
              <div class="flex items-center justify-between pb-3 border-b border-neutral-800 mb-4 select-none">
                <div class="flex items-center gap-2">
                  <span class="w-3 h-3 rounded-full bg-[#ff5f56]"></span>
                  <span class="w-3 h-3 rounded-full bg-[#ffbd2e]"></span>
                  <span class="w-3 h-3 rounded-full bg-[#27c93f]"></span>
                  <span class="text-[11px] text-neutral-400 ml-2 font-mono">starship-agent ~ bash</span>
                </div>
                <div class="flex items-center gap-1.5 text-[10px] text-emerald-400 font-bold bg-emerald-950/70 px-2 py-0.5 rounded-full border border-emerald-800">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span>ONLINE</span>
                </div>
              </div>

              <!-- Terminal Content Area -->
              <div class="space-y-2.5 min-h-[220px]">
                {#if activeSecurityTab === "ssh"}
                  <div class="text-neutral-400"># Validasi autentikasi kunci SSH publik</div>
                  <div class="text-brand-orange">
                    $ ssh -i ~/.ssh/starship_ed25519 root@103.186.201.88
                  </div>
                  <div class="text-neutral-300">
                    Authenticating with publickey "developer-macbook-pro"...
                  </div>
                  <div class="text-emerald-400">
                    [OK] Publickey accepted (SHA256:4x9J...fQe8)
                  </div>
                  <div class="text-neutral-400 pt-1">
                    Welcome to STARSHIP Cloud (Ubuntu 24.04 LTS x86_64)
                  </div>
                  <div class="text-neutral-500">
                    System load: 0.12 | Dedicated IPv4: 103.186.201.88 | SLA: 99.98%
                  </div>
                {:else if activeSecurityTab === "2fa"}
                  <div class="text-neutral-400"># Verifikasi sesi portal dengan 2FA TOTP</div>
                  <div class="text-brand-orange">
                    $ starship auth verify --session-id=ses_892f1
                  </div>
                  <div class="text-neutral-300">
                    Enter 6-digit Authenticator code: [ 8 4 9 2 0 1 ]
                  </div>
                  <div class="text-emerald-400">
                    [OK] 2FA Challenge validated successfully.
                  </div>
                  <div class="text-neutral-400 pt-1">
                    Authorization: Root Level (Expires in 24 hours)
                  </div>
                  <div class="text-neutral-500">
                    Audit log written to: /var/log/starship/auth.log
                  </div>
                {:else}
                  <div class="text-neutral-400"># Status mitigasi DDoS &amp; hypervisor firewall</div>
                  <div class="text-brand-orange">
                    $ starship firewall status --verbose
                  </div>
                  <div class="text-neutral-300">
                    Hardware DDoS Shield: 1.2 Tbps Anycast Filter [ACTIVE]
                  </div>
                  <div class="text-emerald-400">
                    Inbound Rule: TCP/22 (SSH), TCP/80 (HTTP), TCP/443 (HTTPS) -> ALLOWED
                  </div>
                  <div class="text-neutral-400">
                    Default Policy: DROP all unregistered ports (Hardware Layer)
                  </div>
                  <div class="text-neutral-500 pt-1">
                    Zero-day intrusion detection: 0 active threats detected.
                  </div>
                {/if}
              </div>

              <!-- Terminal Bottom Status Bar -->
              <div class="pt-3 border-t border-neutral-800 flex items-center justify-between text-[11px] text-neutral-400 select-none">
                <span class="flex items-center gap-1.5">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  ISO 27001 Datacenter Certified
                </span>
                <span class="font-mono text-neutral-500">Gd. Cyber 1 Jakarta</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Pricing Section: STARSHIP V1 - V14 (With Interactive Category Filter) -->
    <section
      class="w-full bg-neutral-subtle py-10 lg:py-14 border-y border-neutral-border"
      id="paket-vm"
    >
      <div class="max-w-7xl mx-auto px-6 lg:px-12 text-center">
        <div
          class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-neutral-border text-brand-red font-semibold text-xs mb-3 shadow-2xs"
        >
          Katalog Lengkap
        </div>
        <h2
          class="text-2xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight"
        >
          Pilih Paket VM yang Tepat
        </h2>
        <p
          class="text-neutral-secondary text-sm sm:text-base max-w-xl mx-auto mt-2"
        >
          Mulai dengan paket yang sesuai kebutuhanmu, lalu deploy dari STARSHIP
          Portal dalam hitungan detik.
        </p>

        <!-- Interactive Category Switcher Tabs -->
        <div class="flex flex-wrap items-center justify-center gap-2 mt-7 mb-4">
          <button
            type="button"
            onclick={() => (pricingFilter = "all")}
            class="px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 {pricingFilter === 'all' ? 'bg-neutral-dark text-white shadow-md' : 'bg-white text-neutral-secondary hover:text-neutral-dark border border-neutral-border'}"
          >
            <span>Semua Paket</span>
            <span class="px-1.5 py-0.2 rounded-full {pricingFilter === 'all' ? 'bg-white/20 text-white' : 'bg-neutral-subtle text-neutral-secondary'} text-[10px]">14</span>
          </button>
          <button
            type="button"
            onclick={() => (pricingFilter = "starter")}
            class="px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 {pricingFilter === 'starter' ? 'bg-neutral-dark text-white shadow-md' : 'bg-white text-neutral-secondary hover:text-neutral-dark border border-neutral-border'}"
          >
            <span class="material-symbols-outlined text-[15px]">rocket_launch</span>
            <span>Starter (V1 - V4)</span>
            <span class="px-1.5 py-0.2 rounded-full {pricingFilter === 'starter' ? 'bg-white/20 text-white' : 'bg-neutral-subtle text-neutral-secondary'} text-[10px]">4</span>
          </button>
          <button
            type="button"
            onclick={() => (pricingFilter = "pro")}
            class="px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 {pricingFilter === 'pro' ? 'bg-neutral-dark text-white shadow-md' : 'bg-white text-neutral-secondary hover:text-neutral-dark border border-neutral-border'}"
          >
            <span class="material-symbols-outlined text-[15px]">bolt</span>
            <span>Pro &amp; Growth (V5 - V9)</span>
            <span class="px-1.5 py-0.2 rounded-full {pricingFilter === 'pro' ? 'bg-white/20 text-white' : 'bg-neutral-subtle text-neutral-secondary'} text-[10px]">5</span>
          </button>
          <button
            type="button"
            onclick={() => (pricingFilter = "enterprise")}
            class="px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 {pricingFilter === 'enterprise' ? 'bg-neutral-dark text-white shadow-md' : 'bg-white text-neutral-secondary hover:text-neutral-dark border border-neutral-border'}"
          >
            <span class="material-symbols-outlined text-[15px]">apartment</span>
            <span>Enterprise (V10 - V14)</span>
            <span class="px-1.5 py-0.2 rounded-full {pricingFilter === 'enterprise' ? 'bg-white/20 text-white' : 'bg-neutral-subtle text-neutral-secondary'} text-[10px]">5</span>
          </button>
        </div>

        <!-- Pricing Cards Grid -->
        <div
          class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 mt-6 lg:mt-8 text-left"
        >
          {#each filteredPlans as plan (plan.id)}
            <div
              class="rounded-[2rem] bg-white p-6 sm:p-7 shadow-subtle hover:shadow-card transition-all flex flex-col justify-between relative border border-neutral-200/90 {plan.ringColor
                ? `ring-2 ${plan.ringColor} border-transparent shadow-card -translate-y-1`
                : 'hover:-translate-y-1'}"
            >
              {#if plan.badge}
                <span
                  class="absolute -top-3 right-6 px-3 py-0.5 rounded-full {plan.badgeGradient
                    ? 'bg-gradient-to-r from-brand-red to-brand-orange'
                    : 'bg-brand-red'} text-white font-mono text-[11px] font-bold uppercase tracking-wider shadow-sm"
                >
                  {plan.badge}
                </span>
              {/if}

              <div>
                <div class="flex items-baseline justify-between mb-2">
                  <span class="text-lg font-extrabold text-neutral-dark"
                    >{plan.name}</span
                  >
                  {#if plan.tier}
                    <span
                      class="text-xs {plan.id === 'v3'
                        ? 'text-brand-orange font-bold'
                        : 'text-neutral-secondary font-medium'}"
                      >{plan.tier}</span
                    >
                  {/if}
                </div>

                <div class="flex items-baseline gap-1 my-3">
                  <span
                    class="text-3xl font-extrabold text-neutral-dark font-mono tracking-tight"
                    >{plan.price}</span
                  >
                  <span class="text-xs text-neutral-secondary">/bulan</span>
                </div>

                {#if plan.note}
                  <p class="text-xs text-brand-red font-semibold mb-4 bg-brand-red-subtle/80 p-2 rounded-xl">
                    {plan.note}
                  </p>
                {/if}

                <div
                  class="space-y-2.5 pt-3 border-t border-neutral-border text-xs text-neutral-body"
                >
                  <div class="flex items-center gap-2.5">
                    <span
                      class="material-symbols-outlined text-brand-red text-[18px]"
                      >memory</span
                    >
                    <span
                      ><strong
                        >{plan.cpu.split(" ")[0]}
                        {plan.cpu.split(" ")[1]}</strong
                      >
                      {plan.cpu.split(" ").slice(2).join(" ")}</span
                    >
                  </div>
                  <div class="flex items-center gap-2.5">
                    <span
                      class="material-symbols-outlined text-brand-red text-[18px]"
                      >hard_drive</span
                    >
                    <span
                      ><strong
                        >{plan.ram.split(" ")[0]}
                        {plan.ram.split(" ")[1]}</strong
                      >
                      {plan.ram.split(" ").slice(2).join(" ")}</span
                    >
                  </div>
                  <div class="flex items-center gap-2.5">
                    <span
                      class="material-symbols-outlined text-brand-red text-[18px]"
                      >database</span
                    >
                    <span
                      ><strong
                        >{plan.ssd.split(" ")[0]}
                        {plan.ssd.split(" ")[1]}</strong
                      >
                      {plan.ssd.split(" ").slice(2).join(" ")}</span
                    >
                  </div>
                  <div class="flex items-center gap-2.5">
                    <span
                      class="material-symbols-outlined text-brand-red text-[18px]"
                      >public</span
                    >
                    <span
                      ><strong
                        >{plan.ip.split(" ").slice(0, 3).join(" ")}</strong
                      >
                      {plan.ip.split(" ").slice(3).join(" ")}</span
                    >
                  </div>
                </div>
              </div>

              <a
                class="mt-6 w-full py-2.5 rounded-full text-center text-xs font-bold transition-all shadow-sm {plan.id ===
                  'v1' || plan.id === 'v3'
                  ? 'bg-brand-red hover:bg-brand-red-hover text-white shadow-brand-red/20'
                  : 'bg-neutral-dark hover:bg-brand-red text-white'}"
                href="#portal"
              >
                Deploy dari Portal
              </a>
            </div>
          {/each}
        </div>

        <!-- Custom Enterprise Banner Strip -->
        <div class="mt-10 p-5 sm:p-6 rounded-2xl bg-white border border-neutral-200/90 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 text-left">
          <div class="flex items-center gap-3.5">
            <div class="w-10 h-10 rounded-xl bg-neutral-dark text-white flex items-center justify-center flex-shrink-0">
              <span class="material-symbols-outlined text-[20px]">tune</span>
            </div>
            <div>
              <p class="text-sm font-bold text-neutral-dark">Butuh Spesifikasi Dedicated Custom?</p>
              <p class="text-xs text-neutral-secondary">Tersedia alokasi cluster private, custom storage multi-TB, dan BGP session untuk kebutuhan enterprise.</p>
            </div>
          </div>
          <a
            href="#portal"
            class="px-5 py-2.5 rounded-full border border-neutral-border text-xs font-bold text-neutral-dark hover:border-brand-red hover:text-brand-red transition-all flex-shrink-0"
          >
            Konsultasi Arsitektur
          </a>
        </div>
      </div>
    </section>

    <!-- FAQ Accordion Section -->
    <section
      class="w-full bg-neutral-subtle py-10 lg:py-14 border-t border-neutral-border"
      id="faq"
    >
      <div class="max-w-4xl mx-auto px-6 lg:px-12 text-center">
        <div
          class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-neutral-border text-brand-red font-semibold text-xs mb-3"
        >
          Bantuan &amp; Tanya Jawab
        </div>
        <h2
          class="text-2xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight"
        >
          Pertanyaan yang Sering Diajukan
        </h2>
        <p
          class="text-neutral-secondary text-sm sm:text-base max-w-xl mx-auto mt-2"
        >
          Punya pertanyaan seputar STARSHIP Cloud? Temukan jawabannya di bawah
          ini atau hubungi tim teknis kami 24/7.
        </p>

        <!-- Svelte 5 Reactive FAQ Accordion with Varied Pill Cards -->
        <div class="mt-8 space-y-3.5 text-left" id="faq-container">
          {#each faqs as item, idx}
            <div
              class="rounded-2xl transition-all duration-200 overflow-hidden {openFaq === idx
                ? 'bg-white border-2 border-brand-red/30 shadow-md shadow-brand-red/5 ring-4 ring-brand-red/5'
                : 'bg-white/80 hover:bg-white border border-neutral-200/90 hover:border-neutral-300 shadow-sm'}"
            >
              <button
                class="w-full px-5 sm:px-6 py-4 sm:py-4.5 flex items-center justify-between text-left text-neutral-dark font-bold text-sm sm:text-base hover:text-brand-red transition-colors gap-4"
                onclick={() => toggleFaq(idx)}
                type="button"
              >
                <div class="flex items-center gap-3 min-w-0">
                  <span
                    class="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold font-mono transition-colors {openFaq === idx
                      ? 'bg-brand-red text-white'
                      : 'bg-neutral-100 text-neutral-500 group-hover:bg-neutral-200'}"
                  >
                    0{idx + 1}
                  </span>
                  <span class="truncate sm:whitespace-normal">{item.q}</span>
                </div>
                <div
                  class="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 transition-transform duration-200 {openFaq === idx
                    ? 'bg-brand-red/10 text-brand-red rotate-180'
                    : 'bg-neutral-100 text-neutral-400'}"
                >
                  <span class="material-symbols-outlined text-[18px]">
                    expand_more
                  </span>
                </div>
              </button>
              {#if openFaq === idx}
                <div
                  class="px-5 sm:px-6 pb-5 pt-0 text-xs sm:text-sm text-neutral-600 leading-relaxed border-t border-neutral-100 pt-3.5"
                >
                  {item.a}
                </div>
              {/if}
            </div>
          {/each}
        </div>

        <!-- Quick Help Pill -->
        <div class="mt-8 flex flex-wrap items-center justify-center gap-3 text-xs text-neutral-secondary">
          <span>Masih ada pertanyaan yang belum terjawab?</span>
          <a
            href="https://wa.me/628119208080"
            target="_blank"
            rel="noreferrer"
            class="inline-flex items-center gap-1.5 font-bold text-brand-red hover:underline"
          >
            <span class="material-symbols-outlined text-[16px]">chat</span>
            <span>Tanya via WhatsApp Support 24/7</span>
          </a>
        </div>
      </div>
    </section>

    <!-- Bottom CTA Banner: Ultra-Modern Curved Island Capsule -->
    <section class="w-full bg-white py-10 lg:py-14 px-6 lg:px-12" id="portal">
      <div
        class="max-w-7xl mx-auto rounded-[2.5rem] bg-gradient-to-br from-neutral-900 via-neutral-950 to-neutral-900 p-8 sm:p-10 lg:p-12 text-white relative overflow-hidden shadow-2xl border border-neutral-800"
      >
        <!-- Ambient Decorative Glows -->
        <div
          class="pointer-events-none absolute -right-24 -top-24 w-96 h-96 bg-brand-red/25 rounded-full blur-3xl animate-pulse"
        ></div>
        <div
          class="pointer-events-none absolute -left-24 -bottom-24 w-80 h-80 bg-brand-orange/20 rounded-full blur-3xl"
        ></div>
        <div
          class="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(255,8,0,0.06)_0%,transparent_70%)]"
        ></div>

        <div
          class="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8"
        >
          <div class="space-y-3 text-center lg:text-left max-w-2xl">
            <div
              class="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-white text-xs font-semibold"
            >
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              <span>Deploy Instan &lt; 60 Detik</span>
            </div>
            <h2 class="text-2xl sm:text-4xl font-extrabold text-white tracking-tight leading-tight">
              Siap Meluncurkan Server Cloud Pertama Anda?
            </h2>
            <p class="text-neutral-400 text-sm sm:text-base leading-relaxed">
              Dapatkan VM performa tinggi dengan NVMe Gen4, Dedicated IPv4, dan interkoneksi langsung ke IIX / OpenIXP Jakarta tanpa setup fee.
            </p>
          </div>

          <div class="flex flex-col sm:flex-row items-center gap-3.5 flex-shrink-0 w-full sm:w-auto">
            <a
              class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-full bg-brand-red hover:bg-white text-white hover:text-brand-red border border-brand-red text-sm font-bold shadow-lg shadow-brand-red/30 hover:shadow-xl transition-all group"
              href="#paket-vm"
            >
              <span>Buka STARSHIP Portal</span>
              <span class="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">rocket_launch</span>
            </a>
            <a
              class="w-full sm:w-auto inline-flex items-center justify-center px-6 py-3.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/20 text-neutral-300 hover:text-white text-sm font-semibold transition-all"
              href="#cara-kerja"
            >
              Pelajari Cara Kerja
            </a>
          </div>
        </div>
      </div>
    </section>
  </main>

  <!-- Clean Enterprise Footer -->
  <footer class="w-full bg-white border-t border-neutral-border pt-10 pb-6">
    <div class="max-w-7xl mx-auto px-6 lg:px-12">
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-8">
        <div class="lg:col-span-2 space-y-4">
          <div class="flex items-center gap-2.5">
            <div
              class="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-red to-brand-orange flex items-center justify-center"
            >
              <svg
                class="w-4 h-4 text-white"
                fill="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 2.5C12 2.5 7.5 6 7.5 12C7.5 14.5 8.5 17 9.5 18.5L7 21.5H10L12 19L14 21.5H17L14.5 18.5C15.5 17 16.5 14.5 16.5 12C16.5 6 12 2.5 12 2.5ZM12 10.5C11.17 10.5 10.5 9.83 10.5 9C10.5 8.17 11.17 7.5 12 7.5C12.83 7.5 13.5 8.17 13.5 9C13.5 9.83 12.83 10.5 12 10.5Z"
                ></path>
              </svg>
            </div>
            <span
              class="text-xl font-extrabold tracking-tight text-neutral-dark"
              >STARSHIP<span class="text-brand-red">.</span></span
            >
          </div>
          <p class="text-xs text-neutral-secondary max-w-sm leading-relaxed">
            Penyedia infrastruktur cloud berkinerja tinggi, fleksibel, dan
            terpercaya untuk developer, startup, dan enterprise di Indonesia.
          </p>
          <div class="flex items-center gap-2 pt-1">
            <span class="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"
            ></span>
            <span class="text-xs font-semibold text-neutral-dark"
              >All Cloud Systems Operational (99.98% SLA)</span
            >
          </div>
        </div>

        <div class="space-y-3">
          <p
            class="text-xs font-bold uppercase tracking-wider text-neutral-dark"
          >
            Layanan VM
          </p>
          <ul class="space-y-2 text-xs text-neutral-secondary">
            <li>
              <a class="hover:text-brand-red transition-colors" href="#paket-vm"
                >Standard Compute VM</a
              >
            </li>
            <li>
              <a class="hover:text-brand-red transition-colors" href="#paket-vm"
                >High-Memory Instance</a
              >
            </li>
            <li>
              <a class="hover:text-brand-red transition-colors" href="#paket-vm"
                >Dedicated CPU Server</a
              >
            </li>
            <li>
              <a class="hover:text-brand-red transition-colors" href="#paket-vm"
                >NVMe Block Storage</a
              >
            </li>
          </ul>
        </div>

        <div class="space-y-3">
          <p
            class="text-xs font-bold uppercase tracking-wider text-neutral-dark"
          >
            Kontak CS
          </p>
          <ul class="space-y-2 text-xs text-neutral-secondary">
            <li>
              <span class="block text-[11px] text-neutral-secondary"
                >Technical Support 24/7</span
              >
              <span class="text-neutral-dark font-medium font-mono"
                >support@starship.id</span
              >
            </li>
            <li>
              <span class="block text-[11px] text-neutral-secondary"
                >Hotline WhatsApp</span
              >
              <span class="text-neutral-dark font-medium font-mono"
                >+62 811-920-8080</span
              >
            </li>
            <li>
              <span class="block text-[11px] text-neutral-secondary"
                >Enterprise Sales</span
              >
              <span class="text-neutral-dark font-medium font-mono"
                >sales@starship.id</span
              >
            </li>
          </ul>
        </div>

        <div class="space-y-3">
          <p
            class="text-xs font-bold uppercase tracking-wider text-neutral-dark"
          >
            Datacenter
          </p>
          <div class="space-y-1 text-xs text-neutral-secondary leading-relaxed">
            <p class="font-semibold text-neutral-dark">
              Gd. Cyber 1 Lt. 3 &amp; Lt. 7
            </p>
            <p>Jl. Kuningan Barat No. 8, Mampang Prapatan</p>
            <p>Jakarta Selatan 12710, Indonesia</p>
            <p class="text-brand-red font-semibold pt-1">
              Tier-3 Carrier-Neutral Facility
            </p>
          </div>
        </div>
      </div>

      <div
        class="border-t border-neutral-border pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-secondary"
      >
        <div>&copy; 2025 PT Starship Cloud Nusantara. All rights reserved.</div>
        <div class="flex items-center gap-6">
          <a class="hover:text-brand-red transition-colors" href="#top"
            >Kebijakan Privasi</a
          >
          <a class="hover:text-brand-red transition-colors" href="#top"
            >Syarat &amp; Ketentuan</a
          >
          <a
            class="hover:text-brand-red transition-colors font-semibold text-emerald-600"
            href="#top">SLA 99.98%</a
          >
        </div>
      </div>
    </div>
  </footer>
  </div>
</div>
{/if}
