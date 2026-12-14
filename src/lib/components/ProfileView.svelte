<script lang="ts">
  import { starshipStore } from '../store.svelte';
  import { formatIDR, getUserInitials } from '../types';

  let name = $state('');
  let avatarUrl = $state('');
  let defaultSshKey = $state('');
  let currentPassword = $state('');
  let newPassword = $state('');
  let isSavingProfile = $state(false);
  let isSavingPassword = $state(false);
  let passwordError = $state('');
  let syncedUserKey = '';

  $effect(() => {
    const u = starshipStore.user;
    if (u && `${u.id}:${u.updated_at}` !== syncedUserKey) {
      syncedUserKey = `${u.id}:${u.updated_at}`;
      name = u.name || '';
      avatarUrl = u.avatar_url || '';
      defaultSshKey = u.default_ssh_key || '';
    }
  });

  async function handleSaveProfile(e: SubmitEvent) {
    e.preventDefault();
    if (isSavingProfile) return;
    isSavingProfile = true;
    await starshipStore.updateProfile({
      name: name.trim(),
      avatar_url: avatarUrl.trim(),
      default_ssh_key: defaultSshKey.trim()
    });
    isSavingProfile = false;
  }

  async function handleChangePassword(e: SubmitEvent) {
    e.preventDefault();
    if (isSavingPassword) return;
    passwordError = '';
    if (newPassword.length < 6) {
      passwordError = 'Password baru minimal 6 karakter.';
      return;
    }
    isSavingPassword = true;
    const res = await starshipStore.updateProfile({
      current_password: currentPassword,
      new_password: newPassword
    });
    isSavingPassword = false;
    if (!res.ok) {
      passwordError = res.error ?? 'Gagal mengganti kata sandi.';
      return;
    }
    currentPassword = '';
    newPassword = '';
  }
</script>

<div class="space-y-8 panel-enter">
  <div>
    <h1 class="text-2xl sm:text-3xl font-extrabold text-neutral-dark tracking-tight">
      Profil &amp; Keamanan Akun
    </h1>
    <p class="text-sm text-neutral-secondary mt-1">
      Kelola identitas StarShip, default SSH Public Key untuk provisioning Cloud-Init VPS, dan kredensial login.
    </p>
  </div>

  <!-- Summary Banner -->
  <section class="bg-white rounded-3xl border border-neutral-border p-6 shadow-subtle flex flex-wrap items-center justify-between gap-4">
    <div class="flex items-center gap-4 min-w-0">
      <div class="w-14 h-14 rounded-2xl bg-neutral-dark text-white flex items-center justify-center text-lg font-extrabold flex-shrink-0 overflow-hidden">
        {#if starshipStore.user?.avatar_url}
          <img src={starshipStore.user.avatar_url} alt={starshipStore.user.name} class="w-full h-full object-cover" />
        {:else}
          {getUserInitials(starshipStore.user?.name, starshipStore.user?.email)}
        {/if}
      </div>
      <div class="min-w-0">
        <h2 class="text-lg font-extrabold text-neutral-dark truncate">{starshipStore.user?.name ?? 'User StarShip'}</h2>
        <p class="text-xs font-mono text-neutral-secondary truncate">{starshipStore.user?.email ?? ''}</p>
        <div class="mt-2 flex flex-wrap gap-2">
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border {starshipStore.user?.github_connected
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : 'bg-neutral-subtle text-neutral-secondary border-neutral-border'}">
            GitHub: {starshipStore.user?.github_connected ? 'Terhubung' : 'Belum'}
          </span>
          <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold border {starshipStore.user?.google_connected
            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
            : 'bg-neutral-subtle text-neutral-secondary border-neutral-border'}">
            Google: {starshipStore.user?.google_connected ? 'Terhubung' : 'Belum'}
          </span>
        </div>
      </div>
    </div>

    <div class="px-5 py-3 rounded-2xl bg-neutral-subtle border border-neutral-border text-right">
      <div class="text-[11px] font-bold uppercase tracking-wider text-neutral-secondary">Sisa Saldo Wallet</div>
      <div class="text-xl font-extrabold text-brand-red font-mono tabular-nums mt-0.5">
        {formatIDR(starshipStore.walletBalance)}
      </div>
    </div>
  </section>

  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
    <!-- Edit Identity & SSH Key -->
    <form
      onsubmit={handleSaveProfile}
      class="lg:col-span-7 bg-white rounded-3xl border border-neutral-border p-6 sm:p-7 shadow-subtle space-y-5"
    >
      <h2 class="text-lg font-extrabold text-neutral-dark">Detail Profil &amp; SSH Key</h2>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label for="prof-name" class="block text-xs font-bold text-neutral-dark mb-1.5">Nama Lengkap</label>
          <input
            id="prof-name"
            type="text"
            bind:value={name}
            class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-sm text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          />
        </div>
        <div>
          <label for="prof-avatar" class="block text-xs font-bold text-neutral-dark mb-1.5">URL Avatar (Opsional)</label>
          <input
            id="prof-avatar"
            type="url"
            bind:value={avatarUrl}
            placeholder="https://avatars.githubusercontent.com/..."
            class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
          />
        </div>
      </div>

      <div>
        <label for="prof-ssh" class="block text-xs font-bold text-neutral-dark mb-1.5">
          Default SSH Public Key (untuk Cloud-Init VPS)
        </label>
        <textarea
          id="prof-ssh"
          rows="4"
          bind:value={defaultSshKey}
          placeholder="ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAI... user@laptop"
          class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border font-mono text-xs text-neutral-dark focus:border-brand-red focus:bg-white focus:ring-2 focus:ring-brand-red/15"
        ></textarea>
      </div>

      <div class="flex justify-end">
        <button
          type="submit"
          disabled={isSavingProfile}
          class="px-6 py-2.5 rounded-xl bg-neutral-dark hover:bg-brand-red disabled:opacity-55 text-white text-xs font-bold transition-colors cursor-pointer"
        >
          {isSavingProfile ? 'Menyimpan...' : 'Simpan Profil'}
        </button>
      </div>
    </form>

    <!-- Change Password -->
    <form
      onsubmit={handleChangePassword}
      class="lg:col-span-5 bg-white rounded-3xl border border-neutral-border p-6 sm:p-7 shadow-subtle space-y-5"
    >
      <h2 class="text-lg font-extrabold text-neutral-dark">Ubah Kata Sandi</h2>

      {#if passwordError}
        <div role="alert" class="p-3 rounded-xl bg-brand-red-subtle border border-red-200 text-xs font-semibold text-red-800">
          {passwordError}
        </div>
      {/if}

      <div>
        <label for="prof-cur-pw" class="block text-xs font-bold text-neutral-dark mb-1.5">Kata Sandi Saat Ini</label>
        <input
          id="prof-cur-pw"
          type="password"
          bind:value={currentPassword}
          placeholder="Kosongkan jika akun OAuth baru"
          class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-sm text-neutral-dark"
        />
      </div>

      <div>
        <label for="prof-new-pw" class="block text-xs font-bold text-neutral-dark mb-1.5">Kata Sandi Baru</label>
        <input
          id="prof-new-pw"
          type="password"
          bind:value={newPassword}
          placeholder="Minimal 6 karakter"
          class="w-full px-4 py-2.5 rounded-xl bg-neutral-subtle border border-neutral-border text-sm text-neutral-dark"
        />
      </div>

      <button
        type="submit"
        disabled={isSavingPassword}
        class="w-full py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover disabled:opacity-55 text-white text-xs font-bold cursor-pointer"
      >
        {isSavingPassword ? 'Memperbarui...' : 'Perbarui Kata Sandi'}
      </button>
    </form>
  </div>
</div>
