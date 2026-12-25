import type { TreeItem } from '@umstack/core'
import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { button, heading, mountScreenFrame, node, onDetail, table } from '../web-screen'
import { addFiles, filesTexts, fileSize, fileType, folderName, loadFiles, openFolder, openFolders, removeFile, searchFiles, selectedFile, selectFile, startFiles, visibleFiles, type FilesData, type FilesState } from './files'

/** Draws the screen into `host`. Returns a function that removes it. */
export function mountFilesScreen(host: HTMLElement, { locale = 'en', headingLevel = 1, load = loadFiles }: ScreenProps<FilesData> = {}): () => void {
  const texts = filesTexts[locale]
  const level = nextLevel(headingLevel)
  const itemLevel = nextLevel(level)
  const focusTarget = { class: 'screen-heading', tabindex: '-1', 'data-focus': true }
  const frame = mountScreenFrame(host, {
    ...texts,
    locale,
    headingLevel,
    load,
    content: data => {
      let state = startFiles(data)
      const tree = node<HTMLElement & { items: readonly TreeItem[] }>('um-tree-view', {
        label: texts.folders,
        'selection-mode': 'single',
        'disallow-empty-selection': true,
        'default-expanded-keys': JSON.stringify(openFolders(state.folders)),
        'default-selected-keys': JSON.stringify([state.folder]),
      })
      tree.items = state.folders
      const uploadPlace = node('div')
      const folder = heading(level, '', focusTarget)
      const search = node('um-search-input', { label: texts.search, 'clear-label': texts.clearSearch })
      const results = node('div')
      const details = node('div', { 'data-details': true })

      const addUpload = () => {
        const upload = node('um-upload', { label: texts.upload, placeholder: texts.uploadText, hint: texts.uploadHint, multiple: true, 'error-message': state.error })
        onDetail<{ files: File[] }>(upload, 'files-change', ({ files }) => {
          if (files.length === 0) return
          show(addFiles(state, files, locale))
          // A new field takes the place of the one that still lists the files just added.
          addUpload()
          focus('input[type="file"]')
        })
        uploadPlace.replaceChildren(upload)
      }
      const show = (next: FilesState) => {
        state = next
        const files = visibleFiles(state)
        const file = selectedFile(state)
        const name = folderName(state, state.folder)
        frame.setMessage(state.message)
        folder.textContent = name
        results.replaceChildren(files.length > 0
          ? table(name, Object.values(texts.columns), files.map(item => [
              button(item.name, { size: 'sm', variant: 'light', 'aria-label': texts.open(item.name) }, () => {
                show(selectFile(state, item.id))
                focus('[data-details] [data-focus]')
              }),
              fileType(item.name, locale),
              fileSize(item.bytes, locale),
              formatDate(locale, item.changed),
            ]))
          : node('um-empty-state', { title: texts.noFilesTitle, description: texts.noFilesText, 'heading-level': String(itemLevel) }))
        details.hidden = !file
        details.replaceChildren(...(file ? [node('um-card', {}, node('um-card-body', {}, node('div', { class: 'screen-stack' },
          heading(itemLevel, file.name, focusTarget),
          node('um-key-value', { divided: true },
            node('um-key-value-item', { label: texts.folder }, folderName(state, file.folder)),
            node('um-key-value-item', { label: texts.columns.type }, fileType(file.name, locale)),
            node('um-key-value-item', { label: texts.columns.size }, fileSize(file.bytes, locale)),
            node('um-key-value-item', { label: texts.columns.changed }, formatDate(locale, file.changed, true))),
          node('div', { class: 'screen-row' }, button(texts.remove, { color: 'danger', variant: 'light' }, () => {
            show(removeFile(state, file.id, locale))
            focus('[data-focus]')
          })))))] : []))
      }
      const focus = (selector: string) => focusAfterUpdate(() => root, selector)

      onDetail<{ selectedKeys: string[] }>(tree, 'um-selection-change', ({ selectedKeys }) => show(openFolder(state, selectedKeys[0])))
      onDetail<{ value: string }>(search, 'um-value-change', ({ value }) => show(searchFiles(state, value)))
      const root = node('div', { class: 'screen-split' },
        node('div', { class: 'screen-stack' }, heading(level, texts.folders), tree, uploadPlace),
        node('div', { class: 'screen-stack' }, folder, search, results, details))
      addUpload()
      show(state)
      return [root]
    },
  })
  return frame.remove
}
