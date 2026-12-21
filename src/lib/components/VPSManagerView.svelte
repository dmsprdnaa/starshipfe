<script lang="ts">
  import { onMount } from 'svelte';
  import { starshipStore } from '../store.svelte';
  import { formatIDR, isVPSTransitioning, type VPSPlan, type VPSTemplate } from '../types';
  import StatusBadge from './StatusBadge.svelte';

  let wizardStep = $state<1 | 2 | 3>(1);
  let selectedPlanId = $state<string>('vps_120');
  let hostname = $state('');
  let template = $state('debian-13');
  let node = $state('belajar-proxmox');
  let cloudInitUser = $state('debian');
  let nameserver = $state('1.1.1.1');
  let sshKeyInput = $state(starshipStore.user?.default_ssh_key || '');
  let payAfterCreate = $state(true);
  let payingVmId = $state<string | null>(null);
  let tickingVmId = $state<string | null>(null);
  let formError = $state('');
  let isPurchasing = $state(false);
  let showBuyForm = $state(true);

  let selectedPlan = $derived<VPSPlan>(
    starshipStore.vpsPlans.find((p) => p.id === selectedPlanId) ?? starshipStore.vpsPlans[0]
  );

  onMount(() => {
    if (!sshKeyInput && starshipStore.user?.default_ssh_key) {
      sshKeyInput = starshipStore.user.default_ssh_key;
    }
    void (async () => {
      await Promise.allSettled([starshipStore.refreshVPSPlans(), starshipStore.refreshVPS()]);
      const defaultTmpl =
        starshipStore.vpsTemplates.find((t) => t.is_default) ?? starshipStore.vpsTemplates[0];
      if (defaultTmpl) {
        selectTemplate(defaultTmpl);
      }
      if (
        !starshipStore.vpsPlans.some((p) => p.id === selectedPlanId) &&
        starshipStore.vpsPlans[0]
      ) {
        selectedPlanId = starshipStore.vpsPlans[0].id;
      }
    })();
  });

  function selectTemplate(tmpl: VPSTemplate) {
    template = tmpl.id;
    cloudInitUser = tmpl.default_user?.trim() || (tmpl.id.startsWith('ubuntu') ? 'ubuntu' : 'debian');
  }

  function fillExampleKey() {
    sshKeyInput =
      'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIExampleDevKeyForLocalTesting starship-dev@local';
  }

  async function copySSHCommand(cmd: string) {
    try {
      await navigator.clipboard.writeText(cmd);
      starshipStore.notify('Perintah SSH disalin ke clipboard.', 'success');
    } catch {
      starshipStore.notify('Gagal menyalin perintah SSH.', 'error');
    }
  }

  async function handlePurchaseSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (isPurchasing || !selectedPlan) return;
    formError = '';

    const keys = sshKeyInput
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (keys.length === 0) {
      wizardStep = 3;
      formError =
        'SSH Public Key wajib diisi pada Cloud-Init (per spec Redis Streams, password plaintext dilarang dikirim di payload stream).';
      return;
    }

    isPurchasing = true;
    const res = await starshipStore.purchaseVPS({
      plan_id: selectedPlan.id,
      name: hostname.trim(),
      template,
      node: node.trim() || 'belajar-proxmox',
      ssh_keys: keys,
      cloud_init_user: cloudInitUser.trim() || 'debian',
      nameserver: nameserver.trim() || '1.1.1.1',
      payment_method: payAfterCreate ? 'postpay' : 'wallet_balance',
      pay_after_create: payAfterCreate
    });
    isPurchasing = false;

    if (res.error) {
      formError = res.error;
      return;
    }

    hostname = '';
    wizardStep = 1;
  }

  async function handlePayUnpaidVM(vpsId: string) {
    if (payingVmId) return;
    payingVmId = vpsId;
    await starshipStore.payVPS(vpsId, 'wallet_balance');
    payingVmId = null;
  }

  async function handleTickVPS(vpsId: string) {
    if (tickingVmId) return;
    tickingVmId = vpsId;
    await starshipStore.tickVPSUsage(vpsId, 1);
    tickingVmId = null;
  }

  function formatTime(iso: string): string {
    try {
      return new Date(iso).toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return iso;
    }
  }
</script>

<div class="space-y-8 panel-enter">
  <!-- Header -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
    <div>
      <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">
        Cloud VPS (Proxmox KVM)
      </h1>
      <p class="text-sm text-neutral-secondary mt-1">
        Beli paket VPS, alokasikan VMID dari Control Plane, dan dispatch command lewat Redis Streams (<code class="font-mono">vps:cmd:{node || 'belajar-proxmox'}</code>).
      </p>
    </div>

    <div class="flex items-center gap-2.5">
      <button
        type="button"
        onclick={() => starshipStore.refreshVPS()}
        disabled={starshipStore.isLoadingVPS}
        class="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer disabled:opacity-50"
      >
        <span class="material-symbols-outlined text-[16px]" aria-hidden="true">refresh</span>
        <span>Refresh VPS</span>
      </button>
      <button
        type="button"
        onclick={() => (showBuyForm = !showBuyForm)}
        class="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover text-white text-xs font-bold shadow-sm cursor-pointer"
      >
        <span class="material-symbols-outlined text-[18px]" aria-hidden="true">
          {showBuyForm ? 'expand_less' : 'add'}
        </span>
        <span>{showBuyForm ? 'Tutup Form Beli VPS' : 'Beli VPS Baru'}</span>
      </button>
    </div>
  </div>

  <!-- Active VPS Instances List -->
  <section class="space-y-4">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-extrabold text-neutral-dark">
        Instance VPS Aktif ({starshipStore.vpsInstances.length})
      </h2>
      {#if starshipStore.healthInfo?.redis}
        <span class="px-3 py-1 rounded-full text-[11px] font-mono font-bold border {starshipStore.healthInfo.redis === 'connected'
          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
          : 'bg-amber-50 text-amber-800 border-amber-200'}">
          Redis Streams: {starshipStore.healthInfo.redis}
        </span>
      {/if}
    </div>

    {#if starshipStore.vpsInstances.length === 0}
      <div class="bg-white rounded-3xl border border-dashed border-neutral-border p-10 text-center space-y-3">
        <div class="w-12 h-12 rounded-2xl bg-brand-red-subtle text-brand-red mx-auto flex items-center justify-center">
          <span class="material-symbols-outlined text-[24px]" aria-hidden="true">dns</span>
        </div>
        <h3 class="text-base font-extrabold text-neutral-dark">Belum ada VPS yang dibeli</h3>
        <p class="text-sm text-neutral-secondary max-w-md mx-auto">
          Pilih salah satu paket VPS di bawah untuk membuat order dan mem-publish perintah <code class="font-mono">vps.create</code> ke Redis Streams.
        </p>
      </div>
    {:else}
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {#each starshipStore.vpsInstances as vm (vm.id)}
          {@const busy = isVPSTransitioning(vm.status)}
          <article class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle space-y-4">
            <div class="flex items-start justify-between gap-3">
              <div>
                <div class="flex flex-wrap items-center gap-2">
                  <h3 class="text-lg font-extrabold text-neutral-dark font-mono">{vm.name}</h3>
                  <span class="px-2 py-0.5 rounded-md bg-neutral-subtle border border-neutral-border text-[11px] font-mono font-bold text-neutral-dark">
                    VMID #{vm.vmid}
                  </span>
                </div>
                <p class="text-xs font-mono text-neutral-secondary mt-1">
                  node <strong class="text-neutral-dark">{vm.node}</strong> • {vm.template}
                </p>
              </div>
              <StatusBadge status={vm.status} />
            </div>

            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                <div class="text-neutral-secondary">vCPU</div>
                <div class="font-mono font-bold text-neutral-dark mt-0.5">{vm.cores} Core</div>
              </div>
              <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                <div class="text-neutral-secondary">RAM</div>
                <div class="font-mono font-bold text-neutral-dark mt-0.5">
                  {vm.memory_mb >= 1024 ? `${(vm.memory_mb / 1024).toFixed(0)} GB` : `${vm.memory_mb} MB`}
                </div>
              </div>
              <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                <div class="text-neutral-secondary">NVMe Disk</div>
                <div class="font-mono font-bold text-neutral-dark mt-0.5">{vm.disk_gb} GB</div>
              </div>
              <div class="p-3 rounded-2xl bg-neutral-subtle border border-neutral-border">
                <div class="text-neutral-secondary">IP Privat</div>
                <div class="font-mono font-bold text-neutral-dark mt-0.5 truncate">
                  {vm.ip_address || 'Menunggu...'}
                </div>
              </div>
            </div>

            {#if vm.ssh_command || (vm.public_host && vm.ssh_port)}
              {@const sshCmd = vm.ssh_command || `ssh ${vm.cloud_init_user || 'debian'}@${vm.public_host} -p ${vm.ssh_port}`}
              <div class="p-3 rounded-2xl bg-slate-900 text-slate-100 text-xs flex flex-wrap items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Akses SSH Publik (DNAT {vm.public_host}:{vm.ssh_port})
                  </div>
                  <code class="font-mono text-emerald-300 break-all">{sshCmd}</code>
                </div>
                <button
                  type="button"
                  onclick={() => copySSHCommand(sshCmd)}
                  class="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-bold cursor-pointer shrink-0"
                >
                  Salin SSH
                </button>
              </div>
            {/if}

            {#if vm.active_job_id || vm.active_step}
              <div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs flex flex-wrap items-center justify-between gap-2">
                <span class="font-semibold text-amber-900">
                  Job aktif: <code class="font-mono">{vm.active_job_id}</code> ({vm.last_action})
                </span>
                <span class="px-2 py-0.5 rounded-full bg-white border border-amber-300 font-mono text-[11px] font-bold text-amber-900">
                  step: {vm.active_step || 'queued'}
                </span>
              </div>
            {/if}

            {#if vm.last_error}
              <div class="p-3 rounded-xl bg-brand-red-subtle border border-red-200 text-xs font-mono text-red-900 break-words">
                {vm.last_error}
              </div>
            {/if}

            <div class="text-[11px] font-mono text-neutral-secondary flex flex-wrap gap-x-4 gap-y-1">
              <span>ciuser: <strong class="text-neutral-dark">{vm.cloud_init_user || 'debian'}</strong></span>
              <span>dns: <strong class="text-neutral-dark">{vm.nameserver || '1.1.1.1'}</strong></span>
              {#if vm.hourly_rate_idr}
                <span>
                  PAYG: <strong class="text-neutral-dark">{formatIDR(vm.hourly_rate_idr)}/jam</strong>
                  • {formatIDR(vm.current_spend_idr ?? 0)} / {formatIDR(vm.monthly_cap_idr ?? vm.price_idr)} ({vm.hours_billed ?? 0} jam)
                </span>
              {/if}
            </div>

            {#if vm.status === 'pending_payment' || vm.payment_status === 'unpaid'}
              <div class="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div class="text-xs font-extrabold text-amber-950">Menunggu Pembayaran VM/VPS</div>
                    <p class="text-[11px] text-amber-800">
                      Selesaikan pembayaran {formatIDR(vm.price_idr)} dari Saldo Wallet ({formatIDR(starshipStore.walletBalance)}) untuk mengirim job <code class="font-mono">vps.create</code> ke Redis Streams.
                    </p>
                  </div>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={payingVmId === vm.id}
                    onclick={() => handlePayUnpaidVM(vm.id)}
                    class="px-4 py-2 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {payingVmId === vm.id ? 'Memproses...' : `Bayar Saldo ${formatIDR(vm.price_idr)} & Provision`}
                  </button>
                </div>
              </div>
            {/if}

            <div class="pt-3 border-t border-neutral-border flex flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-2">
                <span class="text-xs font-bold text-neutral-dark font-mono tabular-nums">
                  {formatIDR(vm.price_idr)}/bln
                </span>
                {#if (vm.hourly_rate_idr ?? 0) > 0 && vm.status !== 'pending_payment'}
                  <button
                    type="button"
                    disabled={tickingVmId === vm.id}
                    onclick={() => handleTickVPS(vm.id)}
                    class="px-2 py-0.5 rounded-lg border border-neutral-border bg-neutral-subtle hover:border-brand-red text-[10px] font-bold text-neutral-dark cursor-pointer disabled:opacity-50"
                  >
                    {tickingVmId === vm.id ? '...' : '+1 Jam Tick'}
                  </button>
                {/if}
              </div>

              <div class="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={busy || vm.status === 'running' || vm.status === 'pending_payment'}
                  onclick={() => starshipStore.vpsAction(vm.id, 'start')}
                  class="px-3 py-1.5 rounded-xl border border-neutral-border bg-white hover:bg-emerald-50 hover:border-emerald-300 disabled:opacity-45 text-xs font-bold text-neutral-dark cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  Start
                </button>
                <button
                  type="button"
                  disabled={busy || vm.status === 'stopped' || vm.status === 'pending_payment'}
                  onclick={() => starshipStore.vpsAction(vm.id, 'stop')}
                  class="px-3 py-1.5 rounded-xl border border-neutral-border bg-white hover:bg-amber-50 hover:border-amber-300 disabled:opacity-45 text-xs font-bold text-neutral-dark cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  Stop
                </button>
                <button
                  type="button"
                  disabled={busy || vm.status !== 'running'}
                  onclick={() => starshipStore.vpsAction(vm.id, 'reboot')}
                  class="px-3 py-1.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle disabled:opacity-45 text-xs font-bold text-neutral-dark cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  Reboot
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onclick={() => starshipStore.deleteVPS(vm.id)}
                  class="px-3 py-1.5 rounded-xl border border-red-200 bg-brand-red-subtle hover:bg-red-100 disabled:opacity-45 text-xs font-bold text-red-800 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  Hapus
                </button>
              </div>
            </div>
          </article>
        {/each}
      </div>
    {/if}
  </section>

  <!-- 3-Step Add VM / VPS Wizard -->
  {#if showBuyForm}
    <section class="bg-white rounded-3xl border border-neutral-border p-6 sm:p-8 shadow-subtle space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 class="text-xl font-extrabold text-neutral-dark">Tambah VM / Cloud VPS Baru</h2>
          <p class="text-xs sm:text-sm text-neutral-secondary mt-1">
            Ikuti 3 langkah berikut: pilih spesifikasi, pilih image OS, lalu atur Cloud-Init. Pembayaran bisa dilakukan setelah tambah VM/VPS.
          </p>
        </div>

        <div class="flex items-center gap-1.5 bg-neutral-muted p-1 rounded-2xl border border-neutral-border" role="tablist" aria-label="Langkah pembuatan VM">
          {#each [
            { step: 1, label: '1. Spesifikasi' },
            { step: 2, label: '2. Pilih Image' },
            { step: 3, label: '3. Cloud-Init' }
          ] as s (s.step)}
            <button
              type="button"
              role="tab"
              aria-selected={wizardStep === s.step}
              onclick={() => (wizardStep = s.step as 1 | 2 | 3)}
              class="px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer {wizardStep === s.step
                ? 'bg-white text-neutral-dark shadow-sm'
                : 'text-neutral-secondary hover:text-neutral-dark'}"
            >
              {s.label}
            </button>
          {/each}
        </div>
      </div>

      {#if formError}
        <div role="alert" class="p-3.5 rounded-2xl bg-brand-red-subtle border border-red-200 text-xs font-semibold text-red-800 flex items-start gap-2.5">
          <span class="material-symbols-outlined text-[18px] flex-shrink-0" aria-hidden="true">error</span>
          <span>{formError}</span>
        </div>
      {/if}

      <form onsubmit={handlePurchaseSubmit} class="space-y-6" novalidate>
        {#if wizardStep === 1}
          <!-- Step 1: Spesifikasi VM & Target Node -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" role="radiogroup" aria-label="Pilih paket VPS">
            {#each starshipStore.vpsPlans as plan (plan.id)}
              <button
                type="button"
                role="radio"
                aria-checked={selectedPlanId === plan.id}
                onclick={() => (selectedPlanId = plan.id)}
                class="text-left p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-4 relative {selectedPlanId === plan.id
                  ? 'border-brand-red bg-brand-red-subtle/25 shadow-subtle'
                  : 'border-neutral-border bg-white hover:border-slate-300'}"
              >
                {#if plan.popular}
                  <span class="absolute -top-2.5 right-4 px-2.5 py-0.5 rounded-full bg-brand-red text-white text-[10px] font-bold uppercase tracking-wider">
                    Populer
                  </span>
                {/if}
                <div>
                  <div class="text-sm font-extrabold text-neutral-dark">{plan.name}</div>
                  <div class="mt-2 flex items-baseline gap-1">
                    <span class="text-xl font-extrabold text-neutral-dark font-mono tabular-nums">{formatIDR(plan.price_idr)}</span>
                    <span class="text-[11px] text-neutral-secondary">/bln</span>
                  </div>
                  {#if plan.hourly_rate_idr}
                    <div class="text-[11px] font-mono font-bold text-emerald-700 mt-0.5">
                      PAYG {formatIDR(plan.hourly_rate_idr)}/jam
                    </div>
                  {/if}
                  <p class="mt-2 text-xs text-neutral-secondary leading-relaxed">{plan.description}</p>
                </div>

                <div class="pt-3 border-t border-neutral-border space-y-1 text-xs font-mono text-neutral-dark">
                  <div>{plan.cores} vCPU • {plan.memory_mb >= 1024 ? `${Number((plan.memory_mb / 1024).toFixed(1))} GB` : `${plan.memory_mb} MB`} RAM</div>
                  <div>{plan.disk_gb} GB NVMe • {plan.bandwidth_tb} TB BW</div>
                </div>
              </button>
            {/each}
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-neutral-border">
            <div>
              <label for="vps-hostname" class="block text-xs font-bold text-neutral-dark mb-1.5">Hostname VM</label>
              <input
                id="vps-hostname"
                type="text"
                bind:value={hostname}
                placeholder="otomatis vm-<vmid> jika kosong"
                class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
              />
            </div>

            <div>
              <label for="vps-node" class="block text-xs font-bold text-neutral-dark mb-1.5">Target Proxmox Node</label>
              <input
                id="vps-node"
                type="text"
                bind:value={node}
                placeholder="belajar-proxmox"
                class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
              />
            </div>
          </div>

          <div class="flex justify-end">
            <button
              type="button"
              onclick={() => (wizardStep = 2)}
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-dark hover:bg-brand-red text-white text-xs font-bold cursor-pointer"
            >
              <span>Lanjut ke Pilih Image</span>
              <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
            </button>
          </div>
        {:else if wizardStep === 2}
          <!-- Step 2: Pilih Image (Dinamis dari Proxmox Templates) -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4" role="radiogroup" aria-label="Pilih OS Image">
            {#each starshipStore.vpsTemplates as tmpl (tmpl.id)}
              <button
                type="button"
                role="radio"
                aria-checked={template === tmpl.id}
                onclick={() => selectTemplate(tmpl)}
                class="p-5 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-2 {template === tmpl.id
                  ? 'border-brand-red bg-brand-red-subtle/25 shadow-subtle'
                  : 'border-neutral-border bg-white hover:border-slate-300'}"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="text-base font-extrabold text-neutral-dark">{tmpl.label}</span>
                  <span class="px-2.5 py-0.5 rounded-full bg-neutral-subtle border border-neutral-border font-mono text-[11px] font-bold text-neutral-dark">
                    Template #{tmpl.template_id}
                  </span>
                </div>
                <p class="text-xs text-neutral-secondary">
                  Cloud-Init user default: <code class="font-mono text-neutral-dark">{tmpl.default_user || 'debian'}</code> • OpenSSH &amp; qemu-guest-agent siap pakai.
                </p>
              </button>
            {/each}
          </div>

          <div class="flex justify-between">
            <button
              type="button"
              onclick={() => (wizardStep = 1)}
              class="px-4 py-2.5 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
            >
              ← Kembali ke Spesifikasi
            </button>
            <button
              type="button"
              onclick={() => (wizardStep = 3)}
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-neutral-dark hover:bg-brand-red text-white text-xs font-bold cursor-pointer"
            >
              <span>Lanjut ke Konfigurasi Cloud-Init</span>
              <span class="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
            </button>
          </div>
        {:else}
          <!-- Step 3: Konfigurasi Cloud-Init & Summary -->
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div class="lg:col-span-7 space-y-4">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="vps-ciuser" class="block text-xs font-bold text-neutral-dark mb-1.5">Cloud-Init User</label>
                  <input
                    id="vps-ciuser"
                    type="text"
                    bind:value={cloudInitUser}
                    placeholder="debian"
                    class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark"
                  />
                </div>
                <div>
                  <label for="vps-dns" class="block text-xs font-bold text-neutral-dark mb-1.5">Nameserver DNS</label>
                  <input
                    id="vps-dns"
                    type="text"
                    bind:value={nameserver}
                    placeholder="1.1.1.1"
                    class="w-full px-3.5 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark"
                  />
                </div>
              </div>
              <p class="text-[11px] text-neutral-secondary bg-neutral-subtle border border-neutral-border rounded-xl px-3 py-2">
                IP privat statis &amp; port SSH publik DNAT (<code class="font-mono">ssh_port</code>) dialokasikan otomatis oleh worker saat provisioning.
              </p>

              <div>
                <div class="flex items-center justify-between gap-2 mb-1.5">
                  <label for="vps-ssh-key" class="block text-xs font-bold text-neutral-dark">SSH Public Key (Wajib Cloud-Init)</label>
                  <button
                    type="button"
                    onclick={fillExampleKey}
                    class="text-[11px] font-bold text-brand-red hover:underline cursor-pointer"
                  >
                    Isi contoh SSH key dev
                  </button>
                </div>
                <textarea
                  id="vps-ssh-key"
                  rows="3"
                  bind:value={sshKeyInput}
                  placeholder="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI... user@laptop"
                  class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
                ></textarea>
                <p class="mt-1 text-[11px] text-neutral-secondary">
                  Demi keamanan Redis Streams, password plaintext tidak pernah dikirim via stream — autentikasi VM hanya lewat SSH key.
                </p>
              </div>

              <div class="p-4 rounded-2xl bg-neutral-subtle border border-neutral-border space-y-2.5">
                <label class="flex items-center gap-2.5 text-xs font-bold text-neutral-dark cursor-pointer">
                  <input
                    type="checkbox"
                    bind:checked={payAfterCreate}
                    class="w-4 h-4 rounded accent-brand-red"
                  />
                  <span>Bayar setelah tambah VM/VPS (simpan dulu sebagai Pending Payment)</span>
                </label>

                {#if !payAfterCreate}
                  <div class="pt-1 text-xs text-neutral-secondary font-medium">
                    Pembayaran langsung memotong <strong class="text-neutral-dark">Saldo Wallet</strong> ({formatIDR(starshipStore.walletBalance)}).
                  </div>
                {/if}
              </div>

              <div>
                <button
                  type="button"
                  onclick={() => (wizardStep = 2)}
                  class="px-4 py-2 rounded-xl border border-neutral-border bg-white hover:bg-neutral-subtle text-xs font-bold text-neutral-dark cursor-pointer"
                >
                  ← Kembali ke Pilih Image
                </button>
              </div>
            </div>

            <!-- Summary Card -->
            <div class="lg:col-span-5 rounded-2xl bg-neutral-subtle border border-neutral-border p-5 space-y-4">
              <h3 class="text-sm font-extrabold text-neutral-dark">Ringkasan Tambah VM / VPS</h3>

              {#if selectedPlan}
                <div class="space-y-2 text-xs">
                  <div class="flex justify-between">
                    <span class="text-neutral-secondary">Paket Dipilih</span>
                    <span class="font-bold text-neutral-dark">{selectedPlan.name}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-secondary">OS Image</span>
                    <span class="font-mono text-neutral-dark">{template}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-secondary">Cloud-Init</span>
                    <span class="font-mono text-neutral-dark">{cloudInitUser} • IP Otomatis • {nameserver}</span>
                  </div>
                  <div class="flex justify-between">
                    <span class="text-neutral-secondary">Komputasi</span>
                    <span class="font-mono text-neutral-dark">
                      {selectedPlan.cores} vCPU • {selectedPlan.memory_mb >= 1024 ? `${Number((selectedPlan.memory_mb / 1024).toFixed(1))} GB` : `${selectedPlan.memory_mb} MB`} • {selectedPlan.disk_gb} GB
                    </span>
                  </div>
                  <div class="pt-3 border-t border-neutral-border flex items-baseline justify-between">
                    <span class="font-bold text-neutral-dark">Tagihan / Bulan</span>
                    <span class="text-xl font-extrabold text-brand-red font-mono tabular-nums">
                      {formatIDR(selectedPlan.price_idr)}
                    </span>
                  </div>
                </div>
              {/if}

              <button
                type="submit"
                disabled={isPurchasing}
                class="w-full py-3.5 rounded-2xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-60 text-white text-sm font-bold shadow-md shadow-brand-red/20 transition-colors cursor-pointer"
              >
                {isPurchasing
                  ? 'Memproses Order VM...'
                  : payAfterCreate
                    ? 'Tambah VM (Bayar Nanti)'
                    : 'Bayar Saldo & Provision VPS'}
              </button>
            </div>
          </div>
        {/if}
      </form>
    </section>
  {/if}

  <!-- Orders History -->
  {#if starshipStore.vpsOrders.length > 0}
    <section class="bg-white rounded-3xl border border-neutral-border shadow-subtle overflow-hidden">
      <div class="px-6 py-4 border-b border-neutral-border flex items-center justify-between">
        <h2 class="text-base font-extrabold text-neutral-dark">Riwayat Pembelian VPS</h2>
        <span class="text-xs font-mono text-neutral-secondary">{starshipStore.vpsOrders.length} transaksi</span>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[680px] text-left border-collapse text-xs">
          <thead>
            <tr class="bg-neutral-subtle text-neutral-secondary font-bold border-b border-neutral-border">
              <th class="py-3 px-5 whitespace-nowrap">Order ID</th>
              <th class="py-3 px-5 whitespace-nowrap">Paket</th>
              <th class="py-3 px-5 whitespace-nowrap">Metode</th>
              <th class="py-3 px-5 whitespace-nowrap">Nominal</th>
              <th class="py-3 px-5 whitespace-nowrap">Status</th>
              <th class="py-3 px-5 whitespace-nowrap">Tanggal</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-neutral-border">
            {#each starshipStore.vpsOrders as ord (ord.id)}
              <tr class="hover:bg-neutral-subtle/60">
                <td class="py-3 px-5 font-mono text-neutral-dark whitespace-nowrap">{ord.id}</td>
                <td class="py-3 px-5 font-bold uppercase text-neutral-dark whitespace-nowrap">{ord.plan_id}</td>
                <td class="py-3 px-5 font-mono text-neutral-secondary whitespace-nowrap">{ord.payment_method}</td>
                <td class="py-3 px-5 font-mono font-bold text-neutral-dark tabular-nums whitespace-nowrap">{formatIDR(ord.amount_idr)}</td>
                <td class="py-3 px-5 whitespace-nowrap">
                  <span class="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[11px] font-bold uppercase whitespace-nowrap">
                    {ord.payment_status}
                  </span>
                </td>
                <td class="py-3 px-5 text-neutral-secondary tabular-nums whitespace-nowrap">{formatTime(ord.created_at)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </section>
  {/if}
</div>
