<script lang="ts">
  let {
    variant
  }: {
    variant: 'git' | 'scheduler' | 'security' | 'routing';
  } = $props();
</script>

<div
  class="w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center flex-shrink-0 eco-img-static"
  aria-hidden="true"
>
  {#if variant === 'git'}
    <svg viewBox="0 0 112 112" class="w-full h-full" fill="none">
      <!-- Subtle soft halo -->
      <circle cx="54" cy="54" r="40" fill="#7C3AED" fill-opacity="0.07" />
      <!-- Git branch pipeline -->
      <path d="M26 88V30C26 24.5 30.5 20 36 20H58" stroke="#7C3AED" stroke-width="4" stroke-linecap="round" />
      <path d="M26 64C26 55 34 50 45 50H72" stroke="#0891B2" stroke-width="4" stroke-linecap="round" />
      <!-- Nodes -->
      <circle cx="26" cy="88" r="6.5" fill="#FFFFFF" stroke="#7C3AED" stroke-width="3.5" />
      <circle cx="26" cy="46" r="6.5" fill="#7C3AED" />
      <circle cx="62" cy="20" r="7" fill="#7C3AED" />
      <circle cx="76" cy="50" r="7.5" fill="#22D3EE" stroke="#0891B2" stroke-width="2" />
      <!-- Build status floating pill -->
      <rect x="44" y="72" width="54" height="24" rx="12" fill="#0A0A12" />
      <circle cx="57" cy="84" r="7" fill="#22D3EE" fill-opacity="0.2" />
      <path d="M53.5 84L56 86.5L60.8 81.5" stroke="#22D3EE" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
      <rect x="68" y="81" width="20" height="6" rx="3" fill="#FFFFFF" fill-opacity="0.92" />
    </svg>
  {:else if variant === 'scheduler'}
    <svg viewBox="0 0 112 112" class="w-full h-full" fill="none">
      <circle cx="56" cy="56" r="40" fill="#22D3EE" fill-opacity="0.09" />
      <!-- Top 2 server nodes -->
      <rect x="10" y="16" width="42" height="24" rx="8" fill="#FFFFFF" stroke="#DDD6FE" stroke-width="1.6" />
      <circle cx="20" cy="28" r="3.2" fill="#7C3AED" />
      <rect x="28" y="25.5" width="16" height="5" rx="2.5" fill="#CBD5E1" />

      <rect x="60" y="16" width="42" height="24" rx="8" fill="#0A0A12" stroke="#22D3EE" stroke-width="1.6" />
      <circle cx="70" cy="28" r="3.2" fill="#22D3EE" />
      <rect x="78" y="25.5" width="16" height="5" rx="2.5" fill="#22D3EE" fill-opacity="0.85" />

      <!-- Connector dots -->
      <path d="M31 40V48M81 40V48" stroke="#7C3AED" stroke-opacity="0.45" stroke-width="2" stroke-linecap="round" />

      <!-- Bottom load metrics card -->
      <rect x="12" y="48" width="88" height="48" rx="12" fill="#FFFFFF" stroke="#DDD6FE" stroke-width="1.6" />
      <rect x="22" y="61" width="68" height="7" rx="3.5" fill="#EDE9FE" />
      <rect x="22" y="61" width="48" height="7" rx="3.5" fill="#7C3AED" />
      <rect x="22" y="76" width="68" height="7" rx="3.5" fill="#ECFEFF" />
      <rect x="22" y="76" width="34" height="7" rx="3.5" fill="#22D3EE" />
    </svg>
  {:else if variant === 'security'}
    <svg viewBox="0 0 112 112" class="w-full h-full" fill="none">
      <circle cx="56" cy="58" r="40" fill="#7C3AED" fill-opacity="0.07" />
      <!-- Floating Env Vars pill -->
      <rect x="12" y="14" width="88" height="26" rx="9" fill="#FFFFFF" stroke="#DDD6FE" stroke-width="1.6" />
      <rect x="20" y="22" width="22" height="10" rx="5" fill="#7C3AED" fill-opacity="0.14" stroke="#7C3AED" stroke-opacity="0.55" stroke-width="1" />
      <circle cx="51" cy="27" r="2.5" fill="#7C3AED" />
      <circle cx="60" cy="27" r="2.5" fill="#7C3AED" />
      <circle cx="69" cy="27" r="2.5" fill="#0891B2" />
      <circle cx="78" cy="27" r="2.5" fill="#0891B2" />
      <circle cx="87" cy="27" r="2.5" fill="#CBD5E1" />

      <!-- Crisp Shield + Lock -->
      <path
        d="M56 36L82 45.5V62.5C82 77.4 71 89.8 56 95C41 89.8 30 77.4 30 62.5V45.5L56 36Z"
        fill="#0A0A12"
        stroke="#22D3EE"
        stroke-width="2.2"
        stroke-linejoin="round"
      />
      <path d="M50 64V59.5C50 56.2 52.7 53.5 56 53.5C59.3 53.5 62 56.2 62 59.5V64" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" />
      <rect x="45.5" y="63" width="21" height="16" rx="4.5" fill="#7C3AED" />
      <circle cx="56" cy="71" r="2.2" fill="#FFFFFF" />
    </svg>
  {:else}
    <svg viewBox="0 0 112 112" class="w-full h-full" fill="none">
      <circle cx="56" cy="64" r="38" fill="#22D3EE" fill-opacity="0.09" />
      <!-- Top HTTPS Domain Pill -->
      <rect x="12" y="14" width="88" height="24" rx="10" fill="#0A0A12" />
      <path d="M23.5 25.5V23.8C23.5 22.6 24.4 21.7 25.6 21.7C26.8 21.7 27.7 22.6 27.7 23.8V25.5" stroke="#22D3EE" stroke-width="1.7" stroke-linecap="round" />
      <rect x="21.8" y="25.2" width="7.6" height="6" rx="1.8" fill="#22D3EE" />
      <rect x="35" y="23.5" width="42" height="5" rx="2.5" fill="#FFFFFF" fill-opacity="0.9" />
      <circle cx="88" cy="26" r="3.2" fill="#22D3EE" />

      <!-- Side routing nodes -->
      <path d="M24 68H34M78 68H88" stroke="#0891B2" stroke-width="2.4" stroke-linecap="round" />
      <circle cx="19" cy="68" r="5" fill="#FFFFFF" stroke="#0891B2" stroke-width="2.4" />
      <circle cx="93" cy="68" r="5" fill="#7C3AED" />

      <!-- Center Globe -->
      <circle cx="56" cy="68" r="22" fill="#FFFFFF" stroke="#7C3AED" stroke-width="2.4" />
      <ellipse cx="56" cy="68" rx="10" ry="22" stroke="#0891B2" stroke-width="2" />
      <path d="M34.5 68H77.5" stroke="#7C3AED" stroke-width="2" />
      <path d="M38 57H74" stroke="#7C3AED" stroke-opacity="0.45" stroke-width="1.5" />
      <path d="M38 79H74" stroke="#7C3AED" stroke-opacity="0.45" stroke-width="1.5" />
    </svg>
  {/if}
</div>
