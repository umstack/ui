<script setup lang="ts">
import { computed, shallowRef, useTemplateRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { Card, CardBody } from '@umstack/vue/card'
import { EmptyState } from '@umstack/vue/empty-state'
import { KeyValue, KeyValueItem } from '@umstack/vue/key-value'
import { SearchInput } from '@umstack/vue/search-input'
import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from '@umstack/vue/table'
import { TreeView } from '@umstack/vue/tree-view'
import { Upload } from '@umstack/vue/upload'
import ScreenFrame from '../ScreenFrame.vue'
import { focusAfterUpdate, formatDate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { addFiles, filesTexts, fileSize, fileType, folderName, loadFiles, openFolder, openFolders, removeFile, searchFiles, selectedFile, selectFile, startFiles, visibleFiles, type FilesData, type FilesState } from './files'

const { locale = 'en', headingLevel = 1, load = loadFiles } = defineProps<{
  locale?: ScreenLocale
  headingLevel?: HeadingLevel
  load?: LoadScreen<FilesData>
}>()

const root = useTemplateRef<HTMLElement>('root')
const state = shallowRef(startFiles())
const texts = computed(() => filesTexts[locale])
const level = computed(() => nextLevel(headingLevel))
const files = computed(() => visibleFiles(state.value))
const file = computed(() => selectedFile(state.value))
const folder = computed(() => folderName(state.value, state.value.folder))

function show(next: FilesState, focus: string) {
  state.value = next
  focusAfterUpdate(() => root.value, focus)
}
function upload(event: Event) {
  const added = [...(event.target as HTMLInputElement).files ?? []]
  if (added.length > 0) show(addFiles(state.value, added, locale), 'input[type="file"]')
}
</script>

<template>
  <ScreenFrame
    :title="texts.title" :subtitle="texts.subtitle" :empty-title="texts.emptyTitle" :empty-text="texts.emptyText"
    :message="state.message" :locale="locale" :heading-level="headingLevel" :load="load" @data="state = startFiles($event)"
  >
    <div ref="root" class="screen-split">
      <div class="screen-stack">
        <component :is="`h${level}`" class="screen-heading">{{ texts.folders }}</component>
        <TreeView
          :label="texts.folders" :items="state.folders" selection-mode="single" disallow-empty-selection
          :default-expanded-keys="openFolders(state.folders)" :selected-keys="[state.folder]"
          @selection-change="state = openFolder(state, $event[0])"
        />
        <Upload
          :key="state.uploads" :label="texts.upload" :placeholder="texts.uploadText" :hint="texts.uploadHint" multiple
          :error-message="state.error" @change="upload"
        />
      </div>
      <div class="screen-stack">
        <component :is="`h${level}`" class="screen-heading" tabindex="-1" data-focus>{{ folder }}</component>
        <SearchInput :label="texts.search" :clear-label="texts.clearSearch" :value="state.query" :on-value-change="(query: string) => { state = searchFiles(state, query) }" />
        <Table v-if="files.length > 0" :aria-label="folder">
          <TableHeader>
            <TableRow><TableColumn v-for="(label, key) in texts.columns" :key="key">{{ label }}</TableColumn></TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-for="item in files" :key="item.id">
              <TableCell>
                <Button size="sm" variant="light" :aria-label="texts.open(item.name)" @click="show(selectFile(state, item.id), '[data-details] [data-focus]')">{{ item.name }}</Button>
              </TableCell>
              <TableCell>{{ fileType(item.name, locale) }}</TableCell>
              <TableCell>{{ fileSize(item.bytes, locale) }}</TableCell>
              <TableCell>{{ formatDate(locale, item.changed) }}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
        <EmptyState v-else :title="texts.noFilesTitle" :description="texts.noFilesText" :heading-level="nextLevel(level)" />
        <div v-if="file" data-details>
          <Card>
            <CardBody>
              <div class="screen-stack">
                <component :is="`h${nextLevel(level)}`" class="screen-heading" tabindex="-1" data-focus>{{ file.name }}</component>
                <KeyValue divided>
                  <KeyValueItem :label="texts.folder">{{ folderName(state, file.folder) }}</KeyValueItem>
                  <KeyValueItem :label="texts.columns.type">{{ fileType(file.name, locale) }}</KeyValueItem>
                  <KeyValueItem :label="texts.columns.size">{{ fileSize(file.bytes, locale) }}</KeyValueItem>
                  <KeyValueItem :label="texts.columns.changed">{{ formatDate(locale, file.changed, true) }}</KeyValueItem>
                </KeyValue>
                <div class="screen-row">
                  <Button color="danger" variant="light" @click="show(removeFile(state, file.id, locale), '[data-focus]')">{{ texts.remove }}</Button>
                </div>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  </ScreenFrame>
</template>
