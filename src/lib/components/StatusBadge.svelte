<script lang="ts">
  import type { DeploymentStatus, NodeStatus } from '../types';

  let { status }: { status: DeploymentStatus | NodeStatus } = $props();

  const styleMap: Record<
    DeploymentStatus | NodeStatus,
    { bg: string; text: string; border: string; dot: string; label: string; pulse?: boolean }
  > = {
    QUEUED: {
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      border: 'border-slate-300',
      dot: 'bg-slate-500',
      label: 'QUEUED',
      pulse: true
    },
    BUILDING: {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      dot: 'bg-amber-500',
      label: 'BUILDING',
      pulse: true
    },
    DEPLOYING: {
      bg: 'bg-blue-50',
      text: 'text-blue-800',
      border: 'border-blue-200',
      dot: 'bg-blue-500',
      label: 'DEPLOYING',
      pulse: true
    },
    READY: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-200',
      dot: 'bg-emerald-500',
      label: 'READY'
    },
    ERROR: {
      bg: 'bg-brand-red-subtle',
      text: 'text-red-800',
      border: 'border-red-200',
      dot: 'bg-brand-red',
      label: 'ERROR'
    },
    CANCELED: {
      bg: 'bg-neutral-muted',
      text: 'text-neutral-secondary',
      border: 'border-neutral-border',
      dot: 'bg-slate-400',
      label: 'CANCELED'
    },
    ONLINE: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-200',
      dot: 'bg-emerald-500',
      label: 'ONLINE'
    },
    HEALTHY: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-200',
      dot: 'bg-emerald-500',
      label: 'HEALTHY'
    },
    DEGRADED: {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      dot: 'bg-amber-500',
      label: 'DEGRADED'
    },
    OFFLINE: {
      bg: 'bg-brand-red-subtle',
      text: 'text-red-800',
      border: 'border-red-200',
      dot: 'bg-brand-red',
      label: 'OFFLINE'
    }
  };

  let cfg = $derived(styleMap[status]);
</script>

<span
  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border font-mono {cfg.bg} {cfg.text} {cfg.border}"
>
  <span class="w-1.5 h-1.5 rounded-full {cfg.dot} {cfg.pulse ? 'animate-pulse' : ''}" aria-hidden="true"></span>
  <span>{cfg.label}</span>
</span>
