<script lang="ts">
  interface Props {
    selectedPackage: any;
    onClose: () => void;
  }

  let { selectedPackage, onClose }: Props = $props();

  let selectedOS = $state('ubuntu-24');
  let hostname = $state('vps-production');
  let selectedCycle = $state('monthly');

  $effect(() => {
    if (selectedPackage) {
      selectedCycle = selectedPackage.isAnnual ? 'annual' : 'monthly';
    }
  });

  let price = $derived(
    selectedCycle === 'annual'
      ? selectedPackage?.annualPrice * 12
      : selectedPackage?.monthlyPrice
  );

  function formatIDR(amount: number) {
    return new Intl.NumberFormat('id-ID').format(amount);
  }

  function handleDeploy() {
    alert(`Konfigurasi siap! Anda akan diarahkan ke portal pembayaran untuk paket ${selectedPackage.name} dengan OS ${selectedOS} seharga Rp${formatIDR(price)}.`);
    onClose();
  }
</script>

<div class="modal-backdrop" role="dialog" aria-modal="true" tabindex="-1">
  <button class="backdrop-btn" onclick={onClose} aria-label="Close modal backdrop"></button>
  
  <div class="modal-card">
    <div class="modal-header">
      <div>
        <span class="modal-tag">KONFIGURASI DEPLOY INSTAN</span>
        <h3 class="modal-title">Luncurkan {selectedPackage.name}</h3>
      </div>
      <button class="modal-close" onclick={onClose} aria-label="Close modal">✕</button>
    </div>

    <div class="modal-body">
      <div class="modal-section">
        <span class="modal-label">1. SIKLUS PENAGIHAN</span>
        <div class="cycle-picker">
          <button 
            type="button"
            class="c-pick {selectedCycle === 'monthly' ? 'active' : ''}" 
            onclick={() => selectedCycle = 'monthly'}
          >
            <span>Bulanan</span>
            <strong>Rp{formatIDR(selectedPackage.monthlyPrice)}/bln</strong>
          </button>
          <button 
            type="button"
            class="c-pick {selectedCycle === 'annual' ? 'active' : ''}" 
            onclick={() => selectedCycle = 'annual'}
          >
            <span>Tahunan (Hemat 20%)</span>
            <strong>Rp{formatIDR(selectedPackage.annualPrice * 12)}/thn</strong>
          </button>
        </div>
      </div>

      <div class="modal-section">
        <label for="os-select-box" class="modal-label">2. PILIH SISTEM OPERASI</label>
        <select id="os-select-box" class="os-select" bind:value={selectedOS}>
          <option value="ubuntu-24">Ubuntu 24.04 LTS (Rekomendasi)</option>
          <option value="ubuntu-22">Ubuntu 22.04 LTS</option>
          <option value="debian-12">Debian 12 Bookworm</option>
          <option value="almalinux-9">AlmaLinux 9.4 (cPanel Ready)</option>
          <option value="windows-2022">Windows Server 2022 Datacenter</option>
          <option value="mikrotik-chr">Mikrotik CHR RouterOS v7</option>
          <option value="docker">Docker CE + Portainer (1-Click)</option>
        </select>
      </div>

      <div class="modal-section">
        <label for="hostname-input-box" class="modal-label">3. HOSTNAME SERVER</label>
        <input id="hostname-input-box" type="text" class="hostname-input" bind:value={hostname} placeholder="misal: web-production-01" />
      </div>

      <div class="modal-summary">
        <div class="sum-row">
          <span>Spesifikasi:</span>
          <span>{selectedPackage.cpu} • {selectedPackage.ram} RAM • {selectedPackage.storage}</span>
        </div>
        <div class="sum-row">
          <span>IP Publik:</span>
          <span class="text-green">1x Dedicated IPv4 Gratis</span>
        </div>
        <div class="sum-row total">
          <span>Total Pembayaran:</span>
          <span class="price-val">Rp{formatIDR(price)}</span>
        </div>
      </div>

      <button type="button" class="btn-primary full-btn" onclick={handleDeploy}>
        Lanjut ke Portal Pembayaran (QRIS/VA)
      </button>
    </div>
  </div>
</div>

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    z-index: 200;
    background: rgba(4, 6, 12, 0.85);
    backdrop-filter: blur(10px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    animation: fadeIn 0.2s ease;
  }

  .backdrop-btn {
    position: absolute;
    inset: 0;
    background: transparent;
    border: none;
    cursor: pointer;
  }

  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  .modal-card {
    background: #0f1422;
    border: 1px solid rgba(139, 92, 246, 0.45);
    border-radius: 18px;
    max-width: 500px;
    width: 100%;
    padding: 28px;
    box-shadow: 0 25px 60px rgba(0, 0, 0, 0.8), 0 0 30px rgba(139, 92, 246, 0.25);
    position: relative;
    z-index: 10;
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 20px;
    padding-bottom: 14px;
    border-bottom: 1px solid var(--border-subtle);
  }

  .modal-tag {
    font-size: 10px;
    font-weight: 800;
    color: var(--primary-light);
    letter-spacing: 1px;
  }

  .modal-title {
    font-size: 1.4rem;
    font-weight: 800;
    color: #ffffff;
    margin-top: 2px;
  }

  .modal-close {
    background: transparent;
    border: none;
    color: var(--text-muted);
    font-size: 18px;
    cursor: pointer;
  }

  .modal-close:hover {
    color: #ffffff;
  }

  .modal-body {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .modal-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .modal-label {
    font-size: 11px;
    font-weight: 700;
    color: var(--text-muted);
    letter-spacing: 0.5px;
  }

  .cycle-picker {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }

  .c-pick {
    background: rgba(22, 29, 48, 0.6);
    border: 1px solid var(--border-subtle);
    border-radius: 8px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    cursor: pointer;
    text-align: left;
    color: var(--text-secondary);
    font-size: 12px;
  }

  .c-pick strong {
    color: #ffffff;
    margin-top: 4px;
  }

  .c-pick.active {
    background: rgba(139, 92, 246, 0.15);
    border-color: var(--primary);
  }

  .os-select, .hostname-input {
    background: rgba(22, 29, 48, 0.8);
    border: 1px solid var(--border-subtle);
    border-radius: 8px;
    padding: 10px 14px;
    color: #ffffff;
    font-size: 13px;
    outline: none;
  }

  .os-select:focus, .hostname-input:focus {
    border-color: var(--primary);
  }

  .modal-summary {
    background: rgba(10, 14, 24, 0.7);
    border-radius: 10px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    font-size: 12px;
  }

  .sum-row {
    display: flex;
    justify-content: space-between;
    color: var(--text-secondary);
  }

  .sum-row.total {
    border-top: 1px solid var(--border-subtle);
    padding-top: 8px;
    font-weight: 700;
    color: #ffffff;
    font-size: 14px;
  }

  .price-val {
    color: var(--primary-light);
    font-family: var(--font-mono);
  }

  .full-btn {
    width: 100%;
    padding: 14px;
    font-size: 14px;
  }
</style>
