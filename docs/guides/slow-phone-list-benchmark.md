# Measuring large-list response time on a slow phone

This guide describes how to collect real responsiveness numbers for large `Table`, `Listbox`, `Select`, and `TreeView` lists on a physical low-end phone. Do not substitute desktop jsdom timings or invent numbers.

## 1. Start the playground on your LAN

Build the packages once, then serve the playground so the phone can reach it:

```sh
pnpm build
pnpm --filter playground dev -- --host
```

Open `http://<your-computer-lan-ip>:3000/#list-benchmark` on the phone (or forward port 3000 over USB with `adb reverse tcp:3000 tcp:3000` and open `http://localhost:3000/#list-benchmark`).

## 2. Run the interactive measurements on the phone

1. Choose a list size (200, 1,000, or 3,000 items).
2. Tap **Measure Table**, **Measure Listbox**, **Measure Select**, or **Run all measurements**.
3. Wait for each run to finish. The page records mount-to-paint time, filter keystroke-to-paint latency, and selection latency using `performance.now()`, `requestAnimationFrame`, and Event Timing when supported.
4. Tap **Copy JSON report** and save it as `phone-list-report.json`.

## 3. Summarize the report

```sh
node scripts/bench/list-response-phone.mjs --summarize phone-list-report.json
```

## Optional: drive Chrome on an Android phone over ADB

```sh
adb reverse tcp:3000 tcp:3000
adb forward tcp:9222 localabstract:chrome_devtools_remote
node scripts/bench/list-response-phone.mjs --cdp http://127.0.0.1:9222 --out phone-list-report.json
```

## Target budgets

- **Good interaction latency (INP):** `<= 200 ms`
- **Needs improvement:** `201–500 ms`
- **Poor:** `> 500 ms`
- **Mount + first paint (large list):** `<= 350 ms`
