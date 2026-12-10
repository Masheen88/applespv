# AEPMS Video Studio — Vue 3 + Vite + Tailwind

Mobile-first rewrite of the uploaded AppleSPV web application. The old Leaflet, drawing, combination mode, and map export code have been removed. This rewrite keeps camera capture and video compression, while consolidating everything into one responsive workspace. Relevant original code comments and algorithm explanations have been carried forward into the corresponding modules; comments for deleted map functionality are intentionally excluded.

## Requirements

- Node.js 20 or newer.
- Modern Android Chrome or iPhone Safari (iOS 14.3+ supporting MediaRecorder) and **HTTPS** to access the camera remotely. `http://localhost` is permitted for local development, but an HTTP LAN IP generally is **not**.
- **MP4 requires browser MP4 encoding support.** Chrome on some Android versions may only produce WebM. Renaming a file `.mp4` does not change its codec/container. This project never makes that claim.

## Get started (Windows 11 CMD)

```bat
npm install
npm run dev
```

Open the Vite URL on your computer. To use the **phone camera** from another machine, deploy the site to HTTPS or use an HTTPS development tunnel. Merely visiting `http://192.168.x.x:5173` is usually not a secure context.

```bat
npm test
npm run build
npm run preview
```

You can also double-click `start.cmd` or `build.cmd` on Windows. With pnpm installed, use `pnpm install`, `pnpm dev`, and `pnpm build` instead.

`dist/` is a static deployable site — no backend, database, or maps are required. The optional address autocomplete feature requires a Geoapify browser API key. The root `netlify.toml` configures the existing Netlify site to run `npm run build` and publish `dist/`, as long as the files are committed at the repository root and the site's production branch is connected. Serve it with HTTPS and appropriate caching. The app is not currently a native Android APK.

## How recording works

1. Add optional address and reference details beneath the camera. They stay visible beside/under the camera without navigating to another tab; saved locally in `localStorage`.
2. In **Settings**, choose planned recording length (auto bitrate) or manually set the video bitrate. Set resolution, frame rate, microphone, and camera.
3. Enable the camera. Tap **Record video**. `MediaRecorder` compresses/encodes the stream directly to MP4 or WebM as it arrives. Each timeslice (750ms requested) updates the live encoded-byte count.
4. The app **requests** a bitrate based on the selected quality/length target, but it never stops a recording because of file size. Some browsers delay chunks or ignore bitrate settings, so the live size is informative rather than a hard limit.
5. Stop when the job is actually finished. If the completed capture is over the selected upload size, use **Compress** on its result card; otherwise review, share, or download it directly.

**Expected recording size is only an estimate.** The selected size is an output/upload target, not a capture timer. In Settings choose 30–90 MB in 10 MB increments (90 MB by default). The app uses decimal MB when deciding whether compression is required.

## Optional Tennessee address autocomplete (v2.2.2)

1. Create a Geoapify API key at https://myprojects.geoapify.com/ and restrict it to your deployed website (and your local development origin if needed).
2. Set `VITE_GEOAPIFY_API_KEY` in Netlify's build environment, then redeploy. For local development, copy `.env.example` to `.env.local`, fill in the key and restart Vite.
3. Open **Settings → Address and location → Address autocomplete** and enable it. The setting is off by default and saved per device.
4. Edit the address reference and type at least four characters in Street / location. After a 500 ms pause, up to five complete Tennessee street-address suggestions appear. Tap one to populate the street, city, state (TN) and ZIP, dismiss the keyboard, and review the filled fields. The app discovers the Tennessee boundary once per page session, falls back to a regional rectangle if necessary, and rejects non-Tennessee or incomplete results. Job reference and notes remain unchanged.

All address fields remain editable. If the key is missing, the network fails, or no matching address is found, enter the address manually. Typed street queries are sent to Geoapify only when the option is enabled; no video, job reference or notes are sent by this feature. The key is browser-visible, not a server secret; use domain restrictions and monitor your usage.

The header and Settings drawer also account for iPhone safe-area insets in Safari and standalone Home Screen mode. Verify both orientations on a physical iPhone after deployment.

## Remember camera ON / OFF between visits

**Settings → Camera and audio → Remember camera state** is off by default, including when migrating older preferences. With it off, every new visit starts with the camera off, regardless of whether you manually enabled it previously. With it on, the current camera state is remembered; enabling or turning off the camera updates the saved state. Turning remembering off clears the saved ON preference without interrupting the current preview. Recording never starts automatically. The **Camera off** button remains directly accessible above the preview, while restart, torch and zoom are in Settings.

This stores only a boolean preference (and the existing chosen camera ID), **not** camera access or permission itself. Camera permission is controlled by Android Chrome/iOS Safari and can be asked again after expiration, browser settings changes, private browsing or OS restrictions. On some iPhones, a user tap on **Show camera preview** may still be necessary. Each device/browser keeps its own local settings. Private/cleared browser storage will reset the preference. HTTPS is required.

## Overlay controls and fullscreen camera (Android + iPhone)

The live camera now carries all four primary actions **directly over the image**: Record, Pause/Resume, Stop, and Reset. All have labeled icons, large mobile hit targets, and disabled states that prevent accidental double-starts. **Reset** explicitly asks before discarding a recording. Starting a new take while an unsaved result exists also requests confirmation. The recorded video remains encoded while capturing; Stop finalizes the actual MP4/WebM blob. A **Review & save** overlay appears when finished and returns you to the file card.

The upper-right **Expand** button makes the camera fill the available screen. To keep control overlays accessible:

- **Android Chrome / compatible iPads**: use native _element_ fullscreen when available, including all HTML overlays; if fullscreen is rejected, fall back to fixed viewport mode.
- **iPhone Safari**: use a fixed `100dvh` _app-immersive_ layout. iPhone native _video_ fullscreen replaces the whole page with the native player and would hide Record/Pause/Stop/Reset; we intentionally **never** call `webkitEnterFullscreen()` for the camera. Safari's browser bars can remain visible — this is an iOS browser restriction, not a broken toggle. Add the web app to the iPhone Home Screen to run it in a standalone window without Safari tab controls. Not a native iOS IPA.
- **iOS video**: uses `playsinline`, `webkit-playsinline`, autoplay muted preview, an HTTPS permission request, and Safari's native MP4-capable `MediaRecorder` where available. The recorder retries with browser-selected encoding when an explicit MIME/codec is rejected. Share uses the iOS Share Sheet when supported; on iPhone that is generally the easiest way to **Save to Files**.
- **Known platform constraints**: mobile browsers can ignore requested bitrates, delay encoded chunks, deny camera access in split-screen, and suspend capture when backgrounded/locked. The app does **not** impose a file-size recording cutoff; only the browser/OS, camera disconnection, an encoder error, or the user pressing Stop can end a take. Keep the screen awake and test on the specific iOS/Android devices used by technicians. Pause/resume is subject to browser `MediaRecorder` support.

### iPhone deployment

1. Deploy the built `dist/` to a trusted **HTTPS** URL and open it in Safari (not an insecure local-IP page).
2. Accept camera/microphone permission when prompted. Start a quick test take, then Stop and use **Share → Save to Files**.
3. Safari Share → **Add to Home Screen** provides standalone mode. The app includes a manifest, Apple touch icon, and iOS web-app metadata. It still requires internet to load unless a separate offline cache/service worker is added.
4. Test both portrait/landscape, pause/resume, and larger videos. If a specific older iOS version lacks recording support, the web app cannot bypass the system codec/API limitation; it would need a native fallback.

## File converter

The main screen now presents a compact source file selector, expandable video preview, help `?` popovers, and a real-time progress panel with encoding/finalization steps, percentage, remaining video time, and accumulated encoded bytes. Secondary camera controls are grouped in Settings to reduce mobile scrolling.


Choose an existing file to convert locally, or compress an oversized completed take using its result card. The app uses an invisible video decoder, canvas frame capture, a silent Web Audio capture path when available, and `MediaRecorder`. Conversion therefore takes approximately the input's playback duration; it is **not** a background transcoder and the screen should remain awake/foreground. Before encoding, it chooses bitrate, resolution, and frame rate from the video's duration and a conservative budget of 85% of the selected upload limit. It performs **exactly one pass**, with explicit cancellation, stall detection, and progress through finalization. A browser might not decode some MOV/MKV codecs even if the file can be selected.

Input files at or below the selected upload limit (including iPhone MOV clips) are passed through without avoidable conversion; check destination format acceptance. The converter tries to retain audio, but browsers may disallow capturing audio from `<video>` in certain situations. If unavailable, it flags that the output may be silent. Inspect the result before uploading. A service that strictly requires H.264 MP4 may require server-side FFmpeg or a native Android encoding component when `MediaRecorder` cannot encode MP4.

## Mobile and split-screen considerations

The compact camera preview uses viewport-aware sizing, with address details immediately beneath it and controls in the same column. There are no mode tabs to lose the active camera. The page scrolls in very short split-screen windows; an Android device or browser can still suspend or terminate a camera stream if another app takes exclusive access. Web browsers cannot override that OS behavior.

## Source layout

- `src/App.vue`: one-screen capture workflow, file compression controls, status feedback.
- `src/components/AddressCard.vue`: persistent address reference, optional autocomplete and editable notes.
- `src/lib/addressAutocomplete.js`: Geoapify address search and structured field mapping.
- `src/components/SettingsPanel.vue`: camera, length, bitrate, and conversion presets.
- `src/components/ResultCard.vue`: format/size checks, review, share and download.
- `src/composables/useRecorder.js`: live camera, uncapped video encoding, pause/resume, torch, zoom and finalization.
- `src/composables/useCompressor.js`: single-pass file transcoding, progress stages, cancellation, stall detection, audio track and lifecycle cleanup.
- `src/lib/compressionPlan.js`: pure duration-aware size/bitrate/resolution calculations and hard-size checking.
- `src/composables/useLocalSettings.js`: local device preferences/address storage.
- `src/lib/media.js`: pure size/format/bitrate helpers; covered by `npm test`.

## Privacy and resource limits

Videos are not uploaded to a server by this application. They remain in browser memory until saved, discarded, or the tab closes. Large videos can cause memory pressure on mobile; keep uploads reasonably sized and avoid re-encoding huge files in split-screen. Address data is not written into the video. When optional autocomplete is enabled, the typed street query is sent to Geoapify; otherwise address data stays local. The app is not designed for unattended/background recording.

## Add to Android Home Screen

Once deployed over HTTPS, open the site in Chrome and use **Add to Home screen / Install app** from the browser menu. A web app manifest is included for a standalone window. It still uses the browser's camera and encoder permissions and is **not an APK**.


## Recording size behavior

The selected size is an **output/upload target, not a recording limit**. Live recording no longer stops when emitted chunks or an elapsed-time estimate approach 50 MB. Record for as long as needed, then stop normally. If the completed capture is larger than the selected limit, use **Compress** on the result card. The local converter now plans bitrate, resolution and frame rate **before** starting, then processes the entire video **once**. It leaves approximately 15% of headroom below the hard limit. If a browser ignores requested bitrates and produces a file over the selected limit, the app reports that accurately rather than claiming success or restarting multiple full-video passes. The original remains intact.
