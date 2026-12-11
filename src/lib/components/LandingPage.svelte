<script lang="ts">
  import { starshipStore } from '../store.svelte';
  import { FRAMEWORK_META, type Framework } from '../types';

  let { onNavigate }: { onNavigate: (page: 'landing' | 'login' | 'dashboard') => void } = $props();

  let isNavbarVisible = $state(true);
  let isMobileNavOpen = $state(false);
  let scrollTimeout: number | null = null;
  let lastScrollY = 0;

  // Interactive Hero Framework Demo
  let previewFramework = $state<Framework>('nextjs');
  const demoSamples: Record<
    Framework,
    { repo: string; command: string; output: string; url: string; duration: string }
  > = {
    nextjs: {
      repo: 'github.com/developer/tokoku-storefront',
      command: 'npm ci && npm run build',
      output: 'Route (app) / -> static export generated in out/',
      url: 'https://tokoku.starship.id',
      duration: '24s'
    },
    vite: {
      repo: 'github.com/developer/admin-dashboard',
      command: 'npm ci && npm run build',
      output: 'dist/index.html 1.42 kB | dist/assets/index.js 118 kB',
      url: 'https://admin-panel.starship.id',
      duration: '14s'
    },
    svelte: {
      repo: 'github.com/developer/landing-kopi-senja',
      command: 'npm ci && npm run build',
      output: 'build/client/_app/immutable/entry/app.js ready',
      url: 'https://kopi-senja.starship.id',
      duration: '12s'
    },
    golang: {
      repo: 'github.com/developer/docs-api-gateway',
      command: 'go build ./... && stage public/',
      output: 'Go binary compiled + static portal staged cleanly',
      url: 'https://api-docs.starship.id',
      duration: '8s'
    },
    static: {
      repo: 'github.com/developer/portofolio-minimal',
      command: 'git clone --depth 1 (zero build step)',
      output: 'index.html & assets staged (all .env* files excluded)',
      url: 'https://portofolio.starship.id',
      duration: '2s'
    }
  };

  let activeDemo = $derived(demoSamples[previewFramework]);

  // FAQ state
  let openFaq = $state<number | null>(0);
  const faqs = [
    {
      q: 'Bagaimana cara deploy website di STARSHIP?',
      a: 'Cukup masuk menggunakan akun GitHub atau tempel URL repository Git publik/private, pilih branch serta framework (Next.js, Vite, Svelte, Go, atau Static), lalu klik Deploy. Sistem langsung melakukan git clone, build, dan menerbitkan URL live otomatis.'
    },
    {
      q: 'Framework apa saja yang didukung saat ini?',
      a: 'STARSHIP mendukung Next.js (static export `output: "export"`), Vite / React / Vue, Svelte / SvelteKit, Golang + aset statis, serta HTML/CSS/JS statis murni. Jika preset dikosongkan, worker otomatis mendeteksi framework dari `package.json` atau `go.mod`.'
    },
    {
      q: 'Apakah mendukung auto-deploy setiap git push?',
      a: 'Ya. Setiap project memiliki URL webhook GitHub yang memverifikasi signature HMAC-SHA256 (`X-Hub-Signature-256`). Setiap kali kamu melakukan push ke branch target, build baru langsung berjalan otomatis tanpa downtime.'
    },
    {
      q: 'Bagaimana keamanan Environment Variables & private repository?',
      a: 'Environment variables hanya disuntikkan saat proses build dan file `.env*` disaring keluar sebelum situs disajikan ke publik. Untuk private repo, `git_token` dikirim lewat HTTP header sementara tanpa pernah ditulis ke `.git/config` dan nilainya otomatis disensor (`[REDACTED]`) dari build logs.'
    },
    {
      q: 'Apa perbedaan paket Hobby, Pro, dan Team?',
      a: 'Paket Hobby gratis untuk belajar & proyek personal dengan kuota 100 menit build per bulan. Paket Pro dan Team membuka kuota build tanpa batas, prioritas antrean worker node, dukungan private repository penuh, dan kapasitas bandwidth lebih besar.'
    }
  ];

  function goPortal() {
    isMobileNavOpen = false;
    onNavigate(starshipStore.user ? 'dashboard' : 'login');
  }

  function handleScroll() {
    if (typeof window === 'undefined' || isMobileNavOpen) return;
    const y = window.scrollY;
    if (y < 40 || y < lastScrollY - 6) {
      isNavbarVisible = true;
      if (scrollTimeout) window.clearTimeout(scrollTimeout);
      lastScrollY = y;
      return;
    }
    if (y > lastScrollY + 6) {
      isNavbarVisible = false;
    }
    lastScrollY = y;
    if (scrollTimeout) window.clearTimeout(scrollTimeout);
    scrollTimeout = window.setTimeout(() => {
      isNavbarVisible = true;
    }, 280);
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape' && isMobileNavOpen) {
      isMobileNavOpen = false;
    }
  }

  $effect(() => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = isMobileNavOpen ? 'hidden' : '';
    }
  });
</script>

<svelte:window onscroll={handleScroll} onkeydown={handleKeydown} />

<div class="min-h-screen bg-white text-neutral-body flex flex-col">
  <!-- Floating Navbar -->
  <header
    class="fixed left-0 right-0 top-4 sm:top-5 z-50 px-4 sm:px-6 floating-nav-enter {isNavbarVisible || isMobileNavOpen
      ? 'translate-y-0 opacity-100'
      : '-translate-y-24 opacity-0 pointer-events-none'}"
  >
    <div
      class="max-w-7xl mx-auto bg-white/95 backdrop-blur-md border border-neutral-border shadow-lg shadow-neutral-dark/5 rounded-full px-5 sm:px-7 py-2.5 sm:py-3 flex items-center justify-between gap-4"
    >
      <a
        href="#top"
        class="flex items-center gap-2.5 group flex-shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
      >
        <div
          class="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-red to-brand-orange flex items-center justify-center shadow-md shadow-brand-red/20 group-hover:scale-105 transition-transform"
        >
          <svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 2.5C12 2.5 7.5 6 7.5 12C7.5 14.5 8.5 17 9.5 18.5L7 21.5H10L12 19L14 21.5H17L14.5 18.5C15.5 17 16.5 14.5 16.5 12C16.5 6 12 2.5 12 2.5ZM12 10.5C11.17 10.5 10.5 9.83 10.5 9C10.5 8.17 11.17 7.5 12 7.5C12.83 7.5 13.5 8.17 13.5 9C13.5 9.83 12.83 10.5 12 10.5Z"
            />
          </svg>
        </div>
        <span class="font-extrabold text-xl tracking-tight text-neutral-dark">
          STARSHIP<span class="text-brand-red">.</span>
        </span>
      </a>

      <nav class="hidden lg:flex items-center gap-7 text-sm font-semibold text-neutral-secondary" aria-label="Navigasi utama">
        <a href="#cara-kerja" class="hover:text-brand-red transition-colors rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red">Cara Kerja</a>
        <a href="#fitur" class="hover:text-brand-red transition-colors rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red">Keunggulan</a>
        <a href="#harga" class="hover:text-brand-red transition-colors rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red">Harga</a>
        <a href="#faq" class="hover:text-brand-red transition-colors rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red">FAQ</a>
      </nav>

      <div class="flex items-center gap-2.5">
        {#if starshipStore.user}
          <button
            type="button"
            onclick={() => onNavigate('dashboard')}
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-red hover:bg-brand-red-hover text-white text-xs sm:text-sm font-bold shadow-md shadow-brand-red/20 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-red"
          >
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">dashboard</span>
            <span>Buka Dashboard</span>
          </button>
        {:else}
          <button
            type="button"
            onclick={() => onNavigate('login')}
            class="hidden sm:inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-white hover:bg-neutral-subtle text-neutral-dark border border-neutral-border text-xs sm:text-sm font-bold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
          >
            Masuk
          </button>
          <button
            type="button"
            onclick={() => onNavigate('login')}
            class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-red hover:bg-brand-red-hover text-white text-xs sm:text-sm font-bold shadow-md shadow-brand-red/20 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-red"
          >
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">rocket_launch</span>
            <span>Mulai Deploy</span>
          </button>
        {/if}

        <button
          type="button"
          class="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-full text-neutral-dark hover:bg-neutral-subtle transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
          onclick={() => (isMobileNavOpen = !isMobileNavOpen)}
          aria-label={isMobileNavOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={isMobileNavOpen}
        >
          <span class="material-symbols-outlined text-[24px]" aria-hidden="true">
            {isMobileNavOpen ? 'close' : 'menu'}
          </span>
        </button>
      </div>
    </div>

    {#if isMobileNavOpen}
      <button
        type="button"
        class="fixed inset-0 bg-neutral-dark/40 backdrop-blur-sm -z-10 lg:hidden"
        onclick={() => (isMobileNavOpen = false)}
        aria-label="Tutup menu navigasi"
      ></button>

      <div
        role="dialog"
        aria-modal="true"
        aria-label="Menu navigasi mobile"
        class="max-w-md mx-auto mt-3 bg-white border border-neutral-border rounded-3xl p-5 shadow-2xl lg:hidden panel-enter"
      >
        <nav class="flex flex-col gap-1.5 text-sm font-semibold text-neutral-dark" aria-label="Menu mobile">
          <a href="#cara-kerja" onclick={() => (isMobileNavOpen = false)} class="px-4 py-3 rounded-2xl hover:bg-neutral-subtle">Cara Kerja</a>
          <a href="#fitur" onclick={() => (isMobileNavOpen = false)} class="px-4 py-3 rounded-2xl hover:bg-neutral-subtle">Keunggulan</a>
          <a href="#harga" onclick={() => (isMobileNavOpen = false)} class="px-4 py-3 rounded-2xl hover:bg-neutral-subtle">Harga</a>
          <a href="#faq" onclick={() => (isMobileNavOpen = false)} class="px-4 py-3 rounded-2xl hover:bg-neutral-subtle">FAQ</a>
        </nav>
        <div class="mt-4 pt-4 border-t border-neutral-border flex flex-col gap-2.5">
          <button
            type="button"
            onclick={goPortal}
            class="w-full py-3 rounded-full bg-brand-red hover:bg-brand-red-hover text-white font-bold text-sm cursor-pointer"
          >
            {starshipStore.user ? 'Buka Dashboard' : 'Masuk / Mulai Deploy'}
          </button>
        </div>
      </div>
    {/if}
  </header>

  <main class="flex-1 {isMobileNavOpen ? 'pointer-events-none' : ''}" inert={isMobileNavOpen}>
    <!-- HERO -->
    <section id="top" class="relative overflow-hidden pt-28 sm:pt-32 lg:pt-36 pb-14 lg:pb-20 bg-white">
      <div class="pointer-events-none absolute top-12 left-0 right-0 w-full z-0 select-none overflow-hidden" aria-hidden="true">
        <img
          src="/icon/herobg.png"
          alt=""
          width="1440"
          height="900"
          class="w-full h-auto object-cover object-top opacity-30 sm:opacity-15"
        />
        <div class="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-white via-white/90 to-transparent"></div>
      </div>

      <div class="relative z-10 max-w-6xl mx-auto px-6 lg:px-10">
        <div class="max-w-4xl mx-auto text-center">
          <h1 class="text-4xl sm:text-6xl lg:text-[4.25rem] font-extrabold tracking-tight text-neutral-dark leading-[1.07]">
            Push Kode dari Git. Website Langsung Online.
          </h1>
          <p class="mt-6 text-base sm:text-lg text-neutral-secondary max-w-2xl mx-auto leading-relaxed">
            Shared hosting modern rasa Vercel: hubungkan repository GitHub, biarkan STARSHIP mendeteksi framework dan menyuntikkan env vars aman, lalu nikmati live URL dengan auto-deploy tiap push.
          </p>

          <div class="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              type="button"
              onclick={goPortal}
              class="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-brand-red hover:bg-brand-red-hover text-white font-bold text-sm sm:text-base shadow-glow transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-red"
            >
              <span>{starshipStore.user ? 'Buka Dashboard Project' : 'Deploy Proyek Pertama'}</span>
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_forward</span>
            </button>
            <a
              href="#cara-kerja"
              class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-white hover:bg-neutral-subtle text-neutral-dark border border-neutral-border font-bold text-sm sm:text-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
            >
              <span>Lihat Cara Kerja</span>
            </a>
          </div>
        </div>

        <!-- Interactive Live Deploy Simulator Card -->
        <div class="mt-12 sm:mt-14 max-w-4xl mx-auto rounded-3xl bg-neutral-dark text-white border border-slate-800 shadow-2xl overflow-hidden">
          <div class="px-5 sm:px-6 py-3.5 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-950/70">
            <div class="flex items-center gap-2" aria-hidden="true">
              <span class="w-2.5 h-2.5 rounded-full bg-red-500"></span>
              <span class="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              <span class="ml-2 text-xs font-mono text-slate-300">starship-data-plane • build preview</span>
            </div>
            <div class="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Pilih contoh framework">
              {#each (Object.keys(FRAMEWORK_META) as Framework[]) as fw (fw)}
                <button
                  type="button"
                  role="tab"
                  aria-selected={previewFramework === fw}
                  onclick={() => (previewFramework = fw)}
                  class="px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange {previewFramework === fw
                    ? 'bg-brand-red text-white'
                    : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'}"
                >
                  {FRAMEWORK_META[fw].label}
                </button>
              {/each}
            </div>
          </div>

          <div class="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-5 gap-6 items-center">
            <div class="md:col-span-3 font-mono text-xs sm:text-[13px] space-y-2.5 text-slate-200 leading-relaxed">
              <div class="text-slate-400">$ git push origin main</div>
              <div>
                <span class="text-emerald-400">✓</span> Cloning <span class="text-white">{activeDemo.repo}</span>
              </div>
              <div>
                <span class="text-emerald-400">✓</span> Framework resolved: <span class="text-brand-orange font-semibold">{previewFramework}</span>
              </div>
              <div>
                <span class="text-emerald-400">✓</span> {activeDemo.command}
              </div>
              <div class="text-slate-300">{activeDemo.output}</div>
              <div>
                <span class="text-emerald-400">✓</span> Ready in <span class="text-white font-semibold tabular-nums">{activeDemo.duration}</span> — atomic swap complete
              </div>
            </div>

            <div class="md:col-span-2 rounded-2xl bg-slate-900/90 border border-slate-800 p-5 space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-semibold text-slate-300">Status Deployment</span>
                <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                  READY
                </span>
              </div>
              <div class="p-3 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs text-white break-all">
                {activeDemo.url}
              </div>
              <button
                type="button"
                onclick={goPortal}
                class="w-full py-2.5 rounded-xl bg-white text-neutral-dark hover:bg-neutral-muted text-xs font-bold transition-colors cursor-pointer"
              >
                Coba Deploy di Portal →
              </button>
            </div>
          </div>
        </div>

        <!-- Supported Stacks Strip -->
        <div class="mt-10 pt-8 border-t border-neutral-border flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs font-semibold text-neutral-secondary">
          <span>Mendukung deployment langsung untuk:</span>
          <span class="px-3 py-1 rounded-full bg-neutral-subtle border border-neutral-border text-neutral-dark">Next.js Export</span>
          <span class="px-3 py-1 rounded-full bg-neutral-subtle border border-neutral-border text-neutral-dark">Vite &amp; React</span>
          <span class="px-3 py-1 rounded-full bg-neutral-subtle border border-neutral-border text-neutral-dark">Svelte / SvelteKit</span>
          <span class="px-3 py-1 rounded-full bg-neutral-subtle border border-neutral-border text-neutral-dark">Go + Static</span>
          <span class="px-3 py-1 rounded-full bg-neutral-subtle border border-neutral-border text-neutral-dark">HTML / CSS / JS</span>
        </div>
      </div>
    </section>

    <!-- 3-STEP WORKFLOW -->
    <section id="cara-kerja" class="py-14 lg:py-20 bg-neutral-subtle border-y border-neutral-border">
      <div class="max-w-6xl mx-auto px-6 lg:px-10">
        <div class="max-w-2xl">
          <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
            Dari Repository ke Live URL dalam 3 Langkah
          </h2>
          <p class="mt-3 text-base text-neutral-secondary leading-relaxed">
            Tidak perlu setup Nginx, sertifikat manual, atau SSH ke server. Fokus ke kode, biarkan STARSHIP mengurus build dan hosting-nya.
          </p>
        </div>

        <div class="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="rounded-3xl bg-white border border-neutral-border p-7 shadow-subtle">
            <div class="w-11 h-11 rounded-2xl bg-brand-red-subtle text-brand-red flex items-center justify-center mb-5">
              <span class="material-symbols-outlined text-[24px]" aria-hidden="true">link</span>
            </div>
            <h3 class="text-lg font-extrabold text-neutral-dark">1. Hubungkan GitHub atau URL Repo</h3>
            <p class="mt-2 text-sm text-neutral-secondary leading-relaxed">
              Import repository publik maupun private langsung lewat GitHub OAuth, pilih branch target (`main`, `staging`, dll.).
            </p>
          </div>

          <div class="rounded-3xl bg-white border border-neutral-border p-7 shadow-subtle">
            <div class="w-11 h-11 rounded-2xl bg-brand-orange-subtle text-brand-orange flex items-center justify-center mb-5">
              <span class="material-symbols-outlined text-[24px]" aria-hidden="true">tune</span>
            </div>
            <h3 class="text-lg font-extrabold text-neutral-dark">2. Auto-Build &amp; Env Vars Aman</h3>
            <p class="mt-2 text-sm text-neutral-secondary leading-relaxed">
              Preset framework otomatis terdeteksi. Tempel file `.env` langsung — token dan rahasia disensor otomatis dari build logs dan tidak ikut tersaji ke publik.
            </p>
          </div>

          <div class="rounded-3xl bg-white border border-neutral-border p-7 shadow-subtle">
            <div class="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-5">
              <span class="material-symbols-outlined text-[24px]" aria-hidden="true">bolt</span>
            </div>
            <h3 class="text-lg font-extrabold text-neutral-dark">3. Online Seketika &amp; Auto-Deploy</h3>
            <p class="mt-2 text-sm text-neutral-secondary leading-relaxed">
              Aset disajikan melalui atomic swap tanpa downtime, lengkap dengan webhook GitHub sehingga tiap `git push` otomatis memperbarui website kamu.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- ECOSYSTEM FEATURES -->
    <section id="fitur" class="py-14 lg:py-20 bg-white">
      <div class="max-w-6xl mx-auto px-6 lg:px-10">
        <div class="max-w-2xl mb-10">
          <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
            Infrastruktur Ringan yang Siap Skala
          </h2>
          <p class="mt-3 text-base text-neutral-secondary leading-relaxed">
            Didesain untuk developer dan tim kecil yang butuh kecepatan deployment seperti Vercel di atas worker cluster yang transparan.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div class="eco-card-v2 p-7">
            <div class="eco-card-gradient"></div>
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Git Push CI/CD Otomatis</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  Webhook `X-Hub-Signature-256` langsung memicu build pada commit terbaru, lengkap dengan kemampuan Cancel Build di tengah jalan.
                </p>
              </div>
              <img src="/icon/icon1.png" alt="" width="128" height="128" loading="lazy" class="eco-img-static w-28 h-28 object-contain flex-shrink-0" />
            </div>
          </div>

          <div class="eco-card-v2 p-7">
            <div class="eco-card-gradient"></div>
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Smart Worker Scheduler</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  Control Plane memantau heartbeat, CPU, RAM, dan readiness `/readyz` tiap node untuk menaruh deployment di worker paling sehat.
                </p>
              </div>
              <img src="/icon/icon2.png" alt="" width="128" height="128" loading="lazy" class="eco-img-static w-28 h-28 object-contain flex-shrink-0" />
            </div>
          </div>

          <div class="eco-card-v2 p-7">
            <div class="eco-card-gradient"></div>
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Isolasi Env Vars &amp; Secret Redaction</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  `.env*` difilter otomatis agar tidak bocor ke browser publik, dan seluruh token GitHub/API disensor menjadi `[REDACTED]` di log.
                </p>
              </div>
              <img src="/icon/icon3.png" alt="" width="128" height="128" loading="lazy" class="eco-img-static w-28 h-28 object-contain flex-shrink-0" />
            </div>
          </div>

          <div class="eco-card-v2 p-7">
            <div class="eco-card-gradient"></div>
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Path &amp; Subdomain Routing Instan</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  Setiap project mendapat URL siap buka (<code>/sites/&lbrace;id&rbrace;/</code> atau subdomain <code>*.starship.id</code>) lengkap dengan fallback SPA routing.
                </p>
              </div>
              <img src="/icon/icon4.png" alt="" width="128" height="128" loading="lazy" class="eco-img-static w-28 h-28 object-contain flex-shrink-0" />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- PRICING (3 PaaS Tiers) -->
    <section id="harga" class="py-14 lg:py-20 bg-neutral-subtle border-y border-neutral-border">
      <div class="max-w-6xl mx-auto px-6 lg:px-10">
        <div class="text-center max-w-2xl mx-auto">
          <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
            Mulai Gratis, Upgrade Saat Tumbuh
          </h2>
          <p class="mt-3 text-base text-neutral-secondary">
            Tanpa hitungan core atau konfigurasi server yang rumit — bayar berdasarkan kebutuhan deployment dan bandwidth timmu.
          </p>
        </div>

        <div class="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <!-- Hobby -->
          <div class="rounded-3xl bg-white border border-neutral-border p-7 shadow-subtle flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between">
                <h3 class="text-lg font-extrabold text-neutral-dark">Hobby</h3>
                <span class="px-2.5 py-0.5 rounded-full bg-neutral-subtle border border-neutral-border text-xs font-semibold text-neutral-secondary">Personal</span>
              </div>
              <div class="mt-4 flex items-baseline gap-1">
                <span class="text-4xl font-extrabold text-neutral-dark font-mono tabular-nums">Rp0</span>
                <span class="text-xs text-neutral-secondary">/bulan</span>
              </div>
              <p class="mt-3 text-sm text-neutral-secondary">
                Cocok untuk portofolio, landing page, dan eksperimen side-project.
              </p>
              <ul class="mt-6 space-y-3 text-sm text-neutral-body border-t border-neutral-border pt-5">
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">check_circle</span>
                  <span>100 menit build / bulan</span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">check_circle</span>
                  <span>Auto-deploy Git push webhook</span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">check_circle</span>
                  <span>50 GB bandwidth / bulan</span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">check_circle</span>
                  <span>Subdomain *.starship.id gratis</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onclick={goPortal}
              class="mt-8 w-full py-3 rounded-full bg-neutral-dark hover:bg-brand-red text-white font-bold text-sm transition-colors cursor-pointer"
            >
              Mulai Gratis
            </button>
          </div>

          <!-- Pro -->
          <div class="rounded-3xl bg-white border-2 border-brand-red p-7 shadow-card flex flex-col justify-between relative">
            <span class="absolute -top-3 right-6 px-3 py-0.5 rounded-full bg-brand-red text-white text-[11px] font-bold uppercase tracking-wider">
              Paling Populer
            </span>
            <div>
              <div class="flex items-center justify-between">
                <h3 class="text-lg font-extrabold text-neutral-dark">Pro</h3>
                <span class="px-2.5 py-0.5 rounded-full bg-brand-red-subtle text-brand-red text-xs font-semibold">Developer</span>
              </div>
              <div class="mt-4 flex items-baseline gap-1">
                <span class="text-4xl font-extrabold text-neutral-dark font-mono tabular-nums">Rp99rb</span>
                <span class="text-xs text-neutral-secondary">/bulan</span>
              </div>
              <p class="mt-3 text-sm text-neutral-secondary">
                Untuk aplikasi produksi, toko online, dan developer profesional.
              </p>
              <ul class="mt-6 space-y-3 text-sm text-neutral-body border-t border-neutral-border pt-5">
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-brand-red" aria-hidden="true">check_circle</span>
                  <span>Build minutes unlimited</span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-brand-red" aria-hidden="true">check_circle</span>
                  <span>Private repository GitHub penuh</span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-brand-red" aria-hidden="true">check_circle</span>
                  <span>500 GB bandwidth / bulan</span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-brand-red" aria-hidden="true">check_circle</span>
                  <span>Prioritas antrean worker node</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onclick={goPortal}
              class="mt-8 w-full py-3 rounded-full bg-brand-red hover:bg-brand-red-hover text-white font-bold text-sm shadow-md shadow-brand-red/20 transition-colors cursor-pointer"
            >
              Pilih Paket Pro
            </button>
          </div>

          <!-- Team -->
          <div class="rounded-3xl bg-white border border-neutral-border p-7 shadow-subtle flex flex-col justify-between">
            <div>
              <div class="flex items-center justify-between">
                <h3 class="text-lg font-extrabold text-neutral-dark">Team</h3>
                <span class="px-2.5 py-0.5 rounded-full bg-brand-orange-subtle text-brand-orange text-xs font-semibold">Organisasi</span>
              </div>
              <div class="mt-4 flex items-baseline gap-1">
                <span class="text-4xl font-extrabold text-neutral-dark font-mono tabular-nums">Rp249rb</span>
                <span class="text-xs text-neutral-secondary">/bulan</span>
              </div>
              <p class="mt-3 text-sm text-neutral-secondary">
                Kolaborasi tim engineering dengan kapasitas dan SLA tinggi.
              </p>
              <ul class="mt-6 space-y-3 text-sm text-neutral-body border-t border-neutral-border pt-5">
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">check_circle</span>
                  <span>Semua fitur Pro + akses multi-anggota</span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">check_circle</span>
                  <span>2 TB bandwidth / bulan</span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">check_circle</span>
                  <span>Dedicated worker pool terisolasi</span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">check_circle</span>
                  <span>Jaminan uptime SLA 99.98%</span>
                </li>
              </ul>
            </div>
            <button
              type="button"
              onclick={goPortal}
              class="mt-8 w-full py-3 rounded-full bg-neutral-dark hover:bg-brand-red text-white font-bold text-sm transition-colors cursor-pointer"
            >
              Mulai dengan Team
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="py-14 lg:py-20 bg-white">
      <div class="max-w-3xl mx-auto px-6 lg:px-10">
        <div class="text-center mb-10">
          <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
            Pertanyaan yang Sering Diajukan
          </h2>
          <p class="mt-3 text-base text-neutral-secondary">
            Jawaban cepat seputar alur deploy, framework, dan keamanan environment di STARSHIP.
          </p>
        </div>

        <div class="space-y-3.5">
          {#each faqs as item, idx (item.q)}
            <div
              class="rounded-2xl border transition-colors {openFaq === idx
                ? 'border-brand-red/40 bg-white shadow-subtle'
                : 'border-neutral-border bg-neutral-subtle/60 hover:bg-white'}"
            >
              <button
                type="button"
                class="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-4 text-left font-bold text-sm sm:text-base text-neutral-dark cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red rounded-2xl"
                aria-expanded={openFaq === idx}
                aria-controls={`faq-panel-${idx}`}
                onclick={() => (openFaq = openFaq === idx ? null : idx)}
              >
                <span>{item.q}</span>
                <span
                  class="material-symbols-outlined text-[20px] text-neutral-secondary transition-transform flex-shrink-0 {openFaq === idx ? 'rotate-180 text-brand-red' : ''}"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>
              {#if openFaq === idx}
                <div
                  id={`faq-panel-${idx}`}
                  class="px-5 sm:px-6 pb-5 pt-2 text-sm text-neutral-secondary leading-relaxed border-t border-neutral-border/70"
                >
                  {item.a}
                </div>
              {/if}
            </div>
          {/each}
        </div>
      </div>
    </section>

    <!-- BOTTOM CTA -->
    <section class="py-12 px-6 lg:px-10 bg-white">
      <div class="max-w-6xl mx-auto rounded-[2rem] bg-neutral-dark text-white p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-8 shadow-2xl border border-slate-800">
        <div class="max-w-xl text-center lg:text-left">
          <h2 class="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            Siap Publish Website Pertamamu Hari Ini?
          </h2>
          <p class="mt-3 text-sm sm:text-base text-slate-300 leading-relaxed">
            Masuk dengan GitHub atau email, import repository pertamamu, dan lihat hasil build live dalam hitungan detik.
          </p>
        </div>
        <div class="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          <button
            type="button"
            onclick={goPortal}
            class="px-8 py-4 rounded-full bg-brand-red hover:bg-brand-red-hover text-white font-bold text-sm shadow-glow transition-colors cursor-pointer"
          >
            {starshipStore.user ? 'Buka Dashboard' : 'Masuk & Deploy Sekarang'}
          </button>
        </div>
      </div>
    </section>
  </main>

  <footer class="border-t border-neutral-border bg-neutral-subtle py-10">
    <div class="max-w-6xl mx-auto px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-secondary">
      <div class="flex items-center gap-2 font-bold text-neutral-dark">
        <span>STARSHIP.</span>
        <span class="font-normal text-neutral-secondary">© 2026 Starship Cloud Platform</span>
      </div>
      <div class="flex items-center gap-6">
        <a href="#cara-kerja" class="hover:text-brand-red">Cara Kerja</a>
        <a href="#harga" class="hover:text-brand-red">Harga</a>
        <a href="#faq" class="hover:text-brand-red">FAQ</a>
      </div>
    </div>
  </footer>
</div>
