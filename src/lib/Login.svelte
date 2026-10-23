<script lang="ts">
  let { onNavigate = (page: string) => {} }: { onNavigate?: (page: string) => void } = $props();

  // Sliding card state: false = Sign In (default), true = Sign Up (Registration)
  let isSignUp = $state(false);

  // Form states
  let signInEmail = $state("");
  let signInPassword = $state("");
  let signUpName = $state("");
  let signUpEmail = $state("");
  let signUpPassword = $state("");

  let feedbackMessage = $state("");
  let isExiting = $state(false);

  function handleBackToDashboard() {
    if (isExiting) return;
    isExiting = true;
    setTimeout(() => {
      onNavigate("landing");
    }, 280);
  }

  function handleSignInSubmit(e: SubmitEvent) {
    e.preventDefault();
    feedbackMessage = `Sign in berhasil! Mengalihkan ke Dashboard STARSHIP...`;
    setTimeout(() => {
      feedbackMessage = "";
      onNavigate("dashboard");
    }, 700);
  }

  function handleSignUpSubmit(e: SubmitEvent) {
    e.preventDefault();
    feedbackMessage = `Akun berhasil didaftarkan untuk ${signUpName}! Silakan masuk ke akun Anda.`;
    setTimeout(() => {
      feedbackMessage = "";
      isSignUp = false;
    }, 3500);
  }
</script>

<!-- Full-Screen Edge-to-Edge Authentication Layout with Smooth Transitions -->
<div class="h-screen w-screen overflow-hidden bg-white flex flex-col md:flex-row relative selection:bg-brand-red selection:text-white font-sans {isExiting ? 'page-exit-active' : 'page-enter-active'}">

  <!-- Notification Banner -->
  {#if feedbackMessage}
    <div class="fixed top-6 left-1/2 -translate-x-1/2 z-50 max-w-md w-full px-4 animate-in fade-in slide-in-from-top-4 duration-300">
      <div class="p-4 rounded-2xl bg-white border border-neutral-200 shadow-2xl flex items-center gap-3 text-xs text-neutral-dark">
        <span class="material-symbols-outlined text-emerald-600 text-[20px] flex-shrink-0">check_circle</span>
        <span class="flex-1 font-medium">{feedbackMessage}</span>
        <button
          type="button"
          onclick={() => (feedbackMessage = "")}
          class="text-neutral-400 hover:text-neutral-dark p-1"
        >
          <span class="material-symbols-outlined text-[16px]">close</span>
        </button>
      </div>
    </div>
  {/if}

  <!-- Mobile Top Navigation Header (< md screens only) -->
  <div class="md:hidden w-full px-6 pt-6 pb-2 flex items-center justify-between z-20 bg-white">
    <!-- Brand Logo -->
    <button
      type="button"
      onclick={() => onNavigate('landing')}
      class="flex items-center gap-2 group cursor-pointer"
    >
      <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-red to-brand-orange flex items-center justify-center shadow-sm">
        <svg class="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
          <path d="M12 2.5C12 2.5 7.5 6 7.5 12C7.5 14.5 8.5 17 9.5 18.5L7 21.5H10L12 19L14 21.5H17L14.5 18.5C15.5 17 16.5 14.5 16.5 12C16.5 6 12 2.5 12 2.5ZM12 10.5C11.17 10.5 10.5 9.83 10.5 9C10.5 8.17 11.17 7.5 12 7.5C12.83 7.5 13.5 8.17 13.5 9C13.5 9.83 12.83 10.5 12 10.5Z"></path>
        </svg>
      </div>
      <span class="font-extrabold text-base tracking-tight text-neutral-dark">
        STARSHIP<span class="text-brand-red">.</span>
      </span>
    </button>

    <!-- Kembali ke Dashboard button -->
    <button
      type="button"
      onclick={handleBackToDashboard}
      class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-neutral-100 hover:bg-neutral-200 text-neutral-600 text-xs font-semibold transition-all cursor-pointer"
    >
      <span class="material-symbols-outlined text-[16px]">arrow_back</span>
      <span>Dashboard</span>
    </button>
  </div>

  <!-- Mobile Segmented Toggle Pill (< md screens) -->
  <div class="md:hidden px-6 pt-2 pb-4 w-full max-w-sm mx-auto z-20 bg-white">
    <div class="flex rounded-2xl bg-neutral-100 p-1 border border-neutral-200/70">
      <button
        type="button"
        onclick={() => (isSignUp = false)}
        class="flex-1 py-2 text-xs font-bold rounded-xl transition-all {!isSignUp ? 'bg-white text-brand-red shadow-sm' : 'text-neutral-500'}"
      >
        Sign In
      </button>
      <button
        type="button"
        onclick={() => (isSignUp = true)}
        class="flex-1 py-2 text-xs font-bold rounded-xl transition-all {isSignUp ? 'bg-white text-brand-red shadow-sm' : 'text-neutral-500'}"
      >
        Sign Up
      </button>
    </div>
  </div>

  <!-- ================= 1. SIGN IN FORM PANEL (Left half on Desktop) ================= -->
  <div
    class="auth-panel sign-in-panel w-full md:w-1/2 h-full flex flex-col justify-center items-center px-6 sm:px-12 lg:px-16 relative bg-white transition-all duration-700 ease-in-out z-10 {isSignUp ? 'md:translate-x-full md:opacity-0 md:pointer-events-none hidden md:flex' : 'opacity-100 z-10 flex'}"
  >
    <div class="w-full max-w-sm flex flex-col items-center text-center">
      
      <!-- Headline -->
      <h1 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight mb-5">
        Sign In
      </h1>

      <!-- Social Login Buttons Row (G+, Facebook, GitHub, LinkedIn) -->
      <div class="flex items-center justify-center gap-3 mb-4">
        <!-- Google -->
        <button
          type="button"
          onclick={() => alert('Fitur Google OAuth akan terhubung ke sistem SSO.')}
          class="w-10 h-10 rounded-xl border border-neutral-200/90 hover:border-brand-red/50 hover:bg-neutral-50 flex items-center justify-center text-neutral-700 hover:text-brand-red transition-all cursor-pointer shadow-sm group"
          title="Sign in with Google"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
        </button>

        <!-- Facebook -->
        <button
          type="button"
          onclick={() => alert('Fitur Facebook OAuth akan terhubung ke sistem SSO.')}
          class="w-10 h-10 rounded-xl border border-neutral-200/90 hover:border-brand-red/50 hover:bg-neutral-50 flex items-center justify-center text-neutral-700 hover:text-blue-600 transition-all cursor-pointer shadow-sm font-bold text-sm"
          title="Sign in with Facebook"
        >
          f
        </button>

        <!-- GitHub -->
        <button
          type="button"
          onclick={() => alert('Fitur GitHub OAuth akan terhubung ke sistem SSO.')}
          class="w-10 h-10 rounded-xl border border-neutral-200/90 hover:border-brand-red/50 hover:bg-neutral-50 flex items-center justify-center text-neutral-700 hover:text-neutral-dark transition-all cursor-pointer shadow-sm"
          title="Sign in with GitHub"
        >
          <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
          </svg>
        </button>

        <!-- LinkedIn -->
        <button
          type="button"
          onclick={() => alert('Fitur LinkedIn OAuth akan terhubung ke sistem SSO.')}
          class="w-10 h-10 rounded-xl border border-neutral-200/90 hover:border-brand-red/50 hover:bg-neutral-50 flex items-center justify-center text-neutral-700 hover:text-blue-700 transition-all cursor-pointer shadow-sm font-bold text-xs"
          title="Sign in with LinkedIn"
        >
          in
        </button>
      </div>

      <!-- Small Caption -->
      <p class="text-xs text-neutral-400 font-medium mb-4">
        or use your email password
      </p>

      <!-- Form Inputs -->
      <form onsubmit={handleSignInSubmit} class="w-full space-y-3">
        <div class="w-full">
          <input
            type="email"
            required
            bind:value={signInEmail}
            placeholder="Email"
            class="w-full px-4 py-3 rounded-xl bg-neutral-100/90 border border-transparent focus:border-brand-red focus:bg-white focus:ring-4 focus:ring-brand-red/10 text-neutral-dark placeholder:text-neutral-400 text-xs sm:text-sm font-medium transition-all outline-none"
          />
        </div>

        <div class="w-full">
          <input
            type="password"
            required
            bind:value={signInPassword}
            placeholder="Password"
            class="w-full px-4 py-3 rounded-xl bg-neutral-100/90 border border-transparent focus:border-brand-red focus:bg-white focus:ring-4 focus:ring-brand-red/10 text-neutral-dark placeholder:text-neutral-400 text-xs sm:text-sm font-medium transition-all outline-none"
          />
        </div>

        <!-- Forget Your Password Link -->
        <div class="pt-1">
          <a
            href="#forgot-password"
            onclick={(e) => { e.preventDefault(); alert('Tautan reset kata sandi akan dikirimkan ke email Anda.'); }}
            class="text-xs text-neutral-500 hover:text-brand-red transition-colors font-medium"
          >
            Forget Your Password?
          </a>
        </div>

        <!-- Submit Button (Primary Pill matching user screenshot) -->
        <div class="pt-2">
          <button
            type="submit"
            class="px-9 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover active:scale-95 text-white font-extrabold text-xs tracking-wider uppercase shadow-md shadow-brand-red/25 hover:shadow-lg hover:shadow-brand-red/35 transition-all cursor-pointer"
          >
            SIGN IN
          </button>
        </div>
      </form>

      <!-- Button Kembali ke Dashboard (Below SIGN IN) -->
      <div class="mt-6">
        <button
          type="button"
          onclick={handleBackToDashboard}
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-neutral-50 hover:bg-neutral-100 border border-neutral-200/80 text-neutral-500 hover:text-brand-red text-xs font-bold transition-all group cursor-pointer shadow-sm hover:shadow"
          title="Kembali ke Dashboard Utama"
        >
          <span class="material-symbols-outlined text-[16px] group-hover:-translate-x-0.5 transition-transform text-neutral-400 group-hover:text-brand-red">arrow_back</span>
          <span>Kembali ke Dashboard</span>
        </button>
      </div>

      <!-- Mobile switch to sign up link -->
      <div class="mt-6 md:hidden text-xs text-neutral-500">
        Belum punya akun?
        <button
          type="button"
          onclick={() => (isSignUp = true)}
          class="font-bold text-brand-red ml-1 cursor-pointer"
        >
          Sign Up
        </button>
      </div>

    </div>
  </div>

  <!-- ================= 2. SIGN UP FORM PANEL (Right half on Desktop) ================= -->
  <div
    class="auth-panel sign-up-panel w-full md:w-1/2 h-full flex flex-col justify-center items-center px-6 sm:px-12 lg:px-16 relative bg-white transition-all duration-700 ease-in-out {isSignUp ? 'md:translate-x-0 opacity-100 z-10 flex' : 'md:translate-x-full md:opacity-0 md:pointer-events-none hidden md:flex'}"
  >
    <div class="w-full max-w-sm flex flex-col items-center text-center">
      
      <!-- Headline -->
      <h2 class="text-3xl sm:text-4xl font-extrabold text-neutral-dark tracking-tight mb-5">
        Create Account
      </h2>

      <!-- Social Login Buttons Row -->
      <div class="flex items-center justify-center gap-3 mb-4">
        <button
          type="button"
          onclick={() => alert('Daftar cepat dengan Google SSO.')}
          class="w-10 h-10 rounded-xl border border-neutral-200/90 hover:border-brand-red/50 hover:bg-neutral-50 flex items-center justify-center text-neutral-700 hover:text-brand-red transition-all cursor-pointer shadow-sm"
          title="Register with Google"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
        </button>

        <button
          type="button"
          onclick={() => alert('Daftar cepat dengan Facebook SSO.')}
          class="w-10 h-10 rounded-xl border border-neutral-200/90 hover:border-brand-red/50 hover:bg-neutral-50 flex items-center justify-center text-neutral-700 hover:text-blue-600 transition-all cursor-pointer shadow-sm font-bold text-sm"
          title="Register with Facebook"
        >
          f
        </button>

        <button
          type="button"
          onclick={() => alert('Daftar cepat dengan GitHub SSO.')}
          class="w-10 h-10 rounded-xl border border-neutral-200/90 hover:border-brand-red/50 hover:bg-neutral-50 flex items-center justify-center text-neutral-700 hover:text-neutral-dark transition-all cursor-pointer shadow-sm"
          title="Register with GitHub"
        >
          <svg class="w-4 h-4 fill-current" viewBox="0 0 24 24">
            <path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
          </svg>
        </button>

        <button
          type="button"
          onclick={() => alert('Daftar cepat dengan LinkedIn SSO.')}
          class="w-10 h-10 rounded-xl border border-neutral-200/90 hover:border-brand-red/50 hover:bg-neutral-50 flex items-center justify-center text-neutral-700 hover:text-blue-700 transition-all cursor-pointer shadow-sm font-bold text-xs"
          title="Register with LinkedIn"
        >
          in
        </button>
      </div>

      <!-- Small Caption -->
      <p class="text-xs text-neutral-400 font-medium mb-4">
        or use your email for registration
      </p>

      <!-- Form Inputs for Registration -->
      <form onsubmit={handleSignUpSubmit} class="w-full space-y-3">
        <div class="w-full">
          <input
            type="text"
            required
            bind:value={signUpName}
            placeholder="Name"
            class="w-full px-4 py-3 rounded-xl bg-neutral-100/90 border border-transparent focus:border-brand-red focus:bg-white focus:ring-4 focus:ring-brand-red/10 text-neutral-dark placeholder:text-neutral-400 text-xs sm:text-sm font-medium transition-all outline-none"
          />
        </div>

        <div class="w-full">
          <input
            type="email"
            required
            bind:value={signUpEmail}
            placeholder="Email"
            class="w-full px-4 py-3 rounded-xl bg-neutral-100/90 border border-transparent focus:border-brand-red focus:bg-white focus:ring-4 focus:ring-brand-red/10 text-neutral-dark placeholder:text-neutral-400 text-xs sm:text-sm font-medium transition-all outline-none"
          />
        </div>

        <div class="w-full">
          <input
            type="password"
            required
            bind:value={signUpPassword}
            placeholder="Password"
            class="w-full px-4 py-3 rounded-xl bg-neutral-100/90 border border-transparent focus:border-brand-red focus:bg-white focus:ring-4 focus:ring-brand-red/10 text-neutral-dark placeholder:text-neutral-400 text-xs sm:text-sm font-medium transition-all outline-none"
          />
        </div>

        <!-- Submit Button (Primary Pill) -->
        <div class="pt-3">
          <button
            type="submit"
            class="px-9 py-2.5 rounded-xl bg-brand-red hover:bg-brand-red-hover active:scale-95 text-white font-extrabold text-xs tracking-wider uppercase shadow-md shadow-brand-red/25 hover:shadow-lg hover:shadow-brand-red/35 transition-all cursor-pointer"
          >
            SIGN UP
          </button>
        </div>
      </form>

      <!-- Button Kembali ke Dashboard (Below SIGN UP) -->
      <div class="mt-6">
        <button
          type="button"
          onclick={handleBackToDashboard}
          class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-neutral-50 hover:bg-neutral-100 border border-neutral-200/80 text-neutral-500 hover:text-brand-red text-xs font-bold transition-all group cursor-pointer shadow-sm hover:shadow"
          title="Kembali ke Dashboard Utama"
        >
          <span class="material-symbols-outlined text-[16px] group-hover:-translate-x-0.5 transition-transform text-neutral-400 group-hover:text-brand-red">arrow_back</span>
          <span>Kembali ke Dashboard</span>
        </button>
      </div>

      <!-- Mobile switch to sign in link -->
      <div class="mt-6 md:hidden text-xs text-neutral-500">
        Sudah memiliki akun?
        <button
          type="button"
          onclick={() => (isSignUp = false)}
          class="font-bold text-brand-red ml-1 cursor-pointer"
        >
          Sign In
        </button>
      </div>

    </div>
  </div>

  <!-- ================= 3. FULL-HEIGHT SLIDING OVERLAY (Desktop Edge-to-Edge) ================= -->
  <!-- 
    The full-screen overlay panel slides across halves of the viewport.
    It features the signature organic rounded boundary dividing the screen seamlessly!
  -->
  <!-- ================= 3. FULL-HEIGHT SLIDING OVERLAY (Desktop Edge-to-Edge) ================= -->
  <!-- 
    The full-screen overlay panel slides across halves of the viewport.
    The round curved boundary is applied directly to the sliding container with overflow-hidden
    so the red background and herobg.png image are cleanly sculpted into a prominent round circular arch!
  -->
  <div
    class="hidden md:block absolute top-0 left-1/2 w-1/2 h-full overflow-hidden z-30 sliding-overlay-container shadow-2xl {isSignUp ? '-translate-x-full curved-right' : 'translate-x-0 curved-left'}"
  >
    <div
      class="relative -left-full h-full w-[200%] bg-gradient-to-tr from-[#8f0000] via-brand-red to-brand-orange text-white transform transition-transform duration-700 ease-in-out {isSignUp ? 'translate-x-1/2' : 'translate-x-0'}"
    >
      
      <!-- Hero Background Image Texture Overlay (Preserved herobg.png) -->
      <div class="pointer-events-none absolute inset-0 w-full h-full z-0 select-none overflow-hidden">
        <img
          src="/icon/herobg.png"
          alt="Overlay Pattern"
          class="w-full h-full object-cover object-top select-none opacity-30 mix-blend-overlay filter brightness-110"
        />
        <div class="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-black/10"></div>
      </div>

      <!-- Ambient Visual Background Accents -->
      <div class="pointer-events-none absolute -top-32 -right-32 w-96 h-96 bg-white/10 rounded-full blur-3xl z-0"></div>
      <div class="pointer-events-none absolute -bottom-32 -left-32 w-96 h-96 bg-brand-orange/30 rounded-full blur-3xl z-0"></div>

      <!-- Overlay Panel Left (Shown when isSignUp = true: "Welcome Back!") -->
      <div
        class="absolute top-0 left-0 w-1/2 h-full flex flex-col justify-center items-center text-center px-10 lg:px-16 transform transition-transform duration-700 ease-in-out z-10 {isSignUp ? 'translate-x-0 opacity-100 pointer-events-auto' : '-translate-x-[20%] opacity-0 pointer-events-none'}"
      >
        <!-- Heading with Server Icon Beside It -->
        <h3 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight mb-4 drop-shadow-sm flex items-center justify-center gap-2.5 sm:gap-3.5">
          <span class="material-symbols-outlined text-[32px] sm:text-[42px] text-brand-white drop-shadow">dns</span>
          <span>Welcome Back!</span>
        </h3>
        <p class="text-xs sm:text-sm text-white/90 max-w-xs leading-relaxed font-normal mb-8 drop-shadow-sm">
          Enter your personal details to use all of site features
        </p>
        <button
          type="button"
          onclick={() => (isSignUp = false)}
          class="px-10 py-3 rounded-xl border-2 border-white hover:bg-white hover:text-brand-red active:scale-95 text-white font-extrabold text-xs tracking-wider uppercase transition-all cursor-pointer shadow-xl shadow-black/20"
        >
          SIGN IN
        </button>
      </div>

      <!-- Overlay Panel Right (Shown when isSignUp = false: "Hello, Friend!") -->
      <div
        class="absolute top-0 right-0 w-1/2 h-full flex flex-col justify-center items-center text-center px-10 lg:px-16 transform transition-transform duration-700 ease-in-out z-10 {!isSignUp ? 'translate-x-0 opacity-100 pointer-events-auto' : 'translate-x-[20%] opacity-0 pointer-events-none'}"
      >
        <!-- Heading with Rocket Icon Beside It -->
        <h3 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight mb-4 drop-shadow-sm flex items-center justify-center gap-2.5 sm:gap-3.5">
          <span class="material-symbols-outlined text-[32px] sm:text-[42px] text-brand-white drop-shadow">rocket_launch</span>
          <span>Hello, Friend!</span>
        </h3>
        <p class="text-xs sm:text-sm text-white/90 max-w-xs leading-relaxed font-normal mb-8 drop-shadow-sm">
          Register with your personal details to use all of site features
        </p>
        <button
          type="button"
          onclick={() => (isSignUp = true)}
          class="px-10 py-3 rounded-xl border-2 border-white hover:bg-white hover:text-brand-red active:scale-95 text-white font-extrabold text-xs tracking-wider uppercase transition-all cursor-pointer shadow-xl shadow-black/20"
        >
          SIGN UP
        </button>
      </div>

    </div>
  </div>

</div>

<style>
  /* 
    Prominent organic round curve (Bentuk Bulat) for the red background overlay:
    Applied directly to the outer sliding container so the dividing line is a bold, smooth circular shape.
  */
  .sliding-overlay-container {
    transition: transform 0.7s cubic-bezier(0.65, 0, 0.35, 1),
                border-radius 0.7s cubic-bezier(0.65, 0, 0.35, 1);
  }

  /* When overlay is on the right, create a massive circular dome on the left boundary */
  .curved-left {
    border-radius: min(50vh, 380px) 0 0 min(50vh, 380px);
  }

  /* When overlay is on the left, create a massive circular dome on the right boundary */
  .curved-right {
    border-radius: 0 min(50vh, 380px) min(50vh, 380px) 0;
  }

  @media (min-width: 1280px) {
    .curved-left {
      border-radius: min(50vh, 420px) 0 0 min(50vh, 420px);
    }
    .curved-right {
      border-radius: 0 min(50vh, 420px) min(50vh, 420px) 0;
    }
  }
</style>
