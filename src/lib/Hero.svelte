<script lang="ts">
  let copied = $state(false);
  const sampleSSH = 'ssh root@103.186.201.45';

  function copySSH() {
    navigator.clipboard?.writeText(sampleSSH);
    copied = true;
    setTimeout(() => copied = false, 2000);
  }
</script>

<section class="hero-section">
  <div class="container hero-grid">
    <div class="hero-content">
      <div class="badge-purple hero-badge">
        <span>VPS INDONESIA MURAH & POWERFUL • DATA CENTER TIER 3</span>
      </div>

      <h1 class="hero-title">
        Deploy dan Kelola <br />
        <span class="text-flame-purple">Server Cloud</span> dengan Mudah
      </h1>

      <p class="hero-subtitle">
        Jalankan VPS dengan akses root penuh, resource terisolasi bergaransi, dan performa tinggi berbasis NVMe Gen4 siap bisnis — mulai <strong>Rp25.000/bulan</strong> sudah termasuk IP publik dedicated.
      </p>

      <div class="hero-cta-group">
        <a href="#paket" class="btn-primary">
          <span>Lihat Paket VPS</span>
          <svg viewBox="0 0 20 20" fill="currentColor" class="w-4 h-4">
            <path fill-rule="evenodd" d="M10.293 3.293a1 1 0 011.414 0l6 6a1 1 0 010 1.414l-6 6a1 1 0 01-1.414-1.414L14.586 11H3a1 1 0 110-2h11.586l-4.293-4.293a1 1 0 010-1.414z" clip-rule="evenodd" />
          </svg>
        </a>
        <a href="#os" class="btn-secondary">
          <span>Jelajahi Fitur & OS</span>
        </a>
      </div>

      <div class="hero-highlights">
        <div class="highlight-item">
          <svg class="check-icon" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
          </svg>
          <span>Aktivasi Instan &lt; 60 Detik</span>
        </div>
        <div class="highlight-item">
          <svg class="check-icon" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
          </svg>
          <span>Dedicated IPv4 Publik</span>
        </div>
        <div class="highlight-item">
          <svg class="check-icon" viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd" />
          </svg>
          <span>Anti-DDoS 10 Gbps</span>
        </div>
      </div>
    </div>

    <!-- Right: Interactive Server Visual Card -->
    <div class="hero-visual">
      <div class="server-card">
        <div class="terminal-header">
          <div class="terminal-dots">
            <span class="dot red"></span>
            <span class="dot yellow"></span>
            <span class="dot green"></span>
          </div>
          <div class="terminal-title">vm-starship-jkt01 • KVM Enterprise</div>
          <span class="status-pill">ACTIVE</span>
        </div>

        <div class="server-body">
          <div class="specs-mini-grid">
            <div class="spec-tile">
              <span class="tile-label">CPU USAGE</span>
              <div class="tile-bar-wrap">
                <div class="tile-bar" style="width: 14%;"></div>
              </div>
              <span class="tile-value">14% (1 vCPU Intel Xeon)</span>
            </div>
            <div class="spec-tile">
              <span class="tile-label">RAM ALLOCATION</span>
              <div class="tile-bar-wrap">
                <div class="tile-bar purple" style="width: 28%;"></div>
              </div>
              <span class="tile-value">560 MB / 2048 MB DDR4</span>
            </div>
          </div>

          <div class="telemetry-rows">
            <div class="t-row">
              <span class="t-key">Sistem Operasi</span>
              <span class="t-val"><span class="os-bullet"></span> Ubuntu 24.04 LTS (Noble)</span>
            </div>
            <div class="t-row">
              <span class="t-key">Lokasi Node</span>
              <span class="t-val">Jakarta Tier-3 (DCI / Cyber 1)</span>
            </div>
            <div class="t-row">
              <span class="t-key">Penyimpanan</span>
              <span class="t-val">40 GB NVMe Gen4 (3,500 MB/s)</span>
            </div>
            <div class="t-row">
              <span class="t-key">Alamat IP Publik</span>
              <span class="t-val text-purple">103.186.201.45 (Dedicated)</span>
            </div>
            <div class="t-row">
              <span class="t-key">Network Ping</span>
              <span class="t-val text-green">1.8 ms (IIX / OpenIXP)</span>
            </div>
          </div>

          <div class="ssh-box">
            <span class="ssh-label">AKSES SSH ROOT:</span>
            <div class="ssh-command-line">
              <code>{sampleSSH}</code>
              <button class="copy-btn" onclick={copySSH}>
                {copied ? '✓ Tersalin!' : 'Salin'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .hero-section {
    padding: 72px 0 50px;
    position: relative;
  }

  .hero-grid {
    display: grid;
    grid-template-columns: 1.15fr 0.85fr;
    gap: 48px;
    align-items: center;
  }

  @media (max-width: 960px) {
    .hero-grid {
      grid-template-columns: 1fr;
      gap: 40px;
    }
  }

  .hero-badge {
    margin-bottom: 20px;
  }

  .flag {
    font-size: 14px;
  }

  .hero-title {
    font-size: 3.2rem;
    font-weight: 800;
    line-height: 1.15;
    letter-spacing: -1.2px;
    color: #ffffff;
    margin-bottom: 20px;
  }

  @media (max-width: 640px) {
    .hero-title {
      font-size: 2.3rem;
    }
  }

  .text-flame-purple {
    background: linear-gradient(135deg, #c084fc 0%, #8b5cf6 60%, #7c3aed 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    filter: drop-shadow(0 0 25px rgba(139, 92, 246, 0.45));
  }

  .hero-subtitle {
    font-size: 1.15rem;
    color: var(--text-secondary);
    line-height: 1.65;
    margin-bottom: 32px;
    max-width: 580px;
  }

  .hero-subtitle strong {
    color: #ffffff;
    font-weight: 700;
  }

  .hero-cta-group {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 36px;
    flex-wrap: wrap;
  }

  .w-4 {
    width: 16px;
    height: 16px;
  }

  .hero-highlights {
    display: flex;
    align-items: center;
    gap: 24px;
    flex-wrap: wrap;
    border-top: 1px solid var(--border-subtle);
    padding-top: 24px;
  }

  .highlight-item {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 13px;
    color: var(--text-secondary);
    font-weight: 500;
  }

  .check-icon {
    width: 16px;
    height: 16px;
    color: var(--primary-light);
  }

  /* Server Visual Card */
  .server-card {
    background: rgba(14, 18, 30, 0.9);
    border: 1px solid rgba(139, 92, 246, 0.3);
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 20px 45px -10px rgba(139, 92, 246, 0.25);
    backdrop-filter: blur(16px);
  }

  .terminal-header {
    background: rgba(20, 26, 44, 0.85);
    padding: 12px 18px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  }

  .terminal-dots {
    display: flex;
    gap: 6px;
  }

  .dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
  }
  .dot.red { background: #ef4444; }
  .dot.yellow { background: #f59e0b; }
  .dot.green { background: #10b981; }

  .terminal-title {
    font-size: 12px;
    color: var(--text-secondary);
    font-family: var(--font-mono);
  }

  .status-pill {
    background: rgba(16, 185, 129, 0.15);
    color: #34d399;
    font-size: 10px;
    font-weight: 700;
    padding: 2px 8px;
    border-radius: 4px;
    letter-spacing: 0.5px;
  }

  .server-body {
    padding: 22px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .specs-mini-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  .spec-tile {
    background: rgba(22, 29, 48, 0.6);
    border: 1px solid rgba(255, 255, 255, 0.05);
    border-radius: 8px;
    padding: 10px 12px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .tile-label {
    font-size: 10px;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.5px;
  }

  .tile-bar-wrap {
    height: 4px;
    background: rgba(255, 255, 255, 0.08);
    border-radius: 2px;
    overflow: hidden;
  }

  .tile-bar {
    height: 100%;
    background: var(--primary);
    border-radius: 2px;
  }

  .tile-bar.purple {
    background: linear-gradient(90deg, #8b5cf6, #c084fc);
  }

  .tile-value {
    font-size: 11px;
    font-family: var(--font-mono);
    color: var(--text-secondary);
  }

  .telemetry-rows {
    display: flex;
    flex-direction: column;
    gap: 10px;
    background: rgba(10, 14, 24, 0.5);
    border-radius: 8px;
    padding: 12px 14px;
  }

  .t-row {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
  }

  .t-key {
    color: var(--text-muted);
  }

  .t-val {
    font-weight: 600;
    font-family: var(--font-mono);
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .os-bullet {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #e95420;
  }

  .text-purple {
    color: var(--primary-light);
  }

  .text-green {
    color: #34d399;
  }

  .ssh-box {
    background: rgba(10, 14, 24, 0.85);
    border: 1px solid rgba(139, 92, 246, 0.25);
    border-radius: 8px;
    padding: 10px 14px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .ssh-label {
    font-size: 9px;
    font-weight: 700;
    color: var(--primary-light);
    letter-spacing: 0.8px;
  }

  .ssh-command-line {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .ssh-command-line code {
    font-size: 12px;
    color: #f1f5f9;
    font-family: var(--font-mono);
  }

  .copy-btn {
    background: rgba(139, 92, 246, 0.2);
    border: 1px solid rgba(139, 92, 246, 0.4);
    color: var(--primary-light);
    padding: 4px 10px;
    border-radius: 4px;
    font-size: 11px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
  }

  .copy-btn:hover {
    background: rgba(139, 92, 246, 0.35);
  }
</style>
