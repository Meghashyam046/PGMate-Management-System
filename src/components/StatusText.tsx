import React from 'react';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_CLASSES: Record<Tone, string> = {
  success: 'text-emerald-700',
  warning: 'text-amber-700',
  danger: 'text-red-700',
  info: 'text-indigo-700',
  neutral: 'text-slate-600',
};

const LABEL_TO_TONE: Record<string, Tone> = {
  Available: 'success',
  approved: 'success',
  Resolved: 'success',
  Paid: 'success',
  Low: 'neutral',
  'Partially Occupied': 'warning',
  pending: 'warning',
  Pending: 'warning',
  'In Progress': 'warning',
  Medium: 'warning',
  'Follow-up Sent': 'info',
  Full: 'danger',
  Open: 'danger',
  High: 'danger',
  Overdue: 'danger',
  Maintenance: 'neutral',
  vacated: 'neutral',
};

const LABEL_DISPLAY: Record<string, string> = {
  pending: 'Pending Approval',
  approved: 'Allocated',
  vacated: 'Vacated',
};

export const StatusText: React.FC<{ value: string; className?: string }> = ({
  value,
  className = '',
}) => {
  const tone = LABEL_TO_TONE[value] || 'neutral';
  const display = LABEL_DISPLAY[value] || value;

  return (
    <span className={`font-semibold text-sm whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}>
      {display}
    </span>
  );
};
