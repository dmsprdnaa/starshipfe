<section id="datacenter" class="dc-section">
  <div class="container">
    <div class="dc-grid">
      <div class="dc-info">
        <span class="section-tag">DATA CENTER INDONESIA</span>
        <h2 class="section-title">Infrastruktur Tier-3 Jakarta dengan Uptime 99.9%</h2>
        <p class="section-desc text-left">
          Server kami berlokasi di pusat data Tier-3 Jakarta (Cyber Building / DCI), didukung sumber daya listrik redundan N+1, pendingin presisi, dan koneksi multi-homing langsung ke pertukaran internet terbesar di Indonesia.
        </p>

        <div class="dc-stats-row">
          <div class="dc-stat">
            <span class="stat-number text-purple">&lt; 2 ms</span>
            <span class="stat-label">Latensi Jabodetabek</span>
          </div>
          <div class="dc-stat">
            <span class="stat-number text-green">99.9%</span>
            <span class="stat-label">SLA Uptime Jaringan</span>
          </div>
          <div class="dc-stat">
            <span class="stat-number text-purple">10 Gbps</span>
            <span class="stat-label">Kapasitas Uplink</span>
          </div>
        </div>
      </div>

      <div class="dc-visual-box">
        <div class="peering-card">
          <div class="card-headline">Direct Peering Exchanges</div>
          <div class="peers-list">
            <div class="peer-item">
              <span class="peer-name">OpenIXP (IDC Duren Tiga)</span>
              <span class="peer-status">10 Gbps Connected</span>
            </div>
            <div class="peer-item">
              <span class="peer-name">IIX APJII (Cyber 1 Kuningan)</span>
              <span class="peer-status">10 Gbps Connected</span>
            </div>
            <div class="peer-item">
              <span class="peer-name">CDIX (Cyber Data Exchange)</span>
              <span class="peer-status">10 Gbps Connected</span>
            </div>
            <div class="peer-item">
              <span class="peer-name">Telkom / IndiHome Direct</span>
              <span class="peer-status">Low Latency Transit</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>

<style>
  .dc-section {
    padding: 80px 0;
    background: rgba(14, 18, 30, 0.4);
    border-top: 1px solid var(--border-subtle);
  }

  .dc-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 48px;
    align-items: center;
  }

  @media (max-width: 860px) {
    .dc-grid {
      grid-template-columns: 1fr;
    }
  }

  .text-left {
    margin-left: 0;
    margin-bottom: 28px;
  }

  .dc-stats-row {
    display: flex;
    gap: 28px;
    margin-top: 24px;
    flex-wrap: wrap;
  }

  .dc-stat {
    display: flex;
    flex-direction: column;
  }

  .stat-number {
    font-size: 2rem;
    font-weight: 800;
    font-family: var(--font-mono);
  }

  .stat-label {
    font-size: 12px;
    color: var(--text-muted);
  }

  .peering-card {
    background: rgba(15, 20, 34, 0.9);
    border: 1px solid rgba(139, 92, 246, 0.3);
    border-radius: 16px;
    padding: 28px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.4);
  }

  .card-headline {
    font-size: 14px;
    font-weight: 700;
    color: var(--primary-light);
    letter-spacing: 0.5px;
    margin-bottom: 18px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--border-subtle);
  }

  .peers-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .peer-item {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 14px;
    background: rgba(22, 29, 48, 0.6);
    border-radius: 8px;
    font-size: 12px;
  }

  .peer-name {
    font-weight: 600;
    color: #f8fafc;
  }

  .peer-status {
    color: #34d399;
    font-family: var(--font-mono);
    font-size: 11px;
  }
</style>
