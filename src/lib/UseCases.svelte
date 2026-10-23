<section class="usecases-section">
  <div class="container">
    <div class="header-center">
      <span class="section-tag">SOLUSI KERJA SERVER</span>
      <h2 class="section-title">Untuk Segala Kebutuhan Beban Kerja Anda</h2>
      <p class="section-desc">
        Fleksibilitas virtual machine untuk developer, pembuat website, trader, hingga perusahaan.
      </p>
    </div>

    <div class="usecases-grid">
      <div class="case-card">
        <span class="case-badge">WEBSITE & APPS</span>
        <h3 class="case-title">Web Hosting & Landing Page</h3>
        <p class="case-desc">Host website WordPress, Laravel, Next.js, atau e-commerce dengan loading secepat kilat untuk pengunjung lokal.</p>
      </div>

      <div class="case-card">
        <span class="case-badge">BACKEND & DATA</span>
        <h3 class="case-title">Backend API & Database</h3>
        <p class="case-desc">Jalankan PostgreSQL, MySQL, Redis, atau Docker container dengan resource RAM dan disk I/O yang terisolasi aman.</p>
      </div>

      <div class="case-card">
        <span class="case-badge">AUTOMATION & FOREX</span>
        <h3 class="case-title">Trading Bot & RDP Windows</h3>
        <p class="case-desc">Jalankan MetaTrader 4/5 24 jam nonstop tanpa gangguan listrik atau koneksi putus dengan latensi broker rendah.</p>
      </div>

      <div class="case-card">
        <span class="case-badge">NETWORKING</span>
        <h3 class="case-title">VPN & Mikrotik Tunneling</h3>
        <p class="case-desc">Bangun server OpenVPN, WireGuard, atau Mikrotik CHR untuk remote access kantor dan bridging jaringan privat.</p>
      </div>
    </div>
  </div>
</section>

<style>
  .usecases-section {
    padding: 70px 0;
  }

  .header-center {
    text-align: center;
    margin-bottom: 48px;
  }

  .usecases-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 20px;
  }

  .case-card {
    background: rgba(14, 18, 30, 0.6);
    border: 1px solid var(--border-subtle);
    border-radius: 12px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .case-badge {
    font-size: 10px;
    font-weight: 700;
    color: var(--primary-light);
    letter-spacing: 1px;
  }

  .case-title {
    font-size: 1.1rem;
    font-weight: 700;
    color: #ffffff;
  }

  .case-desc {
    font-size: 13px;
    color: var(--text-secondary);
    line-height: 1.6;
  }
</style>
