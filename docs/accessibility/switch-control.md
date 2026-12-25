# One-switch phone test script (iOS & Android)

Item 661. This check requires a person with a real iPhone or Android phone using single-switch scanning. Never fill in results without running the test.

## Setup

1. Run the playground on your LAN (`pnpm --filter playground dev -- --host`) and open the URL on the phone browser (Safari on iOS, Chrome on Android).
2. Enable single-switch **Auto Scanning** (one switch only — external Bluetooth switch, screen tap as switch, or head/sound switch):
   - **iOS Switch Control:** Settings → Accessibility → Switch Control → Switches → Add New Switch (e.g. Screen → Full Screen → Select Item). Set Scanning Style to **Auto Scanning**, then turn Switch Control On.
   - **Android Switch Access:** Settings → Accessibility → Switch Access → Settings → Scanning method → **Auto-scan** (1 switch), assign one key/button, then turn Switch Access On.
3. Do not use direct touch scrolling or multi-finger gestures during the pass.

## Tasks (~15 minutes)

Run these tasks on **iOS** and **Android** separately:

1. **Primary controls and scanning order:**
   - Open `#button`, `#switch`, `#checkbox`, and `#radio`.
   - Confirm scanning reaches each control in visual order without skipping enabled controls or stopping on decorative icons.
   - Activate each control with a single switch press.
2. **Composite navigation without multi-key shortcuts:**
   - Open `#tabs`, `#accordion`, `#menu`, `#dropdown`, and `#pagination`.
   - Confirm every tab, panel, menu item, and page control is reachable and activatable with single-switch taps only.
3. **Forms and validation recovery:**
   - Open `#umsystem-workflow`, `#select`, and `#date-picker`.
   - Reach a text field, enter text with the on-screen keyboard, select an option, trigger a validation error, read the error, fix it, and submit the form.
4. **Overlays and focus containment:**
   - Open `#modal`, `#drawer`, `#alert-dialog`, and `#popover`.
   - Activate the trigger, confirm the scanner moves inside the open overlay (not trapped behind it), reach the Close/Cancel button, dismiss it, and confirm scanning resumes near the trigger.
5. **Drag alternatives with one switch:**
   - Open `#kanban`, `#carousel`, and `#file-upload`.
   - Move a Kanban card via its single-click move menu, advance Carousel slides with Next/Previous buttons, and trigger the file picker without dragging or swiping.
6. **Timing and auto-moving content:**
   - Open `#toast` and `#carousel`.
   - Confirm you can pause rotation or reach toast actions before they disappear at a normal scanning speed (~1–2 seconds per step).

## Pass criteria

- Every task completes with one switch and zero scanning traps.
- No control requires dragging, long-pressing, or two simultaneous inputs.
- Overlays trap scanning inside while open and restore position on close.

## Recording results

Record completed runs in [manual-results.json](manual-results.json) under `oneSwitchPhone.ios` or `oneSwitchPhone.android`:

```json
{
  "runs": [
    {
      "date": "YYYY-MM-DD",
      "tester": "Name",
      "osVersion": "iOS 18.x / Android 15",
      "browser": "Safari / Chrome",
      "switchType": "Single Bluetooth switch / Full-screen switch",
      "notes": "Short summary"
    }
  ],
  "components": {
    "button": { "status": "passed", "date": "YYYY-MM-DD", "tester": "Name" },
    "kanban": { "status": "issue", "date": "YYYY-MM-DD", "tester": "Name", "notes": "What failed" }
  }
}
```

Then run `node scripts/generate-a11y-evidence.mjs` so each component's Accessibility status table in the playground shows the recorded result.
