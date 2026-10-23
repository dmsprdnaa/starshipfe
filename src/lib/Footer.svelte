<footer class="footer">
  <div class="container footer-content">
    <div class="footer-top">
      <div class="footer-brand-col">
        <div class="brand">
          <span class="brand-name">STARSHIP<span class="brand-highlight">CLOUD</span></span>
        </div>
        <p class="footer-about">
          Penyedia Cloud VPS Indonesia berkecepatan tinggi dengan data center Tier-3 Jakarta dan harga terjangkau untuk kebutuhan personal hingga enterprise.
        </p>
        <div class="payment-methods">
          <span class="pay-label">METODE PEMBAYARAN:</span>
          <div class="pay-tags">
            <span class="pay-pill">QRIS</span>
            <span class="pay-pill">BCA</span>
            <span class="pay-pill">Mandiri</span>
            <span class="pay-pill">BNI</span>
            <span class="pay-pill">BRI</span>
            <span class="pay-pill">GoPay</span>
            <span class="pay-pill">OVO</span>
          </div>
        </div>
      </div>

      <div class="footer-col">
        <h4 class="footer-heading">Layanan</h4>
        <ul class="footer-links">
          <li><a href="#paket">VPS KVM Indonesia</a></li>
          <li><a href="#paket">Cloud Server NVMe</a></li>
          <li><a href="#os">Windows Server RDP</a></li>
          <li><a href="#os">Mikrotik CHR Router</a></li>
          <li><a href="#paket">Anti-DDoS Protection</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <h4 class="footer-heading">Navigasi</h4>
        <ul class="footer-links">
          <li><a href="#paket">Paket & Harga</a></li>
          <li><a href="#fitur">Fitur Unggulan</a></li>
          <li><a href="#os">Pilihan Sistem Operasi</a></li>
          <li><a href="#datacenter">Data Center Jakarta</a></li>
          <li><a href="#faq">FAQ</a></li>
        </ul>
      </div>

      <div class="footer-col">
        <h4 class="footer-heading">Dukungan</h4>
        <ul class="footer-links">
          <li><a href="#paket">Portal Klien</a></li>
          <li><a href="#faq">Dokumentasi & API</a></li>
          <li><a href="#datacenter">Status Jaringan (Uptime)</a></li>
          <li><a href="#faq">WhatsApp Support 24/7</a></li>
          <li><a href="#faq">Kebijakan Privasi</a></li>
        </ul>
      </div>
    </div>

    <div class="footer-bottom">
      <p>&copy; {new Date().getFullYear()} Starship Cloud Indonesia. Hak Cipta Dilindungi.</p>
      <div class="dc-loc">
        <span>Lokasi Server: Cyber Building, Jakarta Selatan</span>
      </div>
    </div>
  </div>
</footer>

<style>
  .footer {
    background: #05070b;
    border-top: 1px solid var(--border-subtle);
    padding: 60px 0 30px;
  }

  .footer-top {
    display: grid;
    grid-template-columns: 1.8fr 1fr 1fr 1fr;
    gap: 40px;
    margin-bottom: 48px;
  }

  @media (max-width: 900px) {
    .footer-top {
      grid-template-columns: 1fr 1fr;
    }
  }

  @media (max-width: 580px) {
    .footer-top {
      grid-template-columns: 1fr;
    }
  }

  .brand-name {
    font-size: 1.25rem;
    font-weight: 800;
    color: #ffffff;
  }

  .brand-highlight {
    color: var(--primary);
  }

  .footer-about {
    font-size: 13px;
    color: var(--text-muted);
    margin: 14px 0 20px;
    line-height: 1.6;
    max-width: 320px;
  }

  .payment-methods {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .pay-label {
    font-size: 10px;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.8px;
  }

  .pay-tags {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .pay-pill {
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
    color: #cbd5e1;
    font-size: 10.5px;
    padding: 3px 8px;
    border-radius: 4px;
    font-weight: 600;
  }

  .footer-heading {
    font-size: 14px;
    font-weight: 700;
    color: #ffffff;
    margin-bottom: 16px;
    letter-spacing: 0.2px;
  }

  .footer-links {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .footer-links a {
    color: var(--text-secondary);
    text-decoration: none;
    font-size: 13px;
    transition: color 0.2s;
  }

  .footer-links a:hover {
    color: var(--primary-light);
  }

  .footer-bottom {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-top: 1px solid rgba(255, 255, 255, 0.05);
    padding-top: 24px;
    font-size: 12px;
    color: var(--text-muted);
    flex-wrap: wrap;
    gap: 12px;
  }
</style>
