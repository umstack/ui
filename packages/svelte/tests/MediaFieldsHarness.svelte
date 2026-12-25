<script lang="ts">
  import { untrack } from 'svelte'
  import { ImageCropper } from '../src/image-cropper.js'
  import { CameraCapture } from '../src/camera-capture.js'
  import { VoiceRecorder } from '../src/voice-recorder.js'
  import { BarcodeScanner } from '../src/barcode-scanner.js'
  import { ImageAnnotator } from '../src/image-annotator.js'

  type Kind = 'image-cropper' | 'camera-capture' | 'voice-recorder' | 'barcode-scanner' | 'image-annotator'
  let { kind, initial }: { kind: Kind; initial: Record<string, unknown> } = $props()
  let current = $state(untrack(() => initial))

  export function update(next: Record<string, unknown>) {
    current = next
  }
</script>

<form>
  {#if kind === 'image-cropper'}
    <ImageCropper {...current} />
  {:else if kind === 'camera-capture'}
    <CameraCapture {...current} />
  {:else if kind === 'voice-recorder'}
    <VoiceRecorder {...current} />
  {:else if kind === 'barcode-scanner'}
    <BarcodeScanner {...current} />
  {:else}
    <ImageAnnotator {...current} />
  {/if}
</form>
