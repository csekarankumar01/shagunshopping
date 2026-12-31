import type { SystemStatus } from './get-system-status';

const labels: Record<SystemStatus, string> = {
  online: 'System online',
  degraded: 'System degraded',
  offline: 'System offline',
};

export function SystemStatusMessage({ status }: { status: SystemStatus }) {
  return <p role="status">{labels[status]}</p>;
}
