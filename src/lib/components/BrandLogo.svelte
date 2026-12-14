<script lang="ts">
  let {
    size = 'md',
    showText = true,
    inverted = false
  }: {
    size?: 'sm' | 'md' | 'lg';
    showText?: boolean;
    inverted?: boolean;
  } = $props();

  const boxSize = $derived(
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-10 h-10 rounded-xl' : 'w-9 h-9 rounded-xl'
  );
  const svgSize = $derived(size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-8 h-8' : 'w-7 h-7');
  const textSize = $derived(size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-xl' : 'text-lg sm:text-xl');
</script>

<span class="inline-flex items-center gap-2.5 select-none">
  <span
    class="{boxSize} bg-[#0A0A12] border border-[#7C3AED]/55 flex items-center justify-center shadow-md shadow-[#7C3AED]/20 flex-shrink-0 transition-transform group-hover:scale-105"
  >
    <svg class={svgSize} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <g transform="translate(16 16) rotate(40) scale(1.24) translate(-16 -16)">
        <path d="M12.1 15.2L8.2 20.1L13 19.4Z" fill="#22D3EE" />
        <path d="M19.9 15.2L23.8 20.1L19 19.4Z" fill="#22D3EE" />
        <path
          d="M16 4.8C16 4.8 20.3 9.4 20.3 15.2C20.3 17.7 19.4 19.5 18.4 20.8H13.6C12.6 19.5 11.7 17.7 11.7 15.2C11.7 9.4 16 4.8 16 4.8Z"
          fill="#FFFFFF"
        />
        <circle cx="16" cy="13.1" r="2.2" fill="#7C3AED" />
        <path d="M14.2 21.4H17.8L16 26.5Z" fill="#22D3EE" />
      </g>
    </svg>
  </span>
  {#if showText}
    <span class="font-extrabold {textSize} tracking-tight {inverted ? 'text-white' : 'text-neutral-dark'}">
      StarShip<span class={inverted ? 'text-[#22D3EE]' : 'text-brand-red'}>.</span>
    </span>
  {/if}
</span>
