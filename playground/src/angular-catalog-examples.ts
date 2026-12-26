import '@angular/compiler'
import {
  type AfterViewInit,
  Component,
  createComponent,
  ElementRef,
  inject,
  provideZonelessChangeDetection,
  signal,
  type Type,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { UmAccordion, UmAccordionItem } from '@umstack/angular/accordion'
import { UmAlert } from '@umstack/angular/alert'
import { UmBadge } from '@umstack/angular/badge'
import { UmBanner } from '@umstack/angular/banner'
import { UmButton } from '@umstack/angular/button'
import { UmInput } from '@umstack/angular/input'
import { UmProgress } from '@umstack/angular/progress'
import { UmSelect } from '@umstack/angular/select'
import { UmSlider } from '@umstack/angular/slider'
import { UmSwitch } from '@umstack/angular/switch'
import { UmTab, UmTabList, UmTabPanel, UmTabs } from '@umstack/angular/tabs'
import { UmCalendar } from '@umstack/angular/calendar'
import { UmCarousel, UmCarouselSlide } from '@umstack/angular/carousel'
import { UmBarChart, UmCalendarHeatmap, UmDonutChart, UmHeatmap, UmLineChart, UmSparkline } from '@umstack/angular/chart'
import { UmChatMessage, UmChatMessageList } from '@umstack/angular/chat-message'
import { UmFileViewer } from '@umstack/angular/file-viewer'
import { UmCheckbox } from '@umstack/angular/checkbox'
import { UmCheckboxGroup } from '@umstack/angular/checkbox-group'
import { UmCommandPalette } from '@umstack/angular/command-palette'
import { UmFeatureHint, UmProductTour } from '@umstack/angular/product-tour'
import { UmColorPicker } from '@umstack/angular/color-picker'
import { UmMaskedInput } from '@umstack/angular/masked-input'
import { UmSignaturePad } from '@umstack/angular/signature-pad'
import { UmPhoneField } from '@umstack/angular/phone-field'
import { UmMoneyField } from '@umstack/angular/money-field'
import { UmCopyButton } from '@umstack/angular/copy-button'
import { UmDateInput } from '@umstack/angular/date-input'
import { UmDiffViewer, type DiffViewerView } from '@umstack/angular/diff-viewer'
import { UmFloatingAction } from '@umstack/angular/floating-action'
import {
  injectAnnouncer,
  injectCopy,
  injectDebouncedValue,
  injectDisclosure,
  injectElementSize,
  injectHotkey,
  injectInteractOutside,
  injectMediaQuery,
  injectReducedMotion,
} from '@umstack/angular/hooks'
import { UmKeyValue, UmKeyValueItem } from '@umstack/angular/key-value'
import { UmAspectRatio, UmContainer, UmGrid, UmStack } from '@umstack/angular/layout'
import { UmMultiAutocomplete } from '@umstack/angular/multi-autocomplete'
import { UmNavLink } from '@umstack/angular/nav-link'
import { UmPagination } from '@umstack/angular/pagination'
import { UmSidebarNav, UmSidebarNavGroup } from '@umstack/angular/sidebar-nav'
import { UmTreeSelect } from '@umstack/angular/tree-select'
import { UmTreeView } from '@umstack/angular/tree-view'
import { UmTransferList } from '@umstack/angular/transfer-list'
import { moveKanbanCard, UmKanban, type KanbanMove } from '@umstack/angular/kanban'
import { saveTaskMove, taskColumns, taskLabels, taskTexts } from './kanban-example-data'
import { UmTimeline, UmTimelineItem } from '@umstack/angular/timeline'
import { keepWebElementsOut } from './angular-renderer'
import {
  accentSwatches,
  alertTones,
  calendarRange,
  campusOptions,
  type CatalogKind,
  cities,
  commands,
  defaultAccent,
  courseDetails,
  courseFaqItems,
  courses,
  courseTabItems,
  courseTree,
  createArchiveLoader,
  createGroupLoader,
  defaultAudience,
  facultyTree,
  inviteCode,
  milestones,
  phoneExamples,
  enrollment,
  revenue,
  workload,
  exportHint,
  tourSteps,
  applications,
  libraryVisits,
  roomLoad,
} from './catalog-example-data'
import { maskedInputCopy, rawText } from './masked-input-copy'
import { signaturePadTexts } from './signature-pad-texts'
import { transferListExample } from './transfer-list-example'
import { getLocale } from './i18n'
import { moneyExample } from './money-example'
import { ChatExample, chatExampleInitials, takeChatInput } from './chat-example'
import { diffExample } from './diff-viewer-example-data'
import { createSampleFiles } from './file-viewer-samples'

const frameStyle =
  'border:1px dashed var(--um-default-300, #d4d4d8);border-radius:var(--um-radius-medium, 8px);padding:0.75rem'
const tileStyle =
  'padding:0.5rem 0.75rem;border-radius:var(--um-radius-medium, 8px);border:1px solid var(--um-default-200, #e4e4e7);background:var(--um-content1, #ffffff);font-size:0.875rem'
const fabStageStyle =
  'position:relative;contain:layout;transform:translateZ(0);min-block-size:10.5rem;inline-size:100%;max-inline-size:26rem;border:1px dashed var(--um-default-300, #d4d4d8);border-radius:var(--um-radius-large, 12px);padding:1rem;background:var(--um-content1, #ffffff);overflow:hidden'
const panelStyle =
  'padding:0.75rem;border-radius:var(--um-radius-medium, 8px);border:1px solid var(--um-primary, #006fee);background:var(--um-content1, #ffffff);font-size:0.875rem'
const measuredStyle =
  'max-inline-size:100%;min-block-size:3.5rem;padding:0.5rem 0.75rem;border:1px dashed var(--um-primary, #006fee);border-radius:var(--um-radius-medium, 8px);background:var(--um-content1, #ffffff);font-size:0.875rem'

class StackHost {
  readonly courses = courses
  readonly frameStyle = frameStyle
  readonly tileStyle = tileStyle
  readonly selected = signal('')
}
Component({
  standalone: true,
  imports: [UmStack],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular stack — vertical (gap 8)</strong>
      <div [style]="frameStyle">
        <um-stack [gap]="8">
          @for (course of courses; track course) {
            <div [style]="tileStyle">{{ course }}</div>
          }
        </um-stack>
      </div>
      <strong>Angular stack — horizontal (wrap, space-between)</strong>
      <div [style]="frameStyle">
        <um-stack direction="horizontal" [gap]="12" align="center" justify="between" [wrap]="true">
          @for (course of courses; track course) {
            <button type="button" [style]="tileStyle" (click)="selected.set(course)">{{ course }}</button>
          }
        </um-stack>
      </div>
      <output aria-live="polite">
        {{ selected() ? 'Selected course: ' + selected() : courses.length + ' courses in vertical and horizontal stacks.' }}
      </output>
    </div>
  `,
})(StackHost)

class GridHost {
  readonly courses = courses
  readonly tileStyle = tileStyle
  readonly selected = signal('')
}
Component({
  standalone: true,
  imports: [UmGrid],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular grid — 2 columns</strong>
      <um-grid [columns]="2" [gap]="12">
        @for (course of courses; track course) {
          <div [style]="tileStyle">{{ course }}</div>
        }
      </um-grid>
      <strong>Angular grid — auto-fit (min 140px)</strong>
      <um-grid [minItemWidth]="140" [gap]="12">
        @for (course of courses; track course) {
          <button type="button" [style]="tileStyle" (click)="selected.set(course)">{{ course }}</button>
        }
      </um-grid>
      <output aria-live="polite">
        {{ selected() ? 'Selected grid course: ' + selected() : courses.length + ' courses in fixed and auto-fit grids.' }}
      </output>
    </div>
  `,
})(GridHost)

class ContainerHost {
  readonly courses = courses
  readonly frameStyle = frameStyle
  readonly tileStyle = tileStyle
}
Component({
  standalone: true,
  imports: [UmContainer],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular container — sm, md, and flush md</strong>
      <div [style]="frameStyle">
        <um-container size="sm">
          <div [style]="tileStyle">size="sm": {{ courses[0] }} &amp; {{ courses[1] }}</div>
        </um-container>
      </div>
      <div [style]="frameStyle">
        <um-container size="md">
          <div [style]="tileStyle">size="md": {{ courses.join(' · ') }}</div>
        </um-container>
      </div>
      <div [style]="frameStyle">
        <um-container size="md" [flush]="true">
          <div [style]="tileStyle">size="md" flush: {{ courses.join(' · ') }}</div>
        </um-container>
      </div>
      <output aria-live="polite">Container variants: sm, md, and flush md ({{ courses.length }} courses).</output>
    </div>
  `,
})(ContainerHost)

class AspectRatioHost {
  readonly frames = [
    { ratio: '16 / 9', label: '16 / 9', alt: `${courses[0]} 16 by 9 course thumbnail` },
    { ratio: '4 / 3', label: '4 / 3', alt: `${courses[1]} 4 by 3 lecture preview` },
    { ratio: 1, label: '1 / 1', alt: `${courses[2]} square course badge` },
  ]
}
Component({
  standalone: true,
  imports: [UmAspectRatio],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular aspect ratio</strong>
      <div style="display:flex;gap:1rem;flex-wrap:wrap">
        @for (frame of frames; track frame.label) {
          <div style="inline-size:10.5rem;max-inline-size:100%">
            <div style="font-size:0.8125rem;margin-block-end:0.25rem">{{ frame.label }}</div>
            <div style="border-radius:8px;overflow:hidden">
              <um-aspect-ratio [ratio]="frame.ratio">
                <img src="/avatar-demo.svg" [alt]="frame.alt" />
              </um-aspect-ratio>
            </div>
          </div>
        }
      </div>
      <output aria-live="polite">Showing {{ frames.length }} aspect ratio frames (16 / 9, 4 / 3, 1 / 1).</output>
    </div>
  `,
})(AspectRatioHost)

class TimelineHost {
  readonly milestones = milestones
  readonly currentIndex = 1
}
Component({
  standalone: true,
  imports: [UmTimeline, UmTimelineItem],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:30rem">
      <strong>Angular timeline</strong>
      <ol um-timeline label="Angular course timeline">
        @for (step of milestones; track step.title; let i = $index) {
          <li
            um-timeline-item
            [title]="step.title"
            [time]="step.time"
            [color]="step.color"
            [current]="i === currentIndex"
          >{{ step.description }}</li>
        }
      </ol>
      <output aria-live="polite">
        Current milestone: {{ milestones[currentIndex].title }} ({{ milestones[currentIndex].time }}).
      </output>
    </div>
  `,
})(TimelineHost)

class KeyValueHost {
  readonly details = courseDetails
}
Component({
  standalone: true,
  imports: [UmKeyValue, UmKeyValueItem],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:28rem">
      <strong>Angular course details</strong>
      <dl um-key-value [divided]="true">
        @for (detail of details; track detail.label) {
          <div um-key-value-item [label]="detail.label">{{ detail.value }}</div>
        }
      </dl>
      <output aria-live="polite">{{ details.length }} divided key-value rows.</output>
    </div>
  `,
})(KeyValueHost)

class BannerHost {
  readonly course = courses[0]
  readonly visible = signal(true)
  readonly status = signal('Banner visible.')

  onAction(): void {
    this.status.set('Action triggered: View schedule.')
  }

  onDismiss(): void {
    this.visible.set(false)
    this.status.set('Banner dismissed.')
  }

  restore(): void {
    this.visible.set(true)
    this.status.set('Banner restored.')
  }
}
Component({
  standalone: true,
  imports: [UmBanner],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular banner</strong>
      @if (visible()) {
        <um-banner
          label="Angular course notice"
          color="warning"
          [dismissible]="true"
          closeLabel="Dismiss Angular notice"
          (dismiss)="onDismiss()"
        >
          {{ course }} enrollment closes this Friday.
          <button actions type="button" (click)="onAction()">View schedule</button>
        </um-banner>
      }
      <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap">
        <button type="button" (click)="restore()">Restore banner</button>
        <output aria-live="polite">{{ status() }}</output>
      </div>
    </div>
  `,
})(BannerHost)

class CarouselHost {
  readonly courses = courses
  readonly tileStyle = tileStyle
  readonly index = signal(0)
}
Component({
  standalone: true,
  imports: [UmCarousel, UmCarouselSlide],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%">
      <um-carousel label="Angular courses" [slidesPerView]="2" [index]="index()" (indexChange)="index.set($event)">
        @for (course of courses; track course) {
          <um-carousel-slide [label]="course"><div [style]="tileStyle">{{ course }}</div></um-carousel-slide>
        }
      </um-carousel>
      <output>First visible course: {{ courses[index()] }}</output>
    </div>
  `,
})(CarouselHost)

class ChatMessageHost {
  readonly chat = new ChatExample(next => this.state.set(next))
  readonly state = signal(this.chat.state)
  readonly text = this.chat.text
  readonly label = `Angular: ${this.text.conversation}`
  readonly initials = chatExampleInitials
  submit(event: Event) {
    if (this.state().busy) event.preventDefault()
    else this.chat.send(takeChatInput(event))
  }
  ngOnDestroy() { this.chat.dispose() }
}
Component({
  standalone: true,
  imports: [UmChatMessage, UmChatMessageList, UmCopyButton],
  template: `
    <div class="chat-example">
      <um-chat-message-list
        [label]="label" [labels]="text.list" [hasOlder]="state().hasOlder" [loadingOlder]="state().loadingOlder"
        [followOwn]="true" (loadOlder)="chat.loadOlder()"
      >
        @for (message of state().messages; track message.id) {
          <um-chat-message
            [author]="message.author" [time]="message.time" [side]="message.side" [variant]="message.variant"
            [status]="message.status" [statusText]="message.statusText" [continued]="message.continued"
            [sources]="message.sources" [labels]="message.labels"
          >
            <span avatar class="chat-example-avatar">{{ initials(message.author) }}</span>
            <p>{{ message.text }}</p>
            @if (message.status === 'failed') {
              <button actions type="button" class="chat-example-button" (click)="chat.retry(message.id)">{{ text.retry }}</button>
            }
            @if (message.variant === 'plain' && !message.status) {
              <um-copy-button actions [text]="message.text" [label]="text.copy" [copiedLabel]="text.copied" size="sm" variant="light" [iconOnly]="true" />
            }
          </um-chat-message>
        }
      </um-chat-message-list>
      <form class="chat-example-form" (submit)="submit($event)">
        <input name="message" required autocomplete="off" [attr.aria-label]="text.input" [placeholder]="text.placeholder" />
        <button type="submit" class="chat-example-button" [disabled]="state().busy">{{ text.send }}</button>
        <button type="button" class="chat-example-button" (click)="chat.receive()">{{ text.receive }}</button>
      </form>
    </div>
  `,
})(ChatMessageHost)

class DiffViewerHost {
  readonly diff = diffExample()
  readonly view = signal<DiffViewerView>('split')
}
Component({
  standalone: true,
  imports: [UmDiffViewer],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%">
      <um-diff-viewer
        [label]="'Angular: ' + diff.name"
        [oldText]="diff.oldText"
        [newText]="diff.newText"
        [labels]="diff.labels"
        [view]="view()"
        (viewChange)="view.set($event)"
      />
      <output>view: {{ view() }}</output>
    </div>
  `,
})(DiffViewerHost)

class FileViewerHost {
  readonly files = createSampleFiles()
  readonly index = signal(0)
}
Component({
  standalone: true,
  imports: [UmFileViewer],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%">
      <um-file-viewer label="Angular course attachments" [files]="files" [index]="index()" (indexChange)="index.set($event)" />
      <output>Showing file {{ index() + 1 }}</output>
    </div>
  `,
})(FileViewerHost)

class FloatingActionHost {
  readonly fabStageStyle = fabStageStyle
  readonly count = signal(0)
  readonly status = signal('No actions triggered yet.')

  onAction(): void {
    const next = this.count() + 1
    this.count.set(next)
    this.status.set(`Action triggered (${next}): Angular add course.`)
  }
}
Component({
  standalone: true,
  imports: [UmFloatingAction],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:100%">
      <strong>Angular floating action</strong>
      <div [style]="fabStageStyle">
        <p style="margin:0;font-size:0.875rem">Contained floating action stage.</p>
        <um-floating-action
          label="Angular add course"
          [extended]="true"
          placement="bottom-end"
          color="primary"
          (action)="onAction()"
        >
          <span icon>+</span>
        </um-floating-action>
      </div>
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(FloatingActionHost)

class SidebarNavHost {
  readonly courses = courses
  readonly active = signal(courses[0])

  select(event: MouseEvent, item: string): void {
    event.preventDefault()
    this.active.set(item)
  }
}
Component({
  standalone: true,
  imports: [UmSidebarNav, UmSidebarNavGroup, UmNavLink],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;inline-size:18rem;max-inline-size:100%">
      <strong>Angular sidebar navigation</strong>
      <um-sidebar-nav label="Angular course navigation">
        <um-sidebar-nav-group title="Courses" [defaultOpen]="true">
          @for (course of courses; track course) {
            <um-nav-link
              href="#/components/sidebar-nav"
              [active]="active() === course"
              (activated)="select($event, course)"
            >{{ course }}</um-nav-link>
          }
        </um-sidebar-nav-group>
        <um-sidebar-nav-group title="Settings">
          <um-nav-link
            href="#/components/sidebar-nav"
            [active]="active() === 'Grading'"
            (activated)="select($event, 'Grading')"
          >Grading</um-nav-link>
          <um-nav-link
            href="#/components/sidebar-nav"
            [active]="active() === 'Access'"
            (activated)="select($event, 'Access')"
          >Access</um-nav-link>
        </um-sidebar-nav-group>
      </um-sidebar-nav>
      <output aria-live="polite">Active section: {{ active() }}</output>
    </div>
  `,
})(SidebarNavHost)

class CalendarHost {
  readonly range = calendarRange
  readonly value = signal(calendarRange.defaultValue)
}
Component({
  standalone: true,
  imports: [UmCalendar],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem">
      <strong>Angular calendar</strong>
      <um-calendar
        label="Angular course calendar"
        description="Choose a date between 7 September and 30 October 2026."
        [locale]="range.locale"
        [min]="range.min"
        [max]="range.max"
        [value]="value()"
        (valueChange)="value.set($event)"
      />
      <output aria-live="polite">Selected date: {{ value() }}</output>
    </div>
  `,
})(CalendarHost)

class ColorPickerHost {
  readonly swatches = accentSwatches
  readonly value = signal(defaultAccent)
  readonly submitted = signal('Not submitted')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    const formData = new FormData(event.target as HTMLFormElement)
    this.submitted.set(String(formData.get('accent') ?? '') || 'empty')
  }

  onReset(): void {
    this.value.set(defaultAccent)
    this.submitted.set('Reset')
  }
}
Component({
  standalone: true,
  imports: [UmColorPicker],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:22rem">
      <form
        style="display:flex;flex-direction:column;gap:0.75rem"
        (submit)="onSubmit($event)"
        (reset)="onReset()"
      >
        <um-color-picker
          name="accent"
          label="Angular course color"
          description="Pick a swatch, open the picker, or type a color."
          [alpha]="true"
          [required]="true"
          [swatches]="swatches"
          [value]="value()"
          (valueChange)="value.set($event)"
        />
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="submit">Submit color</button>
          <button type="reset">Reset color</button>
        </div>
      </form>
      <output aria-live="polite">Value: {{ value() || 'empty' }} · FormData: {{ submitted() }}</output>
    </div>
  `,
})(ColorPickerHost)

class MaskedInputHost {
  readonly copy = maskedInputCopy()
  readonly rawText = rawText
  readonly value = signal('')
  readonly shown = signal('')
  readonly sent = signal(this.copy.nothing)

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    this.sent.set(`${this.copy.sent}: ${rawText(new FormData(event.target as HTMLFormElement).get('iban'))}`)
  }

  onReset(): void {
    this.value.set('')
    this.shown.set('')
    this.sent.set(this.copy.nothing)
  }
}
Component({
  standalone: true,
  imports: [UmMaskedInput],
  template: `
    <form
      style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:26rem"
      (submit)="onSubmit($event)"
      (reset)="onReset()"
    >
      <um-masked-input
        mask="iban"
        name="iban"
        [label]="'Angular: ' + copy.iban"
        [description]="copy.ibanHelp"
        [incompleteMessage]="copy.ibanShort"
        [required]="true"
        [value]="value()"
        (valueChange)="value.set($event)"
        (maskChange)="shown.set($event.masked)"
      />
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <button type="submit">{{ copy.save }}</button>
        <button type="reset">{{ copy.reset }}</button>
      </div>
      <p role="status" style="margin:0">
        {{ copy.shown }}: {{ rawText(shown()) }} · {{ copy.raw }}: {{ rawText(value()) }} · {{ sent() }}
      </p>
    </form>
  `,
})(MaskedInputHost)

class SignaturePadHost {
  readonly texts = signaturePadTexts()
  readonly value = signal('')
  readonly submitted = signal('')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    this.submitted.set(this.texts.describe(new FormData(event.target as HTMLFormElement).get('signature')))
  }

  onReset(): void {
    this.value.set('')
    this.submitted.set('')
  }
}
Component({
  standalone: true,
  imports: [UmSignaturePad],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:30rem">
      <form style="display:grid;gap:0.75rem" (submit)="onSubmit($event)" (reset)="onReset()">
        <um-signature-pad
          name="signature"
          [label]="texts.label + ' (Angular)'"
          [description]="texts.description"
          [labels]="texts.labels"
          [required]="true"
          [value]="value()"
          (valueChange)="value.set($event)"
        />
        <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
          <button type="submit">{{ texts.submit }}</button>
          <button type="reset">{{ texts.reset }}</button>
        </div>
      </form>
      <output aria-live="polite">{{ submitted() || texts.describe(value()) }}</output>
    </div>
  `,
})(SignaturePadHost)

class PhoneFieldHost {
  readonly example = phoneExamples[getLocale()]
  readonly value = signal('')
  readonly country = signal<string | undefined>('UA')
  readonly submitted = signal('')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    this.submitted.set(String(new FormData(event.target as HTMLFormElement).get('phone')))
  }

  onReset(): void {
    this.value.set('')
    this.country.set('UA')
    this.submitted.set('')
  }
}
Component({
  standalone: true,
  imports: [UmPhoneField],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:22rem">
      <form
        style="display:flex;flex-direction:column;gap:0.75rem"
        (submit)="onSubmit($event)"
        (reset)="onReset()"
      >
        <um-phone-field
          name="phone"
          [label]="'Angular: ' + example.label"
          [description]="example.description"
          [locale]="example.locale"
          [labels]="example.labels"
          defaultCountry="UA"
          [required]="true"
          [value]="value()"
          (valueChange)="value.set($event)"
          (countryChange)="country.set($event)"
        />
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="submit">{{ example.submit }}</button>
          <button type="reset">{{ example.reset }}</button>
        </div>
      </form>
      <output aria-live="polite">{{ country() }}: {{ value() || '—' }} · FormData: {{ submitted() || '—' }}</output>
    </div>
  `,
})(PhoneFieldHost)

class MoneyFieldHost {
  readonly example = moneyExample()
  readonly value = signal(this.example.defaultPrice)
  readonly currency = signal(this.example.defaultCurrency)
  readonly submitted = signal('')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    this.submitted.set(this.example.describeSubmission(event.target as HTMLFormElement))
  }

  onReset(): void {
    this.value.set(this.example.defaultPrice)
    this.currency.set(this.example.defaultCurrency)
    this.submitted.set('')
  }
}
Component({
  standalone: true,
  imports: [UmMoneyField],
  template: `
    <form
      style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:22rem"
      (submit)="onSubmit($event)"
      (reset)="onReset()"
    >
      <um-money-field
        name="price"
        currencyName="currency"
        [label]="'Angular: ' + example.price"
        [description]="example.priceHelp"
        [locale]="example.locale"
        [labels]="example.labels"
        [currencies]="example.currencies"
        [required]="true"
        [value]="value()"
        [currency]="currency()"
        (valueChange)="value.set($event)"
        (currencyChange)="currency.set($event)"
      />
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <button type="submit">{{ example.submit }}</button>
        <button type="reset">{{ example.reset }}</button>
      </div>
      <!-- Not an output element: a form reset replaces its text node, and later updates would be lost. -->
      <p role="status" style="margin:0">{{ submitted() || example.describe(value(), currency()) }}</p>
    </form>
  `,
})(MoneyFieldHost)

class DateInputHost {
  readonly range = calendarRange
  readonly value = signal(calendarRange.defaultValue)
  readonly submitted = signal('Not submitted')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    const formData = new FormData(event.target as HTMLFormElement)
    this.submitted.set(String(formData.get('courseDate') ?? '') || 'empty')
  }

  onReset(): void {
    this.value.set(calendarRange.defaultValue)
    this.submitted.set('Reset')
  }
}
Component({
  standalone: true,
  imports: [UmDateInput],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:22rem">
      <form
        style="display:flex;flex-direction:column;gap:0.75rem"
        (submit)="onSubmit($event)"
        (reset)="onReset()"
      >
        <um-date-input
          name="courseDate"
          label="Angular course date"
          description="Enter a date between 7 September and 30 October 2026."
          [locale]="range.locale"
          [min]="range.min"
          [max]="range.max"
          [value]="value()"
          [clearable]="true"
          (valueChange)="value.set($event)"
        />
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="submit">Submit date</button>
          <button type="reset">Reset date</button>
        </div>
      </form>
      <output aria-live="polite">Value: {{ value() || 'empty' }} · FormData: {{ submitted() }}</output>
    </div>
  `,
})(DateInputHost)

class MultiAutocompleteHost {
  readonly cities = cities
  readonly selected = signal<string[]>(['kyiv'])
}
Component({
  standalone: true,
  imports: [UmMultiAutocomplete],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:24rem">
      <um-multi-autocomplete
        name="cities"
        label="Angular study cities"
        placeholder="Filter cities"
        description="Select one or more cities."
        [items]="cities"
        [value]="selected()"
        [clearable]="true"
        (selectionChange)="selected.set($event)"
      />
      <output aria-live="polite">
        Selected cities: {{ selected().length ? selected().join(', ') : 'none' }}
      </output>
    </div>
  `,
})(MultiAutocompleteHost)

class ProductTourHost {
  readonly steps = tourSteps('angular')
  readonly open = signal(false)
  readonly status = signal('Not seen yet')
}
Component({
  standalone: true,
  imports: [UmProductTour],
  template: `
    <div style="display:grid;gap:0.75rem;justify-items:start">
      <button type="button" (click)="open.set(true)">Start the Angular tour</button>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <input id="tour-angular-search" type="search" aria-label="Search Angular courses" />
        <button type="button" id="tour-angular-filter">Filter</button>
        <button type="button" id="tour-angular-create">New course</button>
      </div>
      <um-product-tour
        version="2026-12"
        [steps]="steps"
        [open]="open()"
        (openChange)="open.set($event)"
        (end)="status.set('Seen version ' + $event.version + ' (' + $event.reason + ')')"
      />
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(ProductTourHost)

class FeatureHintHost {
  readonly hint = exportHint
  readonly open = signal(false)
}
Component({
  standalone: true,
  imports: [UmFeatureHint],
  template: `
    <div>
      <button type="button" id="hint-angular" (click)="open.set(true)">Export from Angular</button>
      <um-feature-hint
        target="#hint-angular"
        [title]="hint.title"
        [content]="hint.content"
        [version]="hint.version"
        [open]="open()"
        (openChange)="open.set($event)"
      />
    </div>
  `,
})(FeatureHintHost)

class CommandPaletteHost {
  readonly commands = commands
  readonly open = signal<boolean | undefined>(false)
  readonly status = signal('No command yet')
}
Component({
  standalone: true,
  imports: [UmCommandPalette],
  template: `
    <div style="display:grid;gap:0.75rem;justify-items:start">
      <button type="button" aria-haspopup="dialog" (click)="open.set(true)">Open Angular commands</button>
      <um-command-palette
        label="Angular course commands"
        [items]="commands"
        [open]="open()"
        (openChange)="open.set($event)"
        (action)="status.set('Ran: ' + $event.item.label)"
      />
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(CommandPaletteHost)

class TransferListHost {
  readonly example = transferListExample()
  readonly value = signal(this.example.enrolled)
  readonly saved = signal('')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    const submitted = new FormData(event.target as HTMLFormElement).getAll('students')
    this.saved.set(`${this.example.text.saved}: ${submitted.join(', ')}`)
  }

  onReset(): void {
    this.value.set(this.example.enrolled)
    this.saved.set('')
  }
}
Component({
  standalone: true,
  imports: [UmTransferList],
  template: `
    <form style="display:grid;gap:0.75rem;inline-size:100%" (submit)="onSubmit($event)" (reset)="onReset()">
      <um-transfer-list
        name="students"
        [label]="'Angular: ' + example.text.students"
        [items]="example.students"
        [labels]="example.labels"
        [required]="true"
        [reorderable]="true"
        [value]="value()"
        (valueChange)="value.set($event)"
      />
      <div style="display:flex;gap:0.5rem">
        <button type="submit">{{ example.text.save }}</button>
        <button type="reset">{{ example.text.reset }}</button>
      </div>
      <p role="status" style="margin:0">{{ saved() }}</p>
    </form>
  `,
})(TransferListHost)

class TreeSelectHost {
  readonly items = facultyTree
  readonly loadChildren = createGroupLoader()
  readonly selected = signal<string[]>(defaultAudience)
  readonly submitted = signal('Not submitted yet')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    this.submitted.set(`Submitted: ${new FormData(event.target as HTMLFormElement).getAll('audience').join(', ')}`)
  }

  onReset(): void {
    this.selected.set(defaultAudience)
    this.submitted.set('Reset')
  }
}
Component({
  standalone: true,
  imports: [UmTreeSelect],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
      <form style="display:grid;gap:0.75rem" (submit)="onSubmit($event)" (reset)="onReset()">
        <um-tree-select
          name="audience"
          label="Angular course audience"
          selectionMode="multiple"
          [searchable]="true"
          [clearable]="true"
          [required]="true"
          [items]="items"
          [loadChildren]="loadChildren"
          [(selectedKeys)]="selected"
        />
        <div style="display:flex;gap:0.5rem">
          <button type="submit">Submit audience</button>
          <button type="reset">Reset audience</button>
        </div>
      </form>
      <output aria-live="polite">Value: {{ selected().join(', ') || 'empty' }}; {{ submitted() }}</output>
    </div>
  `,
})(TreeSelectHost)

class KanbanHost {
  readonly texts = taskTexts()
  readonly labels = taskLabels()
  readonly columns = signal(taskColumns())
  readonly status = signal(this.texts.hint)
  async save(move: KanbanMove) {
    this.status.set(this.texts.saving)
    const accepted = await saveTaskMove(move)
    if (accepted) this.columns.update(current => moveKanbanCard(current, move))
    this.status.set(accepted ? this.texts.saved : this.texts.refused)
  }
}
Component({
  standalone: true,
  imports: [UmKanban],
  template: `
    <div style="display:grid;gap:0.75rem;min-inline-size:0">
      <um-kanban
        [label]="'Angular: ' + texts.name"
        [columns]="columns()"
        [labels]="labels"
        (move)="$event.waitUntil(save($event))"
      />
      <output>{{ status() }}</output>
    </div>
  `,
})(KanbanHost)

class TreeViewHost {
  readonly items = courseTree
  readonly expanded = ['lessons']
  readonly loadChildren = createArchiveLoader()
  readonly selected = signal<string[]>(['week-1'])
}
Component({
  standalone: true,
  imports: [UmTreeView],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
      <um-tree-view
        label="Angular course files"
        selectionMode="multiple"
        [items]="items"
        [defaultExpandedKeys]="expanded"
        [loadChildren]="loadChildren"
        [(selectedKeys)]="selected"
      />
      <output aria-live="polite">Selected: {{ selected().length ? selected().join(', ') : 'none' }}</output>
    </div>
  `,
})(TreeViewHost)

class CheckboxGroupHost {
  readonly courses = courses
  readonly defaultSelected = [courses[0].toLowerCase()]
  readonly selected = signal<string[]>([...this.defaultSelected])
  readonly submitted = signal('Not submitted')

  onSubmit(event: SubmitEvent): void {
    event.preventDefault()
    const values = new FormData(event.target as HTMLFormElement).getAll('courses').map(String)
    this.submitted.set(values.length ? values.join(', ') : 'none')
  }

  onReset(): void {
    this.selected.set([...this.defaultSelected])
    this.submitted.set('Reset')
  }
}
Component({
  standalone: true,
  imports: [UmCheckboxGroup, UmCheckbox],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:24rem">
      <form
        style="display:flex;flex-direction:column;gap:0.75rem"
        (submit)="onSubmit($event)"
        (reset)="onReset()"
      >
        <um-checkbox-group
          name="courses"
          label="Angular required courses"
          description="Choose at least one course."
          [defaultValue]="defaultSelected"
          [required]="true"
          (valueChange)="selected.set($event)"
        >
          @for (course of courses; track course) {
            <um-checkbox [value]="course.toLowerCase()">{{ course }}</um-checkbox>
          }
        </um-checkbox-group>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
          <button type="submit">Submit courses</button>
          <button type="reset">Reset courses</button>
        </div>
      </form>
      <output aria-live="polite">
        Selected: {{ selected().length ? selected().join(', ') : 'none' }} · Submitted: {{ submitted() }}
      </output>
    </div>
  `,
})(CheckboxGroupHost)

class PaginationHost {
  readonly page = signal(1)
}
Component({
  standalone: true,
  imports: [UmPagination],
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem">
      <strong>Angular pagination</strong>
      <um-pagination
        label="Angular pages"
        [total]="12"
        [page]="page()"
        [showControls]="true"
        (pageChange)="page.set($event)"
      />
      <output aria-live="polite">Page {{ page() }} of 12</output>
    </div>
  `,
})(PaginationHost)

class HooksHost implements AfterViewInit {
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef)
  readonly toggleEl = signal<HTMLElement | null>(null)
  readonly panelEl = signal<HTMLElement | null>(null)
  readonly measuredEl = signal<HTMLElement | null>(null)

  readonly disclosure = injectDisclosure()
  readonly code = signal(inviteCode)
  readonly copy = injectCopy(this.code, {
    onCopy: (text) => this.status.set(`Copied ${text}`),
    onCopyError: () => this.status.set('Clipboard unavailable'),
  })
  readonly query = signal('')
  readonly debounced = injectDebouncedValue(this.query, 200)
  readonly size = injectElementSize(this.measuredEl)
  readonly announcer = injectAnnouncer()
  readonly isWide = injectMediaQuery('(min-width: 48rem)')
  readonly reducedMotion = injectReducedMotion()

  readonly status = signal('Panel closed.')
  readonly boxWidth = signal('180px')
  readonly announcementCount = signal(0)
  readonly panelStyle = panelStyle
  readonly measuredStyle = measuredStyle
  readonly round = Math.round

  readonly hotkeyBinding = injectHotkey('mod+shift+e', () => {
    this.disclosure.toggle()
    this.status.set(
      this.disclosure.isOpen() ? 'Panel opened via Mod+Shift+E.' : 'Panel closed via Mod+Shift+E.',
    )
  })

  readonly outsideBinding = injectInteractOutside(
    [this.panelEl, this.toggleEl],
    () => {
      this.disclosure.close()
      this.status.set('Panel closed via outside press.')
    },
    { disabled: () => !this.disclosure.isOpen() },
  )

  ngAfterViewInit(): void {
    const root = this.hostRef.nativeElement
    this.toggleEl.set(root.querySelector<HTMLElement>('[data-hook="toggle"]'))
    this.panelEl.set(root.querySelector<HTMLElement>('[data-hook="panel"]'))
    this.measuredEl.set(root.querySelector<HTMLElement>('[data-hook="measured"]'))
  }

  togglePanel(): void {
    this.disclosure.toggle()
    this.status.set(this.disclosure.isOpen() ? 'Panel opened.' : 'Panel closed.')
  }

  onQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value)
  }

  announce(): void {
    const next = this.announcementCount() + 1
    this.announcementCount.set(next)
    const message = `Angular course status updated (${next})`
    this.announcer.announce(message, 'polite')
    this.status.set(`Announced: ${message}`)
  }
}
Component({
  standalone: true,
  template: `
    <div style="display:flex;flex-direction:column;gap:0.75rem;max-inline-size:32rem">
      <strong>Angular hooks (inject*)</strong>
      <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
        <button
          type="button"
          data-hook="toggle"
          [attr.aria-expanded]="disclosure.isOpen()"
          (click)="togglePanel()"
        >{{ disclosure.isOpen() ? 'Close' : 'Open' }} panel (Mod+Shift+E)</button>
        <button type="button" (click)="copy.copy()">Copy {{ code() }} ({{ copy.state() }})</button>
        <button type="button" (click)="announce()">Announce</button>
      </div>
      <div data-hook="panel" [hidden]="!disclosure.isOpen()" [style]="panelStyle">
        Disclosure panel controlled by <code>injectDisclosure</code>, <code>injectHotkey</code>, and <code>injectInteractOutside</code>.
      </div>
      <label style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
        <span>Angular debounced filter</span>
        <input type="text" [value]="query()" placeholder="Type to debounce" (input)="onQuery($event)" />
      </label>
      <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap">
        <button type="button" (click)="boxWidth.set('180px')">180px</button>
        <button type="button" (click)="boxWidth.set('280px')">280px</button>
        <div data-hook="measured" [style]="'inline-size:' + boxWidth() + ';' + measuredStyle">
          Measured box: {{ round(size().width) }} × {{ round(size().height) }} px
        </div>
      </div>
      <div style="font-size:0.875rem">
        Debounced: <strong>{{ debounced() || '—' }}</strong> ·
        Viewport ≥ 48rem: <strong>{{ isWide() ? 'wide' : 'narrow' }}</strong> ·
        Reduced motion: <strong>{{ reducedMotion() ? 'reduced' : 'standard' }}</strong>
      </div>
      <output aria-live="polite">{{ status() }}</output>
    </div>
  `,
})(HooksHost)

class ButtonHost {
  readonly clicks = signal(0)
  readonly loading = signal(false)
  increment(): void { this.clicks.update(n => n + 1) }
  toggleLoading(): void { this.loading.update(v => !v) }
  reset(): void {
    this.clicks.set(0)
    this.loading.set(false)
  }
}
Component({
  standalone: true,
  imports: [UmButton],
  template: `
    <div style="display:grid;gap:0.75rem">
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">
        <um-btn type="button" color="primary" variant="solid" (click)="increment()">
          Save draft ({{ clicks() }})
        </um-btn>
        <um-btn type="button" color="secondary" variant="bordered" [loading]="loading()" (click)="toggleLoading()">
          {{ loading() ? 'Syncing' : 'Toggle loading' }}
        </um-btn>
        <um-btn type="button" color="default" variant="flat" (click)="reset()">
          Reset
        </um-btn>
      </div>
      <output aria-live="polite">
        Angular clicks: {{ clicks() }} · Loading: {{ loading() ? 'active' : 'idle' }}
      </output>
    </div>
  `,
})(ButtonHost)

class InputHost {
  readonly title = signal('Algorithms & Data Structures')
}
Component({
  standalone: true,
  imports: [UmInput],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
      <um-inp
        label="Angular course title"
        placeholder="Enter a course title"
        description="Visible in the student syllabus."
        variant="bordered"
        [value]="title()"
        (valueChange)="title.set($event)"
        (clear)="title.set('')"
      />
      <output aria-live="polite">
        Value: {{ title() || 'empty' }} ({{ title().length }} chars)
      </output>
    </div>
  `,
})(InputHost)

class SelectHost {
  readonly options = campusOptions
  readonly campus = signal('kyiv')
  readonly campusLabel = signal(campusOptions[0]!.label)
  onSelect(event: { value: string; label: string }): void {
    this.campus.set(event.value)
    this.campusLabel.set(event.label)
  }
}
Component({
  standalone: true,
  imports: [UmSelect],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
      <um-select
        label="Angular campus"
        placeholder="Choose a campus"
        variant="bordered"
        [options]="options"
        [value]="campus()"
        [clearable]="true"
        (selectionChange)="onSelect($event)"
      />
      <output aria-live="polite">
        Selected campus: {{ campus() ? campusLabel() + ' (' + campus() + ')' : 'none' }}
      </output>
    </div>
  `,
})(SelectHost)

class SwitchHost {
  readonly enabled = signal(true)
}
Component({
  standalone: true,
  imports: [UmSwitch],
  template: `
    <div style="display:grid;gap:0.75rem">
      <um-switch
        color="success"
        name="angularNotifications"
        [checked]="enabled()"
        (checkedChange)="enabled.set($event)"
      >
        Enable Angular course notifications
      </um-switch>
      <output aria-live="polite">
        Notifications: {{ enabled() ? 'enabled' : 'paused' }}
      </output>
    </div>
  `,
})(SwitchHost)

class TabsHost {
  readonly tabs = courseTabItems
  readonly activeTab = signal<string>(courseTabItems[0].id)
}
Component({
  standalone: true,
  imports: [UmTabs, UmTabList, UmTab, UmTabPanel],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem">
      <um-tabs variant="underlined" color="primary">
        <um-tab-list ariaLabel="Angular course sections">
          @for (tab of tabs; track tab.id) {
            <um-tab [tabId]="tab.id" [selected]="activeTab() === tab.id" (click)="activeTab.set(tab.id)">
              {{ tab.label }}
            </um-tab>
          }
        </um-tab-list>
        @for (tab of tabs; track tab.id) {
          <um-tab-panel [tabId]="tab.id" [hidden]="activeTab() !== tab.id">
            <p style="margin:0.75rem 0 0">{{ tab.body }}</p>
          </um-tab-panel>
        }
      </um-tabs>
      <output aria-live="polite">Active Angular tab: {{ activeTab() }}</output>
    </div>
  `,
})(TabsHost)

class AccordionHost {
  readonly items = courseFaqItems
  readonly compact = signal(false)
}
Component({
  standalone: true,
  imports: [UmAccordion, UmAccordionItem, UmButton],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem">
      <div>
        <um-btn type="button" size="sm" variant="bordered" (click)="compact.set(!compact())">
          {{ compact() ? 'Standard spacing' : 'Compact spacing' }}
        </um-btn>
      </div>
      <um-accordion variant="splitted" selectionMode="single" [compact]="compact()">
        @for (faq of items; track faq.key; let i = $index) {
          <um-accordion-item [title]="faq.title" [subtitle]="faq.subtitle" [defaultOpen]="i === 0">
            {{ faq.body }}
          </um-accordion-item>
        }
      </um-accordion>
      <output aria-live="polite">
        Angular accordion density: {{ compact() ? 'compact' : 'standard' }} ({{ items.length }} items)
      </output>
    </div>
  `,
})(AccordionHost)

class AlertHost {
  readonly tones = alertTones
  readonly toneIndex = signal(0)
  readonly dismissed = signal(false)
  selectTone(index: number): void {
    this.toneIndex.set(index)
    this.dismissed.set(false)
  }
}
Component({
  standalone: true,
  imports: [UmAlert, UmButton],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:34rem">
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        @for (item of tones; track item.color; let i = $index) {
          <um-btn
            type="button"
            size="sm"
            [color]="item.color"
            [variant]="i === toneIndex() ? 'solid' : 'bordered'"
            (click)="selectTone(i)"
          >
            {{ item.label }}
          </um-btn>
        }
      </div>
      @if (!dismissed()) {
        <um-alert
          [color]="tones[toneIndex()]!.color"
          variant="flat"
          [title]="tones[toneIndex()]!.title"
          [dismissible]="true"
          (dismiss)="dismissed.set(true)"
        >
          {{ tones[toneIndex()]!.body }}
        </um-alert>
      } @else {
        <div>
          <um-btn type="button" size="sm" variant="flat" (click)="dismissed.set(false)">
            Restore alert
          </um-btn>
        </div>
      }
      <output aria-live="polite">
        Angular alert: {{ dismissed() ? 'dismissed' : tones[toneIndex()]!.label + ' (' + tones[toneIndex()]!.title + ')' }}
      </output>
    </div>
  `,
})(AlertHost)

class BadgeHost {
  readonly tileStyle = tileStyle
  readonly unread = signal(3)
  increment(): void { this.unread.update(n => n + 1) }
}
Component({
  standalone: true,
  imports: [UmBadge, UmButton],
  template: `
    <div style="display:grid;gap:0.75rem">
      <div style="display:flex;gap:1.25rem;align-items:center;flex-wrap:wrap">
        <um-badge [content]="unread()" color="danger" [invisible]="unread() === 0">
          <um-btn type="button" variant="flat" (click)="increment()">Inbox</um-btn>
        </um-badge>
        <um-badge [dot]="true" color="success">
          <span [style]="tileStyle">Live status</span>
        </um-badge>
        <um-btn type="button" size="sm" variant="bordered" (click)="increment()">+1 unread</um-btn>
        <um-btn type="button" size="sm" variant="light" (click)="unread.set(0)">Mark read</um-btn>
      </div>
      <output aria-live="polite">Angular unread notifications: {{ unread() }}</output>
    </div>
  `,
})(BadgeHost)

class SliderHost {
  readonly hours = signal(8)
}
Component({
  standalone: true,
  imports: [UmSlider],
  template: `
    <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
      <um-slider
        label="Angular study hours per week"
        [min]="1"
        [max]="20"
        [step]="1"
        color="primary"
        [showValue]="true"
        [value]="hours()"
        (valueChange)="hours.set($event)"
      />
      <output aria-live="polite">Target workload: {{ hours() }} hours/week</output>
    </div>
  `,
})(SliderHost)

class ProgressHost {
  readonly value = signal(60)
  readonly striped = signal(false)
  step(delta: number): void {
    this.value.update(v => Math.max(0, Math.min(100, v + delta)))
  }
}
Component({
  standalone: true,
  imports: [UmProgress, UmButton],
  template: `
    <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:28rem">
      <um-progress
        label="Angular course completion"
        [value]="value()"
        [color]="value() >= 100 ? 'success' : 'primary'"
        [striped]="striped()"
        [showValueLabel]="true"
      />
      <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
        <um-btn type="button" size="sm" variant="bordered" (click)="step(-10)">-10%</um-btn>
        <um-btn type="button" size="sm" color="primary" variant="flat" (click)="step(10)">+10%</um-btn>
        <um-btn type="button" size="sm" variant="light" (click)="striped.set(!striped())">
          {{ striped() ? 'Solid bar' : 'Striped bar' }}
        </um-btn>
      </div>
      <output aria-live="polite">
        Angular progress: {{ value() }}% ({{ striped() ? 'striped' : 'solid' }})
      </output>
    </div>
  `,
})(ProgressHost)

const hosts: Record<CatalogKind, Type<unknown>> = {
  button: ButtonHost,
  input: InputHost,
  select: SelectHost,
  switch: SwitchHost,
  tabs: TabsHost,
  accordion: AccordionHost,
  alert: AlertHost,
  badge: BadgeHost,
  slider: SliderHost,
  progress: ProgressHost,
  stack: StackHost,
  grid: GridHost,
  container: ContainerHost,
  'aspect-ratio': AspectRatioHost,
  timeline: TimelineHost,
  'key-value': KeyValueHost,
  banner: BannerHost,
  'floating-action': FloatingActionHost,
  'sidebar-nav': SidebarNavHost,
  calendar: CalendarHost,
  'color-picker': ColorPickerHost,
  'masked-input': MaskedInputHost,
  'signature-pad': SignaturePadHost,
  'phone-field': PhoneFieldHost,
  'money-field': MoneyFieldHost,
  'date-input': DateInputHost,
  'multi-autocomplete': MultiAutocompleteHost,
  'tree-select': TreeSelectHost,
  'tree-view': TreeViewHost,
  'transfer-list': TransferListHost,
  kanban: KanbanHost,
  'checkbox-group': CheckboxGroupHost,
  pagination: PaginationHost,
  'command-palette': CommandPaletteHost,
  hooks: HooksHost,
  carousel: CarouselHost,
  'diff-viewer': DiffViewerHost,
  'line-chart': UmLineChart,
  'bar-chart': UmBarChart,
  'donut-chart': UmDonutChart,
  'product-tour': ProductTourHost,
  'feature-hint': FeatureHintHost,
  sparkline: UmSparkline,
  heatmap: UmHeatmap,
  'calendar-heatmap': UmCalendarHeatmap,
  'chat-message': ChatMessageHost,
  'file-viewer': FileViewerHost,
}

export const angularKinds = Object.keys(hosts) as CatalogKind[]

const chartInputs: Partial<Record<CatalogKind, object>> = {
  'line-chart': enrollment,
  'bar-chart': revenue,
  'donut-chart': workload,
  sparkline: { ...applications, dataTable: true },
  heatmap: roomLoad,
  'calendar-heatmap': libraryVisits,
}

export async function mount(container: HTMLElement, kind: CatalogKind): Promise<() => void> {
  const app = await createApplication({
    providers: [provideZonelessChangeDetection()],
  })
  keepWebElementsOut(app.injector)
  const host = document.createElement('div')
  container.append(host)
  let ref: ReturnType<typeof createComponent>
  try {
    ref = createComponent(hosts[kind], {
      environmentInjector: app.injector,
      hostElement: host,
    })
    for (const [name, value] of Object.entries(chartInputs[kind] ?? {})) ref.setInput(name, value)
    app.attachView(ref.hostView)
    app.tick()
  } catch (error) {
    app.destroy()
    container.replaceChildren()
    throw error
  }

  let destroyed = false
  return () => {
    if (destroyed) return
    destroyed = true
    ref.destroy()
    app.destroy()
    container.replaceChildren()
  }
}
