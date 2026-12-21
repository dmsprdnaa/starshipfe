<script lang="ts">
  import { onMount } from 'svelte';
  import { starshipStore } from '../store.svelte';
  import { formatIDR } from '../types';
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
  let hoveredWorkflowStep = $state<number | null>(null);
  let interactedWorkflowSteps = $state<Record<number, boolean>>({});
  let heroMockupEl = $state<HTMLElement | null>(null);
  let threadWrapEl = $state<HTMLElement | null>(null);
  let threadPathEl = $state<SVGPathElement | null>(null);
  let threadW = $state(1440);
  let threadH = $state(2400);
  let threadLength = $state(0);
  let threadProgress = $state(0.02);
  let threadDotPx = $state({ x: 1160, y: 0 });
  let rocketAngle = $state(180);
  let lastThreadScrollY = 0;
  let threadScrollDir: 1 | -1 = 1;

  type OrbitSeg = [number, number, number, number, number, number];
  const PRIMARY_ORBIT_POINTS: { start: [number, number]; segs: OrbitSeg[] } = {
    start: [1160, 0],
    segs: [
      [1120, 140, 260, 90, 120, 310],
      [20, 450, 210, 530, 620, 595],
      [1060, 665, 1370, 610, 1380, 830],
      [1390, 1030, 1080, 1115, 680, 1175],
      [320, 1230, 50, 1185, 75, 1420],
      [95, 1625, 450, 1665, 920, 1720],
      [1280, 1765, 1390, 1850, 1310, 2050],
      [1240, 2230, 860, 2275, 720, 2400]
    ]
  };
  const COMPANION_ORBIT_POINTS: { start: [number, number]; segs: OrbitSeg[] } = {
    start: [1220, 0],
    segs: [
      [1180, 180, 190, 70, 85, 330],
      [-10, 510, 290, 520, 680, 615],
      [1110, 715, 1325, 585, 1345, 860],
      [1365, 1100, 1010, 1090, 610, 1190],
      [260, 1280, 90, 1150, 115, 1450],
      [140, 1690, 520, 1640, 965, 1745],
      [1320, 1830, 1350, 1890, 1265, 2085],
      [1190, 2255, 810, 2295, 740, 2400]
    ]
  };

  function buildScaledPath(spec: { start: [number, number]; segs: OrbitSeg[] }, w: number, h: number): string {
    const sx = (x: number) => ((x / 1440) * w).toFixed(1);
    const sy = (y: number) => ((y / 2400) * h).toFixed(1);
    const curves = spec.segs
      .map(([x1, y1, x2, y2, x, y]) => `C${sx(x1)} ${sy(y1)}, ${sx(x2)} ${sy(y2)}, ${sx(x)} ${sy(y)}`)
      .join(' ');
    return `M${sx(spec.start[0])} ${sy(spec.start[1])} ${curves}`;
  }

  let primaryOrbitD = $derived(buildScaledPath(PRIMARY_ORBIT_POINTS, threadW, threadH));
  let companionOrbitD = $derived(buildScaledPath(COMPANION_ORBIT_POINTS, threadW, threadH));

  function shortestRotation(current: number, target: number): number {
    let delta = (((target - current + 180) % 360) + 360) % 360 - 180;
    if (delta === -180) delta = 180;
    return current + delta;
  }

  function updateThreadScroll() {
    if (typeof window === 'undefined' || !threadWrapEl || !threadPathEl || threadLength <= 0) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scrollY = window.scrollY;
    if (scrollY > lastThreadScrollY + 1) {
      threadScrollDir = 1;
    } else if (scrollY < lastThreadScrollY - 1) {
      threadScrollDir = -1;
    }
    lastThreadScrollY = scrollY;

    const clamped = reduced
      ? 1
      : Math.min(
          0.992,
          Math.max(
            0.015,
            (window.innerHeight * 0.62 - threadWrapEl.getBoundingClientRect().top) /
              Math.max(1, threadWrapEl.getBoundingClientRect().height)
          )
        );
    threadProgress = clamped;

    const dist = threadLength * clamped;
    const pt = threadPathEl.getPointAtLength(dist);
    threadDotPx = { x: pt.x, y: pt.y };

    const p1 = threadPathEl.getPointAtLength(Math.max(0, dist - 4));
    const p2 = threadPathEl.getPointAtLength(Math.min(threadLength, dist + 4));
    const dir = reduced ? 1 : threadScrollDir;
    const dx = (p2.x - p1.x) * dir;
    const dy = (p2.y - p1.y) * dir;
    if (dx !== 0 || dy !== 0) {
      const tangentDeg = (Math.atan2(dy, dx) * 180) / Math.PI;
      rocketAngle = shortestRotation(rocketAngle, tangentDeg + 90);
    }
  }

  $effect(() => {
    if (!threadWrapEl || typeof ResizeObserver === 'undefined') return;
    const measure = () => {
      if (!threadWrapEl) return;
      const w = threadWrapEl.clientWidth;
      const h = threadWrapEl.clientHeight;
      if (w > 0 && h > 0) {
        threadW = w;
        threadH = h;
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(threadWrapEl);
    return () => ro.disconnect();
  });

  $effect(() => {
    void primaryOrbitD;
    if (!threadPathEl) return;
    threadLength = threadPathEl.getTotalLength();
    updateThreadScroll();
  });

  function revealOnScroll(node: HTMLElement, options: { threshold?: number } = {}) {
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      node.classList.add('is-revealed');
      return {};
    }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      node.classList.add('is-revealed');
      return {};
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            node.classList.add('is-revealed');
          } else {
            node.classList.remove('is-revealed');
          }
        }
      },
      {
        threshold: options.threshold ?? 0.08,
        rootMargin: '0px 0px -24px 0px'
      }
    );

    observer.observe(node);
    return {
      destroy() {
        observer.disconnect();
      }
    };
  }

  function activateWorkflowStep(step: number) {
    hoveredWorkflowStep = step;
    interactedWorkflowSteps = { ...interactedWorkflowSteps, [step]: true };
  }

  function leaveWorkflowStep(step: number) {
    if (hoveredWorkflowStep === step) {
      hoveredWorkflowStep = null;
    }
  }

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
        '4. Untuk Cloud VPS, tambahkan SSH public key Anda lalu pilih template OS cloud-init yang tersedia.'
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
  let openFaq = $state<number | null>(null);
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
      q: 'Apa perbedaan paket Starter, Menengah, dan Cloud VPS?',
      a: 'Paket Starter (maks. Rp 20.000/bln) cocok untuk website UMKM atau belajar dengan 1 website, 1 GB storage, dan 2 database. Paket Menengah (maks. Rp 45.000/bln) memberi kuota 3 website, 5 GB storage, dan 5 database. Sedangkan Cloud VPS memberi virtual machine KVM terisolasi dengan akses SSH DNAT dan pembayaran fleksibel PAYG.'
    }
  ];

  function goPortal(tab: 'projects' | 'vps' = 'projects') {
    isMobileNavOpen = false;
    onNavigate(starshipStore.user ? 'dashboard' : 'login', tab);
  }

  function handleScroll() {
    if (typeof window === 'undefined') return;
    const y = window.scrollY;
    isScrolled = y > 24;
    if (heroMockupEl && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const clamped = Math.min(600, Math.max(0, y));
      const shiftY = -(clamped * 0.045);
      const scale = 1 - Math.min(0.025, clamped * 0.00004);
      heroMockupEl.style.transform = `translate3d(0, ${shiftY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
    }
    updateThreadScroll();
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
        aria-label="StarShip Beranda"
        class="h-9 sm:h-10 flex items-center overflow-hidden group flex-shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red"
      >
        <img
          src="/icon/logonavbar.png"
          alt="StarShip"
          class="h-14 sm:h-[68px] w-auto max-w-none -mx-6 sm:-mx-7 object-contain select-none transition-transform duration-200 group-hover:scale-[1.03]"
          draggable="false"
        />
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
        <div class="max-w-4xl mx-auto text-center" use:revealOnScroll={{ threshold: 0.05 }}>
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
          <span
            class="reveal-item inline-flex items-center gap-2 rounded-full border border-brand-border bg-white/90 px-3.5 py-1.5 text-[11px] sm:text-xs font-bold uppercase tracking-[0.14em] text-brand-red"
            style="--stagger: 0;"
          >
            <span class="inline-flex items-center gap-1" aria-hidden="true">
              <span class="w-1.5 h-1.5 rounded-full bg-[#7C3AED]"></span>
              <span class="w-1.5 h-1.5 rounded-full bg-[#EC4899]"></span>
              <span class="w-1.5 h-1.5 rounded-full bg-[#22D3EE]"></span>
            </span>
            Shared Hosting · Cloud VPS · Git Deploy
          </span>
          <h1
            class="reveal-item mt-5 text-4xl sm:text-6xl lg:text-[4.25rem] font-extrabold tracking-tight text-neutral-dark leading-[1.07]"
            style="--stagger: 1;"
          >
            Hosting, VPS, dan Deploy<br class="hidden sm:block" />
            <span class="text-[#EC4899]">Tanpa Ribet</span> Urus Server
          </h1>
          <p
            class="reveal-item mt-6 text-base sm:text-lg text-neutral-secondary max-w-2xl mx-auto leading-relaxed"
            style="--stagger: 2;"
          >
            Semua kebutuhan web kamu ada di satu dashboard. Pilih shared hosting, jalankan Cloud VPS, atau deploy langsung dari Git tanpa repot mengatur Nginx dan SSL secara manual.
          </p>

          <div class="reveal-item mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5" style="--stagger: 3;">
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
          <p class="reveal-item mt-5 text-xs font-medium text-neutral-secondary" style="--stagger: 4;">Deploy dari Git · Hosting terkelola · VPS fleksibel</p>
        </div>

        <!-- Product Interface Preview Mockup (Scroll Parallax + Reveal) -->
        <div
          class="mt-12 sm:mt-14 max-w-4xl mx-auto"
          aria-label="Pratinjau antarmuka dashboard StarShip"
          use:revealOnScroll={{ threshold: 0.06 }}
        >
          <div bind:this={heroMockupEl} class="hero-mockup-parallax will-change-transform">
            <div class="reveal-item rounded-3xl bg-[#0A0A12] border border-[#2E2A4A] shadow-2xl overflow-hidden text-left" style="--stagger: 1;">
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

      </div>

      <div class="pointer-events-none absolute -bottom-px inset-x-0 z-10" aria-hidden="true">
        <svg viewBox="0 0 1440 68" preserveAspectRatio="none" class="w-full h-12 sm:h-16 block">
          <path d="M0,64 Q720,0 1440,64 L1440,68 L0,68 Z" fill="#F1F0FF" />
        </svg>
      </div>
    </section>

    <div bind:this={threadWrapEl} class="page-thread-wrap relative overflow-x-clip">
      <!-- Organic Winding Orbit Ribbon (Continuous asymmetrical dual-path from Hero to Footer) -->
      <div class="pointer-events-none absolute inset-0 z-[3] overflow-hidden" aria-hidden="true">
        <svg
          viewBox="0 0 {threadW} {threadH}"
          class="w-full h-full block"
          fill="none"
        >
          <path
            d={primaryOrbitD}
            stroke="#7C3AED"
            stroke-opacity="0.12"
            stroke-width="2"
            stroke-linecap="round"
          />
          <path
            d={companionOrbitD}
            stroke="#22D3EE"
            stroke-opacity="0.3"
            stroke-width="1.5"
            stroke-dasharray="5 8"
            stroke-linecap="round"
          />
          <path
            bind:this={threadPathEl}
            d={primaryOrbitD}
            stroke="#7C3AED"
            stroke-opacity="0.46"
            stroke-width="2.4"
            stroke-linecap="round"
            style="stroke-dasharray: {threadLength}; stroke-dashoffset: {threadLength * (1 - threadProgress)};"
          />
        </svg>
        {#if threadLength > 0}
          <div
            class="absolute pointer-events-none"
            style="left: {threadDotPx.x}px; top: {threadDotPx.y}px; transform: translate(-50%, -50%);"
          >
            <img
              src="/icon/roket.png"
              alt=""
              class="thread-rocket w-[48px] h-[48px] sm:w-[60px] sm:h-[60px] object-contain select-none"
              style="transform: rotate({rocketAngle}deg); transform-origin: 50% 50%;"
              draggable="false"
            />
          </div>
        {/if}
      </div>

    <!-- 3-STEP WORKFLOW (Minimal Paper Slot Style + Blueprint Grid) -->
    <section id="cara-kerja" class="section-workflow relative pt-10 sm:pt-12 pb-16 lg:pt-14 lg:pb-24 bg-neutral-surface overflow-hidden">
      <div class="section-grid-overlay" aria-hidden="true"></div>
      <div class="relative z-10 max-w-5xl mx-auto px-6 lg:px-10">
        <div class="text-center max-w-2xl mx-auto" use:revealOnScroll>
          <h2 class="reveal-item text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight" style="--stagger: 0;">
            Dari Repository ke Live URL<br class="hidden md:inline" /> dalam 3 Langkah
          </h2>
          <p class="reveal-item mt-3 text-sm sm:text-base text-neutral-secondary leading-relaxed" style="--stagger: 1;">
            Tidak perlu setup Nginx, sertifikat SSL manual, atau konfigurasi server yang rumit. Fokus ke kode, biarkan StarShip mengelola proses deploy Anda.
          </p>
        </div>

        <ol class="mt-14 list-none p-0 grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8 lg:gap-12 items-stretch" use:revealOnScroll={{ threshold: 0.08 }}>
          <!-- Step 01 -->
          <li
            class="reveal-item workflow-slot flex flex-col items-center text-center"
            style="--stagger: 0;"
            onmouseenter={() => activateWorkflowStep(1)}
            onmouseleave={() => leaveWorkflowStep(1)}
          >
            <span
              class="workflow-slot-num block select-none font-extrabold tabular-nums tracking-[-0.05em] leading-[0.8] {hoveredWorkflowStep === 1
                ? 'workflow-slot-num--enter'
                : interactedWorkflowSteps[1]
                  ? 'workflow-slot-num--leave'
                  : ''}"
              style="color: #7C3AED;"
              aria-hidden="true"
            >
              01
            </span>
            <div class="workflow-slot-body flex-1 w-full pt-8 pb-2 px-3 flex flex-col items-center">
              <h3 class="text-sm sm:text-[15px] font-extrabold uppercase tracking-wide text-[#0A0A12]">
                Hubungkan Repository
              </h3>
              <p class="mt-3 text-[13px] sm:text-sm text-neutral-secondary leading-relaxed max-w-[260px]">
                Import repository publik maupun private langsung lewat GitHub, lalu pilih branch target (<code class="font-mono">main</code>, <code class="font-mono">staging</code>, dll.).
              </p>
              <div class="mt-auto pt-6 flex flex-col items-center gap-2">
                <span class="material-symbols-outlined text-[28px] text-[#0A0A12]" aria-hidden="true">link</span>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-neutral-secondary">
                  <FrameworkBadge stack="github" size={13} /> GitHub &amp; Git
                </span>
              </div>
            </div>
          </li>

          <!-- Step 02 -->
          <li
            class="reveal-item workflow-slot flex flex-col items-center text-center"
            style="--stagger: 1;"
            onmouseenter={() => activateWorkflowStep(2)}
            onmouseleave={() => leaveWorkflowStep(2)}
          >
            <span
              class="workflow-slot-num block select-none font-extrabold tabular-nums tracking-[-0.05em] leading-[0.8] {hoveredWorkflowStep === 2
                ? 'workflow-slot-num--enter'
                : interactedWorkflowSteps[2]
                  ? 'workflow-slot-num--leave'
                  : ''}"
              style="color: #22D3EE;"
              aria-hidden="true"
            >
              02
            </span>
            <div class="workflow-slot-body flex-1 w-full pt-8 pb-2 px-3 flex flex-col items-center">
              <h3 class="text-sm sm:text-[15px] font-extrabold uppercase tracking-wide text-[#0A0A12]">
                Atur Framework &amp; Env
              </h3>
              <p class="mt-3 text-[13px] sm:text-sm text-neutral-secondary leading-relaxed max-w-[260px]">
                Pilih preset framework dan tempel konfigurasi environment langsung dari dashboard — kunci rahasia tersimpan aman dan terenkripsi.
              </p>
              <div class="mt-auto pt-6 flex flex-col items-center gap-2">
                <span class="material-symbols-outlined text-[28px] text-[#0A0A12]" aria-hidden="true">tune</span>
                <div class="inline-flex items-center gap-1.5">
                  <FrameworkBadge stack="nextjs" size={14} />
                  <FrameworkBadge stack="vite" size={14} />
                  <FrameworkBadge stack="svelte" size={14} />
                  <FrameworkBadge stack="golang" size={14} />
                </div>
              </div>
            </div>
          </li>

          <!-- Step 03 -->
          <li
            class="reveal-item workflow-slot flex flex-col items-center text-center"
            style="--stagger: 2;"
            onmouseenter={() => activateWorkflowStep(3)}
            onmouseleave={() => leaveWorkflowStep(3)}
          >
            <span
              class="workflow-slot-num block select-none font-extrabold tabular-nums tracking-[-0.05em] leading-[0.8] {hoveredWorkflowStep === 3
                ? 'workflow-slot-num--enter'
                : interactedWorkflowSteps[3]
                  ? 'workflow-slot-num--leave'
                  : ''}"
              style="color: #EC4899;"
              aria-hidden="true"
            >
              03
            </span>
            <div class="workflow-slot-body flex-1 w-full pt-8 pb-2 px-3 flex flex-col items-center">
              <h3 class="text-sm sm:text-[15px] font-extrabold uppercase tracking-wide text-[#0A0A12]">
                Online &amp; Auto-Deploy
              </h3>
              <p class="mt-3 text-[13px] sm:text-sm text-neutral-secondary leading-relaxed max-w-[260px]">
                Setiap kali Anda melakukan <code class="font-mono">git push</code>, aplikasi otomatis dibangun ulang dan langsung live tanpa downtime.
              </p>
              <div class="mt-auto pt-6 flex flex-col items-center gap-2">
                <span class="material-symbols-outlined text-[28px] text-[#0A0A12]" aria-hidden="true">bolt</span>
                <span class="inline-flex items-center gap-1.5 text-[11px] font-mono font-semibold text-emerald-700">
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true"></span>
                  *.starship.id
                </span>
              </div>
            </div>
          </li>
        </ol>
      </div>
    </section>

    <!-- ECOSYSTEM FEATURES (Full-Section Dot Grid + Open Connected Architecture Canvas) -->
    <section id="fitur" class="section-features relative pt-28 pb-24 lg:pt-32 lg:pb-32 overflow-hidden">
      <div class="relative z-10 max-w-6xl mx-auto px-6 lg:px-10">
        <div class="text-center max-w-2xl mx-auto mb-12" use:revealOnScroll>
          <span class="reveal-item inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white border border-[#DDD6FE] shadow-subtle text-[11px] font-bold text-[#7C3AED] uppercase tracking-wider mb-3" style="--stagger: 0;">
            <span class="w-1.5 h-1.5 rounded-full bg-[#22D3EE]" aria-hidden="true"></span>
            <span>Ekosistem Infrastruktur</span>
          </span>
          <h2 class="reveal-item text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight" style="--stagger: 1;">
            Infrastruktur Ringan yang Siap Skala
          </h2>
          <p class="reveal-item mt-3 text-base text-neutral-secondary leading-relaxed" style="--stagger: 2;">
            Panel hosting modern yang ringkas dan terhubung otomatis untuk aplikasi web, API backend, database, hingga Cloud VPS Anda.
          </p>
        </div>

        <!-- Open Node Flow Canvas (sits directly on full-section dot-grid background) -->
        <div class="relative z-10 flex flex-col items-center pt-2" use:revealOnScroll={{ threshold: 0.06 }}>
            <!-- 1. Root Node Pill -->
            <div class="reveal-item eco-node-pill relative z-10 inline-flex flex-wrap items-center justify-center gap-2.5 px-4 py-2 rounded-2xl bg-white border border-[#DDD6FE] shadow-sm text-xs" style="--stagger: 0;">
              <span class="text-neutral-secondary font-medium">Control Plane:</span>
              <span class="inline-flex items-center gap-1.5 font-extrabold text-[#0A0A12]">
                <span class="w-5 h-5 rounded-md bg-[#7C3AED]/12 text-[#7C3AED] flex items-center justify-center">
                  <span class="material-symbols-outlined text-[14px]" aria-hidden="true">bolt</span>
                </span>
                StarShip Core
              </span>
              <span class="hidden sm:inline text-slate-300">•</span>
              <span class="font-mono text-[11px] text-emerald-700 font-semibold inline-flex items-center gap-1">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true"></span>
                SLA 99.9%
              </span>
            </div>

            <!-- Vertical Stem Connector: Root -> Hub (z-20 so donut dots sit cleanly on top of card borders) -->
            <div class="relative z-20 flex flex-col items-center h-8" aria-hidden="true">
              <span class="w-[9px] h-[9px] rounded-full bg-white border-2 border-[#7C3AED] -mt-[4.5px]"></span>
              <span class="w-[1.5px] flex-1 bg-[#7C3AED]/60"></span>
              <span class="w-[9px] h-[9px] rounded-full bg-white border-2 border-[#22D3EE] -mb-[4.5px]"></span>
            </div>

            <!-- 2. Center Hub Node + Right Satellite Note (Grid keeps Hub dead-center at 50% with zero overflow) -->
            <div class="relative w-full flex flex-col lg:grid lg:grid-cols-[1fr_auto_1fr] items-center gap-4 lg:gap-0">
              <div class="hidden lg:block" aria-hidden="true"></div>

              <!-- Center Hub Card: Git Push Auto-Deploy -->
              <div class="reveal-item eco-node-card w-full max-w-[390px] xl:max-w-[420px] rounded-2xl bg-white border border-[#DDD6FE] p-5 sm:p-6 shadow-md relative z-10" style="--stagger: 1;">
                <div class="flex items-start justify-between gap-4">
                  <div class="space-y-1.5 min-w-0">
                    <div class="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#7C3AED]">
                      <span class="material-symbols-outlined text-[15px]" aria-hidden="true">commit</span>
                      <span>Pipeline Utama</span>
                    </div>
                    <h3 class="text-lg font-extrabold text-neutral-dark">Git Push Auto-Deploy</h3>
                    <p class="text-xs sm:text-[13px] text-neutral-secondary leading-relaxed">
                      Setiap push ke GitHub otomatis memicu build versi terbaru secara instan, lengkap dengan kontrol batalkan build kapan saja.
                    </p>
                  </div>
                  <div class="hidden sm:block scale-90 origin-top-right flex-shrink-0">
                    <FeatureArtwork variant="git" />
                  </div>
                </div>

                <div class="mt-4 pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                  <span class="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-800 uppercase tracking-wide">
                    Tech-Stack
                  </span>
                  <div class="flex items-center gap-1.5">
                    <span class="w-7 h-7 rounded-lg bg-[#0A0A12]/5 border border-slate-200 flex items-center justify-center" title="GitHub">
                      <FrameworkBadge stack="github" size={14} />
                    </span>
                    <span class="w-7 h-7 rounded-lg bg-[#0A0A12]/5 border border-slate-200 flex items-center justify-center" title="Next.js">
                      <FrameworkBadge stack="nextjs" size={14} />
                    </span>
                    <span class="w-7 h-7 rounded-lg bg-[#0A0A12]/5 border border-slate-200 flex items-center justify-center" title="Vite">
                      <FrameworkBadge stack="vite" size={14} />
                    </span>
                    <span class="w-7 h-7 rounded-lg bg-[#0A0A12]/5 border border-slate-200 flex items-center justify-center" title="Svelte">
                      <FrameworkBadge stack="svelte" size={14} />
                    </span>
                    <span class="w-7 h-7 rounded-lg bg-[#0A0A12]/5 border border-slate-200 flex items-center justify-center" title="Go">
                      <FrameworkBadge stack="golang" size={14} />
                    </span>
                  </div>
                </div>
              </div>

              <!-- Horizontal Connector + Right Satellite Card (Desktop side branch) -->
              <div class="reveal-item relative z-20 flex items-center justify-center lg:justify-start" style="--stagger: 2;">
                <div class="hidden lg:flex items-center w-5 xl:w-9" aria-hidden="true">
                  <span class="w-[9px] h-[9px] rounded-full bg-white border-2 border-[#22D3EE] -ml-[4.5px] flex-shrink-0"></span>
                  <span class="h-[1.5px] flex-1 bg-[#22D3EE]/70"></span>
                </div>
                <div class="eco-node-pill inline-flex items-center gap-2.5 px-3 xl:px-4 py-2.5 rounded-2xl bg-white border border-[#DDD6FE] shadow-sm text-xs">
                  <span class="w-6 h-6 rounded-lg bg-[#22D3EE]/15 text-[#0891B2] flex items-center justify-center flex-shrink-0">
                    <span class="material-symbols-outlined text-[15px]" aria-hidden="true">sync</span>
                  </span>
                  <div class="text-left">
                    <div class="font-bold text-neutral-dark whitespace-nowrap">Env &amp; DB Sync</div>
                    <div class="text-[11px] font-mono text-neutral-secondary whitespace-nowrap">Auto-inject <span class="text-[#7C3AED]">DB_*</span></div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 3. Split Branch Connectors (Mathematically locked to 50% Hub & exact column centers) -->
            <div class="hidden lg:block w-full max-w-5xl h-[76px] relative z-20" aria-hidden="true">
              <!-- Center anchor donut dot on Hub bottom border (50%) -->
              <span class="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 w-[9px] h-[9px] rounded-full bg-white border-2 border-[#7C3AED] z-30"></span>

              <!-- Right solid curved connector: Hub center (50%) -> exact center of Runtime & Compute pill (calc(25% - 12px) from right) -->
              <svg
                viewBox="0 0 240 76"
                preserveAspectRatio="none"
                class="absolute left-1/2 right-[calc(25%-12px)] top-0 w-[calc(25%+12px)] h-full overflow-visible pointer-events-none"
                fill="none"
              >
                <path
                  d="M0 0 L0 26 C0 38, 12 40, 28 40 L212 40 C228 40, 240 46, 240 60 L240 76"
                  stroke="#0891B2"
                  stroke-opacity="0.6"
                  stroke-width="1.75"
                  vector-effect="non-scaling-stroke"
                  stroke-linecap="round"
                />
              </svg>

              <!-- Left dashed S-curve branching off the vertical stem -> exact center of Left Column -->
              <svg
                viewBox="0 0 240 64"
                preserveAspectRatio="none"
                class="absolute left-[calc(25%-12px)] right-1/2 top-0 w-[calc(25%+12px)] h-[64px] overflow-visible pointer-events-none"
                fill="none"
              >
                <path
                  d="M240 14 C236 34, 196 40, 152 25 S0 20, 0 63"
                  class="eco-dash-flow"
                  stroke="#7C3AED"
                  stroke-opacity="0.72"
                  stroke-width="1.75"
                  vector-effect="non-scaling-stroke"
                  stroke-dasharray="5 6"
                  stroke-linecap="round"
                />
              </svg>
              <!-- Crisp non-stretched chevron arrowhead centered at exact Left Column center -->
              <svg
                width="14"
                height="10"
                viewBox="0 0 14 10"
                class="absolute left-[calc(25%-12px)] top-[56px] -translate-x-1/2 pointer-events-none"
                fill="none"
              >
                <path
                  d="M2.5 1.5 L7 8.5 L11.5 1.5"
                  stroke="#7C3AED"
                  stroke-opacity="0.85"
                  stroke-width="1.75"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </div>
            <div class="lg:hidden flex flex-col items-center h-6" aria-hidden="true">
              <span class="w-[1.5px] flex-1 bg-[#7C3AED]/45"></span>
            </div>

            <!-- 4. Two Lower Branches -->
            <div class="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start" use:revealOnScroll={{ threshold: 0.06 }}>
              <!-- Left Branch: Staggered Stacked Cards (Keamanan Rahasia + Domain & SSL) -->
              <div class="flex flex-col items-center">
                <div class="w-full max-w-md space-y-4 lg:space-y-0">
                  <!-- Upper-left card: Keamanan Rahasia & Env Vars -->
                  <div class="reveal-item eco-node-card eco-tilt-left rounded-2xl bg-white border border-[#DDD6FE] p-5 lg:pb-7 shadow-md lg:mr-6" style="--stagger: 0;">
                    <div class="flex items-start justify-between gap-4">
                      <div class="space-y-1.5 min-w-0">
                        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FDF2F8] border border-[#EC4899]/35 text-[10px] font-bold text-[#EC4899]">
                          Secrets Vault
                        </span>
                        <h3 class="text-base font-extrabold text-neutral-dark">Keamanan Rahasia &amp; Env Vars</h3>
                        <p class="text-xs text-neutral-secondary leading-relaxed">
                          Variabel konfigurasi dan API key terenkripsi aman per project, sehingga data sensitif tidak pernah bocor ke publik maupun log.
                        </p>
                      </div>
                      <div class="flex-shrink-0 scale-75 origin-top-right -mr-2 -mt-1">
                        <FeatureArtwork variant="security" />
                      </div>
                    </div>
                  </div>

                  <!-- Lower-right staggered overlapping card: Domain & SSL Otomatis -->
                  <div class="reveal-item eco-node-card eco-tilt-right rounded-2xl bg-white border border-[#22D3EE]/55 p-5 shadow-lg lg:ml-8 lg:-mt-2 relative z-10" style="--stagger: 2;">
                    <div class="flex items-start justify-between gap-4">
                      <div class="space-y-1.5 min-w-0">
                        <div class="flex flex-wrap items-center gap-2">
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#ECFEFF] border border-[#22D3EE]/40 text-[10px] font-bold text-[#0891B2]">
                            Edge &amp; TLS
                          </span>
                          <span class="font-mono text-[10px] text-emerald-700 font-semibold">HTTPS Aktif</span>
                        </div>
                        <h3 class="text-base font-extrabold text-neutral-dark">Domain &amp; SSL Otomatis</h3>
                        <p class="text-xs text-neutral-secondary leading-relaxed">
                          Setiap project langsung mendapat URL siap pakai (<code class="font-mono text-[#7C3AED]">nama-app.starship.id</code>) atau custom domain milikmu lengkap dengan SSL gratis.
                        </p>
                      </div>
                      <div class="flex-shrink-0 scale-75 origin-top-right -mr-2 -mt-1">
                        <FeatureArtwork variant="routing" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <!-- Right Branch: Category Chip + Connected Vertical Cards (Scheduler + Cluster Node) -->
              <div class="flex flex-col items-center">
                <!-- Category Pill ("Assigned Roles" equivalent) -->
                <div class="reveal-item inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white border border-[#DDD6FE] shadow-sm text-[11px] font-bold text-neutral-dark" style="--stagger: 0;">
                  <span class="w-1.5 h-1.5 rounded-full bg-[#22D3EE]" aria-hidden="true"></span>
                  <span>Runtime &amp; Compute</span>
                </div>

                <div class="relative z-20 flex flex-col items-center h-5" aria-hidden="true">
                  <span class="w-[1.5px] flex-1 bg-[#0891B2]/55"></span>
                  <span class="w-[9px] h-[9px] rounded-full bg-white border-2 border-[#0891B2] -mb-[4.5px]"></span>
                </div>

                <!-- Card: Penjadwalan Server Pintar -->
                <div class="reveal-item eco-node-card relative z-10 w-full max-w-md rounded-2xl bg-white border border-[#DDD6FE] p-5 shadow-md" style="--stagger: 1;">
                  <div class="flex items-start justify-between gap-4">
                    <div class="space-y-1.5 min-w-0">
                      <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#0A0A12] text-[10px] font-bold text-[#22D3EE]">
                        Auto Scheduler
                      </span>
                      <h3 class="text-base font-extrabold text-neutral-dark">Penjadwalan Server Pintar</h3>
                      <p class="text-xs text-neutral-secondary leading-relaxed">
                        Memantau beban CPU, memori, dan kesehatan server secara real-time untuk menempatkan aplikasi Anda di node paling optimal.
                      </p>
                    </div>
                    <div class="flex-shrink-0 scale-75 origin-top-right -mr-2 -mt-1">
                      <FeatureArtwork variant="scheduler" />
                    </div>
                  </div>
                </div>

                <!-- Vertical Connector to Bottom Node (z-20 so donut dots sit cleanly on top of borders) -->
                <div class="relative z-20 flex flex-col items-center h-6" aria-hidden="true">
                  <span class="w-[9px] h-[9px] rounded-full bg-white border-2 border-[#7C3AED] -mt-[4.5px]"></span>
                  <span class="w-[1.5px] flex-1 bg-[#7C3AED]/45"></span>
                  <span class="w-[9px] h-[9px] rounded-full bg-white border-2 border-[#7C3AED] -mb-[4.5px]"></span>
                </div>

                <!-- Bottom Linked Node: Database & KVM Cluster -->
                <div class="reveal-item eco-node-card relative z-10 w-full max-w-md rounded-2xl bg-white border border-[#DDD6FE] p-4 shadow-sm" style="--stagger: 3;">
                  <div class="flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <div class="w-9 h-9 rounded-xl bg-[#7C3AED]/12 text-[#7C3AED] flex items-center justify-center flex-shrink-0">
                        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">dns</span>
                      </div>
                      <div class="min-w-0">
                        <div class="text-sm font-extrabold text-neutral-dark truncate">Managed DB &amp; KVM Node</div>
                        <div class="text-[11px] text-neutral-secondary truncate">PostgreSQL 16 • MySQL 8.0 • Cloud VPS</div>
                      </div>
                    </div>
                    <div class="flex items-center gap-1.5 flex-shrink-0">
                      <span class="w-7 h-7 rounded-lg bg-[#0A0A12]/5 border border-slate-200 flex items-center justify-center" title="Debian 13">
                        <FrameworkBadge stack="debian" size={14} />
                      </span>
                      <span class="w-7 h-7 rounded-lg bg-[#0A0A12]/5 border border-slate-200 flex items-center justify-center" title="Ubuntu 24.04">
                        <FrameworkBadge stack="ubuntu" size={14} />
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
        </div>
      </div>
    </section>

    <!-- PRICING (Paket StarShip: Pemula, Menengah, VPS + Micro-Crosshair Pattern) -->
    <section id="harga" class="section-pricing relative pt-16 pb-14 lg:pt-20 lg:pb-20 overflow-hidden">
      <div class="section-crosshair-overlay" aria-hidden="true"></div>
      <div class="relative z-10 max-w-6xl mx-auto px-6 lg:px-10">
        <div class="text-center max-w-2xl mx-auto" use:revealOnScroll>
          <h2 class="reveal-item text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight" style="--stagger: 0;">
            Paket Shared Hosting &amp; Cloud VPS StarShip
          </h2>
          <p class="reveal-item mt-3 text-base text-neutral-secondary" style="--stagger: 1;">
            Mulai dari Rp 20.000/bulan untuk UMKM &amp; pelajar hingga Cloud VPS KVM dengan sistem bayar fleksibel per jam.
          </p>
        </div>

        <div class="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch" use:revealOnScroll={{ threshold: 0.06 }}>
          {#each starshipStore.hostingPackages as pkg, idx (pkg.id)}
            <div
              class="reveal-item pricing-card h-full rounded-3xl bg-white p-7 flex flex-col {pkg.popular
                ? 'border-2 border-brand-red shadow-card'
                : 'border border-neutral-border shadow-subtle'}"
              style="--stagger: {idx};"
            >
              <div class="flex items-start justify-between gap-2 min-h-[3.25rem]">
                <h3 class="text-lg font-extrabold text-neutral-dark leading-snug">{pkg.name}</h3>
                <div class="flex flex-wrap items-center justify-end gap-1.5 flex-shrink-0">
                  {#if pkg.popular}
                    <span class="px-2.5 py-0.5 rounded-full bg-[#EC4899] text-white text-[10px] font-bold uppercase tracking-wider shadow-sm">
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
                      ? `${pkg.cores} Core CPU • ${pkg.ram_mb >= 1024 ? `${Number((pkg.ram_mb / 1024).toFixed(1))} GB` : `${pkg.ram_mb} MB`} RAM • ${pkg.storage_gb} GB Disk`
                      : `${pkg.cores} Core CPU • ${pkg.ram_mb >= 1024 ? `${Number((pkg.ram_mb / 1024).toFixed(1))} GB` : `${pkg.ram_mb} MB`} RAM • ${pkg.storage_gb} GB SSD`}
                  </span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600 flex-shrink-0" aria-hidden="true">check_circle</span>
                  <span>
                    {pkg.category === 'vps'
                      ? 'Akses SSH DNAT publik (SSH Key & Cloud-Init)'
                      : `${pkg.max_websites ?? (pkg.id === 'menengah' ? 3 : 1)} Website • ${pkg.max_databases} DB PostgreSQL & MySQL`}
                  </span>
                </li>
                <li class="flex items-center gap-2.5">
                  <span class="material-symbols-outlined text-[18px] text-emerald-600 flex-shrink-0" aria-hidden="true">check_circle</span>
                  <span>
                    {pkg.category === 'vps'
                      ? 'Billing PAYG per jam & cap bulanan'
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
          <div class="text-center max-w-2xl mx-auto" use:revealOnScroll>
            <h2 class="reveal-item text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight" style="--stagger: 0;">
              Butuh Resource Lebih Besar? Pilih Paket Cloud VPS
            </h2>
            <p class="reveal-item mt-2.5 text-sm sm:text-base text-neutral-secondary" style="--stagger: 1;">
              VM KVM siap pakai dengan pilihan Debian 13 &amp; Ubuntu 24.04, akses root SSH key, dan aktivasi otomatis dalam hitungan menit.
            </p>
            <div class="reveal-item mt-4 inline-flex flex-wrap items-center justify-center gap-2.5 text-xs font-semibold text-neutral-dark" style="--stagger: 2;">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-neutral-border shadow-subtle">
                <FrameworkBadge stack="debian" size={14} /> Debian 13
              </span>
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-neutral-border shadow-subtle">
                <FrameworkBadge stack="ubuntu" size={14} /> Ubuntu 24.04 LTS
              </span>
            </div>
          </div>

          <div class="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch" use:revealOnScroll={{ threshold: 0.06 }}>
            {#each sortedVpsPlans as vps, idx (vps.id)}
              <div
                class="reveal-item pricing-card h-full rounded-3xl bg-white p-6 flex flex-col {vps.popular
                  ? 'border-2 border-brand-red shadow-card'
                  : 'border border-neutral-border shadow-subtle'}"
                style="--stagger: {idx};"
              >
                <div class="flex items-start justify-between gap-2 min-h-[2rem]">
                  <h3 class="text-base font-extrabold text-neutral-dark leading-snug">{vps.name}</h3>
                  {#if vps.popular}
                    <span class="px-2.5 py-0.5 rounded-full bg-[#EC4899] text-white text-[10px] font-bold uppercase tracking-wider flex-shrink-0 shadow-sm">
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

    <!-- FAQ (Ruled Technical Lines) -->
    <section id="faq" class="section-faq relative pt-28 pb-12 lg:pt-32 lg:pb-16 overflow-hidden">
      <div class="section-rules-overlay" aria-hidden="true"></div>
      <div class="relative z-10 max-w-3xl mx-auto px-6 lg:px-10">
        <div class="text-center mb-10" use:revealOnScroll>
          <h2 class="reveal-item text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight" style="--stagger: 0;">
            Pertanyaan yang Sering Diajukan
          </h2>
          <p class="reveal-item mt-3 text-base text-neutral-secondary" style="--stagger: 1;">
            Jawaban cepat seputar alur deploy, framework, dan keamanan environment di StarShip.
          </p>
        </div>

        <div class="space-y-3.5" use:revealOnScroll={{ threshold: 0.06 }}>
          {#each faqs as item, idx (item.q)}
              <div
              class="reveal-item faq-item rounded-2xl border {openFaq === idx
                ? 'border-brand-red bg-white shadow-subtle'
                : 'border-neutral-border bg-white/75 hover:bg-white'}"
              style="--stagger: {idx};"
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
    </div>

  </main>

  <footer class="section-footer w-full bg-[#0A0A12] text-[#F1F0FF] overflow-hidden">
    <!-- Top Full-Bleed Cutout Wordmark (STARSHIP curtain-rise reveal on scroll) -->
    <div
      class="footer-cutout-wrap w-full bg-[#F8FAFC] leading-none select-none overflow-hidden"
      aria-hidden="true"
      use:revealOnScroll={{ threshold: 0.1 }}
    >
      <svg
        viewBox="0 0 1200 165"
        class="footer-cutout-svg w-full h-auto block -mb-[1.5px]"
        fill="#0A0A12"
      >
        <!-- S (boxy chamfered block matching logonavbar.png) -->
        <path
          d="M18 0 H126 L144 18 V46 H106 V34 H38 V66 H126 L144 84 V147 L126 165 H18 L0 147 V119 H38 V131 H106 V100 H18 L0 82 V18 L18 0 Z"
        />
        <!-- T -->
        <path d="M164 0 H310 V35 H257 V165 H217 V35 H164 V0 Z" />
        <!-- A (boxy chamfered) -->
        <path
          fill-rule="evenodd"
          clip-rule="evenodd"
          d="M346 0 H456 L474 18 V165 H435 V112 H367 V165 H328 V18 L346 0 Z M367 34 V78 H435 V34 H367 Z"
        />
        <!-- R (boxy chamfered) -->
        <path
          fill-rule="evenodd"
          clip-rule="evenodd"
          d="M494 0 H622 L640 18 V76 L620 94 L641 165 H599 L579 96 H534 V165 H494 V0 Z M534 34 V64 H601 V34 H534 Z"
        />
        <!-- S -->
        <path
          transform="translate(660 0)"
          d="M18 0 H126 L144 18 V46 H106 V34 H38 V66 H126 L144 84 V147 L126 165 H18 L0 147 V119 H38 V131 H106 V100 H18 L0 82 V18 L18 0 Z"
        />
        <!-- H -->
        <path d="M824 0 H864 V65 H930 V0 H970 V165 H930 V100 H864 V165 H824 V0 Z" />
        <!-- I -->
        <path d="M992 0 H1034 V165 H992 V0 Z" />
        <!-- P (boxy chamfered) -->
        <path
          fill-rule="evenodd"
          clip-rule="evenodd"
          d="M1056 0 H1182 L1200 18 V84 L1182 102 H1096 V165 H1056 V0 Z M1096 34 V68 H1161 V34 H1096 Z"
        />
      </svg>
    </div>

    <div class="mx-auto max-w-[1200px] pt-12 pb-8 px-6 sm:px-8 md:px-14" use:revealOnScroll={{ threshold: 0.08 }}>
      <!-- Top Row: 3-Column Editorial Grid -->
      <div class="reveal-item grid grid-cols-1 gap-12 md:grid-cols-3 items-start" style="--stagger: 0;">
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

      <!-- Bottom Bar: Copyright & Legal Links -->
      <div class="reveal-item mt-12 pt-6 border-t border-[#2A2442] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px] text-[#9D96B8]" style="--stagger: 1;">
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
    border-color: rgba(236, 72, 153, 0.28);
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

  .section-features {
    background-color: #f8fafc;
    background-image: radial-gradient(circle, rgba(124, 58, 237, 0.17) 1.25px, transparent 1.25px);
    background-size: 22px 22px;
  }

  .section-features::before {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
    width: 100%;
    height: 5.5rem;
    border-radius: 0 0 50% 50%;
    background-color: #f1f0ff;
    content: '';
    pointer-events: none;
  }

  .section-features::after {
    position: absolute;
    bottom: -1px;
    left: 0;
    z-index: 1;
    width: 100%;
    height: 4.5rem;
    background-color: #f1f0ff;
    clip-path: polygon(100% 35%, 100% 100%, 0 100%);
    content: '';
    pointer-events: none;
  }

  .section-workflow {
    background-color: #f1f0ff;
  }

  .section-grid-overlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background-image:
      linear-gradient(to right, rgba(124, 58, 237, 0.065) 1px, transparent 1px),
      linear-gradient(to bottom, rgba(124, 58, 237, 0.065) 1px, transparent 1px);
    background-size: 36px 36px;
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 12%, #000 84%, transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0%, #000 12%, #000 84%, transparent 100%);
  }

  .section-crosshair-overlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='44' height='44' viewBox='0 0 44 44' fill='none'%3E%3Cpath d='M22 18V26M18 22H26' stroke='%237C3AED' stroke-opacity='0.14' stroke-width='1.2' stroke-linecap='round'/%3E%3C/svg%3E");
    background-size: 44px 44px;
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 10%, #000 88%, transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0%, #000 10%, #000 88%, transparent 100%);
  }

  .section-rules-overlay {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background-image: repeating-linear-gradient(
      to bottom,
      transparent 0,
      transparent 39px,
      rgba(10, 10, 18, 0.045) 39px,
      rgba(10, 10, 18, 0.045) 40px
    );
    -webkit-mask-image: linear-gradient(to bottom, transparent 0%, #000 14%, #000 84%, transparent 100%);
    mask-image: linear-gradient(to bottom, transparent 0%, #000 14%, #000 84%, transparent 100%);
  }

  .section-pricing {
    background-color: #f1f0ff;
  }

  .section-faq::before {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 1;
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

  .workflow-slot {
    position: relative;
  }

  .workflow-slot-num {
    position: relative;
    z-index: 0;
    font-size: clamp(4.75rem, 7vw, 6.25rem);
    text-shadow: 0 2px 0 rgba(10, 10, 18, 0.08);
    transform: translateY(20%) scale(1);
    clip-path: inset(-45% -25% 20% -25%);
    will-change: transform, clip-path;
  }

  .workflow-slot-num--enter {
    animation: workflowSlotPopFront 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  .workflow-slot-num--leave {
    animation: workflowSlotTuckBack 460ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  @keyframes workflowSlotPopFront {
    0% {
      transform: translateY(20%) scale(1);
      clip-path: inset(-45% -25% 20% -25%);
      z-index: 0;
      filter: drop-shadow(0 0 0 rgba(10, 10, 18, 0));
    }
    42% {
      transform: translateY(-16%) scale(1.03);
      clip-path: inset(-45% -25% 0% -25%);
      z-index: 0;
      filter: drop-shadow(0 6px 10px rgba(10, 10, 18, 0.12));
    }
    46% {
      transform: translateY(-17%) scale(1.04);
      clip-path: inset(-45% -25% -40% -25%);
      z-index: 20;
      filter: drop-shadow(0 10px 16px rgba(10, 10, 18, 0.18));
    }
    100% {
      transform: translateY(6%) scale(1.08);
      clip-path: inset(-45% -25% -40% -25%);
      z-index: 20;
      filter: drop-shadow(0 14px 22px rgba(10, 10, 18, 0.22));
    }
  }

  @keyframes workflowSlotTuckBack {
    0% {
      transform: translateY(6%) scale(1.08);
      clip-path: inset(-45% -25% -40% -25%);
      z-index: 20;
      filter: drop-shadow(0 14px 22px rgba(10, 10, 18, 0.22));
    }
    48% {
      transform: translateY(-14%) scale(1.03);
      clip-path: inset(-45% -25% 0% -25%);
      z-index: 20;
      filter: drop-shadow(0 8px 14px rgba(10, 10, 18, 0.14));
    }
    52% {
      transform: translateY(-14%) scale(1.03);
      clip-path: inset(-45% -25% 0% -25%);
      z-index: 0;
      filter: drop-shadow(0 6px 10px rgba(10, 10, 18, 0.1));
    }
    100% {
      transform: translateY(20%) scale(1);
      clip-path: inset(-45% -25% 20% -25%);
      z-index: 0;
      filter: drop-shadow(0 0 0 rgba(10, 10, 18, 0));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .workflow-slot-num--enter,
    .workflow-slot-num--leave {
      animation: none;
    }

    .workflow-slot-num--enter {
      transform: translateY(6%) scale(1.04);
      clip-path: inset(-45% -25% -40% -25%);
      z-index: 20;
      filter: drop-shadow(0 10px 16px rgba(10, 10, 18, 0.18));
    }
  }

  .workflow-slot-body {
    position: relative;
    z-index: 10;
    background-color: transparent;
  }

  .workflow-slot-body::before {
    content: '';
    position: absolute;
    top: -12px;
    left: 50%;
    width: min(76%, 12.5rem);
    height: 12px;
    transform: translateX(-50%);
    background: radial-gradient(
      ellipse at 50% 100%,
      rgba(10, 10, 18, 0.24) 0%,
      rgba(10, 10, 18, 0.08) 48%,
      transparent 76%
    );
    pointer-events: none;
  }

  .workflow-slot-body::after {
    content: '';
    position: absolute;
    top: 0;
    left: 50%;
    width: min(78%, 13rem);
    height: 1.5px;
    transform: translateX(-50%);
    background: linear-gradient(
      90deg,
      transparent 0%,
      rgba(10, 10, 18, 0.14) 22%,
      rgba(10, 10, 18, 0.14) 78%,
      transparent 100%
    );
    pointer-events: none;
  }

  .eco-node-card {
    transition:
      transform 0.28s cubic-bezier(0.16, 1, 0.3, 1),
      box-shadow 0.28s cubic-bezier(0.16, 1, 0.3, 1),
      border-color 0.28s ease;
  }

  .eco-node-card:hover {
    transform: translateY(-3px);
    border-color: #22d3ee;
    box-shadow:
      0 20px 40px -14px rgba(124, 58, 237, 0.18),
      0 6px 14px -4px rgba(34, 211, 238, 0.16);
  }

  @media (min-width: 1024px) {
    .eco-tilt-left {
      transform: rotate(-1.5deg);
    }

    .eco-tilt-right {
      transform: rotate(1deg);
    }

    .eco-tilt-left:hover,
    .eco-tilt-right:hover {
      transform: translateY(-3px) rotate(0deg);
    }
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

  /* ===== Scroll-Triggered Repeatable Reveals (finguard-style motion) ===== */
  .reveal-item {
    opacity: 0;
    translate: 0 26px;
    transition:
      opacity 160ms ease 0ms,
      translate 160ms ease 0ms,
      transform 260ms cubic-bezier(0.16, 1, 0.3, 1) 0ms,
      box-shadow 260ms cubic-bezier(0.16, 1, 0.3, 1) 0ms,
      border-color 220ms ease 0ms,
      background-color 200ms ease 0ms;
    will-change: opacity, translate;
  }

  :global(.is-revealed) .reveal-item {
    opacity: 1;
    translate: 0 0;
    transition:
      opacity 560ms cubic-bezier(0.22, 1, 0.36, 1) calc(var(--stagger, 0) * 85ms),
      translate 620ms cubic-bezier(0.22, 1, 0.36, 1) calc(var(--stagger, 0) * 85ms),
      transform 260ms cubic-bezier(0.16, 1, 0.3, 1) 0ms,
      box-shadow 260ms cubic-bezier(0.16, 1, 0.3, 1) 0ms,
      border-color 220ms ease 0ms,
      background-color 200ms ease 0ms;
  }

  .hero-mockup-parallax {
    transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1);
  }

  .footer-cutout-svg {
    transform: translate3d(0, 102%, 0);
    opacity: 0.15;
    transition:
      transform 180ms ease,
      opacity 180ms ease;
    will-change: transform, opacity;
  }

  :global(.footer-cutout-wrap.is-revealed) .footer-cutout-svg {
    transform: translate3d(0, 0, 0);
    opacity: 1;
    transition:
      transform 760ms cubic-bezier(0.16, 1, 0.3, 1),
      opacity 300ms ease;
  }

  .eco-dash-flow {
    animation: ecoDashFlow 1.3s linear infinite;
  }

  .thread-rocket {
    transition: transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
  }

  @keyframes ecoDashFlow {
    from {
      stroke-dashoffset: 0;
    }
    to {
      stroke-dashoffset: -22;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .reveal-item {
      opacity: 1;
      translate: none;
      transition: none;
    }

    .footer-cutout-svg {
      transform: none;
      opacity: 1;
      transition: none;
    }

    .eco-dash-flow {
      animation: none;
    }

    .hero-mockup-parallax {
      transform: none !important;
      transition: none;
    }

    .thread-rocket {
      transition: none;
    }
  }

</style>
