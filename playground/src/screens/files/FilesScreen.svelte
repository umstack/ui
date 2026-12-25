<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Card, CardBody } from '@umstack/svelte/card'
  import { EmptyState } from '@umstack/svelte/empty-state'
  import { KeyValue, KeyValueItem } from '@umstack/svelte/key-value'
  import { SearchInput } from '@umstack/svelte/search-input'
  import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/svelte/table'
  import { TreeView } from '@umstack/svelte/tree-view'
  import { Upload } from '@umstack/svelte/upload'
  import ScreenFrame from '../ScreenFrame.svelte'
  import { focusAfterUpdate, formatDate, nextLevel, type ScreenProps } from '../screen'
  import { addFiles, filesTexts, fileSize, fileType, folderName, loadFiles, openFolder, openFolders, removeFile, searchFiles, selectedFile, selectFile, startFiles, visibleFiles, type FilesData, type FilesState } from './files'

  let { locale = 'en', headingLevel = 1, load = loadFiles }: ScreenProps<FilesData> = $props()

  let root = $state<HTMLElement>()
  let storage = $state.raw(startFiles())
  const texts = $derived(filesTexts[locale])
  const level = $derived(nextLevel(headingLevel))
  const files = $derived(visibleFiles(storage))
  const file = $derived(selectedFile(storage))
  const folder = $derived(folderName(storage, storage.folder))

  function show(next: FilesState, focus: string) {
    storage = next
    focusAfterUpdate(() => root, focus)
  }
  function upload(event: Event) {
    const added = [...(event.target as HTMLInputElement).files ?? []]
    if (added.length > 0) show(addFiles(storage, added, locale), 'input[type="file"]')
  }
</script>

<ScreenFrame {...texts} message={storage.message} {locale} {headingLevel} {load} onData={data => { storage = startFiles(data) }}>
  <div bind:this={root} class="screen-split">
    <div class="screen-stack">
      <svelte:element this={`h${level}`} class="screen-heading">{texts.folders}</svelte:element>
      <TreeView
        label={texts.folders}
        items={storage.folders}
        selectionMode="single"
        disallowEmptySelection
        defaultExpandedKeys={openFolders(storage.folders)}
        selectedKeys={[storage.folder]}
        onSelectionChange={([selected]) => { storage = openFolder(storage, selected) }}
      />
      {#key storage.uploads}
        <div onchange={upload}>
          <Upload label={texts.upload} placeholder={texts.uploadText} hint={texts.uploadHint} multiple errorMessage={storage.error} />
        </div>
      {/key}
    </div>
    <div class="screen-stack">
      <svelte:element this={`h${level}`} class="screen-heading" tabindex="-1" data-focus>{folder}</svelte:element>
      <SearchInput label={texts.search} clearLabel={texts.clearSearch} value={storage.query} onValueChange={query => { storage = searchFiles(storage, query) }} />
      {#if files.length > 0}
        <Table aria-label={folder}>
          <TableHeader>
            <TableRow>{#each Object.entries(texts.columns) as [key, label] (key)}<TableColumn>{label}</TableColumn>{/each}</TableRow>
          </TableHeader>
          <TableBody>
            {#each files as item (item.id)}
              <TableRow>
                <TableCell>
                  <Button size="sm" variant="light" aria-label={texts.open(item.name)} onclick={() => show(selectFile(storage, item.id), '[data-details] [data-focus]')}>{item.name}</Button>
                </TableCell>
                <TableCell>{fileType(item.name, locale)}</TableCell>
                <TableCell>{fileSize(item.bytes, locale)}</TableCell>
                <TableCell>{formatDate(locale, item.changed)}</TableCell>
              </TableRow>
            {/each}
          </TableBody>
        </Table>
      {:else}
        <EmptyState title={texts.noFilesTitle} description={texts.noFilesText} headingLevel={nextLevel(level)} />
      {/if}
      {#if file}
        <div data-details>
          <Card>
            <CardBody>
              <div class="screen-stack">
                <svelte:element this={`h${nextLevel(level)}`} class="screen-heading" tabindex="-1" data-focus>{file.name}</svelte:element>
                <KeyValue divided>
                  <KeyValueItem label={texts.folder}>{folderName(storage, file.folder)}</KeyValueItem>
                  <KeyValueItem label={texts.columns.type}>{fileType(file.name, locale)}</KeyValueItem>
                  <KeyValueItem label={texts.columns.size}>{fileSize(file.bytes, locale)}</KeyValueItem>
                  <KeyValueItem label={texts.columns.changed}>{formatDate(locale, file.changed, true)}</KeyValueItem>
                </KeyValue>
                <div class="screen-row">
                  <Button color="danger" variant="light" onclick={() => show(removeFile(storage, file.id, locale), '[data-focus]')}>{texts.remove}</Button>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      {/if}
    </div>
  </div>
</ScreenFrame>
