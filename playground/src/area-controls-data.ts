import type { ContextMenuItem, EditableTextRefusal, MenubarItem } from '@umstack/core'

/** Sample content of the range slider, splitter, hover card, context menu, menubar, and editable text. */
export const areaControlsData = {
  en: {
    editable: { label: 'Course name', value: 'Linear Algebra', description: 'Students see this name in the timetable.', taken: 'Another course is called “Geometry”. Choose another name.' },
    range: { label: 'Tuition fee per year', description: 'The list below shows matching courses.' },
    splitter: { label: 'Size of the course list', courses: ['Algorithms', 'Databases', 'Geometry'], title: 'Algorithms', text: 'Sorting, graphs, and dynamic programming. Lectures on Monday at 9:00.' },
    card: { before: 'The course is taught by', name: 'Olena Kovalenko', label: 'About Olena Kovalenko', role: 'Professor, Computer Science', place: 'Room 214, Monday to Thursday', write: 'Write a message' },
    menu: {
      label: 'Actions with the file',
      hint: 'Right-click a file, hold a finger on it, or press Shift+F10.',
      files: ['Syllabus.pdf', 'Lecture 1.pdf', 'Homework.docx'],
      done: 'Last action',
      items: [
        { key: 'open', label: 'Open', icon: '📄' },
        { key: 'copy', label: 'Copy link', icon: '🔗', shortcut: 'Ctrl+C' },
        { key: 'move', label: 'Move to', icon: '📁', items: [{ key: 'archive', label: 'Archive' }, { key: 'drafts', label: 'Drafts' }] },
        { key: 'pin', label: 'Keep at the top', checked: true, separator: true },
        { key: 'rename', label: 'Rename', disabled: true },
        { key: 'delete', label: 'Delete', icon: '🗑️', danger: true, separator: true },
      ] as ContextMenuItem[],
    },
    menubar: {
      label: 'Document',
      items: [
        { key: 'file', label: 'File', items: [
          { key: 'new', label: 'New', shortcut: 'Ctrl+N' },
          { key: 'export', label: 'Export', items: [{ key: 'pdf', label: 'PDF' }, { key: 'docx', label: 'Word' }] },
          { key: 'print', label: 'Print', shortcut: 'Ctrl+P', separator: true },
        ] },
        { key: 'edit', label: 'Edit', items: [{ key: 'undo', label: 'Undo', shortcut: 'Ctrl+Z' }, { key: 'copy', label: 'Copy', shortcut: 'Ctrl+C' }] },
        { key: 'view', label: 'View', items: [{ key: 'outline', label: 'Show the outline', checked: true }, { key: 'words', label: 'Word count', checked: false }] },
        { key: 'tools', label: 'Tools', disabled: true, items: [{ key: 'spelling', label: 'Spelling' }] },
      ] as MenubarItem[],
    },
  },
  uk: {
    editable: { label: 'Назва курсу', value: 'Лінійна алгебра', description: 'Студенти бачать цю назву в розкладі.', taken: 'Інший курс уже називається «Геометрія». Виберіть іншу назву.' },
    range: { label: 'Вартість навчання за рік', description: 'Нижче показано відповідні курси.' },
    splitter: { label: 'Розмір списку курсів', courses: ['Алгоритми', 'Бази даних', 'Геометрія'], title: 'Алгоритми', text: 'Сортування, графи й динамічне програмування. Лекції в понеділок о 9:00.' },
    card: { before: 'Курс викладає', name: 'Олена Коваленко', label: 'Про Олену Коваленко', role: 'Професорка, комп’ютерні науки', place: 'Кабінет 214, з понеділка до четверга', write: 'Написати повідомлення' },
    menu: {
      label: 'Дії з файлом',
      hint: 'Натисніть файл правою кнопкою, утримуйте на ньому палець або натисніть Shift+F10.',
      files: ['Програма курсу.pdf', 'Лекція 1.pdf', 'Домашнє завдання.docx'],
      done: 'Остання дія',
      items: [
        { key: 'open', label: 'Відкрити', icon: '📄' },
        { key: 'copy', label: 'Копіювати посилання', icon: '🔗', shortcut: 'Ctrl+C' },
        { key: 'move', label: 'Перемістити до', icon: '📁', items: [{ key: 'archive', label: 'Архів' }, { key: 'drafts', label: 'Чернетки' }] },
        { key: 'pin', label: 'Тримати вгорі', checked: true, separator: true },
        { key: 'rename', label: 'Перейменувати', disabled: true },
        { key: 'delete', label: 'Видалити', icon: '🗑️', danger: true, separator: true },
      ] as ContextMenuItem[],
    },
    menubar: {
      label: 'Документ',
      items: [
        { key: 'file', label: 'Файл', items: [
          { key: 'new', label: 'Створити', shortcut: 'Ctrl+N' },
          { key: 'export', label: 'Експортувати', items: [{ key: 'pdf', label: 'PDF' }, { key: 'docx', label: 'Word' }] },
          { key: 'print', label: 'Друкувати', shortcut: 'Ctrl+P', separator: true },
        ] },
        { key: 'edit', label: 'Правка', items: [{ key: 'undo', label: 'Скасувати', shortcut: 'Ctrl+Z' }, { key: 'copy', label: 'Копіювати', shortcut: 'Ctrl+C' }] },
        { key: 'view', label: 'Вигляд', items: [{ key: 'outline', label: 'Показувати зміст', checked: true }, { key: 'words', label: 'Кількість слів', checked: false }] },
        { key: 'tools', label: 'Інструменти', disabled: true, items: [{ key: 'spelling', label: 'Правопис' }] },
      ] as MenubarItem[],
    },
  },
}

/** A pretend server that needs a moment and refuses one name. */
export function saveCourseName(locale: keyof typeof areaControlsData, value: string): Promise<EditableTextRefusal | undefined> {
  const isTaken = /^(geometry|геометрія)$/i.test(value)
  return new Promise(resolve => { setTimeout(() => resolve(isTaken ? { error: areaControlsData[locale].editable.taken } : undefined), 800) })
}
