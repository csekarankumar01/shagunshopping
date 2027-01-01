import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The same depth from src/config and from dist/config.
const rootEnvFile = fileURLToPath(new URL('../../../.env', import.meta.url));

/** Reads .env when there is one (local). Variables that are already set win (CI, servers). */
export function loadEnvFile(path: string = rootEnvFile): void {
  if (existsSync(path)) process.loadEnvFile(path);
}
