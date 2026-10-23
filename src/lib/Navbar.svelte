<script lang="ts">
  let isMobileMenuOpen = $state(false);

  function toggleMenu() {
    isMobileMenuOpen = !isMobileMenuOpen;
  }
</script>

<nav class="navbar">
  <div class="container nav-container">
    <div class="nav-left">
      <a href="/" class="brand">
        <div class="brand-logo">
          <svg viewBox="0 0 24 24" fill="none" class="flame-icon">
            <path d="M12 2C8.5 6 6 9.5 6 13C6 16.31 8.69 19 12 19C15.31 19 18 16.31 18 13C18 10.5 16.5 8 15 6.5C14.5 9 13 10.5 11 11C11.5 8.5 13 6 12 2Z" fill="url(#flameGrad)" />
            <defs>
              <linearGradient id="flameGrad" x1="6" y1="2" x2="18" y2="19" gradientUnits="userSpaceOnUse">
                <stop stop-color="#c084fc" />
                <stop offset="0.5" stop-color="#8b5cf6" />
                <stop offset="1" stop-color="#6d28d9" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <span class="brand-name">STARSHIP<span class="brand-highlight">CLOUD</span></span>
      </a>

      <div class="uptime-badge">
        <span class="pulse-dot"></span>
        <span>Jakarta DC • 99.9% Online</span>
      </div>
    </div>

    <!-- Desktop Menu -->
    <div class="nav-links">
      <a href="#paket" class="nav-link">Paket VPS</a>
      <a href="#fitur" class="nav-link">Fitur Unggulan</a>
      <a href="#os" class="nav-link">Pilihan OS</a>
      <a href="#datacenter" class="nav-link">Data Center</a>
      <a href="#faq" class="nav-link">FAQ</a>
    </div>

    <div class="nav-actions">
      <a href="#paket" class="btn-portal">Masuk Portal</a>
      <a href="#paket" class="btn-deploy">Deploy VPS</a>
    </div>

    <!-- Mobile Hamburger Button -->
    <button class="mobile-toggle" onclick={toggleMenu} aria-label="Toggle menu">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" class="w-6 h-6">
        {#if isMobileMenuOpen}
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
        {:else}
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
        {/if}
      </svg>
    </button>
  </div>

  <!-- Mobile Dropdown -->
  {#if isMobileMenuOpen}
    <!-- Backdrop -->
    <button
      type="button"
      class="mobile-backdrop"
      onclick={() => isMobileMenuOpen = false}
      aria-label="Close menu"
    ></button>
    
    <!-- Menu Panel -->
    <div class="mobile-menu">
      <div class="mobile-menu-inner">
        <a href="#paket" class="mobile-link" onclick={() => isMobileMenuOpen = false}>
          <span class="material-symbols-outlined mobile-link-icon">deployed_code</span>
          <span>Paket VPS</span>
        </a>
        <a href="#fitur" class="mobile-link" onclick={() => isMobileMenuOpen = false}>
          <span class="material-symbols-outlined mobile-link-icon">bolt</span>
          <span>Fitur Unggulan</span>
        </a>
        <a href="#os" class="mobile-link" onclick={() => isMobileMenuOpen = false}>
          <span class="material-symbols-outlined mobile-link-icon">terminal</span>
          <span>Pilihan OS</span>
        </a>
        <a href="#datacenter" class="mobile-link" onclick={() => isMobileMenuOpen = false}>
          <span class="material-symbols-outlined mobile-link-icon">dns</span>
          <span>Data Center</span>
        </a>
        <a href="#faq" class="mobile-link" onclick={() => isMobileMenuOpen = false}>
          <span class="material-symbols-outlined mobile-link-icon">help</span>
          <span>FAQ</span>
        </a>
      </div>
      <div class="mobile-actions">
        <a href="#paket" class="btn-portal full" onclick={() => isMobileMenuOpen = false}>Masuk Portal</a>
        <a href="#paket" class="btn-deploy full" onclick={() => isMobileMenuOpen = false}>Deploy VPS</a>
      </div>
    </div>
  {/if}
</nav>

<style>
  .navbar {
    position: sticky;
    top: 0;
    z-index: 100;
    background: rgba(7, 9, 14, 0.85);
    backdrop-filter: blur(14px);
    border-bottom: 1px solid var(--border-subtle);
  }

  .nav-container {
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 72px;
  }

  .nav-left {
    display: flex;
    align-items: center;
    gap: 16px;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    text-decoration: none;
  }

  .brand-logo {
    width: 36px;
    height: 36px;
    background: rgba(139, 92, 246, 0.15);
    border: 1px solid rgba(139, 92, 246, 0.35);
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    box-shadow: 0 0 15px rgba(139, 92, 246, 0.3);
  }

  .flame-icon {
    width: 24px;
    height: 24px;
  }

  .brand-name {
    font-size: 1.15rem;
    font-weight: 800;
    color: #ffffff;
    letter-spacing: -0.3px;
  }

  .brand-highlight {
    color: var(--primary);
    margin-left: 3px;
  }

  .uptime-badge {
    display: flex;
    align-items: center;
    gap: 6px;
    background: rgba(16, 185, 129, 0.1);
    border: 1px solid rgba(16, 185, 129, 0.25);
    color: #34d399;
    font-size: 11px;
    font-weight: 600;
    padding: 3px 10px;
    border-radius: 9999px;
  }

  @media (max-width: 860px) {
    .uptime-badge {
      display: none;
    }
  }

  .pulse-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #34d399;
    box-shadow: 0 0 8px #34d399;
    animation: pulse 1.6s infinite;
  }

  @keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.4; }
  }

  .nav-links {
    display: flex;
    align-items: center;
    gap: 28px;
  }

  @media (max-width: 900px) {
    .nav-links {
      display: none;
    }
  }

  .nav-link {
    color: var(--text-secondary);
    text-decoration: none;
    font-size: 14px;
    font-weight: 500;
    transition: color 0.2s;
  }

  .nav-link:hover {
    color: var(--primary-light);
  }

  .nav-actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  @media (max-width: 900px) {
    .nav-actions {
      display: none;
    }
  }

  .btn-portal {
    color: var(--text-main);
    text-decoration: none;
    font-size: 13px;
    font-weight: 600;
    padding: 8px 16px;
    border-radius: 8px;
    transition: all 0.2s;
  }

  .btn-portal:hover {
    background: rgba(255, 255, 255, 0.05);
    color: var(--primary-light);
  }

  .btn-deploy {
    background: linear-gradient(135deg, #8b5cf6 0%, #7c3aed 100%);
    color: #ffffff;
    text-decoration: none;
    font-size: 13px;
    font-weight: 600;
    padding: 9px 20px;
    border-radius: 8px;
    box-shadow: 0 2px 14px var(--flame-glow);
    transition: all 0.2s ease;
  }

  .btn-deploy:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 20px rgba(139, 92, 246, 0.6);
  }

  .mobile-toggle {
    display: none;
    background: transparent;
    border: none;
    color: var(--text-main);
    cursor: pointer;
    padding: 6px;
  }

  @media (max-width: 900px) {
    .mobile-toggle {
      display: block;
    }
  }

  .w-6 {
    width: 24px;
    height: 24px;
  }

  /* ====== Mobile Menu Overlay ====== */
  .mobile-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    z-index: 98;
    border: none;
    cursor: default;
  }

  .mobile-menu {
    position: fixed;
    top: 72px;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 99;
    background: #0b0f19;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    padding: 20px 24px 32px;
    overflow-y: auto;
    animation: slideDown 0.25s ease-out;
  }

  @keyframes slideDown {
    from {
      opacity: 0;
      transform: translateY(-12px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  .mobile-menu-inner {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .mobile-link {
    color: var(--text-main, #e2e8f0);
    text-decoration: none;
    font-size: 16px;
    font-weight: 500;
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 14px 16px;
    border-radius: 14px;
    transition: all 0.15s ease;
  }

  .mobile-link:hover,
  .mobile-link:active {
    background: rgba(139, 92, 246, 0.12);
    color: #c4b5fd;
  }

  .mobile-link-icon {
    font-size: 22px;
    color: #8b5cf6;
    flex-shrink: 0;
  }

  .mobile-actions {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding-top: 20px;
    border-top: 1px solid rgba(255, 255, 255, 0.08);
    margin-top: 16px;
  }

  .full {
    width: 100%;
    text-align: center;
    padding: 14px 20px;
    border-radius: 12px;
    font-size: 15px;
    font-weight: 700;
  }
</style>
