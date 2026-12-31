import type { FileViewerFile, FileViewerLabels, FileViewerRenderer } from '@umstack/core'

/** A one-page PDF written by hand, so the demo needs no downloaded file. The built-in font covers Latin letters only. */
function createPdf(lines: readonly string[]): string {
  const escape = (text: string) => text.replace(/[\\()]/g, '\\$&')
  const content = `BT /F1 24 Tf 56 760 Td 30 TL (${escape(lines[0] ?? '')}) Tj /F1 13 Tf ${lines.slice(1).map(line => `T* (${escape(line)}) Tj`).join(' ')} ET`
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let pdf = '%PDF-1.4\n'
  const offsets = objects.map((object, index) => {
    const offset = pdf.length
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
    return offset
  })
  const start = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('')}`
  return `${pdf}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`
}

const campusMap = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="600" viewBox="0 0 960 600" font-family="sans-serif" font-size="26" text-anchor="middle">
  <rect width="960" height="600" fill="#e8f5e9"/>
  <path d="M0 330h960M430 0v600" stroke="#fff" stroke-width="46"/>
  <g fill="#fff" stroke="#006fee" stroke-width="5"><path d="M90 80h260v170H90zM540 70h320v180H540zM100 410h230v130H100z"/></g>
  <circle cx="700" cy="470" r="85" fill="#81c784"/>
  <g fill="#11181c"><text x="220" y="175">Library</text><text x="700" y="170">Main hall</text><text x="215" y="485">Laboratory</text><text x="700" y="478">Garden</text></g>
</svg>`

export const campusMapFile = () => new File([campusMap], 'campus-map.svg', { type: 'image/svg+xml' })

/** Create once per demo: the viewer compares files by identity. */
export function createSampleFiles(): FileViewerFile[] {
  return [
    { src: new File([createPdf([
      'Course plan: Biology',
      'Week 1. Cells and tissues',
      'Week 2. Genetics (laboratory work)',
      'Week 3. Ecology and field trip',
    ])], 'course-plan.pdf', { type: 'application/pdf' }) },
    { src: campusMapFile(), alt: 'Campus map: library, main hall, laboratory and garden' },
    { src: new File([
      'Field trip, 12 September\n\n- Meet at the main hall at 09:00\n- Bring a notebook and water\n\nПольова поїздка, 12 вересня\n\n- Зустріч біля головного корпусу о 09:00\n- Візьміть зошит і воду\n',
    ], 'notes.txt', { type: 'text/plain' }) },
    { src: new File(['<h1>Shown as text</h1>\n<script>alert("This never runs")</script>\n'], 'page.html', { type: 'text/html' }) },
    { src: new File(['sample'], 'recordings.zip', { type: 'application/zip' }) },
  ]
}

export const gradesFile = () => new File(['Student,Lab 1,Lab 2\nOlena Koval,92,88\nIvan Melnyk,75,81\nSofia Bondar,97,94\n'], 'grades.csv', { type: 'text/csv' })

/** Shows where a PDF engine or another display plugs in. */
export const csvTableRenderer: FileViewerRenderer = {
  matches: file => file.name.endsWith('.csv'),
  async render(container, { blob, name }) {
    const [head = [], ...rows] = (await blob.text()).trim().split('\n').map(line => line.split(','))
    const table = document.createElement('table')
    table.style.cssText = 'margin:1rem;border-spacing:1rem 0.5rem;text-align:start'
    table.createCaption().textContent = name
    const header = table.createTHead().insertRow()
    for (const text of head) {
      const cell = document.createElement('th')
      cell.scope = 'col'
      cell.textContent = text
      header.append(cell)
    }
    const body = table.createTBody()
    for (const cells of rows) {
      const row = body.insertRow()
      for (const text of cells) row.insertCell().textContent = text
    }
    container.replaceChildren(table)
  },
}

export const fileViewerLabelsUk: FileViewerLabels = {
  viewer: 'Перегляд файлу',
  file: 'Файл',
  tools: 'Дії з файлом',
  previous: 'Попередній файл',
  next: 'Наступний файл',
  zoomIn: 'Збільшити',
  zoomOut: 'Зменшити',
  zoomReset: 'Скинути масштаб',
  rotate: 'Повернути',
  download: 'Завантажити',
  retry: 'Спробувати ще раз',
  loading: 'Завантаження…',
  error: 'Не вдалося завантажити цей файл. Перевірте з’єднання та спробуйте ще раз.',
  unsupported: 'Файл цього типу не можна показати тут. Завантажте його, щоб відкрити в іншій програмі.',
  noPdfViewer: 'Цей браузер не може показати PDF тут. Завантажте файл, щоб відкрити його.',
  empty: 'Немає файлу для показу.',
  truncated: 'Показано лише початок файлу. Завантажте його, щоб прочитати решту.',
  downloading: 'Готуємо файл до завантаження…',
  downloaded: 'Завантаження почалося.',
  downloadFailed: 'Не вдалося завантажити. Натисніть «Завантажити» ще раз, щоб відкрити файл у новій вкладці.',
  position: (index, count) => `${index} з ${count}`,
  size: bytes => bytes < 1024 ? `${bytes} Б` : bytes < 1024 ** 2 ? `${Math.round(bytes / 1024)} КБ` : `${(bytes / 1024 ** 2).toFixed(1).replace('.', ',')} МБ`,
  zoomed: percent => `${percent}%`,
  rotated: degrees => `Повернуто на ${degrees}°`,
}
