/** @jsxImportSource @solidjs/web */
import { createSignal, For, Show } from 'solid-js'
import { Button } from '@umstack/solid/button'
import { Card, CardBody } from '@umstack/solid/card'
import { EmptyState } from '@umstack/solid/empty-state'
import { KeyValue, KeyValueItem } from '@umstack/solid/key-value'
import { SearchInput } from '@umstack/solid/search-input'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/solid/table'
import { TreeView } from '@umstack/solid/tree-view'
import { Upload } from '@umstack/solid/upload'
import { ScreenFrame, ScreenHeading } from '../solid-screen'
import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
import { addFiles, filesTexts, fileSize, fileType, folderName, loadFiles, openFolder, openFolders, removeFile, searchFiles, selectedFile, selectFile, startFiles, visibleFiles, type FilesData, type FilesState } from './files'

export function FilesScreen(props: ScreenProps<FilesData>) {
  const locale = () => props.locale ?? 'en'
  const level = () => nextLevel(props.headingLevel ?? 1)
  const texts = () => filesTexts[locale()]
  let root: HTMLDivElement | undefined
  const [state, setState] = createSignal(startFiles())
  const files = () => visibleFiles(state())
  const show = (next: FilesState, focus: string) => {
    setState(next)
    focusAfterUpdate(() => root, focus)
  }

  return (
    <ScreenFrame {...texts()} message={state().message} locale={locale()} headingLevel={props.headingLevel ?? 1} load={props.load ?? loadFiles} onData={data => setState(startFiles(data))}>
      <div ref={root} class="screen-split">
        <div class="screen-stack">
          <ScreenHeading level={level()}>{texts().folders}</ScreenHeading>
          <TreeView
            label={texts().folders}
            items={state().folders}
            selectionMode="single"
            disallowEmptySelection
            defaultExpandedKeys={openFolders(state().folders)}
            selectedKeys={[state().folder]}
            onSelectionChange={([folder]) => setState(openFolder(state(), folder))}
          />
          {/* A new number makes a new, empty upload field. */}
          <Show when={state().uploads + 1} keyed>
            {_ => (
              <Upload
                label={texts().upload}
                placeholder={texts().uploadText}
                hint={texts().uploadHint}
                multiple
                errorMessage={state().error}
                onFilesChange={added => show(addFiles(state(), added, locale()), 'input[type="file"]')}
              />
            )}
          </Show>
        </div>
        <div class="screen-stack">
          <ScreenHeading level={level()} focusTarget>{folderName(state(), state().folder)}</ScreenHeading>
          <SearchInput label={texts().search} clearLabel={texts().clearSearch} value={state().query} onValueChange={query => setState(searchFiles(state(), query))} />
          <Show when={files().length > 0} fallback={<EmptyState title={texts().noFilesTitle} description={texts().noFilesText} headingLevel={nextLevel(level())} />}>
            <Table aria-label={folderName(state(), state().folder)}>
              <TableHeader>
                <TableRow><For each={Object.values(texts().columns)}>{label => <TableColumn>{label}</TableColumn>}</For></TableRow>
              </TableHeader>
              <TableBody>
                <For each={files()}>
                  {item => (
                    <TableRow>
                      <TableCell>
                        <Button size="sm" variant="light" aria-label={texts().open(item.name)} onClick={() => show(selectFile(state(), item.id), '[data-details] [data-focus]')}>{item.name}</Button>
                      </TableCell>
                      <TableCell>{fileType(item.name, locale())}</TableCell>
                      <TableCell>{fileSize(item.bytes, locale())}</TableCell>
                      <TableCell>{formatDate(locale(), item.changed)}</TableCell>
                    </TableRow>
                  )}
                </For>
              </TableBody>
            </Table>
          </Show>
          <Show when={selectedFile(state())}>
            {file => (
              <div data-details>
                <Card>
                  <CardBody>
                    <div class="screen-stack">
                      <ScreenHeading level={nextLevel(level())} focusTarget>{file().name}</ScreenHeading>
                      <KeyValue divided>
                        <KeyValueItem label={texts().folder}>{folderName(state(), file().folder)}</KeyValueItem>
                        <KeyValueItem label={texts().columns.type}>{fileType(file().name, locale())}</KeyValueItem>
                        <KeyValueItem label={texts().columns.size}>{fileSize(file().bytes, locale())}</KeyValueItem>
                        <KeyValueItem label={texts().columns.changed}>{formatDate(locale(), file().changed, true)}</KeyValueItem>
                      </KeyValue>
                      <div class="screen-row">
                        <Button color="danger" variant="light" onClick={() => show(removeFile(state(), file().id, locale()), '[data-focus]')}>{texts().remove}</Button>
                      </div>
                    </div>
                  </CardBody>
                </Card>
              </div>
            )}
          </Show>
        </div>
      </div>
    </ScreenFrame>
  )
}
