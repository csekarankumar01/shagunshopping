import { getSystemStatus } from '../../features/status/get-system-status';
import { SystemStatusMessage } from '../../features/status/system-status';
import { apiUrl } from '../../lib/api-url';

// Checked on every visit, never at build time.
export const dynamic = 'force-dynamic';

export default async function Status() {
  return (
    <>
      <h1>System status</h1>
      <SystemStatusMessage status={await getSystemStatus(apiUrl)} />
    </>
  );
}
