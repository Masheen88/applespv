# AEPMS Video 2.2.1

- Opt-in address autocomplete in Settings → Address and location. US street address suggestions fill street, city, region and ZIP; job reference and notes are retained. Manual entry is always available.
- Queries are sent to Geoapify only when enabled. Four-character minimum, 500 ms debounce, cancellation and stale-response protection.
- Header and settings panel respect iOS safe-area insets; settings buttons have 44px minimum touch targets.
- Existing camera and compression behavior is unchanged by this patch.

Set `VITE_GEOAPIFY_API_KEY` in Netlify before building, or copy `.env.example` to `.env.local` for development. Restrict the browser-visible key to your website. No GorillaDesk upload integration is included.

Run `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm build`, and `pnpm dev`. Test on iPhone Safari and Add to Home Screen in portrait/landscape; verify settings opens/closes, manual entry with autocomplete disabled, selected address population, offline fallback, and recording/compression. Live API, production build, and physical iOS testing are not included in the builder's automated verification.

## Verification of this full source package

- Applied directly to the supplied `applespv(4).zip` (v2.2.0), preserving all original source and public assets except for the documented edits.
- All 31 Node unit tests passed. All five Vue single-file components passed script and template compilation using the supplied Vue compiler.
- Full Vite build could not run in the Linux packaging environment: supplied dependencies target macOS ARM64, and the npm registry was unreachable. Install dependencies on the target system before building.
- Live Geoapify requests and physical iPhone behavior still require testing with a configured key and HTTPS deployment.
- The ZIP omits `.git`, `node_modules`, generated build output and macOS metadata. The original dependency lockfile remains unchanged.
