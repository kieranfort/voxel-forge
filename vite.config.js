// The page (npm run dev). Everything it can save or run is in src/server/api.mjs.
import { forgeApi } from './src/server/api.mjs';
import { settings } from './src/server/settings.mjs';

export default {
  server: { port: Number(process.env.FORGE_PORT) || settings().port, strictPort: true, host: '127.0.0.1', watch: { ignored: ['**/out/**', '**/library/**', '**/pictures/**', '**/shared/**', '**/requests.md', '**/forge.local.json', '**/*.layout.json', '**/graphify-out/**', '**/Screenshots/**'] } },
  plugins: [forgeApi],
};
