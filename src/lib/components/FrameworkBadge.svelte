<script lang="ts">
  let {
    stack,
    size = 16
  }: {
    stack: 'nextjs' | 'vite' | 'svelte' | 'golang' | 'static' | 'github' | 'debian' | 'ubuntu';
    size?: number;
  } = $props();
</script>

{#if stack === 'nextjs'}
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="10" fill="#0A0A12" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="1.2" />
    <path d="M8.5 16V8L16.8 18.2" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M15.5 8V13" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" />
  </svg>
{:else if stack === 'vite'}
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M20.5 5.5L12.4 20.2C12.2 20.6 11.7 20.6 11.5 20.2L3.5 5.5C3.3 5.1 3.6 4.7 4 4.8L12 6.4L20 4.8C20.4 4.7 20.7 5.1 20.5 5.5Z" fill="#7C3AED" stroke="#22D3EE" stroke-width="1.2" />
    <path d="M14.2 4.5L10.2 11.2H13L11.2 16.5L16.5 9.5H13.3L14.2 4.5Z" fill="#22D3EE" />
  </svg>
{:else if stack === 'svelte'}
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M17.2 5.2C15.5 3.6 12.8 3.6 11.1 5.1L7.3 8.4C5.7 9.8 5.4 12.2 6.6 14C6 15.6 6.4 17.5 7.8 18.8C9.5 20.4 12.2 20.4 13.9 18.9L17.7 15.6C19.3 14.2 19.6 11.8 18.4 10C19 8.4 18.6 6.5 17.2 5.2Z" fill="#FF3E00" />
    <path d="M14.5 9.2L10.3 12.9C9.8 13.3 9.7 14 10.1 14.5C10.5 15 11.2 15.1 11.7 14.7L14.3 12.4" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" />
  </svg>
{:else if stack === 'golang'}
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="2" y="5" width="20" height="14" rx="7" fill="#22D3EE" fill-opacity="0.18" stroke="#22D3EE" stroke-width="1.4" />
    <path d="M10.8 12H7.8C7.8 14.1 9.2 15.3 11.1 15.3C12.8 15.3 13.9 14.2 13.9 12.5V11.8H10.8M16.2 9.5C14.7 9.5 13.7 10.6 13.7 12.4C13.7 14.2 14.7 15.3 16.2 15.3C17.7 15.3 18.7 14.2 18.7 12.4C18.7 10.6 17.7 9.5 16.2 9.5Z" stroke="#22D3EE" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
{:else if stack === 'static'}
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M4.5 4H19.5L18.1 18.2L12 20L5.9 18.2L4.5 4Z" fill="#7C3AED" fill-opacity="0.22" stroke="#7C3AED" stroke-width="1.4" />
    <path d="M8.5 9H15.5L15.1 12.5H9.2L9.5 15.2L12 16L14.5 15.2L14.7 13.5" stroke="#22D3EE" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
  </svg>
{:else if stack === 'github'}
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path fill-rule="evenodd" clip-rule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
{:else if stack === 'debian'}
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12.2 14.3C11.4 14.3 10.9 13.7 11 12.9C11.1 11.9 12.1 11.3 13.1 11.5C14.6 11.8 15.4 13.4 14.8 14.9C14 16.9 11.6 17.8 9.6 16.9C7.1 15.7 6.2 12.5 7.5 10C9.1 7 13 5.9 16 7.5C19.2 9.2 20.4 13.2 18.8 16.5" stroke="#A81D33" stroke-width="2" stroke-linecap="round" />
  </svg>
{:else}
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="6" stroke="#E95420" stroke-width="2.2" stroke-dasharray="9 3" />
    <circle cx="12" cy="4.5" r="1.8" fill="#E95420" />
    <circle cx="5.5" cy="15.8" r="1.8" fill="#E95420" />
    <circle cx="18.5" cy="15.8" r="1.8" fill="#E95420" />
  </svg>
{/if}
