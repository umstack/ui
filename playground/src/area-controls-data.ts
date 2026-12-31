import type { ContextMenuItem } from '@umstack/core'

/** Sample content of the range slider, splitter, hover card, and context menu. */
export const areaControlsData = {
  en: {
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
  },
  uk: {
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
  },
}
