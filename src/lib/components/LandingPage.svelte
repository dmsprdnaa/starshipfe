<script lang="ts">
  import { onMount } from 'svelte';
  import { sspanelStore } from '../store.svelte';
  import { formatIDR } from '../types';

  let {
    onNavigate
  }: {
    onNavigate: (page: 'landing' | 'login' | 'dashboard', tab?: 'projects' | 'vps') => void;
  } = $props();

  onMount(() => {
    lastScrollY = window.scrollY;
    void Promise.allSettled([
      sspanelStore.refreshVPSPlans(),
      sspanelStore.refreshPackages()
    ]);

    return () => {
      if (scrollTimeout) {
        window.clearTimeout(scrollTimeout);
        scrollTimeout = null;
      }
    };
  });

  let isNavbarVisible = $state(true);
  let isMobileNavOpen = $state(false);
  let scrollTimeout: number | null = null;
  let lastScrollY = 0;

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

      const stageWidth = heroIconStage?.clientWidth ?? 460;
      const step = stageWidth < 400 ? 52 : 72;
      for (let index = 0; index < total; index += 1) {
        const icon = heroIconRefs[index];
        const highlight = heroIconHighlightRefs[index];
        if (!icon) continue;

        const distance = signedCircularDistance(index, phase, total);
        const absoluteDistance = Math.abs(distance);
        const focus = smoothstep(1 - absoluteDistance / 0.85);
        const scale = 0.66 + 0.34 * focus;
        const arcY = absoluteDistance * absoluteDistance;
        const opacity = absoluteDistance > 2.75 ? Math.max(0, 1 - (absoluteDistance - 2.75) / 0.72) : 1;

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
      q: 'Bagaimana cara deploy website di SSPanel?',
      a: 'Cukup masuk menggunakan akun email atau GitHub melalui Control Plane, hubungkan repository Git, pilih branch dan framework (Next.js, Vite, Svelte, Go, atau Static), lalu klik Deploy.'
    },
    {
      q: 'Framework apa saja yang didukung saat ini?',
      a: 'SSPanel mendukung preset Next.js, Vite / React / Vue, Svelte / SvelteKit, Go Backend / Web, serta HTML/CSS/JS statis. Pengaturan proyek dan environment variables dikelola langsung oleh Control Plane.'
    },
    {
      q: 'Apakah mendukung auto-deploy setiap git push?',
      a: 'Ya. Control Plane menyediakan endpoint webhook GitHub yang memverifikasi signature HMAC-SHA256 (X-Hub-Signature-256). Setiap push ke branch target langsung memicu deployment baru.'
    },
    {
      q: 'Bagaimana keamanan Environment Variables & private repository?',
      a: 'Environment variables dikelola per project oleh Control Plane dan disuntikkan saat build, sementara file .env* difilter dan nilai token disensor dari build logs.'
    },
    {
      q: 'Apa perbedaan paket Pemula, Menengah, dan Cloud VPS?',
      a: 'Paket Pemula (Rp 20.000/bln) menyediakan 1 GB RAM, 1 Core, 5 GB storage, 3 database PostgreSQL/MySQL, dan terminal terotorisasi. Paket Menengah (Rp 45.000/bln) menggandakan RAM/CPU/storage serta kuota hingga 10 database. Sedangkan Cloud VPS (Rp 120.000/bln) memberi VM KVM 4 Core / 4 GB RAM dengan konfigurasi cloud-init dan pembayaran setelah tambah VM/VPS.'
    }
  ];

  function goPortal(tab: 'projects' | 'vps' = 'projects') {
    isMobileNavOpen = false;
    onNavigate(sspanelStore.user ? 'dashboard' : 'login', tab);
  }

  function handleScroll() {
    if (typeof window === 'undefined' || isMobileNavOpen) return;
    const y = window.scrollY;

    if (y < 40 || y < lastScrollY - 6) {
      isNavbarVisible = true;
      if (scrollTimeout) {
        window.clearTimeout(scrollTimeout);
        scrollTimeout = null;
      }
      lastScrollY = y;
      return;
    }

    if (y > lastScrollY + 6) {
      isNavbarVisible = false;
    }

    lastScrollY = y;

    if (!isNavbarVisible) {
      if (scrollTimeout) window.clearTimeout(scrollTimeout);
      scrollTimeout = window.setTimeout(() => {
        isNavbarVisible = true;
        scrollTimeout = null;
      }, 420);
    }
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
      ? 'nav-visible'
      : 'nav-hidden pointer-events-none'}"
  >
    <div
      class="max-w-7xl mx-auto bg-white/95 backdrop-blur-md border border-neutral-border shadow-lg shadow-neutral-dark/5 rounded-full px-5 sm:px-7 py-2.5 sm:py-3 flex items-center justify-between gap-4"
    >
      <a
        href="#top"
        class="flex items-center gap-2.5 group flex-shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
      >
        <div
          class="w-9 h-9 rounded-xl bg-brand-red flex items-center justify-center shadow-md shadow-brand-red/20 group-hover:scale-105 transition-transform"
        >
          <svg class="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 2.5C12 2.5 7.5 6 7.5 12C7.5 14.5 8.5 17 9.5 18.5L7 21.5H10L12 19L14 21.5H17L14.5 18.5C15.5 17 16.5 14.5 16.5 12C16.5 6 12 2.5 12 2.5ZM12 10.5C11.17 10.5 10.5 9.83 10.5 9C10.5 8.17 11.17 7.5 12 7.5C12.83 7.5 13.5 8.17 13.5 9C13.5 9.83 12.83 10.5 12 10.5Z"
            />
          </svg>
        </div>
        <span class="font-extrabold text-xl tracking-tight text-neutral-dark">
          SSPanel<span class="text-brand-red">.</span>
        </span>
      </a>

      <nav class="hidden lg:flex items-center gap-7 text-sm font-semibold text-neutral-secondary" aria-label="Navigasi utama">
        <a href="#cara-kerja" class="hover:text-brand-red transition-colors rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red">Cara Kerja</a>
        <a href="#fitur" class="hover:text-brand-red transition-colors rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red">Keunggulan</a>
        <a href="#harga" class="hover:text-brand-red transition-colors rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red">Harga</a>
        <a href="#faq" class="hover:text-brand-red transition-colors rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red">FAQ</a>
      </nav>

      <div class="flex items-center gap-2.5">
        {#if sspanelStore.user}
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
            {sspanelStore.user ? 'Buka Dashboard' : 'Masuk / Mulai Deploy'}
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
              <span>{sspanelStore.user ? 'Buka Dashboard' : 'Mulai Deploy'}</span>
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_forward</span>
            </button>
            <a
              href="#harga"
              class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-4 rounded-full bg-transparent hover:bg-white text-neutral-dark font-bold text-sm sm:text-base transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
            >
              <span>Lihat Paket</span>
              <span class="material-symbols-outlined text-[19px]" aria-hidden="true">arrow_forward</span>
            </a>
          </div>
          <p class="mt-5 text-xs font-medium text-neutral-secondary">Deploy dari Git · Hosting terkelola · VPS fleksibel</p>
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
        <div class="max-w-2xl">
          <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
            Dari Repository ke Live URL dalam 3 Langkah
          </h2>
          <p class="mt-3 text-base text-neutral-secondary leading-relaxed">
            Tidak perlu setup Nginx, sertifikat manual, atau SSH ke server. Fokus ke kode, biarkan SSPanel mengelola project dan deploy-nya via Control Plane.
          </p>
        </div>

        <div class="workflow-steps mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="workflow-card rounded-3xl bg-white border border-neutral-border p-7 shadow-subtle">
            <div class="w-11 h-11 rounded-2xl bg-[#7C3AED]/10 text-[#7C3AED] flex items-center justify-center mb-5">
              <span class="material-symbols-outlined text-[24px]" aria-hidden="true">link</span>
            </div>
            <h3 class="text-lg font-extrabold text-neutral-dark">1. Hubungkan GitHub atau URL Repo</h3>
            <p class="mt-2 text-sm text-neutral-secondary leading-relaxed">
              Import repository publik maupun private langsung lewat GitHub OAuth, pilih branch target (<code>main</code>, <code>staging</code>, dll.).
            </p>
          </div>

          <div class="workflow-card rounded-3xl bg-white border border-neutral-border p-7 shadow-subtle">
            <div class="w-11 h-11 rounded-2xl bg-[#EC4899]/12 text-[#EC4899] flex items-center justify-center mb-5">
              <span class="material-symbols-outlined text-[24px]" aria-hidden="true">tune</span>
            </div>
            <h3 class="text-lg font-extrabold text-neutral-dark">2. Atur Framework &amp; Env Vars</h3>
            <p class="mt-2 text-sm text-neutral-secondary leading-relaxed">
              Pilih preset framework dan tempel isi <code>.env</code> langsung dari dashboard Control Plane — rahasia aman dan disensor di logs.
            </p>
          </div>

          <div class="workflow-card rounded-3xl bg-white border border-neutral-border p-7 shadow-subtle">
            <div class="w-11 h-11 rounded-2xl bg-[#22D3EE]/15 text-[#0891B2] flex items-center justify-center mb-5">
              <span class="material-symbols-outlined text-[24px]" aria-hidden="true">bolt</span>
            </div>
            <h3 class="text-lg font-extrabold text-neutral-dark">3. Online Seketika &amp; Auto-Deploy</h3>
            <p class="mt-2 text-sm text-neutral-secondary leading-relaxed">
              Dilengkapi webhook GitHub sehingga tiap <code>git push</code> memicu deployment otomatis via scheduler worker.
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
            Didesain sebagai panel mandiri (bukan cPanel) untuk deployment web &amp; backend cepat di atas worker cluster yang transparan.
          </p>
        </div>

        <div class="feature-grid grid grid-cols-1 md:grid-cols-12 gap-6">
          <div class="feature-card eco-card-v2 p-7">
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Git Push CI/CD Otomatis</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  Webhook <code>X-Hub-Signature-256</code> langsung memicu build pada commit terbaru, lengkap dengan kemampuan Cancel Build di tengah jalan.
                </p>
              </div>
              <img src="/icon/icon1.png" alt="" width="128" height="128" loading="lazy" class="eco-img-static w-28 h-28 object-contain flex-shrink-0" />
            </div>
          </div>

          <div class="feature-card eco-card-v2 p-7">
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Smart Worker Scheduler</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  Control Plane memantau heartbeat, CPU, RAM, dan readiness <code>/readyz</code> tiap node untuk menaruh deployment di worker paling sehat.
                </p>
              </div>
              <img src="/icon/icon2.png" alt="" width="128" height="128" loading="lazy" class="eco-img-static w-28 h-28 object-contain flex-shrink-0" />
            </div>
          </div>

          <div class="feature-card eco-card-v2 p-7">
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Isolasi Env Vars &amp; Secret Redaction</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  <code>.env*</code> difilter otomatis agar tidak bocor ke browser publik, dan seluruh token GitHub/API disensor menjadi <code>[REDACTED]</code> di log.
                </p>
              </div>
              <img src="/icon/icon3.png" alt="" width="128" height="128" loading="lazy" class="eco-img-static w-28 h-28 object-contain flex-shrink-0" />
            </div>
          </div>

          <div class="feature-card eco-card-v2 p-7">
            <div class="relative z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div class="space-y-2 max-w-sm">
                <h3 class="text-xl font-extrabold text-neutral-dark">Path &amp; Subdomain Routing Instan</h3>
                <p class="text-sm text-neutral-secondary leading-relaxed">
                  Setiap project mendapat URL siap buka (<code>/sites/&lbrace;id&rbrace;/</code> atau subdomain <code>*.sspanel.local</code>) lengkap dengan fallback SPA routing.
                </p>
              </div>
              <img src="/icon/icon4.png" alt="" width="128" height="128" loading="lazy" class="eco-img-static w-28 h-28 object-contain flex-shrink-0" />
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- PRICING (Paket SSPanel: Pemula, Menengah, VPS) -->
    <section id="harga" class="section-pricing relative pt-28 pb-14 lg:pt-32 lg:pb-20">
      <div class="relative z-10 max-w-6xl mx-auto px-6 lg:px-10">
        <div class="text-center max-w-2xl mx-auto">
          <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
            Paket Shared Hosting &amp; Cloud VPS SSPanel
          </h2>
          <p class="mt-3 text-base text-neutral-secondary">
            Mulai dari Rp 20.000/bulan untuk UMKM &amp; pelajar hingga Cloud VPS KVM 4 Core dengan pembayaran fleksibel setelah tambah VM.
          </p>
        </div>

        <div class="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          {#each sspanelStore.hostingPackages as pkg (pkg.id)}
            <div
              class="pricing-card rounded-3xl bg-white p-7 flex flex-col justify-between relative {pkg.popular
                ? 'border-2 border-brand-red shadow-card'
                : 'border border-neutral-border shadow-subtle'}"
            >
              {#if pkg.popular}
                <span class="absolute -top-3 right-6 px-3 py-0.5 rounded-full bg-brand-red text-white text-[11px] font-bold uppercase tracking-wider">
                  Paling Populer
                </span>
              {/if}
              <div>
                <div class="flex items-center justify-between gap-2">
                  <h3 class="text-lg font-extrabold text-neutral-dark">{pkg.name}</h3>
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold {pkg.category === 'vps'
                    ? 'bg-[#22D3EE]/15 border border-[#22D3EE]/45 text-[#0E7490]'
                    : pkg.popular
                      ? 'bg-[#7C3AED]/10 text-brand-red'
                      : 'bg-neutral-subtle border border-neutral-border text-neutral-secondary'}">
                    {pkg.category === 'vps' ? 'KVM Root' : 'Shared'}
                  </span>
                </div>
                <div class="mt-4 flex items-baseline gap-1">
                  <span class="text-3xl sm:text-4xl font-extrabold text-neutral-dark font-mono tabular-nums">
                    {formatIDR(pkg.hourly_rate_idr)}
                  </span>
                  <span class="text-xs font-bold text-neutral-secondary">/jam</span>
                </div>
                <p class="mt-1.5 text-xs font-bold text-emerald-700 font-mono">
                  Pay-As-You-Go • Maks. {formatIDR(pkg.monthly_cap_idr)}/bulan
                </p>
                <p class="mt-2.5 text-sm text-neutral-secondary">{pkg.tagline}</p>
                {#if pkg.billing_note}
                  <p class="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-semibold text-amber-800">
                    {pkg.billing_note}
                  </p>
                {/if}
                <ul class="mt-6 space-y-3 text-sm text-neutral-body border-t border-neutral-border pt-5">
                  <li class="flex items-center gap-2.5">
                    <span class="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">check_circle</span>
                    <span>{pkg.cores} Core CPU • {(pkg.ram_mb / 1024).toFixed(0)} GB RAM • {pkg.storage_gb} GB SSD</span>
                  </li>
                  <li class="flex items-center gap-2.5">
                    <span class="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">check_circle</span>
                    <span>
                      {pkg.category === 'vps'
                        ? 'Akses full VPS (SSH key + cloud-init)'
                        : `Hingga ${pkg.max_databases} DB PostgreSQL & MySQL`}
                    </span>
                  </li>
                  <li class="flex items-center gap-2.5">
                    <span class="material-symbols-outlined text-[18px] text-emerald-600" aria-hidden="true">check_circle</span>
                    <span>Akses terminal sesuai otorisasi user</span>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onclick={() => goPortal(pkg.category === 'vps' ? 'vps' : 'projects')}
                class="mt-8 w-full py-3 rounded-full font-bold text-sm transition-colors cursor-pointer {pkg.popular
                  ? 'bg-brand-red hover:bg-brand-red-hover text-white shadow-md shadow-brand-red/20'
                  : 'bg-[#0A0A12] hover:bg-brand-red text-white'}"
              >
                {pkg.category === 'vps' ? 'Tambah VM & Bayar Nanti' : `Pilih ${pkg.name}`}
              </button>
            </div>
          {/each}
        </div>

        <!-- Paket Cloud VPS (Proxmox KVM) -->
        <div class="vps-subsection mt-16 pt-12">
          <div class="text-center max-w-2xl mx-auto">
            <h2 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">
              Butuh Server Dedicated? Pilih Paket Cloud VPS
            </h2>
            <p class="mt-2.5 text-sm sm:text-base text-neutral-secondary">
              VM KVM Proxmox dengan Debian 13 &amp; Ubuntu 24.04 cloud-init, akses root SSH key, dan provisioning otomatis lewat Redis Streams.
            </p>
          </div>

          <div class="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {#each sspanelStore.vpsPlans as vps (vps.id)}
              <div
                class="rounded-3xl bg-white p-6 flex flex-col justify-between relative {vps.popular
                  ? 'border-2 border-brand-red shadow-card'
                  : 'border border-neutral-border shadow-subtle'}"
              >
                {#if vps.popular}
                  <span class="absolute -top-3 right-5 px-3 py-0.5 rounded-full bg-brand-red text-white text-[10px] font-bold uppercase tracking-wider">
                    Terlaris
                  </span>
                {/if}
                <div>
                  <h3 class="text-base font-extrabold text-neutral-dark">{vps.name}</h3>
                  <div class="mt-3 flex items-baseline gap-1">
                    <span class="text-2xl font-extrabold text-neutral-dark font-mono tabular-nums">
                      {vps.hourly_rate_idr ? formatIDR(vps.hourly_rate_idr) : formatIDR(vps.price_idr)}
                    </span>
                    <span class="text-xs text-neutral-secondary">{vps.hourly_rate_idr ? '/jam' : '/bln'}</span>
                  </div>
                  {#if vps.hourly_rate_idr}
                    <div class="mt-1 text-[11px] font-mono font-bold text-emerald-700">
                      Maks. {formatIDR(vps.monthly_cap_idr || vps.price_idr)}/bln
                    </div>
                  {/if}
                  <p class="mt-2.5 text-xs text-neutral-secondary leading-relaxed">{vps.description}</p>
                  <ul class="mt-5 pt-4 border-t border-neutral-border space-y-2 text-xs font-mono text-neutral-dark">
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
                </div>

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
    <section id="faq" class="section-faq relative pt-28 pb-14 lg:pt-32 lg:pb-20">
      <div class="relative z-10 max-w-3xl mx-auto px-6 lg:px-10">
        <div class="text-center mb-10">
          <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight">
            Pertanyaan yang Sering Diajukan
          </h2>
          <p class="mt-3 text-base text-neutral-secondary">
            Jawaban cepat seputar alur deploy, framework, dan keamanan environment di SSPanel.
          </p>
        </div>

        <div class="space-y-3.5">
          {#each faqs as item, idx (item.q)}
              <div
              class="faq-item rounded-2xl border transition-colors {openFaq === idx
                ? 'border-[#EC4899] bg-white shadow-subtle'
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

    <!-- BOTTOM CTA -->
    <div class="bg-neutral-subtle pt-10">
      <section class="section-cta py-12 px-6 lg:px-10">
        <div class="max-w-6xl mx-auto py-8 sm:py-12 flex flex-col lg:flex-row items-center justify-between gap-8 text-white">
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
              onclick={() => goPortal('projects')}
              class="px-8 py-4 rounded-full bg-brand-red hover:bg-brand-red-hover text-white font-bold text-sm shadow-glow transition-colors cursor-pointer"
            >
              {sspanelStore.user ? 'Buka Dashboard' : 'Masuk & Deploy Sekarang'}
            </button>
          </div>
        </div>
      </section>
    </div>
  </main>

  <footer class="section-footer border-t border-neutral-border bg-neutral-subtle py-10">
    <div class="max-w-6xl mx-auto px-6 lg:px-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-secondary">
      <div class="flex items-center gap-2 font-bold text-neutral-dark">
        <span>SSPanel.</span>
        <span class="font-normal text-neutral-secondary">© 2026 SSPanel Cloud Hosting</span>
      </div>
      <div class="flex items-center gap-6">
        <a href="#cara-kerja" class="hover:text-brand-red">Cara Kerja</a>
        <a href="#harga" class="hover:text-brand-red">Harga</a>
        <a href="#faq" class="hover:text-brand-red">FAQ</a>
      </div>
    </div>
  </footer>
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
    width: min(100%, 28.75rem);
    height: 6.5rem;
    overflow: hidden;
    user-select: none;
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

  .section-cta {
    position: relative;
    overflow: hidden;
    border-radius: 4rem 4rem 0 0;
    background-color: #0a0a12;
  }

  .section-cta::before {
    position: absolute;
    top: 0;
    left: 50%;
    width: min(30%, 16rem);
    height: 0.25rem;
    border-radius: 0 0 9999px 9999px;
    background-color: #22d3ee;
    content: '';
    transform: translateX(-50%);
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

  .section-footer {
    border-top: 4px solid #7c3aed;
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

    .workflow-card:nth-child(2) {
      transform: translateY(1.25rem);
    }
  }

  @media (max-width: 640px) {
    .feature-card {
      grid-column: span 1 / span 1;
    }

    .section-cta {
      border-radius: 2.25rem 2.25rem 0 0;
    }
  }

</style>
