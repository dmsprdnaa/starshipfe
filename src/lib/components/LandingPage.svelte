<script lang="ts">
  import { onMount } from 'svelte';
  import { starshipStore } from '../store.svelte';
  import { formatIDR } from '../types';
  import BrandLogo from './BrandLogo.svelte';
  import FeatureArtwork from './FeatureArtwork.svelte';
  import FrameworkBadge from './FrameworkBadge.svelte';

  let {
    onNavigate
  }: {
    onNavigate: (page: 'landing' | 'login' | 'dashboard', tab?: 'projects' | 'vps') => void;
  } = $props();

  let isScrolled = $state(false);
  let isMobileNavOpen = $state(false);
  let activeInfoModal = $state<'docs' | 'sla' | 'terms' | 'privacy' | 'support' | null>(null);

  const infoModalContent: Record<
    'docs' | 'sla' | 'terms' | 'privacy' | 'support',
    { title: string; subtitle: string; points: string[] }
  > = {
    docs: {
      title: 'Dokumentasi Singkat StarShip',
      subtitle: 'Panduan cepat mulai deploy aplikasi web maupun Cloud VPS.',
      points: [
        '1. Hubungkan akun GitHub atau masukkan URL repository Git Anda.',
        '2. Pilih preset framework (Next.js, Vite, Svelte, Go, atau Static) dan atur Environment Variables.',
        '3. Klik Deploy — setiap push ke branch target akan memicu update otomatis.',
        '4. Untuk Cloud VPS, tambahkan SSH public key Anda lalu pilih sistem operasi Debian 13 atau Ubuntu 24.04.'
      ]
    },
    sla: {
      title: 'Status Layanan & SLA 99.9%',
      subtitle: 'Komitmen keandalan infrastruktur node dan jaringan StarShip.',
      points: [
        'Uptime target 99.9% untuk seluruh node Shared Hosting dan Cloud VPS KVM.',
        'Pemantauan kesehatan server, CPU, dan memori berjalan otomatis setiap saat.',
        'Pemeliharaan terjadwal diumumkan minimal 24 jam sebelumnya melalui dashboard.'
      ]
    },
    terms: {
      title: 'Syarat & Ketentuan Layanan',
      subtitle: 'Ringkasan aturan penggunaan platform StarShip Cloud Hosting.',
      points: [
        'Pengguna bertanggung jawab atas kode, konten, serta keamanan kredensial yang dijalankan.',
        'Penggunaan untuk aktivitas ilegal, spam, phishing, atau penyalahgunaan jaringan tidak diperbolehkan.',
        'Skema Pay-As-You-Go menghitung pemakaian per jam dengan batas maksimal tagihan bulanan sesuai paket.'
      ]
    },
    privacy: {
      title: 'Kebijakan Privasi',
      subtitle: 'Bagaimana StarShip melindungi data akun dan rahasia aplikasi Anda.',
      points: [
        'Environment variables dan API key dienkripsi serta disensor otomatis dari log publik.',
        'Data autentikasi (email, OAuth GitHub/Google) hanya digunakan untuk pengelolaan akun dan akses panel.',
        'StarShip tidak membagikan atau menjual data pengguna kepada pihak ketiga.'
      ]
    },
    support: {
      title: 'Hubungi Dukungan StarShip',
      subtitle: 'Tim teknis siap membantu kendala deploy, domain, dan Cloud VPS.',
      points: [
        'Email Support: support@starship.id (estimasi respons < 2 jam kerja).',
        'Bantuan migrasi awal gratis untuk UMKM, pelajar, dan project baru.',
        'Masuk ke Dashboard untuk melihat riwayat deployment, log build, dan status server secara langsung.'
      ]
    }
  };

  function cleanPackageTagline(raw: string): string {
    return raw
      .replace(/^Pay-As-You-Go\s+Rp\s*[\d.,]+\s*\/jam\s*[•·-]?\s*(Maks\.\s*Rp\s*[\d.,]+\s*\/(?:bulan|bln)\.?)?\s*/i, '')
      .replace(/^untuk\s+/i, 'Ideal untuk ')
      .trim() || raw;
  }

  function cleanVpsDescription(raw: string): string {
    return raw
      .replace(/^Pay-As-You-Go\s+Rp\s*[\d.,]+\s*\/jam\s*\([^)]*\),?\s*/i, '')
      .replace(/\s*—\s*bayar setelah tambah VM\.?$/i, '.')
      .replace(/^akses\s+/i, 'Akses ')
      .trim() || raw;
  }

  const sortedVpsPlans = $derived(
    [...starshipStore.vpsPlans].sort(
      (a, b) => (a.hourly_rate_idr ?? a.price_idr) - (b.hourly_rate_idr ?? b.price_idr)
    )
  );

  const minVpsHourlyRate = $derived(sortedVpsPlans[0]?.hourly_rate_idr ?? 77);

  onMount(() => {
    isScrolled = window.scrollY > 24;
    void Promise.allSettled([
      starshipStore.refreshVPSPlans(),
      starshipStore.refreshPackages()
    ]);
  });

  const heroServices = [
    { icon: 'dns', label: 'Shared hosting' },
    { icon: 'cloud', label: 'Cloud VPS' },
    { icon: 'database', label: 'Database' },
    { icon: 'terminal', label: 'Terminal' },
    { icon: 'deployed_code', label: 'Git deployment' },
    { icon: 'shield_lock', label: 'Environment aman' },
    { icon: 'speed', label: 'Build cepat' }
  ];

  let heroIconStage: HTMLDivElement | null = null;
  let heroOrbitOuter: HTMLDivElement | null = null;
  let heroOrbitInner: HTMLDivElement | null = null;
  let heroOrbitThird: HTMLDivElement | null = null;
  let heroIconRefs: HTMLSpanElement[] = [];
  let heroIconHighlightRefs: HTMLSpanElement[] = [];
  let isHeroIconHovered = false;

  function smoothstep(value: number): number {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  function signedCircularDistance(index: number, phase: number, total: number): number {
    let distance = (((index - phase) % total) + total) % total;
    if (distance > total / 2) distance -= total;
    return distance;
  }

  onMount(() => {
    const total = heroServices.length;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let phase = 3;
    let speedMultiplier = 1;
    let lastTime = performance.now();
    let frameId = 0;

    function animateIcons(now: number) {
      const delta = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const targetSpeed = prefersReducedMotion ? 0.2 : isHeroIconHovered ? 0.15 : 1;
      speedMultiplier += (targetSpeed - speedMultiplier) * Math.min(1, delta * 6);
      phase += delta * 0.55 * speedMultiplier;

      const time = now / 1000;
      const orbitSpeed = prefersReducedMotion ? 0.34 : 0.72;
      const orbitAmplitude = prefersReducedMotion ? 24 : 36;
      if (heroOrbitOuter) {
        const wave = Math.sin(time * orbitSpeed);
        const driftX = wave * orbitAmplitude;
        const driftY = Math.cos(time * orbitSpeed) * orbitAmplitude * 0.7;
        const scale = 1 + wave * 0.065;
        heroOrbitOuter.style.transform = `translate(calc(-50% + ${driftX}px), ${driftY}px) scale(${scale})`;
      }
      if (heroOrbitInner) {
        const innerWave = Math.sin(time * orbitSpeed * 0.82 + Math.PI / 2);
        const driftX = innerWave * orbitAmplitude * 0.6;
        const driftY = Math.cos(time * orbitSpeed * 0.82 + Math.PI / 2) * orbitAmplitude * 0.5;
        const scale = 1 + innerWave * 0.055;
        heroOrbitInner.style.transform = `translate(calc(-50% + ${driftX}px), ${driftY}px) scale(${scale})`;
      }
      if (heroOrbitThird) {
        const thirdWave = Math.sin(time * orbitSpeed * 0.64 + Math.PI);
        const driftX = thirdWave * orbitAmplitude * 0.42;
        const driftY = Math.cos(time * orbitSpeed * 0.64 + Math.PI) * orbitAmplitude * 0.36;
        const scale = 1 + thirdWave * 0.04;
        heroOrbitThird.style.transform = `translate(calc(-50% + ${driftX}px), ${driftY}px) scale(${scale})`;
      }

      const stageWidth = heroIconStage?.clientWidth ?? 544;
      const step = stageWidth < 420 ? 54 : 74;
      for (let index = 0; index < total; index += 1) {
        const icon = heroIconRefs[index];
        const highlight = heroIconHighlightRefs[index];
        if (!icon) continue;

        const distance = signedCircularDistance(index, phase, total);
        const absoluteDistance = Math.abs(distance);
        const focus = smoothstep(1 - absoluteDistance / 0.85);
        const scale = 0.66 + 0.34 * focus;
        const arcY = absoluteDistance * absoluteDistance;
        const opacity = absoluteDistance > 1.8 ? Math.max(0, 1 - (absoluteDistance - 1.8) / 0.85) : 1;

        icon.style.transform = `translate3d(calc(-50% + ${distance * step}px), calc(-50% + ${arcY}px), 0) scale(${scale})`;
        icon.style.opacity = String(opacity);
        icon.style.zIndex = String(Math.round(20 - absoluteDistance * 3));
        if (highlight) highlight.style.opacity = String(focus);
      }

      frameId = window.requestAnimationFrame(animateIcons);
    }

    frameId = window.requestAnimationFrame(animateIcons);
    return () => window.cancelAnimationFrame(frameId);
  });

  // FAQ state
  let openFaq = $state<number | null>(0);
  const faqs = [
    {
      q: 'Bagaimana cara deploy website di StarShip?',
      a: 'Cukup masuk dengan akun email, GitHub, atau Google, hubungkan repository Git Anda, pilih branch serta framework (Next.js, Vite, Svelte, Go, atau Static), lalu klik Deploy.'
    },
    {
      q: 'Framework apa saja yang didukung saat ini?',
      a: 'StarShip mendukung Next.js, Vite / React / Vue, Svelte / SvelteKit, Go Backend / Web, serta website statis HTML/CSS/JS. Pengaturan build dan environment variables dapat diatur langsung dari dashboard.'
    },
    {
      q: 'Apakah mendukung auto-deploy setiap git push?',
      a: 'Ya. Setelah terhubung ke GitHub, setiap push ke branch utama otomatis memicu build dan deployment versi terbaru tanpa perlu konfigurasi server manual.'
    },
    {
      q: 'Bagaimana keamanan Environment Variables & private repository?',
      a: 'Seluruh environment variables disimpan terenkripsi per project, disuntikkan hanya saat proses build, dan tidak pernah terekspos ke publik maupun riwayat log.'
    },
    {
      q: 'Apa perbedaan paket Pemula, Menengah, dan Cloud VPS?',
      a: 'Paket Pemula (maks. Rp 20.000/bln) cocok untuk website UMKM atau belajar dengan 1 Core, 1 GB RAM, dan 3 database. Paket Menengah (maks. Rp 45.000/bln) menggandakan resource dengan kuota hingga 10 database. Sedangkan Cloud VPS memberi virtual machine KVM terisolasi dengan akses root SSH penuh dan pembayaran fleksibel setelah VM aktif.'
    }
  ];

  function goPortal(tab: 'projects' | 'vps' = 'projects') {
    isMobileNavOpen = false;
    onNavigate(starshipStore.user ? 'dashboard' : 'login', tab);
  }

  function handleScroll() {
    if (typeof window === 'undefined') return;
    isScrolled = window.scrollY > 24;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      if (activeInfoModal) {
        activeInfoModal = null;
      } else if (isMobileNavOpen) {
        isMobileNavOpen = false;
      }
    }
  }

  $effect(() => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = isMobileNavOpen || activeInfoModal ? 'hidden' : '';
    }
  });
</script>

<svelte:window onscroll={handleScroll} onkeydown={handleKeydown} />

<div class="min-h-screen bg-white text-neutral-body flex flex-col">
  <!-- Sticky Floating Navbar -->
  <header class="fixed left-0 right-0 top-3 sm:top-4 z-50 px-4 sm:px-6 transition-all duration-300">
    <div
      class="max-w-7xl mx-auto backdrop-blur-md border rounded-full px-5 sm:px-7 py-2.5 sm:py-3 flex items-center justify-between gap-4 transition-all duration-300 {isScrolled
        ? 'bg-white/95 border-brand-border shadow-lg shadow-neutral-dark/10'
        : 'bg-white/85 border-neutral-border shadow-sm'}"
    >
      <a
        href="#top"
        class="flex items-center group flex-shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
      >
        <BrandLogo size="md" />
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
            onclick={() => goPortal('projects')}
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
    <section id="top" class="hero-section relative isolate overflow-hidden pt-28 sm:pt-32 lg:pt-36 pb-24 lg:pb-28 bg-neutral-subtle">
      <div class="hero-orbit hero-orbit-outer" bind:this={heroOrbitOuter} aria-hidden="true"></div>
      <div class="hero-orbit hero-orbit-inner" bind:this={heroOrbitInner} aria-hidden="true"></div>
      <div class="hero-orbit hero-orbit-third" bind:this={heroOrbitThird} aria-hidden="true"></div>

      <div class="relative z-10 max-w-6xl mx-auto px-6 lg:px-10">
        <div class="max-w-4xl mx-auto text-center">
          <p class="sr-only">Layanan: Shared hosting, Cloud VPS, database, terminal, Git deployment, keamanan environment, dan build cepat.</p>
          <div
            class="hero-icon-stage mx-auto mb-7 sm:mb-9"
            bind:this={heroIconStage}
            role="region"
            aria-roledescription="marquee"
            aria-label="Layanan shared hosting dan VPS"
            onmouseenter={() => (isHeroIconHovered = true)}
            onmouseleave={() => (isHeroIconHovered = false)}
          >
            {#each heroServices as service, index (service.label)}
              <span
                class="hero-carousel-icon"
                bind:this={heroIconRefs[index]}
                title={service.label}
                aria-hidden="true"
              >
                <span class="material-symbols-outlined">{service.icon}</span>
                <span class="hero-carousel-highlight" bind:this={heroIconHighlightRefs[index]}>
                  <span class="material-symbols-outlined">{service.icon}</span>
                </span>
              </span>
            {/each}
          </div>
          <span class="inline-flex items-center gap-2 rounded-full border border-brand-border bg-white/90 px-3.5 py-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-brand-red">
            <span class="w-1.5 h-1.5 rounded-full bg-[#22D3EE]" aria-hidden="true"></span>
            Shared Hosting · Cloud VPS · Git Deploy
          </span>
          <h1 class="mt-5 text-4xl sm:text-6xl lg:text-[4.25rem] font-extrabold tracking-tight text-neutral-dark leading-[1.07]">
            Infrastruktur Web<br class="hidden sm:block" />
            <span class="text-brand-red">Siap Tumbuh</span> Bersama Bisnismu
          </h1>
          <p class="mt-6 text-base sm:text-lg text-neutral-secondary max-w-2xl mx-auto leading-relaxed">
            Kelola shared hosting dan Cloud VPS dari satu panel. Hubungkan repository Git, deploy aplikasi, dan pantau layanan tanpa repot mengurus server.
          </p>

          <div class="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <button
              type="button"
              onclick={() => goPortal('projects')}
              class="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-full bg-brand-red hover:bg-brand-red-hover text-white font-bold text-sm sm:text-base shadow-glow transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-red"
            >
              <span>{starshipStore.user ? 'Buka Dashboard' : 'Mulai Deploy'}</span>
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_forward</span>
            </button>
            <a
              href="#harga"
              class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-white hover:border-brand-red hover:text-brand-red border border-brand-border text-neutral-dark font-bold text-sm sm:text-base shadow-subtle transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
            >
              <span>Lihat Paket</span>
              <span class="material-symbols-outlined text-[19px]" aria-hidden="true">arrow_forward</span>
            </a>
          </div>
          <p class="mt-5 text-xs font-medium text-neutral-secondary">Deploy dari Git · Hosting terkelola · VPS fleksibel</p>
        </div>

        <!-- Product Interface Preview Mockup -->
        <div class="mt-12 sm:mt-14 max-w-4xl mx-auto" aria-label="Pratinjau antarmuka dashboard StarShip">
          <div class="rounded-3xl bg-[#0A0A12] border border-[#2E2A4A] shadow-2xl overflow-hidden text-left">
            <div class="px-4 sm:px-6 py-3 bg-[#121222] border-b border-white/10 flex items-center justify-between gap-3">
              <div class="flex items-center gap-2">
                <span class="w-2.5 h-2.5 rounded-full bg-rose-400/80" aria-hidden="true"></span>
                <span class="w-2.5 h-2.5 rounded-full bg-amber-400/80" aria-hidden="true"></span>
                <span class="w-2.5 h-2.5 rounded-full bg-emerald-400/80" aria-hidden="true"></span>
                <span class="ml-2 text-[11px] font-mono text-slate-400 hidden sm:inline">app.starship.id/dashboard</span>
              </div>
              <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#22D3EE]/15 border border-[#22D3EE]/35 text-[10px] font-mono font-semibold text-[#22D3EE]">
                <span class="w-1.5 h-1.5 rounded-full bg-[#22D3EE]" aria-hidden="true"></span>
                Cluster Online · SSL Aktif
              </span>
            </div>

            <div class="p-4 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-4">
              <div class="md:col-span-7 space-y-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-bold uppercase tracking-wider text-slate-400">Project Aktif</span>
                  <span class="text-[11px] font-mono text-[#22D3EE]">Auto-Deploy Git: Aktif</span>
                </div>

                <div class="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-9 h-9 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center flex-shrink-0">
                      <FrameworkBadge stack="nextjs" size={20} />
                    </div>
                    <div class="min-w-0">
                      <div class="text-sm font-bold text-white truncate">toko-nusantara-web</div>
                      <div class="text-[11px] font-mono text-slate-400 mt-0.5 truncate">toko-nusantara.starship.id · Next.js</div>
                    </div>
                  </div>
                  <span class="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono font-bold flex-shrink-0">
                    ONLINE
                  </span>
                </div>

                <div class="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-9 h-9 rounded-xl bg-[#22D3EE]/10 border border-[#22D3EE]/25 flex items-center justify-center flex-shrink-0">
                      <FrameworkBadge stack="golang" size={20} />
                    </div>
                    <div class="min-w-0">
                      <div class="text-sm font-bold text-white truncate">api-kasir-backend</div>
                      <div class="text-[11px] font-mono text-slate-400 mt-0.5 truncate">api.kasirkita.id · Go + PostgreSQL</div>
                    </div>
                  </div>
                  <span class="px-2.5 py-1 rounded-full bg-[#7C3AED]/25 text-violet-200 border border-[#7C3AED]/50 text-[10px] font-mono font-bold flex-shrink-0">
                    SSL AKTIF
                  </span>
                </div>
              </div>

              <div class="md:col-span-5 rounded-2xl bg-[#121222] border border-white/10 p-4 flex flex-col justify-between gap-3">
                <div class="space-y-2">
                  <div class="flex items-center justify-between text-[11px]">
                    <span class="font-bold text-slate-300">Log Deploy Terakhir</span>
                    <span class="font-mono text-emerald-400">14 dtk</span>
                  </div>
                  <div class="rounded-xl bg-[#0A0A12] border border-white/5 p-2.5 font-mono text-[11px] text-slate-300 space-y-1">
                    <div><span class="text-[#22D3EE]">$</span> git push origin main</div>
                    <div class="text-slate-400">→ Build selesai tanpa error</div>
                    <div class="text-emerald-400">✓ Domain &amp; SSL siap diakses</div>
                  </div>
                </div>
                <div class="grid grid-cols-2 gap-2 pt-2 border-t border-white/10 text-[11px]">
                  <div>
                    <div class="text-slate-400">CPU Cluster</div>
                    <div class="font-mono font-bold text-white">18% terpakai</div>
                  </div>
                  <div>
                    <div class="text-slate-400">Cloud VPS</div>
                    <div class="font-mono font-bold text-[#22D3EE]">KVM Ready</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Supported Stack Strip -->
            <div class="px-4 sm:px-6 py-3 bg-[#121222]/80 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
              <span class="text-[11px] font-semibold text-slate-400">Siap menjalankan stack modern:</span>
              <div class="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-200">
                <span class="inline-flex items-center gap-1.5"><FrameworkBadge stack="nextjs" size={14} /> Next.js</span>
                <span class="inline-flex items-center gap-1.5"><FrameworkBadge stack="vite" size={14} /> Vite</span>
                <span class="inline-flex items-center gap-1.5"><FrameworkBadge stack="svelte" size={14} /> Svelte</span>
                <span class="inline-flex items-center gap-1.5"><FrameworkBadge stack="golang" size={14} /> Go</span>
                <span class="inline-flex items-center gap-1.5"><FrameworkBadge stack="static" size={14} /> Static</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      <div class="pointer-events-none absolute -bottom-px inset-x-0 z-10" aria-hidden="true">
        <svg viewBox="0 0 1440 68" preserveAspectRatio="none" class="w-full h-12 sm:h-16 block">
          <path d="M0,64 Q720,0 1440,64 L1440,68 L0,68 Z" fill="#F1F0FF" />
        </svg>
      </div>
    </section>

    <!-- 3-STEP WORKFLOW -->
    <section id="cara-kerja" class="relative pt-8 sm:pt-10 pb-14 lg:pt-12 lg:pb-20 bg-neutral-surface">
      <div class="relative z-10 max-w-6xl mx-auto px-6 lg:px-10">
        <div class="max-w-3xl">
          <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
            Dari Repository ke Live URL<br class="hidden md:inline" /> dalam 3 Langkah
          </h2>
          <p class="mt-3 text-base text-neutral-secondary leading-relaxed max-w-2xl">
            Tidak perlu setup Nginx, sertifikat SSL manual, atau konfigurasi server yang rumit. Fokus ke kode, biarkan StarShip mengelola proses deploy Anda.
          </p>
        </div>

        <div class="workflow-steps mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="workflow-card rounded-3xl bg-white border border-neutral-border p-7 shadow-subtle flex flex-col">
            <div class="flex items-center justify-between gap-2 mb-5">
              <div class="w-11 h-11 rounded-2xl bg-[#7C3AED]/10 text-[#7C3AED] flex items-center justify-center">
                <span class="material-symbols-outlined text-[24px]" aria-hidden="true">link</span>
              </div>
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-subtle border border-neutral-border text-[11px] font-semibold text-neutral-dark">
                <FrameworkBadge stack="github" size={13} /> GitHub &amp; Git
              </span>
            </div>
            <h3 class="text-lg font-extrabold text-neutral-dark">1. Hubungkan GitHub atau URL Repo</h3>
            <p class="mt-2 text-sm text-neutral-secondary leading-relaxed">
              Import repository publik maupun private langsung lewat GitHub, lalu pilih branch target (<code>main</code>, <code>staging</code>, dll.).
            </p>
          </div>

          <div class="workflow-card rounded-3xl bg-white border border-neutral-border p-7 shadow-subtle flex flex-col">
            <div class="flex items-center justify-between gap-2 mb-5">
              <div class="w-11 h-11 rounded-2xl bg-[#22D3EE]/15 text-[#0891B2] flex items-center justify-center">
                <span class="material-symbols-outlined text-[24px]" aria-hidden="true">tune</span>
              </div>
              <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-subtle border border-neutral-border">
                <FrameworkBadge stack="nextjs" size={14} />
                <FrameworkBadge stack="vite" size={14} />
                <FrameworkBadge stack="svelte" size={14} />
                <FrameworkBadge stack="golang" size={14} />
              </div>
            </div>
            <h3 class="text-lg font-extrabold text-neutral-dark">2. Atur Framework &amp; Env Vars</h3>
            <p class="mt-2 text-sm text-neutral-secondary leading-relaxed">
              Pilih preset framework dan tempel konfigurasi environment langsung dari dashboard — kunci rahasia tersimpan aman dan terenkripsi.
            </p>
          </div>

          <div class="workflow-card rounded-3xl bg-white border border-neutral-border p-7 shadow-subtle flex flex-col">
            <div class="flex items-center justify-between gap-2 mb-5">
              <div class="w-11 h-11 rounded-2xl bg-[#0A0A12]/10 text-[#0A0A12] flex items-center justify-center">
                <span class="material-symbols-outlined text-[24px]" aria-hidden="true">bolt</span>
              </div>
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-mono font-semibold text-emerald-700">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                *.starship.id
              </span>
            </div>
            <h3 class="text-lg font-extrabold text-neutral-dark">3. Online Seketika &amp; Auto-Deploy</h3>
            <p class="mt-2 text-sm text-neutral-secondary leading-relaxed">
              Setiap kali Anda melakukan <code>git push</code>, aplikasi otomatis dibangun ulang dan langsung live tanpa downtime.
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- ECOSYSTEM FEATURES -->
    <section id="fitur" class="section-features relative pt-28 pb-14 lg:pt-32 lg:pb-20">
      <div class="relative z-10 max-w-6xl mx-auto px-6 lg:px-10">
        <div class="max-w-2xl mb-10">
          <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
            Infrastruktur Ringan yang Siap Skala
          </h2>
          <p class="mt-3 text-base text-neutral-secondary leading-relaxed">
            Panel hosting modern yang ringkas dan transparan untuk aplikasi web, API backend, hingga Cloud VPS bisnis Anda.
          </p>
        </div>

        <div class="feature-grid grid grid-cols-1 md:grid-cols-12 gap-6">
          <div class="feature-card eco-card-v2 p-7">
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Git Push Auto-Deploy</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  Setiap push ke GitHub otomatis memicu build versi terbaru secara instan, lengkap dengan kontrol batalkan build kapan saja.
                </p>
              </div>
              <FeatureArtwork variant="git" />
            </div>
          </div>

          <div class="feature-card eco-card-v2 p-7">
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Penjadwalan Server Pintar</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  Memantau beban CPU, memori, dan kesehatan server secara real-time untuk menempatkan aplikasi Anda di node paling optimal.
                </p>
              </div>
              <FeatureArtwork variant="scheduler" />
            </div>
          </div>

          <div class="feature-card eco-card-v2 p-7">
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Keamanan Rahasia &amp; Env Vars</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  Variabel konfigurasi dan API key terenkripsi aman per project, sehingga data sensitif tidak pernah bocor ke publik maupun log.
                </p>
              </div>
              <FeatureArtwork variant="security" />
            </div>
          </div>

          <div class="feature-card eco-card-v2 p-7">
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Domain &amp; SSL Otomatis</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  Setiap project langsung mendapat URL siap pakai (<code>nama-app.starship.id</code>) atau custom domain milikmu sendiri lengkap dengan SSL gratis.
                </p>
              </div>
              <FeatureArtwork variant="routing" />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- PRICING (Paket StarShip: Pemula, Menengah, VPS) -->
    <section id="harga" class="section-pricing relative pt-28 pb-14 lg:pt-32 lg:pb-20">
      <div class="relative z-10 max-w-6xl mx-auto px-6 lg:px-10">
        <div class="text-center max-w-2xl mx-auto">
          <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
            Paket Shared Hosting &amp; Cloud VPS StarShip
          </h2>
          <p class="mt-3 text-base text-neutral-secondary">
            Mulai dari Rp 20.000/bulan untuk UMKM &amp; pelajar hingga Cloud VPS KVM dengan sistem bayar fleksibel per jam.
          </p>
        </div>

        <div class="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {#each starshipStore.hostingPackages as pkg (pkg.id)}
            <div
              class="pricing-card h-full rounded-3xl bg-white p-7 flex flex-col {pkg.popular
                ? 'border-2 border-brand-red shadow-card'
                : 'border border-neutral-border shadow-subtle'}"
            >
              <div class="flex items-start justify-between gap-2 min-h-[3.25rem]">
                <h3 class="text-lg font-extrabold text-neutral-dark leading-snug">{pkg.name}</h3>
                <div class="flex flex-wrap items-center justify-end gap-1.5 flex-shrink-0">
                  {#if pkg.popular}
                    <span class="px-2.5 py-0.5 rounded-full bg-brand-red text-white text-[10px] font-bold uppercase tracking-wider">
                      Populer
                    </span>
                  {/if}
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold {pkg.category === 'vps'
                    ? 'bg-[#22D3EE]/15 border border-[#22D3EE]/45 text-[#0E7490]'
                    : pkg.popular
                      ? 'bg-[#7C3AED]/10 text-brand-red'
                      : 'bg-neutral-subtle border border-neutral-border text-neutral-secondary'}">
                    {pkg.category === 'vps' ? 'KVM Root' : 'Shared'}
                  </span>
                </div>
              </div>

              <div class="mt-3 flex items-baseline gap-1.5">
                {#if pkg.category === 'vps'}
                  <span class="text-xs font-semibold text-neutral-secondary">Mulai</span>
                {/if}
                <span class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight tabular-nums">
                  {pkg.category === 'vps' ? formatIDR(minVpsHourlyRate) : formatIDR(pkg.hourly_rate_idr)}
                </span>
                <span class="text-xs font-bold text-neutral-secondary">/jam</span>
              </div>

              <p class="mt-1.5 text-xs font-bold text-emerald-700">
                {pkg.category === 'vps'
                  ? 'Pay-As-You-Go • 4 Pilihan Ukuran VM'
                  : `Pay-As-You-Go • Maks. ${formatIDR(pkg.monthly_cap_idr)}/bulan`}
              </p>

              <p class="mt-2.5 text-sm text-neutral-secondary leading-relaxed">
                {cleanPackageTagline(pkg.tagline)}
              </p>

              <ul class="mt-auto pt-5 border-t border-neutral-border space-y-3 text-sm text-neutral-body">
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600 flex-shrink-0" aria-hidden="true">check_circle</span>
                  <span>
                    {pkg.category === 'vps'
                      ? '1–6 Core CPU • 1–8 GB RAM • 20–160 GB NVMe'
                      : `${pkg.cores} Core CPU • ${(pkg.ram_mb / 1024).toFixed(0)} GB RAM • ${pkg.storage_gb} GB SSD`}
                  </span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600 flex-shrink-0" aria-hidden="true">check_circle</span>
                  <span>
                    {pkg.category === 'vps'
                      ? 'Akses root penuh (SSH Key & Cloud-Init)'
                      : `Hingga ${pkg.max_databases} DB PostgreSQL & MySQL`}
                  </span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600 flex-shrink-0" aria-hidden="true">check_circle</span>
                  <span>
                    {pkg.category === 'vps'
                      ? 'Bayar fleksibel setelah VM aktif'
                      : 'Akses terminal sesuai otorisasi user'}
                  </span>
                </li>
              </ul>

              {#if pkg.category === 'vps'}
                <a
                  href="#vps-plans"
                  class="mt-6 w-full py-3 rounded-full font-bold text-sm text-center transition-colors cursor-pointer bg-[#0A0A12] hover:bg-brand-red text-white"
                >
                  Lihat Pilihan Cloud VPS
                </a>
              {:else}
                <button
                  type="button"
                  onclick={() => goPortal('projects')}
                  class="mt-6 w-full py-3 rounded-full font-bold text-sm transition-colors cursor-pointer {pkg.popular
                    ? 'bg-brand-red hover:bg-brand-red-hover text-white shadow-md shadow-brand-red/20'
                    : 'bg-[#0A0A12] hover:bg-brand-red text-white'}"
                >
                  Pilih {pkg.name}
                </button>
              {/if}
            </div>
          {/each}
        </div>

        <!-- Paket Cloud VPS (KVM) -->
        <div id="vps-plans" class="vps-subsection mt-16 pt-12 scroll-mt-24">
          <div class="text-center max-w-2xl mx-auto">
            <h2 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">
              Butuh Resource Lebih Besar? Pilih Paket Cloud VPS
            </h2>
            <p class="mt-2.5 text-sm sm:text-base text-neutral-secondary">
              VM KVM siap pakai dengan pilihan Debian 13 &amp; Ubuntu 24.04, akses root SSH key, dan aktivasi otomatis dalam hitungan menit.
            </p>
            <div class="mt-4 inline-flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold text-neutral-dark">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-neutral-border shadow-subtle">
                <FrameworkBadge stack="debian" size={14} /> Debian 13
              </span>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-neutral-border shadow-subtle">
                <FrameworkBadge stack="ubuntu" size={14} /> Ubuntu 24.04 LTS
              </span>
            </div>
          </div>

          <div class="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
            {#each sortedVpsPlans as vps (vps.id)}
              <div
                class="h-full rounded-3xl bg-white p-6 flex flex-col {vps.popular
                  ? 'border-2 border-brand-red shadow-card'
                  : 'border border-neutral-border shadow-subtle'}"
              >
                <div class="flex items-start justify-between gap-2 min-h-[2rem]">
                  <h3 class="text-base font-extrabold text-neutral-dark leading-snug">{vps.name}</h3>
                  {#if vps.popular}
                    <span class="px-2.5 py-0.5 rounded-full bg-brand-red text-white text-[10px] font-bold uppercase tracking-wider flex-shrink-0">
                      Terlaris
                    </span>
                  {/if}
                </div>
                <div class="mt-3 flex items-baseline gap-1">
                  <span class="text-2xl font-extrabold text-neutral-dark tracking-tight tabular-nums">
                    {vps.hourly_rate_idr ? formatIDR(vps.hourly_rate_idr) : formatIDR(vps.price_idr)}
                  </span>
                  <span class="text-xs font-semibold text-neutral-secondary">{vps.hourly_rate_idr ? '/jam' : '/bln'}</span>
                </div>
                {#if vps.hourly_rate_idr}
                  <div class="mt-1 text-[11px] font-bold text-emerald-700">
                    Maks. {formatIDR(vps.monthly_cap_idr || vps.price_idr)}/bln
                  </div>
                {/if}
                <p class="mt-2.5 text-xs text-neutral-secondary leading-relaxed">{cleanVpsDescription(vps.description)}</p>
                <ul class="mt-auto pt-4 border-t border-neutral-border space-y-2 text-xs font-mono text-neutral-dark">
                  <li class="flex justify-between">
                    <span class="text-neutral-secondary">vCPU</span>
                    <span class="font-bold">{vps.cores} Core</span>
                  </li>
                  <li class="flex justify-between">
                    <span class="text-neutral-secondary">RAM</span>
                    <span class="font-bold">{(vps.memory_mb / 1024).toFixed(0)} GB</span>
                  </li>
                  <li class="flex justify-between">
                    <span class="text-neutral-secondary">NVMe SSD</span>
                    <span class="font-bold">{vps.disk_gb} GB</span>
                  </li>
                  <li class="flex justify-between">
                    <span class="text-neutral-secondary">Bandwidth</span>
                    <span class="font-bold">{vps.bandwidth_tb} TB</span>
                  </li>
                </ul>

                <button
                  type="button"
                  onclick={() => goPortal('vps')}
                  class="mt-6 w-full py-2.5 rounded-full text-xs font-bold transition-colors cursor-pointer {vps.popular
                    ? 'bg-brand-red hover:bg-brand-red-hover text-white shadow-sm'
                    : 'bg-[#0A0A12] hover:bg-brand-red text-white'}"
                >
                  Beli {vps.name}
                </button>
              </div>
            {/each}
          </div>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="section-faq relative pt-28 pb-16 lg:pt-32 lg:pb-24">
      <div class="relative z-10 max-w-3xl mx-auto px-6 lg:px-10">
        <div class="text-center mb-10">
          <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
            Pertanyaan yang Sering Diajukan
          </h2>
          <p class="mt-3 text-base text-neutral-secondary">
            Jawaban cepat seputar alur deploy, framework, dan keamanan environment di StarShip.
          </p>
        </div>

        <div class="space-y-3.5">
          {#each faqs as item, idx (item.q)}
              <div
              class="faq-item rounded-2xl border transition-colors {openFaq === idx
                ? 'border-brand-red bg-white shadow-subtle'
                : 'border-neutral-border bg-white/75 hover:bg-white'}"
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

  </main>

  <footer class="section-footer w-full bg-[#0E0B1A] text-[#F1F0FF] pt-14 pb-8 px-6 sm:px-8 md:px-14 overflow-hidden">
    <div class="mx-auto max-w-[1200px]">
      <!-- Top Row: 3-Column Editorial Grid -->
      <div class="grid grid-cols-1 gap-12 md:grid-cols-3 items-start">
        <!-- Left Column: Navigation Links -->
        <nav aria-label="Footer Navigasi" class="flex flex-col space-y-2.5 text-[14.5px] font-medium">
          <a href="#top" class="text-[#9D96B8] hover:text-white transition-colors w-fit">Beranda</a>
          <a href="#cara-kerja" class="text-[#F1F0FF] hover:text-[#8B5CF6] transition-colors w-fit">Cara Kerja</a>
          <a href="#fitur" class="text-[#F1F0FF] hover:text-[#8B5CF6] transition-colors w-fit">Keunggulan</a>
          <a href="#harga" class="text-[#F1F0FF] hover:text-[#8B5CF6] transition-colors w-fit">Shared Hosting</a>
          <a href="#vps-plans" class="text-[#F1F0FF] hover:text-[#8B5CF6] transition-colors w-fit">Cloud VPS KVM</a>
          <a href="#faq" class="text-[#F1F0FF] hover:text-[#8B5CF6] transition-colors w-fit">FAQ &amp; Bantuan</a>
        </nav>

        <!-- Center Column: Follow / Contact & Social Tiles -->
        <div class="flex flex-col items-start md:items-center text-left md:text-center">
          <h3 class="text-[14px] font-semibold text-white tracking-wide mb-4">Terhubung</h3>
          <a href="mailto:support@starship.id" class="text-[14px] text-[#9D96B8] hover:text-white transition-colors">
            support@starship.id
          </a>
          <p class="mt-1 text-[14px] text-[#9D96B8]">
            app.starship.id · SLA 99.9%
          </p>

          <!-- 4 Rounded-Square Dark Surface Icon Tiles -->
          <div class="mt-6 flex items-center gap-3.5">
            <!-- GitHub -->
            <button
              type="button"
              onclick={() => (activeInfoModal = 'support')}
              aria-label="GitHub & Dukungan StarShip"
              class="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1A162B] border border-[#2A2442] text-white hover:border-[#7C3AED] hover:bg-[#7C3AED]/20 transition-all cursor-pointer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
            </button>
            <!-- Discord -->
            <button
              type="button"
              onclick={() => (activeInfoModal = 'support')}
              aria-label="Komunitas Discord StarShip"
              class="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1A162B] border border-[#2A2442] text-white hover:border-[#7C3AED] hover:bg-[#7C3AED]/20 transition-all cursor-pointer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
              </svg>
            </button>
            <!-- X / Twitter -->
            <button
              type="button"
              onclick={() => (activeInfoModal = 'docs')}
              aria-label="Dokumentasi & Info StarShip"
              class="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1A162B] border border-[#2A2442] text-white hover:border-[#7C3AED] hover:bg-[#7C3AED]/20 transition-all cursor-pointer"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
              </svg>
            </button>
            <!-- Status / Uptime -->
            <button
              type="button"
              onclick={() => (activeInfoModal = 'sla')}
              aria-label="Status Layanan & SLA 99.9%"
              class="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1A162B] border border-[#2A2442] text-white hover:border-[#7C3AED] hover:bg-[#7C3AED]/20 transition-all cursor-pointer"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
              </svg>
            </button>
          </div>
        </div>

        <!-- Right Column: Infrastructure + Compact CTA -->
        <div class="flex flex-col items-start md:items-end text-left md:text-right">
          <h3 class="text-[14px] font-semibold text-white tracking-wide mb-4">Infrastruktur</h3>
          <p class="text-[14px] leading-relaxed text-[#9D96B8]">
            Cluster Jakarta &amp; Singapura<br />
            KVM NVMe · SSL Otomatis<br />
            <button type="button" onclick={() => (activeInfoModal = 'docs')} class="hover:text-white transition-colors cursor-pointer">
              Dokumentasi &amp; Status 24/7
            </button>
          </p>

          <div class="mt-6 flex flex-col items-start md:items-end gap-2.5">
            <p class="text-[13px] font-semibold text-[#F1F0FF]">
              Siap publish website pertamamu hari ini?
            </p>
            <button
              type="button"
              onclick={() => goPortal('projects')}
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#7C3AED] hover:bg-[#6D28D9] text-white text-xs sm:text-sm font-bold shadow-md shadow-[#7C3AED]/25 transition-colors cursor-pointer"
            >
              <span>{starshipStore.user ? 'Buka Dashboard' : 'Masuk & Deploy Sekarang'}</span>
              <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Middle Bar: Copyright & Legal Links -->
      <div class="mt-16 pt-6 border-t border-[#2A2442] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px] text-[#9D96B8]">
        <p>&copy; 2026 StarShip Cloud Hosting. Seluruh hak cipta dilindungi.</p>
        <div class="flex items-center gap-6">
          <button type="button" onclick={() => (activeInfoModal = 'terms')} class="hover:text-white transition-colors cursor-pointer">
            Syarat &amp; Ketentuan
          </button>
          <button type="button" onclick={() => (activeInfoModal = 'privacy')} class="hover:text-white transition-colors cursor-pointer">
            Kebijakan Privasi
          </button>
        </div>
      </div>

      <!-- Bottom Giant Display Brand Lockup (Full-width balanced left to right) -->
      <div class="mt-12 flex items-center justify-between gap-[2.8cqw] select-none" style="container-type: inline-size;">
        <!-- Gaya B: Purple Folded Emblem + Web's Exact Starship Rocket -->
        <div class="shrink-0">
          <svg class="w-[14.5cqw] h-[14.5cqw]" viewBox="0 0 180 180" fill="none" aria-hidden="true">
            <path d="M0 0H108C147.765 0 180 32.2355 180 72V180H0V0Z" fill="#7C3AED" />
            <g transform="translate(86 92) rotate(40) scale(6.4) translate(-16 -16)">
              <path d="M12.1 15.2L8.2 20.1L13 19.4Z" fill="#22D3EE" />
              <path d="M19.9 15.2L23.8 20.1L19 19.4Z" fill="#22D3EE" />
              <path
                d="M16 4.8C16 4.8 20.3 9.4 20.3 15.2C20.3 17.7 19.4 19.5 18.4 20.8H13.6C12.6 19.5 11.7 17.7 11.7 15.2C11.7 9.4 16 4.8 16 4.8Z"
                fill="#FFFFFF"
              />
              <circle cx="16" cy="13.1" r="2.2" fill="#7C3AED" />
              <path d="M14.2 21.4H17.8L16 26.5Z" fill="#22D3EE" />
            </g>
          </svg>
        </div>

        <!-- Giant Wordmark -->
        <div class="flex-1 min-w-0 flex justify-end">
          <span class="block font-extrabold tracking-[-0.045em] leading-[0.84] text-white whitespace-nowrap" style="font-size: 17.6cqw;">
            StarShip<span class="text-[#7C3AED]">.</span>
          </span>
        </div>
      </div>
    </div>
  </footer>

  {#if activeInfoModal}
    {@const info = infoModalContent[activeInfoModal]}
    <div class="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <button
        type="button"
        class="fixed inset-0 bg-neutral-dark/60 backdrop-blur-sm"
        onclick={() => (activeInfoModal = null)}
        aria-label="Tutup dialog informasi"
      ></button>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="info-modal-title"
        class="relative z-10 w-full max-w-lg rounded-3xl bg-white border border-neutral-border shadow-2xl p-6 sm:p-7 space-y-4 panel-enter"
      >
        <div class="flex items-start justify-between gap-4">
          <div>
            <h3 id="info-modal-title" class="text-lg font-extrabold text-neutral-dark">{info.title}</h3>
            <p class="mt-1 text-xs text-neutral-secondary">{info.subtitle}</p>
          </div>
          <button
            type="button"
            onclick={() => (activeInfoModal = null)}
            aria-label="Tutup"
            class="p-1.5 rounded-full text-neutral-secondary hover:bg-neutral-subtle hover:text-neutral-dark cursor-pointer"
          >
            <span class="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>
        <ul class="space-y-2.5 text-sm text-neutral-body leading-relaxed border-t border-neutral-border pt-4">
          {#each info.points as point (point)}
            <li class="flex items-start gap-2.5">
              <span class="w-1.5 h-1.5 rounded-full bg-brand-red mt-2 flex-shrink-0" aria-hidden="true"></span>
              <span>{point}</span>
            </li>
          {/each}
        </ul>
        <div class="pt-2 flex justify-end">
          <button
            type="button"
            onclick={() => (activeInfoModal = null)}
            class="px-5 py-2 rounded-full bg-[#0A0A12] hover:bg-brand-red text-white text-xs font-bold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  {/if}
</div>

<style>
  .hero-section {
    background-color: #f8fafc;
  }

  .hero-orbit {
    position: absolute;
    z-index: 0;
    left: 50%;
    top: 3.5rem;
    aspect-ratio: 1;
    border: 1px solid rgba(124, 58, 237, 0.18);
    border-radius: 9999px;
    transform: translateX(-50%);
    pointer-events: none;
  }

  .hero-orbit-outer {
    width: min(94vw, 72rem);
  }

  .hero-orbit-inner {
    top: 7rem;
    width: min(68vw, 52rem);
    background-color: rgba(34, 211, 238, 0.09);
  }

  .hero-orbit-third {
    top: 1rem;
    width: min(130vw, 92rem);
    border-color: rgba(236, 72, 153, 0.18);
  }

  .hero-icon-stage {
    position: relative;
    width: min(100%, 34rem);
    height: 6.5rem;
    overflow: hidden;
    user-select: none;
    -webkit-mask-image: linear-gradient(to right, transparent 0%, #000 14%, #000 86%, transparent 100%);
    mask-image: linear-gradient(to right, transparent 0%, #000 14%, #000 86%, transparent 100%);
  }

  .hero-carousel-icon {
    position: absolute;
    top: 50%;
    left: 50%;
    display: flex;
    width: 4.5rem;
    height: 4.5rem;
    align-items: center;
    justify-content: center;
    border: 1px solid rgba(124, 58, 237, 0.22);
    border-radius: 9999px;
    background-color: #ffffff;
    color: #0a0a12;
    font-size: 1.75rem;
    line-height: 1;
    box-shadow: 0 4px 12px rgba(10, 10, 18, 0.08);
    will-change: transform;
    transition: background-color 0.25s ease, color 0.25s ease, border-color 0.25s ease;
  }

  .hero-carousel-highlight {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 2px solid #22d3ee;
    border-radius: inherit;
    background-color: #0a0a12;
    color: #22d3ee;
    opacity: 0;
    box-shadow: 0 8px 24px rgba(124, 58, 237, 0.28);
    transition: opacity 0.16s ease-out;
  }

  .section-features::before {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 5.5rem;
    border-radius: 0 0 50% 50%;
    background-color: #f1f0ff;
    content: '';
    pointer-events: none;
  }

  .section-features {
    background-color: #f8fafc;
  }

  .section-pricing::before {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 4.5rem;
    background-color: #f8fafc;
    clip-path: polygon(0 0, 100% 0, 100% 35%, 0 100%);
    content: '';
    pointer-events: none;
  }

  .section-pricing {
    background-color: #f1f0ff;
  }

  .section-faq::before {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 4.5rem;
    background-color: #f1f0ff;
    clip-path: polygon(0 0, 100% 0, 100% 100%, 0 35%);
    content: '';
    pointer-events: none;
  }

  .section-faq {
    background-color: #f8fafc;
  }

  .workflow-card {
    position: relative;
    border-top: 3px solid rgba(34, 211, 238, 0.85);
  }

  .feature-card {
    min-width: 0;
  }

  .pricing-card {
    transition: transform 0.25s ease, box-shadow 0.25s ease;
  }

  .pricing-card:hover {
    transform: translateY(-5px);
    box-shadow: 0 18px 36px -18px rgba(124, 58, 237, 0.28);
  }

  .vps-subsection {
    border-top: 1px dashed rgba(124, 58, 237, 0.25);
  }

  .faq-item {
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }

  .section-footer a {
    transition: color 0.2s ease;
  }

  @media (min-width: 768px) {
    .feature-card:nth-child(1),
    .feature-card:nth-child(4) {
      grid-column: span 7 / span 7;
    }

    .feature-card:nth-child(2),
    .feature-card:nth-child(3) {
      grid-column: span 5 / span 5;
    }
  }

  @media (max-width: 640px) {
    .feature-card {
      grid-column: span 1 / span 1;
    }
  }

</style>
