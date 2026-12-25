import { Component, computed, ElementRef, inject, input, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmCard, UmCardBody } from '@umstack/angular/card'
import { UmEmptyState } from '@umstack/angular/empty-state'
import { UmKeyValue, UmKeyValueItem } from '@umstack/angular/key-value'
import { UmSearchInput } from '@umstack/angular/search-input'
import { UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableHeader, UmTableRow } from '@umstack/angular/table'
import { UmTreeView } from '@umstack/angular/tree-view'
import { UmUpload } from '@umstack/angular/upload'
import { ScreenFrame, ScreenHeading } from '../angular-screen'
import { focusAfterUpdate, formatDate, nextLevel, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { addFiles, filesTexts, fileSize, fileType, folderName, loadFiles, openFolder, openFolders, removeFile, searchFiles, selectedFile, selectFile, startFiles, visibleFiles, type FilesData, type FilesState } from './files'

@Component({
  selector: 'files-screen',
  standalone: true,
  imports: [ScreenFrame, ScreenHeading, UmButton, UmCard, UmCardBody, UmEmptyState, UmKeyValue, UmKeyValueItem, UmSearchInput, UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableHeader, UmTableRow, UmTreeView, UmUpload],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [message]="state().message" [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="open($event)"
    >
      <ng-template>
        <div class="screen-split">
          <div class="screen-stack">
            <screen-heading [level]="level()" [text]="texts().folders" />
            <um-tree-view
              [label]="texts().folders" [items]="state().folders" selectionMode="single" [disallowEmptySelection]="true"
              [defaultExpandedKeys]="expanded()" [selectedKeys]="selected()" (selectedKeysChange)="choose($event[0])"
            />
            <um-upload
              [label]="texts().upload" [placeholder]="texts().uploadText" [hint]="texts().uploadHint" [multiple]="true"
              [errorMessage]="state().error" (change)="upload($event)"
            />
          </div>
          <div class="screen-stack">
            <screen-heading [level]="level()" [text]="folder()" [focusTarget]="true" />
            <um-search-input [label]="texts().search" [clearLabel]="texts().clearSearch" [value]="state().query" (valueChange)="search($event)" />
            @if (files().length > 0) {
              <um-table [aria-label]="folder()">
                <um-table-header>
                  <um-table-row>
                    <um-table-column>{{ texts().columns.name }}</um-table-column>
                    <um-table-column>{{ texts().columns.type }}</um-table-column>
                    <um-table-column>{{ texts().columns.size }}</um-table-column>
                    <um-table-column>{{ texts().columns.changed }}</um-table-column>
                  </um-table-row>
                </um-table-header>
                <um-table-body>
                  @for (item of files(); track item.id) {
                    <um-table-row>
                      <um-table-cell><um-btn size="sm" variant="light" [aria-label]="texts().open(item.name)" (click)="select(item.id)">{{ item.name }}</um-btn></um-table-cell>
                      <um-table-cell>{{ fileType(item.name, locale()) }}</um-table-cell>
                      <um-table-cell>{{ fileSize(item.bytes, locale()) }}</um-table-cell>
                      <um-table-cell>{{ formatDate(locale(), item.changed) }}</um-table-cell>
                    </um-table-row>
                  }
                </um-table-body>
              </um-table>
            } @else {
              <um-empty-state [title]="texts().noFilesTitle" [description]="texts().noFilesText" [headingLevel]="itemLevel()" />
            }
            @if (file(); as item) {
              <div data-details>
                <um-card>
                  <um-card-body>
                    <div class="screen-stack">
                      <screen-heading [level]="itemLevel()" [text]="item.name" [focusTarget]="true" />
                      <dl um-key-value [divided]="true">
                        <div um-key-value-item [label]="texts().folder">{{ folderName(state(), item.folder) }}</div>
                        <div um-key-value-item [label]="texts().columns.type">{{ fileType(item.name, locale()) }}</div>
                        <div um-key-value-item [label]="texts().columns.size">{{ fileSize(item.bytes, locale()) }}</div>
                        <div um-key-value-item [label]="texts().columns.changed">{{ formatDate(locale(), item.changed, true) }}</div>
                      </dl>
                      <div class="screen-row"><um-btn color="danger" variant="light" (click)="remove(item.id)">{{ texts().remove }}</um-btn></div>
                    </div>
                  </um-card-body>
                </um-card>
              </div>
            }
          </div>
        </div>
      </ng-template>
    </screen-frame>
  `,
})
export class FilesScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<FilesData>>(loadFiles)

  readonly fileSize = fileSize
  readonly fileType = fileType
  readonly folderName = folderName
  readonly formatDate = formatDate
  readonly state = signal(startFiles())
  readonly texts = computed(() => filesTexts[this.locale()])
  readonly level = computed(() => nextLevel(this.headingLevel()))
  readonly itemLevel = computed(() => nextLevel(this.level()))
  readonly files = computed(() => visibleFiles(this.state()))
  readonly file = computed(() => selectedFile(this.state()))
  readonly folder = computed(() => folderName(this.state(), this.state().folder))
  readonly expanded = computed(() => openFolders(this.state().folders))
  readonly selected = computed(() => [this.state().folder])
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  open(data: FilesData) {
    this.state.set(startFiles(data))
  }

  choose(folder: string | undefined) {
    this.state.update(state => openFolder(state, folder))
  }

  search(query: string) {
    this.state.update(state => searchFiles(state, query))
  }

  upload(event: Event) {
    const field = event.target as HTMLInputElement
    const added = [...field.files ?? []]
    // The files are in the list now, and the same file can be chosen again.
    field.value = ''
    if (added.length > 0) this.show(addFiles(this.state(), added, this.locale()), 'input[type="file"]')
  }

  select(id: string) {
    this.show(selectFile(this.state(), id), '[data-details] [data-focus]')
  }

  remove(id: string) {
    this.show(removeFile(this.state(), id, this.locale()), '[data-focus]')
  }

  private show(next: FilesState, focus: string) {
    this.state.set(next)
    focusAfterUpdate(() => this.host.nativeElement, focus)
  }
}
