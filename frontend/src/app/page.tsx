import { getSystemStatus } from '../features/status/get-system-status';
import { SystemStatusMessage } from '../features/status/system-status';
import { apiUrl } from '../lib/api-url';

// Checked on every visit, never at build time.
export const dynamic = 'force-dynamic';

export default async function Home() {
  return (
    <main>
      <h1>ShagunShopping</h1>
      <SystemStatusMessage status={await getSystemStatus(apiUrl)} />
    </main>
  );
}
