<script lang="ts">
  let selectedOS = $state('ubuntu');

  const osList = [
    { id: 'ubuntu', name: 'Ubuntu', versions: ['24.04 LTS (Noble)', '22.04 LTS (Jammy)', '20.04 LTS'], desc: 'Pilihan paling populer untuk web server, Node.js, Python, & Docker.' },
    { id: 'debian', name: 'Debian', versions: ['12 (Bookworm)', '11 (Bullseye)'], desc: 'Distro Linux paling stabil, hemat resource, dan sangat andal.' },
    { id: 'almalinux', name: 'AlmaLinux', versions: ['9.4', '8.9'], desc: 'Pengganti CentOS 1:1 binary compatible dengan RHEL untuk enterprise & cPanel.' },
    { id: 'windows', name: 'Windows Server', versions: ['2022 Datacenter', '2019 Standard'], desc: 'Dilengkapi akses RDP untuk aplikasi Windows, MT4/MT5 Forex, & .NET.' },
    { id: 'mikrotik', name: 'Mikrotik CHR', versions: ['RouterOS v7.x', 'RouterOS v6.x'], desc: 'Cloud Hosted Router untuk VPN tunneling, hotspot, dan manajemen routing.' },
    { id: 'docker', name: 'Docker / App 1-Click', versions: ['Docker + Portainer', 'CyberPanel', 'WordPress'], desc: 'Instalasi otomatis langsung jalan tanpa konfigurasi manual.' },
  ];

  let currentOS = $derived(osList.find(o => o.id === selectedOS) || osList[0]);
</script>

<section id="os" class="os-section">
  <div class="container">
    <div class="os-header">
      <span class="section-tag">IMAGE SISTEM OPERASI</span>
      <h2 class="section-title">Pilihan OS & Template Aplikasi Siap Pakai</h2>
      <p class="section-desc">
        Pilih sistem operasi favorit Anda. Setiap template sudah dioptimalkan untuk booting cepat dan performa maksimal di hypervisor KVM kami.
      </p>
    </div>

    <div class="os-layout">
      <!-- Left: OS List -->
      <div class="os-buttons-grid">
        {#each osList as os}
          <button 
            class="os-btn {selectedOS === os.id ? 'active' : ''}" 
            onclick={() => selectedOS = os.id}
          >
            <div class="os-badge-wrap">
              <span class="os-initial">{os.name.substring(0, 2).toUpperCase()}</span>
            </div>
            <div class="os-meta">
              <span class="os-title">{os.name}</span>
              <span class="os-sub">{os.versions[0]}</span>
            </div>
          </button>
        {/each}
      </div>

      <!-- Right: Detailed Preview of Selected OS -->
      <div class="os-preview-card">
        <div class="preview-header">
          <div class="preview-badge">TEMPLAT SIAP DEPLOY</div>
          <h3 class="preview-title">{currentOS.name}</h3>
          <p class="preview-desc">{currentOS.desc}</p>
        </div>

        <div class="version-selector">
          <span class="version-label">PILIHAN VERSI:</span>
          <div class="version-tags">
            {#each currentOS.versions as v}
              <span class="v-tag">{v}</span>
            {/each}
          </div>
        </div>

        <div class="features-check-row">
          <div class="f-pill">✓ SSH Key Pre-configured</div>
          <div class="f-pill">✓ Cloud-Init Enabled</div>
          <div class="f-pill">✓ Uptime 99.9% SLA</div>
        </div>

        <div class="deploy-action">
          <a href="#paket" class="btn-primary">
            Deploy dengan {currentOS.name}
          </a>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .os-section {
    padding: 80px 0;
    position: relative;
    background: rgba(10, 14, 24, 0.4);
    border-top: 1px solid var(--border-subtle);
    border-bottom: 1px solid var(--border-subtle);
  }

  .os-header {
    text-align: center;
    margin-bottom: 48px;
  }

  .os-layout {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 32px;
    align-items: stretch;
  }

  @media (max-width: 860px) {
    .os-layout {
      grid-template-columns: 1fr;
    }
  }

  .os-buttons-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 14px;
  }

  @media (max-width: 520px) {
    .os-buttons-grid {
      grid-template-columns: 1fr;
    }
  }

  .os-btn {
    background: rgba(15, 20, 32, 0.7);
    border: 1px solid var(--border-subtle);
    border-radius: 12px;
    padding: 14px;
    display: flex;
    align-items: center;
    gap: 12px;
    cursor: pointer;
    text-align: left;
    transition: all 0.2s;
  }

  .os-btn:hover {
    background: rgba(22, 29, 48, 0.85);
    border-color: rgba(139, 92, 246, 0.3);
  }

  .os-btn.active {
    background: rgba(139, 92, 246, 0.15);
    border-color: var(--primary);
    box-shadow: 0 0 16px rgba(139, 92, 246, 0.25);
  }

  .os-badge-wrap {
    width: 36px;
    height: 36px;
    border-radius: 8px;
    background: rgba(139, 92, 246, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    color: var(--primary-light);
    font-size: 13px;
  }

  .os-meta {
    display: flex;
    flex-direction: column;
  }

  .os-title {
    font-size: 14px;
    font-weight: 700;
    color: #ffffff;
  }

  .os-sub {
    font-size: 11px;
    color: var(--text-muted);
  }

  /* Preview Card */
  .os-preview-card {
    background: rgba(15, 20, 34, 0.9);
    border: 1px solid rgba(139, 92, 246, 0.35);
    border-radius: 16px;
    padding: 32px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    box-shadow: 0 10px 30px -10px rgba(139, 92, 246, 0.2);
  }

  .preview-badge {
    color: var(--primary-light);
    font-size: 10px;
    font-weight: 800;
    letter-spacing: 1px;
    margin-bottom: 8px;
  }

  .preview-title {
    font-size: 1.8rem;
    font-weight: 800;
    color: #ffffff;
    margin-bottom: 8px;
  }

  .preview-desc {
    color: var(--text-secondary);
    font-size: 14px;
    line-height: 1.6;
    margin-bottom: 24px;
  }

  .version-selector {
    margin-bottom: 24px;
  }

  .version-label {
    font-size: 10px;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.8px;
    display: block;
    margin-bottom: 8px;
  }

  .version-tags {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }

  .v-tag {
    background: rgba(139, 92, 246, 0.12);
    border: 1px solid rgba(139, 92, 246, 0.3);
    color: var(--primary-light);
    font-size: 12px;
    padding: 4px 10px;
    border-radius: 6px;
    font-family: var(--font-mono);
    font-weight: 600;
  }

  .features-check-row {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 28px;
  }

  .f-pill {
    font-size: 12px;
    color: #34d399;
    background: rgba(16, 185, 129, 0.1);
    padding: 4px 10px;
    border-radius: 6px;
  }

  .deploy-action {
    margin-top: auto;
  }
</style>
