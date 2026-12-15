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
    size === 'sm' ? 'w-8 h-8 rounded-lg' : size === 'lg' ? 'w-11 h-11 rounded-2xl' : 'w-10 h-10 rounded-xl'
  );
  const fullImgHeight = $derived(
    size === 'sm' ? 'h-12 -mx-5' : size === 'lg' ? 'h-[62px] -mx-7' : 'h-[56px] -mx-6'
  );
</script>

{#if showText}
  <span class="h-9 flex items-center overflow-hidden select-none">
    <img
      src="/icon/logonavbar.png"
      alt="StarShip"
      class="{fullImgHeight} w-auto max-w-none object-contain transition-transform duration-200 group-hover:scale-[1.03] {inverted
        ? 'brightness-0 invert'
        : ''}"
      draggable="false"
    />
  </span>
{:else}
  <span
    class="{boxSize} flex items-center justify-center overflow-hidden flex-shrink-0 transition-transform duration-200 group-hover:scale-105 select-none"
  >
    <img
      src="/icon/logoutama.png"
      alt="StarShip"
      class="w-full h-full object-contain scale-[1.4] {inverted ? 'brightness-0 invert' : ''}"
      draggable="false"
    />
  </span>
{/if}
