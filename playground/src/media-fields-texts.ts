import { formatImageAnnotations, parseImageCropValue } from '@umstack/core'
import type {
  BarcodeScannerLabels,
  CameraCaptureLabels,
  ImageAnnotatorLabels,
  ImageCropperLabels,
  VoiceRecorderLabels,
} from '@umstack/core'
import { getLocale } from './i18n'

/** Deterministic checked-in SVG asset used by image demos without network dependencies. */
export const samplePhotoUrl = '/avatar-demo.svg'

export const sampleAnnotationsJson = formatImageAnnotations({
  src: samplePhotoUrl,
  width: 800,
  height: 500,
  items: [
    { id: 'demo-arrow', kind: 'arrow', x1: 180, y1: 120, x2: 380, y2: 220, color: '#e11d48', strokeWidth: 4 },
    { id: 'demo-note', kind: 'text', x: 140, y: 100, text: 'Check alignment', color: '#006fee', fontSize: 22 },
  ],
})

const imageCropperUk: Partial<ImageCropperLabels> = {
  field: 'Обрізка зображення',
  chooseImage: 'Обрати зображення',
  replaceImage: 'Замінити зображення',
  removeImage: 'Прибрати',
  rotateLeft: 'Повернути ліворуч 90°',
  rotateRight: 'Повернути праворуч 90°',
  flipHorizontal: 'Віддзеркалити',
  zoom: 'Масштаб',
  resetCrop: 'Скинути обрізку',
  empty: 'Зображення не вибрано. Оберіть файл для обрізки й повороту.',
  required: 'Оберіть зображення перед надсиланням.',
  rotated: deg => `Повернуто на ${deg}°`,
  zoomed: pct => `Масштаб ${pct}%`,
  flipped: active => active ? 'Віддзеркалено по горизонталі' : 'Віддзеркалення прибрано',
  loaded: 'Зображення готове до обрізки',
  removed: 'Зображення прибрано',
  cropReset: 'Обрізку скинуто',
}

const cameraCaptureUk: Partial<CameraCaptureLabels> = {
  field: 'Фото',
  openCamera: 'Відкрити камеру',
  closeCamera: 'Закрити камеру',
  takePhoto: 'Зробити фото',
  switchCamera: 'Перемкнути камеру',
  retake: 'Перезняти',
  uploadPhoto: 'Завантажити фото',
  removePhoto: 'Прибрати',
  empty: 'Фото ще не зроблено. Відкрийте камеру або завантажте файл.',
  required: 'Зробіть або завантажте фото.',
  photoCaptured: 'Фото зроблено',
  photoUploaded: 'Фото вибрано',
  photoRemoved: 'Фото прибрано',
  errorInsecure: 'Доступ до камери потребує захищеного з’єднання (HTTPS). Завантажте фото з пристрою.',
  errorDenied: 'Доступ до камери заборонено. Надайте дозвіл або завантажте фото.',
  errorNotFound: 'Камеру на пристрої не знайдено. Завантажте фото з пристрою.',
}

const voiceRecorderUk: Partial<VoiceRecorderLabels> = {
  field: 'Голосова нотатка',
  record: 'Записати голос',
  stop: 'Зупинити',
  pause: 'Пауза',
  resume: 'Продовжити',
  rerecord: 'Перезаписати',
  uploadAudio: 'Завантажити аудіо',
  remove: 'Прибрати',
  empty: 'Голосової нотатки ще немає. Запишіть з мікрофона або завантажте аудіофайл.',
  required: 'Запишіть або завантажте голосову нотатку.',
  recorded: 'Голосову нотатку записано',
  uploaded: 'Аудіофайл вибрано',
  removed: 'Голосову нотатку прибрано',
  errorInsecure: 'Доступ до мікрофона потребує захищеного з’єднання (HTTPS). Завантажте аудіофайл.',
  errorDenied: 'Доступ до мікрофона заборонено. Надайте дозвіл або завантажте аудіофайл.',
  errorNotFound: 'Мікрофон на пристрої не знайдено. Завантажте аудіофайл.',
}

const barcodeScannerUk: Partial<BarcodeScannerLabels> = {
  field: 'Штрихкод або QR-код',
  inputLabel: 'Код',
  startScan: 'Сканувати камерою',
  stopScan: 'Зупинити камеру',
  scanFromImage: 'Сканувати фото',
  clear: 'Очистити',
  required: 'Відскануйте або введіть код.',
  scanned: code => `Відскановано код: ${code}`,
  cleared: 'Код очищено',
  detectorUnsupported: 'Автоматичне розпізнавання кодів не підтримується в цьому браузері. Введіть або вставте код нижче.',
  errorInsecure: 'Доступ до камери потребує захищеного з’єднання (HTTPS). Введіть або вставте код нижче.',
  errorDenied: 'Доступ до камери заборонено. Введіть або вставте код нижче.',
  errorNotFound: 'Камеру не знайдено. Введіть або вставте код нижче.',
}

const imageAnnotatorUk: Partial<ImageAnnotatorLabels> = {
  field: 'Позначки на зображенні',
  chooseImage: 'Обрати зображення',
  toolPen: 'Олівець',
  toolArrow: 'Стрілка',
  toolRect: 'Рамка',
  toolText: 'Текст',
  colorGroup: 'Колір позначки',
  noteLabel: 'Текстова примітка на зображенні',
  notePlaceholder: 'Введіть підпис, щоб додати на картинку',
  addNote: 'Додати підпис',
  undo: 'Скасувати',
  redo: 'Повторити',
  clear: 'Очистити',
  emptyImage: 'Оберіть зображення, щоб малювати й додавати підписи.',
  required: 'Намалюйте позначку або додайте текстову примітку.',
}

export function mediaFieldsTexts() {
  const uk = getLocale() === 'uk'
  return {
    uk,
    submit: uk ? 'Надіслати' : 'Submit',
    reset: uk ? 'Скинути' : 'Reset',
    variants: uk ? 'Варіанти' : 'Variants',
    states: uk ? 'Стани' : 'States',
    disabled: uk ? 'Вимкнено' : 'Disabled',
    readOnly: uk ? 'Лише для читання' : 'Read only',
    notSubmitted: uk ? 'Ще не надіслано' : 'Not submitted yet',
    imageCropper: {
      heading: uk ? 'Фото профілю перед завантаженням' : 'Profile photo before upload',
      label: uk ? 'Фото профілю' : 'Profile photo',
      description: uk ? 'Пересувайте рамку мишею або стрілками, повертайте та масштабуйте.' : 'Drag or use arrow keys to move the crop frame, rotate, and zoom.',
      labels: uk ? imageCropperUk : undefined,
      describe(raw: FormDataEntryValue | null) {
        const parsed = parseImageCropValue(typeof raw === 'string' ? raw : '')
        if (!parsed) return uk ? 'Зображення не вибрано' : 'No image selected'
        return uk
          ? `Поворот ${parsed.rotation}°, масштаб ${Math.round(parsed.zoom * 100)}%, x=${parsed.x}, y=${parsed.y}`
          : `Rotation ${parsed.rotation}°, zoom ${Math.round(parsed.zoom * 100)}%, x=${parsed.x}, y=${parsed.y}`
      },
    },
    cameraCapture: {
      heading: uk ? 'Фото документа у формі' : 'Document photo inside a form',
      label: uk ? 'Фото студентського квитка' : 'Student card photo',
      description: uk ? 'Камера вмикається лише після натискання кнопки. Без камери можна завантажити файл.' : 'Camera access starts only after clicking Open camera. You can always upload a photo instead.',
      labels: uk ? cameraCaptureUk : undefined,
      describe(raw: FormDataEntryValue | null) {
        const value = typeof raw === 'string' ? raw : ''
        if (!value) return uk ? 'Фото не додано' : 'No photo attached'
        return uk ? `Фото додано (${value.length} симв.)` : `Photo attached (${value.length} chars)`
      },
    },
    voiceRecorder: {
      heading: uk ? 'Голосова відповідь у формі' : 'Voice note inside a form',
      label: uk ? 'Голосова примітка' : 'Voice note',
      description: uk ? 'Запишіть до 2 хвилин або завантажте готовий аудіофайл.' : 'Record up to 2 minutes or upload an existing audio file.',
      labels: uk ? voiceRecorderUk : undefined,
      describe(raw: FormDataEntryValue | null) {
        const value = typeof raw === 'string' ? raw : ''
        if (!value) return uk ? 'Аудіо не додано' : 'No audio attached'
        return uk ? `Аудіо додано (${value.length} симв.)` : `Audio attached (${value.length} chars)`
      },
    },
    barcodeScanner: {
      heading: uk ? 'Сканування штрихкоду або QR-коду' : 'Parcel barcode or QR scan',
      label: uk ? 'Код посилки або обладнання' : 'Parcel or asset code',
      placeholder: uk ? 'Наприклад: UA-2026-0042' : 'e.g. UA-2026-0042',
      description: uk ? 'Скануйте камерою або введіть/вставте код вручну.' : 'Scan with the camera or type/paste the code manually.',
      labels: uk ? barcodeScannerUk : undefined,
      describe(raw: FormDataEntryValue | null) {
        const value = typeof raw === 'string' ? raw.trim() : ''
        if (!value) return uk ? 'Код порожній' : 'Empty code'
        return uk ? `Код: ${value}` : `Code: ${value}`
      },
    },
    imageAnnotator: {
      heading: uk ? 'Позначки на фото огляду' : 'Inspection picture markup',
      label: uk ? 'Зображення з позначками' : 'Annotated inspection photo',
      description: uk ? 'Малюйте стрілки й рамки або додавайте текстові примітки з клавіатури.' : 'Draw strokes, arrows, or boxes, or add keyboard text notes.',
      labels: uk ? imageAnnotatorUk : undefined,
      describe(raw: FormDataEntryValue | null) {
        const value = typeof raw === 'string' ? raw : ''
        if (!value) return uk ? 'Позначок немає' : 'No annotations'
        try {
          const parsed = JSON.parse(value) as { items?: unknown[] }
          const count = Array.isArray(parsed.items) ? parsed.items.length : 0
          return uk ? `Позначок: ${count}` : `Annotations: ${count}`
        } catch {
          return uk ? 'Позначок немає' : 'No annotations'
        }
      },
    },
  }
}
