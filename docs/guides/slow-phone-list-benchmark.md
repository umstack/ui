# Measuring large-list response time on a slow phone

This guide describes how to collect real responsiveness numbers for large `Table`, `Listbox`, and `Select` lists on a physical low-end phone. Nobody has measured one yet, so this repository holds no results. Timings from jsdom or a desktop browser say nothing about a phone.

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
3. Wait for each run to finish. The page records the time until the list is painted, until a filtered `Table` is painted, and until a selection in `Listbox` or `Select` is painted (`performance.now()` around two animation frames).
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

The interaction limits are the INP thresholds of Core Web Vitals. The mount limit is our own target.

- **Good interaction latency :** `<= 200 ms`
- **Needs improvement:** `201–500 ms`
- **Poor:** `> 500 ms`
- **Mount + first paint (large list):** `<= 350 ms`
