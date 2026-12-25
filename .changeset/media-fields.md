---
"@umstack/core": minor
"@umstack/web": minor
"@umstack/react": minor
"@umstack/vue": minor
"@umstack/svelte": minor
"@umstack/solid": minor
"@umstack/angular": minor
"@umstack/remix": minor
"@umstack/mcp": minor
---

Add five media form fields to all seven adapters: `ImageCropper`, `CameraCapture`, `VoiceRecorder`, `BarcodeScanner` and `ImageAnnotator`. Pictures and recordings are submitted as real files, the camera and microphone are asked for only after a press, and every field works without a device. `BarcodeScanner` scans on its own only in Chrome on Android, macOS and ChromeOS; pass your own decoder in `detect` for other browsers. Core also exports the shared device helpers, such as `requestMediaStream` and `MediaDeviceSession`.
