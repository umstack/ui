# Voice control test script (Windows & Mac)

Item 660. This check requires a person on real Windows and macOS devices. Never fill in results without running the test.

## Setup

1. Start the playground locally (`pnpm dev`) and open `http://localhost:3000`.
2. Turn on system voice control:
   - **macOS Voice Control:** System Settings → Accessibility → Voice Control → On. Confirm `"Show numbers"` and `"Show names"` respond.
   - **Windows Voice Access:** Settings → Accessibility → Speech → Voice access → On (or press `Win + Ctrl + S`). Say `"Wake up"` and confirm `"Show numbers"` responds.
3. Keep the keyboard and mouse untouched for the entire pass.

## Tasks (~15 minutes)

Run these tasks on **macOS** and **Windows** separately:

1. **Activate by visible text (WCAG 2.5.3):**
   - Open `#button` and `#copy-button`.
   - Speak visible labels directly (e.g. `"Click Primary"`, `"Click Copy link"`).
   - Confirm each control activates without falling back to grid coordinates.
2. **Icon-only and small controls:**
   - Open `#icon-button` and `#pagination`.
   - Say `"Show numbers"` (or `"Show names"` on macOS), then `"Click <number>"`.
   - Confirm every icon-only button gets a distinct number/name and activates reliably.
3. **Forms, dictation, and errors:**
   - Open `#umsystem-workflow` and `#input`.
   - Focus a field by saying `"Click <label>"`, dictate text, clear it, and submit/reset the form by voice.
   - Trigger a validation error and confirm the error message explains what is wrong and how to fix it.
4. **Selection widgets:**
   - Open `#select`, `#autocomplete`, `#date-picker`, `#checkbox-group`, `#radio`, and `#switch`.
   - Open popups, choose an option, and toggle checked/unchecked states by voice.
5. **Overlays and focus return:**
   - Open `#modal`, `#drawer`, and `#popover`.
   - Open the overlay by voice, activate an action inside, then say `"Press Escape"` or `"Click Close"`.
   - Confirm the overlay closes cleanly and focus returns to its trigger.
6. **Non-drag alternatives:**
   - Open `#kanban` and `#carousel`.
   - Move a card using its move-menu button (not dragging) and advance slides with Next/Previous buttons.

## Pass criteria

- Every interactive control can be targeted by its visible text or by `"Show numbers"`.
- No action requires pointer dragging, hover-only reveal, or grid-guessing.
- Overlays close cleanly by voice and return focus to the trigger.

## Recording results

Record completed runs in [manual-results.json](manual-results.json) under `voiceControl.windows` or `voiceControl.mac`:

```json
{
  "runs": [
    {
      "date": "YYYY-MM-DD",
      "tester": "Name",
      "osVersion": "macOS 15.x / Windows 11 24H2",
      "browser": "Safari / Chrome / Edge",
      "notes": "Short summary"
    }
  ],
  "components": {
    "button": { "status": "passed", "date": "YYYY-MM-DD", "tester": "Name" },
    "modal": { "status": "issue", "date": "YYYY-MM-DD", "tester": "Name", "notes": "What failed" }
  }
}
```

Then run `node scripts/generate-a11y-evidence.mjs` so each component's Accessibility status table in the playground shows the recorded result.
