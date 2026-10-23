<script lang="ts">
  interface Props {
    onSelectPackage: (pkg: any) => void;
  }

  let { onSelectPackage }: Props = $props();

  let isAnnual = $state(false);
  let activeCategory = $state('all');

  const packages = [
    {
      id: 'vps-nano',
      name: 'VPS Nano 1',
      tagline: 'Ideal untuk bot, tunneling & script ringan',
      category: 'value',
      cpu: '1 vCPU',
      ram: '1 GB',
      storage: '20 GB NVMe Gen4',
      bandwidth: '1 Gbps Shared',
      monthlyPrice: 25000,
      annualPrice: 20000,
      popular: false,
    },
    {
      id: 'vps-micro',
      name: 'VPS Micro 2',
      tagline: 'Pilihan populer website & API backend',
      category: 'value',
      cpu: '1 vCPU',
      ram: '2 GB',
      storage: '40 GB NVMe Gen4',
      bandwidth: '1 Gbps Shared',
      monthlyPrice: 50000,
      annualPrice: 40000,
      popular: true,
      badgeText: 'PALING POPULER',
    },
    {
      id: 'vps-standard',
      name: 'VPS Standard 4',
      tagline: 'WordPress trafik tinggi & multi-service',
      category: 'ram',
      cpu: '2 vCPU',
      ram: '4 GB',
      storage: '60 GB NVMe Gen4',
      bandwidth: '1 Gbps Shared',
      monthlyPrice: 95000,
      annualPrice: 76000,
      popular: false,
    },
    {
      id: 'vps-pro',
      name: 'VPS Pro 8',
      tagline: 'Kinerja maksimal untuk database & microservice',
      category: 'compute',
      cpu: '4 vCPU',
      ram: '8 GB',
      storage: '100 GB NVMe Gen4',
      bandwidth: '1 Gbps Dedicated',
      monthlyPrice: 185000,
      annualPrice: 148000,
      popular: false,
    },
    {
      id: 'vps-ultra',
      name: 'VPS Ultra 16',
      tagline: 'Enterprise production & high concurrency',
      category: 'compute',
      cpu: '6 vCPU',
      ram: '16 GB',
      storage: '160 GB NVMe Gen4',
      bandwidth: '1 Gbps Dedicated',
      monthlyPrice: 350000,
      annualPrice: 280000,
      popular: false,
    },
  ];

  let filteredPackages = $derived(
    activeCategory === 'all'
      ? packages
      : packages.filter(p => p.category === activeCategory)
  );

  function formatIDR(amount: number) {
    return new Intl.NumberFormat('id-ID').format(amount);
  }
</script>

<section id="paket" class="pricing-section">
  <div class="container">
    <div class="pricing-header">
      <span class="section-tag">PILIHAN PAKET VM CLOUD</span>
      <h2 class="section-title">Pilih Paket VPS yang Tepat untuk Bisnismu</h2>
      <p class="section-desc">
        Semua paket sudah termasuk 1 IP Publik Dedicated, perlindungan Anti-DDoS, dan full akses root. Bayar sesuai kebutuhan tanpa biaya tersembunyi.
      </p>

      <!-- Billing Cycle Switch -->
      <div class="billing-switch-wrapper">
        <button 
          class="cycle-btn {isAnnual ? '' : 'active'}" 
          onclick={() => isAnnual = false}
        >
          Tagihan Bulanan
        </button>
        <button 
          class="cycle-btn {isAnnual ? 'active' : ''}" 
          onclick={() => isAnnual = true}
        >
          <span>Tagihan Tahunan</span>
          <span class="discount-pill">Hemat 20%</span>
        </button>
      </div>

      <!-- Category Filter Tabs -->
      <div class="category-tabs">
        <button class="cat-tab {activeCategory === 'all' ? 'active' : ''}" onclick={() => activeCategory = 'all'}>Semua Paket</button>
        <button class="cat-tab {activeCategory === 'value' ? 'active' : ''}" onclick={() => activeCategory = 'value'}>Entry & Starter</button>
        <button class="cat-tab {activeCategory === 'ram' ? 'active' : ''}" onclick={() => activeCategory = 'ram'}>High Memory</button>
        <button class="cat-tab {activeCategory === 'compute' ? 'active' : ''}" onclick={() => activeCategory = 'compute'}>Compute Intensive</button>
      </div>
    </div>

    <!-- Pricing Grid -->
    <div class="pricing-grid">
      {#each filteredPackages as pkg}
        <div class="price-card {pkg.popular ? 'popular-card' : ''}">
          {#if pkg.popular}
            <div class="popular-ribbon">{pkg.badgeText}</div>
          {/if}

          <div class="card-top">
            <h3 class="pkg-name">{pkg.name}</h3>
            <p class="pkg-tagline">{pkg.tagline}</p>
          </div>

          <div class="price-box">
            <span class="currency">Rp</span>
            <span class="price-number">{formatIDR(isAnnual ? pkg.annualPrice : pkg.monthlyPrice)}</span>
            <span class="period">/bulan</span>
          </div>
          {#if isAnnual}
            <div class="annual-note">Ditagih tahunan (Rp{formatIDR(pkg.annualPrice * 12)}/thn)</div>
          {/if}

          <div class="specs-list">
            <div class="spec-row">
              <span class="spec-label">Processor</span>
              <span class="spec-value">{pkg.cpu}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Memory RAM</span>
              <span class="spec-value text-purple">{pkg.ram} DDR4</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Penyimpanan</span>
              <span class="spec-value">{pkg.storage}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Bandwidth</span>
              <span class="spec-value">{pkg.bandwidth}</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">IP Publik</span>
              <span class="spec-value text-green">1x IPv4 Dedicated</span>
            </div>
            <div class="spec-row">
              <span class="spec-label">Virtualisasi</span>
              <span class="spec-value">KVM Full Root</span>
            </div>
          </div>

          <button 
            class="deploy-btn {pkg.popular ? 'btn-popular' : ''}"
            onclick={() => onSelectPackage({ ...pkg, isAnnual })}
          >
            Deploy Sekarang
          </button>
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
  .pricing-section {
    padding: 80px 0;
    position: relative;
  }

  .pricing-header {
    text-align: center;
    margin-bottom: 50px;
  }

  .billing-switch-wrapper {
    display: inline-flex;
    background: rgba(14, 18, 30, 0.9);
    border: 1px solid var(--border-subtle);
    padding: 4px;
    border-radius: 12px;
    margin-top: 28px;
    margin-bottom: 20px;
  }

  .cycle-btn {
    background: transparent;
    border: none;
    color: var(--text-secondary);
    padding: 8px 20px;
    border-radius: 8px;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 8px;
    transition: all 0.2s;
  }

  .cycle-btn.active {
    background: var(--primary);
    color: #ffffff;
    box-shadow: 0 2px 10px var(--flame-glow);
  }

  .discount-pill {
    background: #10b981;
    color: #ffffff;
    font-size: 10px;
    padding: 2px 6px;
    border-radius: 4px;
    font-weight: 700;
  }

  .category-tabs {
    display: flex;
    justify-content: center;
    gap: 8px;
    flex-wrap: wrap;
  }

  .cat-tab {
    background: transparent;
    border: 1px solid transparent;
    color: var(--text-muted);
    font-size: 13px;
    font-weight: 600;
    padding: 6px 16px;
    border-radius: 20px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .cat-tab:hover {
    color: var(--text-main);
  }

  .cat-tab.active {
    color: var(--primary-light);
    background: rgba(139, 92, 246, 0.12);
    border-color: rgba(139, 92, 246, 0.3);
  }

  /* Grid */
  .pricing-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 24px;
  }

  .price-card {
    background: rgba(14, 18, 30, 0.85);
    border: 1px solid var(--border-subtle);
    border-radius: 16px;
    padding: 28px 22px;
    display: flex;
    flex-direction: column;
    position: relative;
    transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    backdrop-filter: blur(12px);
  }

  .price-card:hover {
    transform: translateY(-4px);
    border-color: rgba(139, 92, 246, 0.5);
    box-shadow: 0 16px 36px -10px rgba(139, 92, 246, 0.3);
  }

  .popular-card {
    border-color: rgba(139, 92, 246, 0.6);
    background: linear-gradient(180deg, rgba(23, 20, 42, 0.95) 0%, rgba(14, 18, 30, 0.95) 100%);
    box-shadow: 0 10px 30px -5px rgba(139, 92, 246, 0.35);
  }

  .popular-ribbon {
    position: absolute;
    top: -12px;
    left: 50%;
    transform: translateX(-50%);
    background: linear-gradient(90deg, #8b5cf6, #c084fc);
    color: #ffffff;
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1px;
    padding: 4px 14px;
    border-radius: 20px;
    box-shadow: 0 2px 10px rgba(139, 92, 246, 0.6);
  }

  .card-top {
    margin-bottom: 16px;
  }

  .pkg-name {
    font-size: 1.25rem;
    font-weight: 800;
    color: #ffffff;
    margin-bottom: 4px;
  }

  .pkg-tagline {
    font-size: 12px;
    color: var(--text-muted);
    min-height: 34px;
  }

  .price-box {
    display: flex;
    align-items: baseline;
    gap: 4px;
    margin-bottom: 4px;
  }

  .currency {
    font-size: 14px;
    font-weight: 700;
    color: var(--primary-light);
  }

  .price-number {
    font-size: 2.2rem;
    font-weight: 800;
    color: #ffffff;
    font-family: var(--font-mono);
    line-height: 1;
  }

  .period {
    font-size: 13px;
    color: var(--text-muted);
  }

  .annual-note {
    font-size: 11px;
    color: #10b981;
    margin-bottom: 16px;
    font-weight: 600;
  }

  .specs-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 20px 0 28px;
    padding-top: 18px;
    border-top: 1px solid var(--border-subtle);
    flex: 1;
  }

  .spec-row {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
  }

  .spec-label {
    color: var(--text-muted);
  }

  .spec-value {
    font-weight: 600;
    color: #f1f5f9;
    font-family: var(--font-mono);
  }

  .text-purple {
    color: var(--primary-light);
  }

  .text-green {
    color: #34d399;
  }

  .deploy-btn {
    width: 100%;
    padding: 12px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid var(--border-subtle);
    color: #ffffff;
    font-weight: 700;
    font-size: 13px;
    border-radius: 10px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .deploy-btn:hover {
    background: var(--primary);
    border-color: var(--primary);
    box-shadow: 0 4px 16px var(--flame-glow);
  }

  .btn-popular {
    background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
    border: none;
    box-shadow: 0 4px 18px var(--flame-glow);
  }

  .btn-popular:hover {
    background: linear-gradient(135deg, #9333ea 0%, #7c3aed 100%);
    box-shadow: 0 6px 24px rgba(139, 92, 246, 0.6);
  }
</style>
