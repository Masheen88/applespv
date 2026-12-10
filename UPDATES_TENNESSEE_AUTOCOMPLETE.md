# AEPMS Video 2.2.2 — Tennessee address autocomplete

- Searches inside the Geoapify Tennessee state boundary, discovered and cached for the page session when available. If boundary discovery fails, a Tennessee-area rectangle is used and every result is checked against US/Tennessee metadata. No out-of-state result is displayed in either case.
- Shows up to five unique results with all four location fields available. Incomplete addresses (including missing ZIP codes) are not offered as one-tap selections; manual entry remains available.
- Tapping a suggestion populates street, city, TN and ZIP, clears suggestions, dismisses the street keyboard and displays a confirmation. The editor stays open to review the values; notes and job reference remain unchanged.
- Existing opt-in setting, browser API key, debounce, safe-area layout, recording and compression behavior are retained. No dependency changes.
- Tests: 36 Node tests passed, five Vue single-file components compiled successfully. Live API, production build and physical phone testing have not been performed for this release.

Deploy with the existing `VITE_GEOAPIFY_API_KEY` and run `pnpm install --frozen-lockfile`, `pnpm test`, `pnpm build`. On a phone, type an address with a common street name, confirm only Tennessee suggestions appear, tap one and verify all four fields (including previously populated values) update. Try a rural address, a border-area address, disabled autocomplete and manual entry.
