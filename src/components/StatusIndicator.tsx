import { AlertOctagon, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { HealthStatus } from '../types/plant';

interface StatusIndicatorProps {
  status: HealthStatus;
  compact?: boolean;
}

export function StatusIndicator({ status, compact = false }: StatusIndicatorProps) {
  if (status === 'Healthy') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B4332] whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 text-[#2D6A4F] shrink-0" aria-hidden="true" />
        <span>{compact ? 'Healthy' : 'Healthy Specimen'}</span>
      </span>
    );
  }

  if (status === 'Needs Attention') {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#92400E] whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] shrink-0" aria-hidden="true" />
        <span>Needs Attention</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#991B1B] whitespace-nowrap shrink-0">
      <AlertOctagon className="w-3.5 h-3.5 text-[#B91C1C] shrink-0" aria-hidden="true" />
      <span>Critical Care</span>
    </span>
  );
}
