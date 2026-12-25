/** @jsxImportSource @remix-run/component */
import { on, ref, type Handle } from '@remix-run/component'
import { Button } from '@umstack/remix/button'
import { Card, CardBody } from '@umstack/remix/card'
import { EmptyState } from '@umstack/remix/empty-state'
import { KeyValue, KeyValueItem } from '@umstack/remix/key-value'
import { SearchInput } from '@umstack/remix/search-input'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/remix/table'
import { TreeView } from '@umstack/remix/tree-view'
import { Upload } from '@umstack/remix/upload'
import { ScreenFrame, ScreenHeading } from '../remix-screen'
import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { addFiles, filesTexts, fileSize, fileType, folderName, loadFiles, openFolder, openFolders, removeFile, searchFiles, selectedFile, selectFile, startFiles, visibleFiles, type FilesData, type FilesState } from './files'

export function FilesScreen(handle: Handle<ScreenProps<FilesData>>) {
  let root: HTMLElement | undefined
  let state = startFiles()
  const setState = (next: FilesState) => {
    state = next
    void handle.update()
  }
  const show = (next: FilesState, focus: string) => {
    setState(next)
    focusAfterUpdate(() => root, focus)
  }

  return () => {
    const { locale = 'en', headingLevel = 1, load = loadFiles } = handle.props
    const texts = filesTexts[locale]
    const level = nextLevel(headingLevel)
    const files = visibleFiles(state)
    const file = selectedFile(state)
    return (
      <ScreenFrame {...texts} message={state.message} locale={locale} headingLevel={headingLevel} load={load} onData={(data: FilesData) => setState(startFiles(data))}>
        <div class="screen-split" mix={ref((node: HTMLElement) => { root = node })}>
          <div class="screen-stack">
            <ScreenHeading level={level}>{texts.folders}</ScreenHeading>
            <TreeView
              label={texts.folders}
              items={state.folders}
              selectionMode="single"
              disallowEmptySelection
              defaultExpandedKeys={openFolders(state.folders)}
              selectedKeys={[state.folder]}
              onSelectionChange={([folder]: string[]) => setState(openFolder(state, folder))}
            />
            <Upload
              key={state.uploads}
              label={texts.upload}
              placeholder={texts.uploadText}
              hint={texts.uploadHint}
              multiple
              errorMessage={state.error}
              onFilesChange={(added: File[]) => show(addFiles(state, added, locale), 'input[type="file"]')}
            />
          </div>
          <div class="screen-stack">
            <ScreenHeading level={level} focusTarget>{folderName(state, state.folder)}</ScreenHeading>
            <SearchInput setup={{ labelPlacement: 'outside' }} label={texts.search} clearLabel={texts.clearSearch} value={state.query} onValueChange={(query: string) => setState(searchFiles(state, query))} />
            {files.length > 0 ? (
              <Table aria-label={folderName(state, state.folder)}>
                <TableHeader>
                  <TableRow>{Object.entries(texts.columns).map(([key, label]) => <TableColumn key={key}>{label}</TableColumn>)}</TableRow>
                </TableHeader>
                <TableBody>
                  {files.map(item => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Button setup={{ size: 'sm', variant: 'light' }} aria-label={texts.open(item.name)} mix={on('click', () => show(selectFile(state, item.id), '[data-details] [data-focus]'))}>{item.name}</Button>
                      </TableCell>
                      <TableCell>{fileType(item.name, locale)}</TableCell>
                      <TableCell>{fileSize(item.bytes, locale)}</TableCell>
                      <TableCell>{formatDate(locale, item.changed)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : <EmptyState setup={{ headingLevel: nextLevel(level) }} title={texts.noFilesTitle} description={texts.noFilesText} />}
            {file ? (
              <div data-details>
                <Card>
                  <CardBody>
                    <div class="screen-stack">
                      <ScreenHeading level={nextLevel(level)} focusTarget>{file.name}</ScreenHeading>
                      <KeyValue divided>
                        <KeyValueItem label={texts.folder}>{folderName(state, file.folder)}</KeyValueItem>
                        <KeyValueItem label={texts.columns.type}>{fileType(file.name, locale)}</KeyValueItem>
                        <KeyValueItem label={texts.columns.size}>{fileSize(file.bytes, locale)}</KeyValueItem>
                        <KeyValueItem label={texts.columns.changed}>{formatDate(locale, file.changed, true)}</KeyValueItem>
                      </KeyValue>
                      <div class="screen-row">
                        <Button setup={{ color: 'danger', variant: 'light' }} mix={on('click', () => show(removeFile(state, file.id, locale), '[data-focus]'))}>{texts.remove}</Button>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              </div>
            ) : null}
          </div>
        </div>
      </ScreenFrame>
    )
  }
}
