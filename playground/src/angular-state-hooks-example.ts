import '@angular/compiler'
import {
  type AfterViewInit,
  Component,
  computed,
  createComponent,
  ElementRef,
  inject,
  provideZonelessChangeDetection,
  signal,
} from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import {
  injectAsyncAction,
  injectCountdown,
  injectCrossTabState,
  injectDelayedLoading,
  injectDictation,
  injectFormDraft,
  injectFullscreen,
  injectIdle,
  injectInViewport,
  injectNetworkStatus,
  injectObjectUrl,
  injectPageVisibility,
  injectPrintSection,
  injectScrollPosition,
  injectShare,
  injectSpeechSynthesis,
  injectTableUrlState,
  injectThrottledCallback,
  injectUndoRedo,
  injectUnsavedChanges,
} from '@umstack/angular/hooks'
import {
  dictationText,
  fullscreenText,
  lessonPage,
  lessonTable,
  type LessonDraft,
  saveLesson,
  scrollText,
  sortMark,
  speechText,
  stateHooksTexts,
} from './state-hooks-example-data'

class StateHooksExample implements AfterViewInit {
  private readonly hostRef = inject<ElementRef<HTMLElement>>(ElementRef)
  readonly t = stateHooksTexts()

  readonly title = signal('')
  readonly refuse = signal(false)
  readonly left = signal(false)
  readonly unsaved = injectUnsavedChanges({ message: this.t.leaveQuestion })
  readonly draft = injectFormDraft<LessonDraft>({ key: 'umstack:angular:lesson', debounceMs: 300 })
  readonly save = injectAsyncAction(
    (fail: boolean): Promise<void> => saveLesson(fail, this.save.signal()),
    { onSuccess: () => { this.unsaved.markClean(); this.draft.clear() } },
  )
  readonly showSaving = injectDelayedLoading(() => this.save.state().busy)
  readonly formStatus = computed(() => {
    if (this.left()) return this.t.left
    if (this.save.state().status === 'error') return this.t.refused
    return this.unsaved.state().dirty ? this.t.dirty : this.t.clean
  })

  readonly notes = injectUndoRedo('')
  readonly table = injectTableUrlState(lessonTable)
  readonly lessons = computed(() => lessonPage(this.table.state()))

  readonly network = injectNetworkStatus()
  readonly tab = injectPageVisibility()
  readonly idle = injectIdle({ timeoutMs: 5000 })
  readonly countdown = injectCountdown({ durationMs: 10_000 })
  readonly clicks = injectCrossTabState('umstack:angular:clicks', { defaultValue: 0 })

  readonly scrollBox = signal<HTMLElement | null>(null)
  readonly scroll = injectScrollPosition(this.scrollBox)
  readonly finishLine = signal<HTMLElement | null>(null)
  readonly finish = injectInViewport(this.finishLine)
  readonly updates = signal(0)
  readonly countUpdate = injectThrottledCallback(() => this.updates.update(count => count + 1), { intervalMs: 200 })
  readonly scrollStatus = computed(() =>
    `${this.finish().inView ? this.t.seen : this.t.notSeen} ${scrollText(this.t, this.scroll(), this.updates())}`)

  readonly card = signal<HTMLElement | null>(null)
  readonly fullscreen = injectFullscreen(this.card)
  readonly fullscreenLabel = computed(() => fullscreenText(this.t, this.fullscreen.state()))
  readonly share = injectShare()
  readonly receipt = signal<HTMLElement | null>(null)
  readonly print = injectPrintSection(this.receipt)
  readonly picture = signal<File | null>(null)
  readonly pictureUrl = injectObjectUrl(this.picture)

  readonly speech = injectSpeechSynthesis({ lang: this.t.lang })
  readonly speechStatus = computed(() => speechText(this.t, this.speech.state()))
  readonly dictation = injectDictation({ lang: this.t.lang })
  readonly dictationStatus = computed(() => dictationText(this.t, this.dictation.state()))

  ngAfterViewInit(): void {
    const find = (name: string) => this.hostRef.nativeElement.querySelector<HTMLElement>(`[data-part="${name}"]`)
    this.scrollBox.set(find('scroll'))
    this.finishLine.set(find('finish'))
    this.card.set(find('card'))
    this.receipt.set(find('receipt'))
  }

  value(event: Event): string {
    return (event.target as HTMLInputElement).value
  }

  checked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked
  }

  onInput(event: Event): void {
    this.unsaved.markDirty()
    this.left.set(false)
    this.draft.saveForm(event.currentTarget as HTMLFormElement)
  }

  onSubmit(event: Event): void {
    event.preventDefault()
    void this.save.run(this.refuse())
  }

  restore(): void {
    this.title.set(this.draft.restore()?.title ?? '')
    this.unsaved.markDirty()
  }

  leave(): void {
    void this.unsaved.guardNavigation(() => this.left.set(true))
  }

  mark(column: string): string {
    return sortMark(this.table.state(), column)
  }

  addClick(): void {
    this.clicks.set(count => count + 1)
  }

  shareReceipt(): void {
    void this.share.share({ title: this.t.receipt, url: window.location.href })
  }

  choosePicture(event: Event): void {
    this.picture.set((event.target as HTMLInputElement).files?.[0] ?? null)
  }

  agree(event: Event): void {
    if (this.checked(event)) this.dictation.acknowledgeDisclosure()
    else this.dictation.revokeDisclosure()
  }
}

Component({
  selector: 'playground-state-hooks',
  standalone: true,
  template: `
    <div class="state-demo">
      <form [attr.aria-label]="t.form" (input)="onInput($event)" (submit)="onSubmit($event)">
        <h4>{{ t.form }}</h4>
        @if (draft.state().hasDraft) {
          <div class="state-demo__card state-demo__row">
            <span>{{ t.offer(draft.state().draft?.title ?? '') }}</span>
            <button type="button" (click)="restore()">{{ t.restore }}</button>
            <button type="button" (click)="draft.discard()">{{ t.discard }}</button>
          </div>
        }
        <label>{{ t.title }}<input name="title" [value]="title()" (input)="title.set(value($event))" /></label>
        <label>{{ t.code }}<input name="code" type="password" autocomplete="off" /></label>
        <div class="state-demo__row">
          <button type="submit" [disabled]="save.state().busy">{{ showSaving() ? t.saving : t.save }}</button>
          <button type="button" [disabled]="!save.state().busy" (click)="save.cancel()">{{ t.cancel }}</button>
          <button type="button" (click)="leave()">{{ t.leave }}</button>
        </div>
        <p role="status">{{ formStatus() }}</p>
      </form>
      <label class="state-demo__row">
        <input type="checkbox" [checked]="refuse()" (change)="refuse.set(checked($event))" />{{ t.refuse }}
      </label>

      <section>
        <label>{{ t.notes }}<textarea rows="2" [value]="notes.state().value" (input)="notes.set(value($event))"></textarea></label>
        <div class="state-demo__row">
          <button type="button" [disabled]="!notes.state().canUndo" (click)="notes.undo()">{{ t.undo(notes.state().pastCount) }}</button>
          <button type="button" [disabled]="!notes.state().canRedo" (click)="notes.redo()">{{ t.redo(notes.state().futureCount) }}</button>
        </div>
      </section>

      <section>
        <h4>{{ t.table }}</h4>
        <label>
          {{ t.kind }}
          <select (change)="table.setFilter('kind', value($event))">
            <option value="" [selected]="!table.state().filters['kind']">{{ t.all }}</option>
            <option value="lecture" [selected]="table.state().filters['kind'] === 'lecture'">{{ t.lecture }}</option>
            <option value="lab" [selected]="table.state().filters['kind'] === 'lab'">{{ t.lab }}</option>
          </select>
        </label>
        <table>
          <thead>
            <tr>
              <th><button type="button" (click)="table.toggleSort('name')">{{ t.name + mark('name') }}</button></th>
              <th><button type="button" (click)="table.toggleSort('minutes')">{{ t.minutes + mark('minutes') }}</button></th>
            </tr>
          </thead>
          <tbody>
            @for (row of lessons().rows; track row.name) {
              <tr><td>{{ row.name }}</td><td>{{ row.minutes }}</td></tr>
            }
          </tbody>
        </table>
        <div class="state-demo__row">
          <button type="button" [disabled]="lessons().page <= 1" (click)="table.setPage(lessons().page - 1)">{{ t.previous }}</button>
          <span>{{ t.page(lessons().page, lessons().pages) }}</span>
          <button type="button" [disabled]="lessons().page >= lessons().pages" (click)="table.setPage(lessons().page + 1)">{{ t.next }}</button>
        </div>
      </section>

      <section>
        <h4>{{ t.around }}</h4>
        <p>{{ t.network[network().quality] }} {{ t.tab[tab().state] }} {{ idle.state().idle ? t.idle : t.active }}</p>
        <div class="state-demo__row">
          <button type="button" (click)="countdown.start()">{{ t.start }}</button>
          <button type="button" [disabled]="!countdown.state().running" (click)="countdown.pause()">{{ t.pause }}</button>
          <button type="button" [disabled]="countdown.state().running || countdown.state().completed" (click)="countdown.resume()">{{ t.resume }}</button>
          <span>{{ t.seconds(countdown.state().remainingMs) }}</span>
        </div>
        <div><button type="button" (click)="addClick()">{{ t.tabs(clicks.state().value) }}</button></div>
      </section>

      <section>
        <h4>{{ t.scroll }}</h4>
        <div data-part="scroll" class="state-demo__card state-demo__scroll" tabindex="0" role="group" [attr.aria-label]="t.scroll" (scroll)="countUpdate.call()">
          <p>{{ t.scrollStart }}</p>
          <p data-part="finish" class="state-demo__finish">{{ t.finish }}</p>
        </div>
        <p>{{ scrollStatus() }}</p>
      </section>

      <section>
        <h4>{{ t.device }}</h4>
        <div data-part="card" class="state-demo__card">
          <p data-part="receipt">{{ t.receipt }}</p>
          <div class="state-demo__row">
            @if (fullscreen.state().supported) {
              <button type="button" (click)="fullscreen.toggle()">{{ fullscreenLabel() }}</button>
            } @else {
              <span>{{ t.fullscreenMissing }}</span>
            }
            <button type="button" (click)="print.print()">{{ t.print }}</button>
          </div>
        </div>
        <div class="state-demo__row">
          <button type="button" (click)="shareReceipt()">{{ t.share }}</button>
          <span role="status">{{ t.shareStatus[share.state().status] }}</span>
        </div>
        <label>{{ t.picture }}<input type="file" accept="image/*" (change)="choosePicture($event)" /></label>
        @if (pictureUrl()) {
          <img [src]="pictureUrl()" [alt]="t.pictureAlt" />
        }
      </section>

      <section>
        <h4>{{ t.sound }}</h4>
        <div class="state-demo__row">
          <button type="button" [disabled]="!speech.state().selectedVoice" (click)="speech.speak(t.sample)">{{ t.speak }}</button>
          <button type="button" [disabled]="speech.state().status !== 'speaking'" (click)="speech.cancel()">{{ t.stop }}</button>
          <span>{{ speechStatus() }}</span>
        </div>
        @if (dictation.state().supported) {
          <p>{{ dictation.state().onDevice ? t.soundStays : t.soundLeaves }}</p>
        }
        @if (dictation.state().requiresDisclosure) {
          <label class="state-demo__row">
            <input type="checkbox" [checked]="dictation.state().disclosureAcknowledged" (change)="agree($event)" />{{ t.agree }}
          </label>
        }
        <div class="state-demo__row">
          <button type="button" [disabled]="!dictation.state().supported || dictation.state().listening" (click)="dictation.start()">{{ t.dictate }}</button>
          <button type="button" [disabled]="!dictation.state().listening" (click)="dictation.stop()">{{ t.stop }}</button>
          <span role="status">{{ dictationStatus() }}</span>
        </div>
        <p>{{ dictation.state().transcript }} {{ dictation.state().interimTranscript }}</p>
      </section>
    </div>
  `,
})(StateHooksExample)

export async function mountAngularStateHooks(container: HTMLElement): Promise<() => void> {
  const app = await createApplication({ providers: [provideZonelessChangeDetection()] })
  const hostElement = container.appendChild(document.createElement('div'))
  const ref = createComponent(StateHooksExample, { environmentInjector: app.injector, hostElement })
  app.attachView(ref.hostView)
  app.tick()
  return () => {
    ref.destroy()
    app.destroy()
    container.replaceChildren()
  }
}
