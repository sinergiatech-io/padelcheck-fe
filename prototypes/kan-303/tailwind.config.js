import base from '../../tailwind.config.js'

/** Reuses the production tokens and scans both the prototype and imported club UI. */
export default {
  ...base,
  // Paths are relative to this config file. Also list cwd-relative paths because
  // `vite --config prototypes/kan-303/vite.config.ts` runs with the repo root as cwd.
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
    '../../src/**/*.{js,ts,jsx,tsx}',
    './prototypes/kan-303/index.html',
    './prototypes/kan-303/src/**/*.{ts,tsx}',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
}
