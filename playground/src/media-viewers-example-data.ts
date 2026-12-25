import type {
  AudioMarker,
  AudioPlayerLabels,
  ImageCompareLabels,
  ImageGalleryItem,
  ImageGalleryLabels,
  QrCodeLabels,
  VideoCaptionTrack,
  VideoPlayerLabels,
} from '@umstack/core'

export const qrSampleUrl = 'https://umstack.dev/courses/linear-algebra-2026'

export const ukrainianQrLabels: Partial<QrCodeLabels> = {
  defaultLabel: value => value ? `QR-код для ${value}` : 'QR-код',
  empty: 'Введіть текст для створення QR-коду.',
  tooLong: maxBytes => `Текст задовгий для QR-коду (максимум ${maxBytes} байтів на цьому рівні).`,
  download: 'Завантажити SVG',
  downloaded: 'QR-код завантажено.',
}

export const campusGalleryItems: ImageGalleryItem[] = [
  { src: '/media/campus-hall.svg', fullSrc: '/media/campus-hall.svg', alt: 'Main university hall with blue windows', caption: 'Main building — Kyiv campus', width: 640, height: 480 },
  { src: '/media/campus-library.svg', fullSrc: '/media/campus-library.svg', alt: 'Sunlit library reading room with wooden bookshelves', caption: 'Reading room — open until 22:00', width: 640, height: 480 },
  { src: '/media/campus-park.svg', fullSrc: '/media/campus-park.svg', alt: 'Campus park pathway with autumn trees', caption: 'Autumn park between buildings 2 and 4', width: 640, height: 480 },
  { src: '/media/campus-lab.svg', fullSrc: '/media/campus-lab.svg', alt: 'Physics laboratory bench with oscilloscope', caption: 'Applied physics laboratory — room 308', width: 640, height: 480 },
]

const campusTextsUk = [
  ['Головний корпус університету із синіми вікнами', 'Головний корпус, Київ'],
  ['Світла читальна зала з дерев’яними стелажами', 'Читальна зала, відчинено до 22:00'],
  ['Алея в осінньому парку університету', 'Осінній парк між корпусами 2 і 4'],
  ['Лабораторний стіл з осцилографом', 'Лабораторія прикладної фізики, кімната 308'],
] as const

export const campusGalleryItemsUk: ImageGalleryItem[] = campusGalleryItems.map((item, index) => {
  const [alt, caption] = campusTextsUk[index]!
  return { ...item, alt, caption }
})

export const ukrainianGalleryLabels: Partial<ImageGalleryLabels> = {
  gallery: 'Галерея зображень',
  fullscreen: 'Повноекранний перегляд',
  openImage: (index, total, alt) => `Відкрити ${alt} (${index} з ${total})`,
  close: 'Закрити перегляд',
  previous: 'Попереднє зображення',
  next: 'Наступне зображення',
  zoomIn: 'Збільшити',
  zoomOut: 'Зменшити',
  resetZoom: 'Скинути масштаб',
  counter: (index, total) => `${index} / ${total}`,
  imageOf: (index, total, alt) => `Зображення ${index} з ${total}: ${alt}`,
  zoomLevel: percent => `Масштаб ${percent}%`,
  thumbnails: 'Мініатюри галереї',
  empty: 'Немає зображень для показу.',
  loadError: 'Не вдалося завантажити зображення. Перевірте з’єднання й оновіть сторінку.',
}

export const compareDemo = {
  beforeSrc: '/media/room-before.svg',
  beforeAlt: 'Lecture hall 214 before renovation in 1998',
  afterSrc: '/media/room-after.svg',
  afterAlt: 'Lecture hall 214 after renovation in 2026',
  beforeLabel: 'Before',
  afterLabel: 'After',
}

export const compareDemoUk = {
  ...compareDemo,
  beforeAlt: 'Аудиторія 214 до ремонту, 1998 рік',
  afterAlt: 'Аудиторія 214 після ремонту, 2026 рік',
  beforeLabel: 'До',
  afterLabel: 'Після',
}

export const ukrainianCompareLabels: Partial<ImageCompareLabels> = {
  label: 'Порівняння зображень',
  before: 'До',
  after: 'Після',
  slider: (before, after) => `Межа порівняння між «${before}» і «${after}»`,
  valueText: (percent, before, after) => `${Math.round(percent)}% ${before}, ${Math.round(100 - percent)}% ${after}`,
}

export const lectureMarkers: AudioMarker[] = [
  { time: 0, label: 'Introduction' },
  { time: 3, label: 'Vector basis' },
  { time: 6, label: 'Practice tasks' },
]

export const lectureMarkersUk: AudioMarker[] = [
  { time: 0, label: 'Вступ' },
  { time: 3, label: 'Базис векторів' },
  { time: 6, label: 'Практичні задачі' },
]

export const ukrainianAudioLabels: Partial<AudioPlayerLabels> = {
  player: 'Аудіоплеєр',
  play: 'Відтворити',
  pause: 'Пауза',
  seek: 'Перемотування',
  skipBack: seconds => `Назад на ${seconds} секунд`,
  skipForward: seconds => `Вперед на ${seconds} секунд`,
  mute: 'Вимкнути звук',
  unmute: 'Увімкнути звук',
  volume: 'Гучність',
  speed: 'Швидкість відтворення',
  markers: 'Позначки часу',
  markerAt: (label, time) => `${time} ${label}`,
  timeDisplay: (current, total) => `${current} з ${total}`,
  jumpedToMarker: (label, time) => `Перехід до «${label}» (${time})`,
  loading: 'Завантаження…',
  playBlocked: 'Браузер не почав відтворення. Натисніть «Відтворити» ще раз.',
  loadError: 'Не вдалося відтворити аудіофайл. Перевірте з’єднання й натисніть «Відтворити» ще раз.',
}

export const videoCaptionTracks: VideoCaptionTrack[] = [
  {
    src: '/media/demo-en.vtt',
    srcLang: 'en',
    label: 'English',
    default: true,
    vtt: `WEBVTT

00:00.000 --> 00:03.000
Welcome to Linear Algebra, Week 1.

00:03.200 --> 00:06.000
Today we introduce vectors and linear combinations.

00:06.200 --> 00:09.000
Use the caption menu to switch between English and Ukrainian.`,
  },
  {
    src: '/media/demo-uk.vtt',
    srcLang: 'uk',
    label: 'Українська',
    vtt: `WEBVTT

00:00.000 --> 00:03.000
Вітаємо на першому тижні курсу «Лінійна алгебра».

00:03.200 --> 00:06.000
Сьогодні ми розглянемо вектори та лінійні комбінації.

00:06.200 --> 00:09.000
Перемикайте мову субтитрів у меню плеєра.`,
  },
]

export const ukrainianVideoLabels: Partial<VideoPlayerLabels> = {
  player: 'Відеоплеєр',
  play: 'Відтворити',
  pause: 'Пауза',
  seek: 'Перемотування відео',
  mute: 'Вимкнути звук',
  unmute: 'Увімкнути звук',
  volume: 'Гучність',
  speed: 'Швидкість відтворення',
  captions: 'Субтитри',
  captionsOff: 'Субтитри вимкнено',
  captionTrack: 'Мова субтитрів',
  fullscreen: 'На весь екран',
  exitFullscreen: 'Вийти з повного екрана',
  pictureInPicture: 'Картинка в картинці',
  exitPictureInPicture: 'Повернути відео на сторінку',
  transcript: 'Текст відео',
  timeDisplay: (current, total) => `${current} з ${total}`,
  trackSelected: label => `Субтитри: ${label}`,
  loading: 'Завантаження…',
  playBlocked: 'Браузер не почав відтворення. Натисніть «Відтворити» ще раз.',
  loadError: 'Не вдалося відтворити відео. Перевірте з’єднання й натисніть «Відтворити» ще раз.',
}
