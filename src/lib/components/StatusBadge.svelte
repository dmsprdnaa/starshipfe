<script lang="ts">
  import type { DeploymentStatus, NodeStatus, VPSStatus } from '../types';

  let { status }: { status: DeploymentStatus | NodeStatus | VPSStatus | string } = $props();

  const styleMap: Record<
    string,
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
      bg: 'bg-red-50',
      text: 'text-red-800',
      border: 'border-red-200',
      dot: 'bg-red-600',
      label: 'BUILD FAILED'
    },
    FAILED: {
      bg: 'bg-red-50',
      text: 'text-red-800',
      border: 'border-red-200',
      dot: 'bg-red-600',
      label: 'BUILD FAILED'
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
    },
    pending_payment: {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      dot: 'bg-amber-500',
      label: 'BELUM DIBAYAR'
    },
    pending: {
      bg: 'bg-slate-100',
      text: 'text-slate-700',
      border: 'border-slate-300',
      dot: 'bg-slate-500',
      label: 'PENDING',
      pulse: true
    },
    creating: {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      dot: 'bg-amber-500',
      label: 'CREATING',
      pulse: true
    },
    running: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-200',
      dot: 'bg-emerald-500',
      label: 'RUNNING'
    },
    stopping: {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      dot: 'bg-amber-500',
      label: 'STOPPING',
      pulse: true
    },
    stopped: {
      bg: 'bg-neutral-muted',
      text: 'text-neutral-secondary',
      border: 'border-neutral-border',
      dot: 'bg-slate-400',
      label: 'STOPPED'
    },
    rebooting: {
      bg: 'bg-blue-50',
      text: 'text-blue-800',
      border: 'border-blue-200',
      dot: 'bg-blue-500',
      label: 'REBOOTING',
      pulse: true
    },
    deleting: {
      bg: 'bg-red-50',
      text: 'text-red-800',
      border: 'border-red-200',
      dot: 'bg-brand-red',
      label: 'DELETING',
      pulse: true
    },
    deleted: {
      bg: 'bg-neutral-muted',
      text: 'text-neutral-secondary',
      border: 'border-neutral-border',
      dot: 'bg-slate-400',
      label: 'DELETED'
    },
    provisioning: {
      bg: 'bg-amber-50',
      text: 'text-amber-800',
      border: 'border-amber-200',
      dot: 'bg-amber-500',
      label: 'PROVISIONING',
      pulse: true
    },
    updating: {
      bg: 'bg-blue-50',
      text: 'text-blue-800',
      border: 'border-blue-200',
      dot: 'bg-blue-500',
      label: 'UPDATING',
      pulse: true
    },
    ready: {
      bg: 'bg-emerald-50',
      text: 'text-emerald-800',
      border: 'border-emerald-200',
      dot: 'bg-emerald-500',
      label: 'READY'
    },
    error: {
      bg: 'bg-red-50',
      text: 'text-red-800',
      border: 'border-red-200',
      dot: 'bg-red-600',
      label: 'ERROR'
    },
    suspended: {
      bg: 'bg-red-50',
      text: 'text-red-800',
      border: 'border-red-200',
      dot: 'bg-red-600',
      label: 'SUSPENDED'
    },
    SUSPENDED: {
      bg: 'bg-red-50',
      text: 'text-red-800',
      border: 'border-red-200',
      dot: 'bg-red-600',
      label: 'SUSPENDED'
    }
  };

  let cfg = $derived(styleMap[status] ?? styleMap[status.toUpperCase()] ?? styleMap.QUEUED);
</script>

<span
  class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border font-mono {cfg.bg} {cfg.text} {cfg.border}"
>
  <span class="w-1.5 h-1.5 rounded-full {cfg.dot} {cfg.pulse ? 'animate-pulse' : ''}" aria-hidden="true"></span>
  <span>{cfg.label}</span>
</span>
