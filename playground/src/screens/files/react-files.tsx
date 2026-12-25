/** @jsxImportSource react */
import { useRef, useState } from 'react'
import { Button } from '@umstack/react/button'
import { Card, CardBody } from '@umstack/react/card'
import { EmptyState } from '@umstack/react/empty-state'
import { KeyValue, KeyValueItem } from '@umstack/react/key-value'
import { SearchInput } from '@umstack/react/search-input'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/react/table'
import { TreeView } from '@umstack/react/tree-view'
import { Upload } from '@umstack/react/upload'
import { ScreenFrame, ScreenHeading } from '../react-screen'
import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { addFiles, filesTexts, fileSize, fileType, folderName, loadFiles, openFolder, openFolders, removeFile, searchFiles, selectedFile, selectFile, startFiles, visibleFiles, type FilesData, type FilesState } from './files'

export function FilesScreen({ locale = 'en', headingLevel = 1, load = loadFiles }: ScreenProps<FilesData>) {
  const texts = filesTexts[locale]
  const root = useRef<HTMLDivElement>(null)
  const [state, setState] = useState(() => startFiles())
  const level = nextLevel(headingLevel)
  const files = visibleFiles(state)
  const file = selectedFile(state)
  const show = (next: FilesState, focus: string) => {
    setState(next)
    focusAfterUpdate(() => root.current, focus)
  }

  return (
    <ScreenFrame {...texts} message={state.message} locale={locale} headingLevel={headingLevel} load={load} onData={data => setState(startFiles(data))}>
      <div ref={root} className="screen-split">
        <div className="screen-stack">
          <ScreenHeading level={level}>{texts.folders}</ScreenHeading>
          <TreeView
            label={texts.folders}
            items={state.folders}
            selectionMode="single"
            disallowEmptySelection
            defaultExpandedKeys={openFolders(state.folders)}
            selectedKeys={[state.folder]}
            onSelectionChange={([folder]) => setState(openFolder(state, folder))}
          />
          <Upload
            key={state.uploads}
            label={texts.upload}
            placeholder={texts.uploadText}
            hint={texts.uploadHint}
            multiple
            errorMessage={state.error}
            onFilesChange={added => show(addFiles(state, added, locale), 'input[type="file"]')}
          />
        </div>
        <div className="screen-stack">
          <ScreenHeading level={level} focusTarget>{folderName(state, state.folder)}</ScreenHeading>
          <SearchInput label={texts.search} clearLabel={texts.clearSearch} value={state.query} onValueChange={query => setState(searchFiles(state, query))} />
          {files.length > 0 ? (
            <Table aria-label={folderName(state, state.folder)}>
              <TableHeader>
                <TableRow>{Object.entries(texts.columns).map(([key, label]) => <TableColumn key={key}>{label}</TableColumn>)}</TableRow>
              </TableHeader>
              <TableBody>
                {files.map(item => (
                  <TableRow key={item.id}>
                    <TableCell>
                      <Button size="sm" variant="light" aria-label={texts.open(item.name)} onClick={() => show(selectFile(state, item.id), '[data-details] [data-focus]')}>{item.name}</Button>
                    </TableCell>
                    <TableCell>{fileType(item.name, locale)}</TableCell>
                    <TableCell>{fileSize(item.bytes, locale)}</TableCell>
                    <TableCell>{formatDate(locale, item.changed)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <EmptyState title={texts.noFilesTitle} description={texts.noFilesText} headingLevel={nextLevel(level)} />}
          {file && (
            <div data-details>
              <Card>
                <CardBody>
                  <div className="screen-stack">
                    <ScreenHeading level={nextLevel(level)} focusTarget>{file.name}</ScreenHeading>
                    <KeyValue divided>
                      <KeyValueItem label={texts.folder}>{folderName(state, file.folder)}</KeyValueItem>
                      <KeyValueItem label={texts.columns.type}>{fileType(file.name, locale)}</KeyValueItem>
                      <KeyValueItem label={texts.columns.size}>{fileSize(file.bytes, locale)}</KeyValueItem>
                      <KeyValueItem label={texts.columns.changed}>{formatDate(locale, file.changed, true)}</KeyValueItem>
                    </KeyValue>
                    <div className="screen-row">
                      <Button color="danger" variant="light" onClick={() => show(removeFile(state, file.id, locale), '[data-focus]')}>{texts.remove}</Button>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </div>
          )}
        </div>
      </div>
    </ScreenFrame>
  )
}
