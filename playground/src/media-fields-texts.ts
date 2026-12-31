import { formatFileSize } from '@umstack/core'
import type {
  BarcodeDetectorFn,
  BarcodeScannerLabels,
  CameraCaptureLabels,
  ImageAnnotationDocument,
  ImageAnnotatorLabels,
  ImageCropperLabels,
  VoiceRecorderLabels,
} from '@umstack/core'
import { getLocale } from './i18n'

/** Checked-in picture with a fixed size, so the demos need no network. */
export const samplePhotoUrl = '/photo-demo.svg'

export const sampleAnnotations: ImageAnnotationDocument = {
  source: samplePhotoUrl,
  width: 1000,
  height: 667,
  items: [
    { id: 'demo-arrow', kind: 'arrow', x1: 190, y1: 300, x2: 330, y2: 400, color: '#e11d48', strokeWidth: 6 },
    { id: 'demo-note', kind: 'text', x: 80, y: 280, text: 'Crack', color: '#e11d48', fontSize: 36 },
  ],
}

/**
 * Stands in for a real decoder. It does not read anything: every chosen picture gives the same code, and
 * the camera never finds one. A real application calls its decoder library here.
 */
export const demoDetect: BarcodeDetectorFn = async source =>
  source instanceof Blob ? [{ rawValue: 'UA-2026-0042', format: 'qr_code' }] : []

const imageCropperUk: ImageCropperLabels = {
  field: 'Обрізка зображення',
  chooseImage: 'Обрати зображення',
  replaceImage: 'Замінити зображення',
  removeImage: 'Прибрати',
  rotateLeft: 'Повернути ліворуч 90°',
  rotateRight: 'Повернути праворуч 90°',
  flipHorizontal: 'Віддзеркалити',
  size: 'Розмір рамки',
  width: 'Ширина рамки',
  height: 'Висота рамки',
  resetCrop: 'Скинути обрізку',
  empty: 'Зображення не вибрано. Оберіть файл, щоб обрізати й повернути його.',
  stageLabel: 'Перегляд обрізки',
  cropFrameLabel: 'Рамка обрізки. Стрілки пересувають її, з Shift – більшими кроками.',
  required: 'Оберіть зображення перед надсиланням.',
  invalidFile: 'Оберіть файл зображення.',
  tooLarge: limit => `Зображення більше за ${limit}. Оберіть менше.`,
  loadFailed: 'Не вдалося завантажити зображення. Оберіть інше.',
  exportBlocked: 'Це зображення з іншого сайту, який не дозволяє його змінювати. Оберіть файл на своєму пристрої.',
  loading: 'Зачекайте, поки зображення завантажиться.',
  result: (width, height) => `${width} × ${height} пкс`,
  rotated: degrees => `Повернуто на ${degrees}°`,
  flipped: active => active ? 'Віддзеркалено по горизонталі' : 'Віддзеркалення прибрано',
  loaded: 'Зображення готове до обрізки',
  removed: 'Зображення прибрано',
  cropReset: 'Обрізку скинуто',
}

const cameraCaptureUk: CameraCaptureLabels = {
  field: 'Фото',
  openCamera: 'Відкрити камеру',
  closeCamera: 'Закрити камеру',
  takePhoto: 'Зробити фото',
  switchCamera: 'Перемкнути камеру',
  retake: 'Перезняти',
  uploadPhoto: 'Завантажити фото',
  removePhoto: 'Прибрати',
  empty: 'Фото ще немає. Відкрийте камеру або завантажте файл.',
  previewAlt: 'Перегляд фото',
  livePreviewLabel: 'Зображення з камери',
  required: 'Зробіть або завантажте фото.',
  invalidFile: 'Оберіть файл зображення.',
  tooLarge: limit => `Фото більше за ${limit}. Оберіть менше.`,
  captureFailed: 'Не вдалося зробити фото. Спробуйте ще раз.',
  cameraOpening: 'Запитуємо доступ до камери…',
  cameraActive: 'Камеру ввімкнено',
  cameraClosed: 'Камеру вимкнено',
  processing: 'Готуємо фото…',
  photoCaptured: 'Фото зроблено',
  photoUploaded: 'Фото вибрано',
  photoRemoved: 'Фото прибрано',
  errorInsecure: 'Доступ до камери потребує захищеного з’єднання (HTTPS). Завантажте фото з пристрою.',
  errorDenied: 'Доступ до камери заборонено. Надайте дозвіл або завантажте фото.',
  errorNotFound: 'Камеру на пристрої не знайдено. Завантажте фото з пристрою.',
  errorInUse: 'Камеру зайняла інша програма. Завантажте фото з пристрою.',
  errorUnsupported: 'Цей браузер не дає доступу до камери. Завантажте фото з пристрою.',
  errorUnknown: 'Не вдалося відкрити камеру. Завантажте фото з пристрою.',
}

const voiceRecorderUk: VoiceRecorderLabels = {
  field: 'Голосова нотатка',
  record: 'Записати голос',
  stop: 'Зупинити',
  pause: 'Пауза',
  resume: 'Продовжити',
  rerecord: 'Записати знову',
  uploadAudio: 'Завантажити аудіо',
  remove: 'Прибрати',
  empty: 'Голосової нотатки ще немає. Запишіть її мікрофоном або завантажте аудіофайл.',
  playbackLabel: 'Прослухати голосову нотатку',
  required: 'Запишіть або завантажте голосову нотатку.',
  invalidFile: 'Оберіть аудіофайл.',
  tooLarge: limit => `Аудіофайл більший за ${limit}. Оберіть менший.`,
  recordingFailed: 'Нічого не записано. Спробуйте ще раз або завантажте аудіофайл.',
  finishFirst: 'Спочатку зупиніть запис.',
  requesting: 'Запитуємо доступ до мікрофона…',
  recording: 'Триває запис…',
  paused: 'Запис на паузі',
  recorded: 'Голосову нотатку записано',
  uploaded: 'Аудіофайл вибрано',
  removed: 'Голосову нотатку прибрано',
  maxDurationReached: 'Досягнуто найбільшої тривалості запису',
  errorInsecure: 'Доступ до мікрофона потребує захищеного з’єднання (HTTPS). Завантажте аудіофайл.',
  errorDenied: 'Доступ до мікрофона заборонено. Надайте дозвіл або завантажте аудіофайл.',
  errorNotFound: 'Мікрофон на пристрої не знайдено. Завантажте аудіофайл.',
  errorInUse: 'Мікрофон зайняла інша програма. Завантажте аудіофайл.',
  errorUnsupported: 'Цей браузер не вміє записувати звук. Завантажте аудіофайл.',
  errorUnknown: 'Не вдалося почати запис. Завантажте аудіофайл.',
}

const barcodeScannerUk: BarcodeScannerLabels = {
  field: 'Штрихкод або QR-код',
  inputLabel: 'Код',
  startScan: 'Сканувати камерою',
  stopScan: 'Зупинити камеру',
  scanFromImage: 'Сканувати фото',
  clear: 'Очистити',
  livePreviewLabel: 'Зображення з камери сканера',
  required: 'Відскануйте або введіть код.',
  scanning: 'Камеру ввімкнено. Наведіть її на штрихкод або QR-код.',
  stopped: 'Сканування зупинено',
  scanned: code => `Відскановано код: ${code}`,
  noBarcodeFound: 'На цьому зображенні немає штрихкоду чи QR-коду.',
  cleared: 'Код очищено',
  detectorUnsupported: 'Цей браузер не вміє читати коди з камери чи фото. Введіть або вставте код.',
  errorInsecure: 'Доступ до камери потребує захищеного з’єднання (HTTPS). Введіть або вставте код.',
  errorDenied: 'Доступ до камери заборонено. Надайте дозвіл або введіть код.',
  errorNotFound: 'Камеру не знайдено. Введіть або вставте код.',
  errorInUse: 'Камеру зайняла інша програма. Введіть або вставте код.',
  errorUnsupported: 'Цей браузер не дає доступу до камери. Введіть або вставте код.',
  errorUnknown: 'Не вдалося відкрити камеру. Введіть або вставте код.',
}

const imageAnnotatorUk: ImageAnnotatorLabels = {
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
  addShape: 'Додати фігуру',
  undo: 'Скасувати',
  redo: 'Повторити',
  clear: 'Очистити',
  penItem: index => `Малюнок ${index}`,
  arrowItem: index => `Стрілка ${index}`,
  rectItem: index => `Рамка ${index}`,
  moveItem: label => `${label}. Стрілки пересувають позначку, з Shift – змінюють її розмір.`,
  removeItem: label => `Прибрати: ${label}`,
  moved: (label, fromLeft, fromTop) => `${label}: ${fromLeft}% від лівого краю, ${fromTop}% від верхнього`,
  emptyImage: 'Оберіть зображення, щоб малювати й додавати підписи.',
  canvasLabel: 'Зображення з позначками',
  drawing: labels => labels.length ? `Позначки: ${labels.join(', ')}` : 'Позначок немає',
  required: 'Намалюйте позначку або додайте текстову примітку.',
  invalidFile: 'Оберіть файл зображення.',
  tooLarge: limit => `Зображення більше за ${limit}. Оберіть менше.`,
  loadFailed: 'Не вдалося завантажити зображення. Оберіть інше.',
  exportBlocked: 'Це зображення з іншого сайту, який не дозволяє його змінювати. Оберіть файл на своєму пристрої.',
  loading: 'Зачекайте, поки зображення завантажиться.',
  limitReached: 'Більше позначок додати не можна.',
  addedPen: 'Малюнок додано',
  addedArrow: 'Стрілку додано',
  addedRect: 'Рамку додано',
  addedText: text => `Підпис додано: ${text}`,
  removedItem: 'Позначку прибрано',
  cleared: 'Позначки прибрано',
  undone: 'Дію скасовано',
  redone: 'Дію повторено',
  imageLoaded: 'Зображення завантажено',
}

/** Names the file that the form sent. A server receives exactly this file. */
function describeFile(raw: FormDataEntryValue | null, nothing: string): string {
  return raw instanceof File && raw.size ? `${raw.name}, ${raw.type}, ${formatFileSize(raw.size)}` : nothing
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
      description: uk ? 'Пересувайте рамку мишею або стрілками. Форма надішле лише те, що в рамці.' : 'Drag the frame or move it with the arrow keys. The form sends only what is inside it.',
      labels: uk ? imageCropperUk : undefined,
      describe: (raw: FormDataEntryValue | null) => describeFile(raw, uk ? 'Зображення не змінено' : 'The picture was not changed'),
    },
    cameraCapture: {
      heading: uk ? 'Фото документа у формі' : 'Document photo inside a form',
      label: uk ? 'Фото студентського квитка' : 'Student card photo',
      description: uk ? 'Камера вмикається лише після натискання кнопки. Без камери можна завантажити файл.' : 'Camera access starts only after clicking Open camera. You can always upload a photo instead.',
      labels: uk ? cameraCaptureUk : undefined,
      describe: (raw: FormDataEntryValue | null) => describeFile(raw, uk ? 'Фото не додано' : 'No photo attached'),
    },
    voiceRecorder: {
      heading: uk ? 'Голосова відповідь у формі' : 'Voice note inside a form',
      label: uk ? 'Голосова примітка' : 'Voice note',
      description: uk ? 'Запишіть до 2 хвилин або завантажте готовий аудіофайл.' : 'Record up to 2 minutes or upload an existing audio file.',
      labels: uk ? voiceRecorderUk : undefined,
      describe: (raw: FormDataEntryValue | null) => describeFile(raw, uk ? 'Аудіо не додано' : 'No audio attached'),
    },
    barcodeScanner: {
      heading: uk ? 'Сканування штрихкоду або QR-коду' : 'Parcel barcode or QR scan',
      label: uk ? 'Код посилки або обладнання' : 'Parcel or asset code',
      placeholder: uk ? 'Наприклад: UA-2026-0042' : 'e.g. UA-2026-0042',
      description: uk ? 'Введіть або вставте код. Сканування є лише там, де браузер уміє читати коди: Chrome на Android, macOS і ChromeOS.' : 'Type or paste the code. Scanning appears only where the browser can read codes: Chrome on Android, macOS and ChromeOS.',
      ownHeading: uk ? 'Власний декодер (для Safari, Firefox і Windows)' : 'Your own decoder (for Safari, Firefox and Windows)',
      ownDescription: uk ? 'Застосунок передав функцію detect, тому сканування є в кожному браузері. Декодер у цьому прикладі несправжній: на будь-яке фото він відповідає UA-2026-0042.' : 'The application passed a detect function, so scanning is offered in every browser. The decoder of this demo is not real: it answers UA-2026-0042 to any picture.',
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
      description: uk ? 'Малюйте мишею чи пальцем або додавайте фігури й підписи з клавіатури. Форма надішле картинку разом із позначками.' : 'Draw with a pointer, or add shapes and notes with the keyboard. The form sends the picture together with its marks.',
      labels: uk ? imageAnnotatorUk : undefined,
      describe: (raw: FormDataEntryValue | null) => describeFile(raw, uk ? 'Позначок немає' : 'No marks'),
    },
  }
}
