import type { TreeItem } from '@umstack/core'
import { countText, formatNumber, type LoadScreen, type ScreenLocale } from '../screen'

export interface StoredFile {
  id: string
  name: string
  folder: string
  bytes: number
  changed: string
}

export interface FilesData {
  /** Folders as a tree. The first one holds all the others. */
  folders: TreeItem[]
  files: StoredFile[]
}

export interface FilesState extends FilesData {
  folder: string
  query: string
  selected?: string
  error: string
  message: string
  /** Changes after each upload, so the upload field starts empty again. */
  uploads: number
}

export const filesTexts = {
  en: {
    title: 'Files',
    subtitle: 'Materials of the course, sorted into folders.',
    emptyTitle: 'There are no files yet',
    emptyText: 'Materials that the teachers add will appear here.',
    folders: 'Folders',
    search: 'Search in this folder',
    clearSearch: 'Clear the search',
    upload: 'Add files',
    uploadText: 'Drop files here or choose them',
    uploadHint: 'Up to 5 MB each. They stay on this page only.',
    columns: { name: 'Name', type: 'Type', size: 'Size', changed: 'Changed' },
    open: (name: string) => `Show details of ${name}`,
    noFilesTitle: 'No files here',
    noFilesText: 'Add a file or choose another folder.',
    folder: 'Folder',
    remove: 'Delete the file',
    removed: (name: string) => `${name} was deleted.`,
    tooLarge: (names: string) => `Larger than 5 MB, not added: ${names}.`,
    types: { pdf: 'PDF document', docx: 'Text document', xlsx: 'Spreadsheet', pptx: 'Slides', png: 'Image', jpg: 'Image', other: 'File' },
  },
  uk: {
    title: 'Файли',
    subtitle: 'Матеріали курсу, розкладені по теках.',
    emptyTitle: 'Файлів ще немає',
    emptyText: 'Тут з’являться матеріали, які додадуть викладачі.',
    folders: 'Теки',
    search: 'Пошук у цій теці',
    clearSearch: 'Очистити пошук',
    upload: 'Додати файли',
    uploadText: 'Перетягніть файли сюди або виберіть їх',
    uploadHint: 'До 5 МБ кожен. Вони залишаться лише на цій сторінці.',
    columns: { name: 'Назва', type: 'Тип', size: 'Розмір', changed: 'Змінено' },
    open: (name: string) => `Показати відомості: ${name}`,
    noFilesTitle: 'Тут немає файлів',
    noFilesText: 'Додайте файл або виберіть іншу теку.',
    folder: 'Тека',
    remove: 'Видалити файл',
    removed: (name: string) => `Файл видалено: ${name}.`,
    tooLarge: (names: string) => `Понад 5 МБ, не додано: ${names}.`,
    types: { pdf: 'Документ PDF', docx: 'Текстовий документ', xlsx: 'Електронна таблиця', pptx: 'Презентація', png: 'Зображення', jpg: 'Зображення', other: 'Файл' },
  },
} satisfies Record<ScreenLocale, object>

const maxBytes = 5 * 1024 * 1024

export const loadFiles: LoadScreen<FilesData> = async locale => {
  const uk = locale === 'uk'
  return {
    status: 'ready',
    data: {
      folders: [{
        value: 'all',
        label: uk ? 'Усі файли' : 'All files',
        children: [
          { value: 'lectures', label: uk ? 'Лекції' : 'Lectures' },
          { value: 'tasks', label: uk ? 'Завдання' : 'Tasks', children: [{ value: 'answers', label: uk ? 'Відповіді' : 'Answers' }] },
        ],
      }],
      files: [
        { id: 'f1', name: uk ? 'Лекція 1.pdf' : 'Lecture 1.pdf', folder: 'lectures', bytes: 842_000, changed: '2026-12-14T10:00:00Z' },
        { id: 'f2', name: uk ? 'Лекція 2.pptx' : 'Lecture 2.pptx', folder: 'lectures', bytes: 2_340_000, changed: '2026-12-17T13:20:00Z' },
        { id: 'f3', name: uk ? 'Завдання 1.docx' : 'Task 1.docx', folder: 'tasks', bytes: 64_000, changed: '2026-12-18T09:10:00Z' },
        { id: 'f4', name: uk ? 'Оцінки.xlsx' : 'Grades.xlsx', folder: 'answers', bytes: 31_500, changed: '2026-12-22T15:45:00Z' },
      ],
    },
  }
}

export function startFiles({ folders, files }: FilesData = { folders: [], files: [] }): FilesState {
  return { folders, files, folder: folders[0]?.value ?? '', query: '', error: '', message: '', uploads: 0 }
}

const findFolder = (folders: readonly TreeItem[], value: string): TreeItem | undefined => {
  for (const folder of folders) {
    const found = folder.value === value ? folder : findFolder(folder.children ?? [], value)
    if (found) return found
  }
  return undefined
}

const allFolders = (folder: TreeItem): string[] => [folder.value, ...(folder.children ?? []).flatMap(allFolders)]

export function folderName(state: FilesState, value: string): string {
  return findFolder(state.folders, value)?.label ?? ''
}

/** Values of the folders that hold others, to show them open. */
export function openFolders(folders: readonly TreeItem[]): string[] {
  return folders.flatMap(folder => folder.children ? [folder.value, ...openFolders(folder.children)] : [])
}

/** Files of the open folder and of the folders inside it. */
export function visibleFiles(state: FilesState): StoredFile[] {
  const folder = findFolder(state.folders, state.folder)
  const inside = folder ? allFolders(folder) : []
  const query = state.query.trim().toLocaleLowerCase()
  return state.files.filter(file => inside.includes(file.folder) && file.name.toLocaleLowerCase().includes(query))
}

export function selectedFile(state: FilesState): StoredFile | undefined {
  return state.files.find(file => file.id === state.selected)
}

export function openFolder(state: FilesState, folder: string | undefined): FilesState {
  return folder ? { ...state, folder, selected: undefined, message: '' } : state
}

export function searchFiles(state: FilesState, query: string): FilesState {
  return { ...state, query, selected: undefined, message: '' }
}

export function selectFile(state: FilesState, selected: string): FilesState {
  return { ...state, selected, message: '' }
}

/** Adds every chosen file to the open folder and names the ones that are too large. */
export function addFiles(state: FilesState, added: readonly File[], locale: ScreenLocale): FilesState {
  if (added.length === 0) return state
  const accepted = added.filter(file => file.size <= maxBytes)
  const refused = added.filter(file => file.size > maxBytes)
  const uploads = state.uploads + 1
  const files = accepted.map((file, index): StoredFile => ({
    id: `u${uploads}-${index}`,
    name: file.name,
    folder: state.folder,
    bytes: file.size,
    changed: new Date(file.lastModified).toISOString(),
  }))
  return {
    ...state,
    files: [...files, ...state.files],
    query: '',
    uploads,
    error: refused.length ? filesTexts[locale].tooLarge(refused.map(file => file.name).join(', ')) : '',
    message: accepted.length === 0 ? '' : locale === 'uk'
      ? `Додано: ${countText('uk', accepted.length, { one: 'файл', few: 'файли', many: 'файлів', other: 'файлу' })}.`
      : `${countText('en', accepted.length, { one: 'file was', other: 'files were' })} added.`,
  }
}

export function removeFile(state: FilesState, id: string, locale: ScreenLocale): FilesState {
  const file = state.files.find(item => item.id === id)
  if (!file) return state
  return { ...state, files: state.files.filter(item => item !== file), selected: undefined, message: filesTexts[locale].removed(file.name) }
}

export function fileType(name: string, locale: ScreenLocale): string {
  const types = filesTexts[locale].types
  const extension = name.split('.').at(-1)!.toLowerCase()
  return Object.hasOwn(types, extension) ? types[extension as keyof typeof types] : types.other
}

export function fileSize(bytes: number, locale: ScreenLocale): string {
  const [value, unit] = bytes < 1024 ? [bytes, 'byte'] : bytes < 1024 * 1024 ? [bytes / 1024, 'kilobyte'] : [bytes / 1024 / 1024, 'megabyte']
  return formatNumber(locale, value, {
    style: 'unit',
    unit,
    unitDisplay: unit === 'byte' ? 'long' : 'short',
    maximumFractionDigits: unit === 'megabyte' ? 1 : 0,
  })
}
