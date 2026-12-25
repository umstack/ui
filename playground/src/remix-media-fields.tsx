import { createRoot, on } from '@remix-run/component'
import type { Handle } from '@remix-run/component'
import { ImageCropper } from '@umstack/remix/image-cropper'
import { CameraCapture } from '@umstack/remix/camera-capture'
import { VoiceRecorder } from '@umstack/remix/voice-recorder'
import { BarcodeScanner } from '@umstack/remix/barcode-scanner'
import { ImageAnnotator } from '@umstack/remix/image-annotator'
import { mediaFieldsTexts, sampleAnnotationsJson, samplePhotoUrl } from './media-fields-texts'

export type MediaFieldSlug = 'image-cropper' | 'camera-capture' | 'voice-recorder' | 'barcode-scanner' | 'image-annotator'

function RemixMediaFieldExample(handle: Handle<{ slug: MediaFieldSlug }>) {
  const texts = mediaFieldsTexts()
  let submitted = ''
  let codeValue = 'UA-2026-0042'

  return () => {
    const { slug } = handle.props
    return (
      <div style={{ display: 'grid', gap: '0.75rem', inlineSize: '100%', maxInlineSize: '36rem' }}>
        <form
          style={{ display: 'grid', gap: '0.75rem' }}
          mix={[
            on('submit', event => {
              event.preventDefault()
              const data = new FormData(event.currentTarget)
              if (slug === 'image-cropper') submitted = texts.imageCropper.describe(data.get('avatar'))
              else if (slug === 'camera-capture') submitted = texts.cameraCapture.describe(data.get('photo'))
              else if (slug === 'voice-recorder') submitted = texts.voiceRecorder.describe(data.get('voice'))
              else if (slug === 'barcode-scanner') submitted = texts.barcodeScanner.describe(data.get('code'))
              else submitted = texts.imageAnnotator.describe(data.get('markup'))
              void handle.update()
            }),
            on('reset', () => {
              submitted = ''
              codeValue = 'UA-2026-0042'
              void handle.update()
            }),
          ]}
        >
          {slug === 'image-cropper' && (
            <ImageCropper
              name="avatar"
              label={`${texts.imageCropper.label} (Remix)`}
              description={texts.imageCropper.description}
              src={samplePhotoUrl}
              aspectRatio={1}
              labels={texts.imageCropper.labels}
              required
            />
          )}
          {slug === 'camera-capture' && (
            <CameraCapture
              name="photo"
              label={`${texts.cameraCapture.label} (Remix)`}
              description={texts.cameraCapture.description}
              labels={texts.cameraCapture.labels}
              required
            />
          )}
          {slug === 'voice-recorder' && (
            <VoiceRecorder
              name="voice"
              label={`${texts.voiceRecorder.label} (Remix)`}
              description={texts.voiceRecorder.description}
              maxDuration={120}
              labels={texts.voiceRecorder.labels}
              required
            />
          )}
          {slug === 'barcode-scanner' && (
            <BarcodeScanner
              name="code"
              label={`${texts.barcodeScanner.label} (Remix)`}
              description={texts.barcodeScanner.description}
              placeholder={texts.barcodeScanner.placeholder}
              labels={texts.barcodeScanner.labels}
              value={codeValue}
              onValueChange={next => {
                codeValue = next
                void handle.update()
              }}
              required
            />
          )}
          {slug === 'image-annotator' && (
            <ImageAnnotator
              name="markup"
              label={`${texts.imageAnnotator.label} (Remix)`}
              description={texts.imageAnnotator.description}
              src={samplePhotoUrl}
              defaultValue={sampleAnnotationsJson}
              labels={texts.imageAnnotator.labels}
              required
            />
          )}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            <button type="submit">{texts.submit}</button>
            <button type="reset">{texts.reset}</button>
          </div>
        </form>
        <output aria-live="polite">{submitted || texts.notSubmitted}</output>
      </div>
    )
  }
}

export function mountRemixMediaField(container: HTMLElement, slug: MediaFieldSlug): () => void {
  const root = createRoot(container)
  root.render(<RemixMediaFieldExample slug={slug} />)
  root.flush()
  return () => root.dispose()
}
