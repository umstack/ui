import { Component, computed, ElementRef, inject, input, signal } from '@angular/core'
import { UmBreadcrumbItem, UmBreadcrumbs } from '@umstack/angular/breadcrumbs'
import { UmButton } from '@umstack/angular/button'
import { UmChip } from '@umstack/angular/chip'
import { UmKeyValue, UmKeyValueItem } from '@umstack/angular/key-value'
import { UmTab, UmTabList, UmTabPanel, UmTabs } from '@umstack/angular/tabs'
import { UmTextarea } from '@umstack/angular/textarea'
import { UmTimeline, UmTimelineItem } from '@umstack/angular/timeline'
import { ScreenFrame, ScreenHeading } from '../angular-screen'
import { focusAfterUpdate, formatDate, formatNumber, nextLevel, tabFromEvent, type HeadingLevel, type LoadScreen, type ScreenLocale } from '../screen'
import { addNote, detailTabs, detailTexts, loadDetail, openDetailTab, startDetail, togglePublished, writeNote, type CourseDetail } from './detail'

@Component({
  selector: 'detail-screen',
  standalone: true,
  imports: [ScreenFrame, ScreenHeading, UmBreadcrumbItem, UmBreadcrumbs, UmButton, UmChip, UmKeyValue, UmKeyValueItem, UmTab, UmTabList, UmTabPanel, UmTabs, UmTextarea, UmTimeline, UmTimelineItem],
  host: { style: 'display: contents' },
  template: `
    <screen-frame
      [heading]="texts().title" [subtitle]="texts().subtitle" [emptyTitle]="texts().emptyTitle" [emptyText]="texts().emptyText"
      [message]="detail().message" [locale]="locale()" [headingLevel]="headingLevel()" [load]="load()" (data)="open($event)"
    >
      <ng-template>
        <div class="screen-stack">
          <um-breadcrumbs>
            <um-breadcrumb-item href="/">{{ texts().home }}</um-breadcrumb-item>
            <um-breadcrumb-item href="/courses">{{ texts().courses }}</um-breadcrumb-item>
            <um-breadcrumb-item [isCurrent]="true">{{ course().name }}</um-breadcrumb-item>
          </um-breadcrumbs>
          <div class="screen-row">
            <screen-heading [level]="subLevel()" [text]="course().name" />
            <um-chip size="sm" variant="flat" [color]="course().published ? 'success' : 'default'">{{ course().published ? texts().published : texts().hidden }}</um-chip>
            <um-btn size="sm" [color]="course().published ? 'default' : 'primary'" (click)="toggle()">{{ course().published ? texts().hide : texts().publish }}</um-btn>
          </div>
          <um-tabs>
            <um-tab-list [ariaLabel]="texts().tabsLabel" (click)="openTab($event)" (keydown)="openTab($event)">
              @for (tab of tabs; track tab) { <um-tab [tabId]="tab" [selected]="detail().tab === tab">{{ texts().tabs[tab] }}</um-tab> }
            </um-tab-list>
            <um-tab-panel tabId="overview" [hidden]="detail().tab !== 'overview'">
              <dl um-key-value [divided]="true">
                <div um-key-value-item [label]="texts().fields.code">{{ course().code }}</div>
                <div um-key-value-item [label]="texts().fields.teacher">{{ course().teacher }}</div>
                <div um-key-value-item [label]="texts().fields.room">{{ course().room }}</div>
                <div um-key-value-item [label]="texts().fields.starts">{{ formatDate(locale(), course().starts, true) }}</div>
                <div um-key-value-item [label]="texts().fields.students">{{ formatNumber(locale(), course().students) }}</div>
              </dl>
            </um-tab-panel>
            <um-tab-panel tabId="history" [hidden]="detail().tab !== 'history'">
              <ol um-timeline [label]="texts().tabs.history">
                @for (event of course().history; track event.id) {
                  <li um-timeline-item [title]="event.text" [time]="formatDate(locale(), event.date, true)" [dateTime]="event.date">{{ event.author }}</li>
                }
              </ol>
            </um-tab-panel>
            <um-tab-panel tabId="notes" [hidden]="detail().tab !== 'notes'">
              <div class="screen-stack">
                <form class="screen-stack" novalidate (submit)="submit($event)">
                  <um-textarea [label]="texts().note" labelPlacement="outside" [value]="detail().draft" [errorMessage]="detail().error" (valueChange)="write($event)" />
                  <div class="screen-row"><um-btn type="submit" color="primary">{{ texts().addNote }}</um-btn></div>
                </form>
                @if (course().notes.length === 0) { <p class="screen-text">{{ texts().noNotes }}</p> }
                <ul class="screen-list">
                  @for (note of course().notes; track note.id) {
                    <li>
                      <div>
                        <p>{{ note.text }}</p>
                        <p class="screen-text">{{ note.author }}, <time [attr.datetime]="note.date">{{ formatDate(locale(), note.date, true) }}</time></p>
                      </div>
                    </li>
                  }
                </ul>
              </div>
            </um-tab-panel>
          </um-tabs>
        </div>
      </ng-template>
    </screen-frame>
  `,
})
export class DetailScreen {
  readonly locale = input<ScreenLocale>('en')
  readonly headingLevel = input<HeadingLevel>(1)
  readonly load = input<LoadScreen<CourseDetail>>(loadDetail)

  readonly tabs = detailTabs
  readonly formatDate = formatDate
  readonly formatNumber = formatNumber
  readonly detail = signal(startDetail())
  readonly course = computed(() => this.detail().course)
  readonly texts = computed(() => detailTexts[this.locale()])
  readonly subLevel = computed(() => nextLevel(this.headingLevel()))
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

  open(course: CourseDetail) {
    this.detail.set(startDetail(course))
  }

  toggle() {
    this.detail.update(detail => togglePublished(detail, this.locale()))
  }

  openTab(event: Event) {
    const tab = tabFromEvent(event)
    if (tab) this.detail.update(detail => openDetailTab(detail, tab))
  }

  write(draft: string) {
    this.detail.update(detail => writeNote(detail, draft))
  }

  submit(event: Event) {
    event.preventDefault()
    this.detail.update(detail => addNote(detail, this.locale()))
    focusAfterUpdate(() => this.host.nativeElement, 'textarea')
  }
}
