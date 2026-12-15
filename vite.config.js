import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ command, mode }) => {
  if (command === 'build' && mode === 'jcloud') {
    const env = loadEnv(mode, process.cwd(), 'VITE_');
    const required = ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'];
    const missing = required.filter((name) => !env[name]?.trim());

    if (missing.length || env.VITE_USE_FIREBASE_EMULATORS !== 'false' || env.VITE_FIREBASE_PROJECT_ID?.startsWith('demo-')) {
      throw new Error(`JCloud requires a real Firebase web app and VITE_USE_FIREBASE_EMULATORS=false. Missing settings: ${missing.join(', ') || 'none'}.`);
    }
  }

  return { base: './' };
});
