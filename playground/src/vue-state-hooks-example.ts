import { createApp, defineComponent, h, ref, shallowRef } from 'vue'
import {
  useAsyncAction,
  useCountdown,
  useCrossTabState,
  useDelayedLoading,
  useDictation,
  useFormDraft,
  useFullscreen,
  useIdle,
  useInViewport,
  useNetworkStatus,
  useObjectUrl,
  usePageVisibility,
  usePrintSection,
  useScrollPosition,
  useShare,
  useSpeechSynthesis,
  useTableUrlState,
  useThrottledCallback,
  useUndoRedo,
  useUnsavedChanges,
} from '@umstack/vue/hooks'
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

const checked = (event: Event) => (event.target as HTMLInputElement).checked
const value = (event: Event) => (event.target as HTMLInputElement).value

function button(text: string, onClick: () => void, disabled = false) {
  return h('button', { type: 'button', disabled, onClick }, text)
}

const StateHooksExample = defineComponent({
  setup() {
    const t = stateHooksTexts()

    const title = ref('')
    const refuse = ref(false)
    const left = ref(false)
    const unsaved = useUnsavedChanges({ message: t.leaveQuestion })
    const draft = useFormDraft<LessonDraft>({ key: 'umstack:vue:lesson', debounceMs: 300 })
    const save = useAsyncAction(
      (fail: boolean): Promise<void> => saveLesson(fail, save.signal()),
      { onSuccess: () => { unsaved.markClean(); draft.clear() } },
    )
    const showSaving = useDelayedLoading(() => save.state.value.busy)

    const notes = useUndoRedo('')
    const table = useTableUrlState(lessonTable)

    const network = useNetworkStatus()
    const tab = usePageVisibility()
    const idle = useIdle({ timeoutMs: 5000 })
    const countdown = useCountdown({ durationMs: 10_000 })
    const clicks = useCrossTabState('umstack:vue:clicks', { defaultValue: 0 })

    const scrollBox = ref<HTMLElement | null>(null)
    const scroll = useScrollPosition(scrollBox)
    const finishLine = ref<HTMLElement | null>(null)
    const finish = useInViewport(finishLine)
    const updates = ref(0)
    const countUpdate = useThrottledCallback(() => { updates.value += 1 }, { intervalMs: 200 })

    const card = ref<HTMLElement | null>(null)
    const fullscreen = useFullscreen(card)
    const share = useShare()
    const receipt = ref<HTMLElement | null>(null)
    const print = usePrintSection(receipt)
    const picture = shallowRef<File | null>(null)
    const pictureUrl = useObjectUrl(picture)

    const speech = useSpeechSynthesis({ lang: t.lang })
    const dictation = useDictation({ lang: t.lang })

    return () => {
      const { rows, page, pages } = lessonPage(table.state.value)
      const saving = save.state.value
      const offered = draft.state.value
      const history = notes.state.value
      const time = countdown.state.value
      const heard = dictation.state.value
      return h('div', { class: 'state-demo' }, [
        h('form', {
          'aria-label': t.form,
          onInput: (event: Event) => {
            unsaved.markDirty()
            left.value = false
            draft.saveForm(event.currentTarget as HTMLFormElement)
          },
          onSubmit: (event: Event) => { event.preventDefault(); void save.run(refuse.value) },
        }, [
          h('h4', t.form),
          offered.hasDraft
            ? h('div', { class: 'state-demo__card state-demo__row' }, [
                h('span', t.offer(offered.draft?.title ?? '')),
                button(t.restore, () => { title.value = draft.restore()?.title ?? ''; unsaved.markDirty() }),
                button(t.discard, () => draft.discard()),
              ])
            : null,
          h('label', [t.title, h('input', { name: 'title', value: title.value, onInput: (event: Event) => { title.value = value(event) } })]),
          h('label', [t.code, h('input', { name: 'code', type: 'password', autocomplete: 'off' })]),
          h('div', { class: 'state-demo__row' }, [
            h('button', { type: 'submit', disabled: saving.busy }, showSaving.value ? t.saving : t.save),
            button(t.cancel, () => save.cancel(), !saving.busy),
            button(t.leave, () => { void unsaved.guardNavigation(() => { left.value = true }) }),
          ]),
          h('p', { role: 'status' }, left.value ? t.left : saving.status === 'error' ? t.refused : unsaved.state.value.dirty ? t.dirty : t.clean),
        ]),
        h('label', { class: 'state-demo__row' }, [
          h('input', { type: 'checkbox', checked: refuse.value, onChange: (event: Event) => { refuse.value = checked(event) } }),
          t.refuse,
        ]),

        h('section', [
          h('label', [t.notes, h('textarea', { rows: 2, value: history.value, onInput: (event: Event) => notes.set(value(event)) })]),
          h('div', { class: 'state-demo__row' }, [
            button(t.undo(history.pastCount), () => notes.undo(), !history.canUndo),
            button(t.redo(history.futureCount), () => notes.redo(), !history.canRedo),
          ]),
        ]),

        h('section', [
          h('h4', t.table),
          h('label', [
            t.kind,
            h('select', { value: table.state.value.filters.kind ?? '', onChange: (event: Event) => table.setFilter('kind', value(event)) }, [
              h('option', { value: '' }, t.all),
              h('option', { value: 'lecture' }, t.lecture),
              h('option', { value: 'lab' }, t.lab),
            ]),
          ]),
          h('table', [
            h('thead', h('tr', [
              h('th', button(t.name + sortMark(table.state.value, 'name'), () => table.toggleSort('name'))),
              h('th', button(t.minutes + sortMark(table.state.value, 'minutes'), () => table.toggleSort('minutes'))),
            ])),
            h('tbody', rows.map(row => h('tr', { key: row.name }, [h('td', row.name), h('td', row.minutes)]))),
          ]),
          h('div', { class: 'state-demo__row' }, [
            button(t.previous, () => table.setPage(page - 1), page <= 1),
            h('span', t.page(page, pages)),
            button(t.next, () => table.setPage(page + 1), page >= pages),
          ]),
        ]),

        h('section', [
          h('h4', t.around),
          h('p', `${t.network[network.value.quality]} ${t.tab[tab.value.state]} ${idle.state.value.idle ? t.idle : t.active}`),
          h('div', { class: 'state-demo__row' }, [
            button(t.start, () => countdown.start()),
            button(t.pause, () => countdown.pause(), !time.running),
            button(t.resume, () => countdown.resume(), time.running || time.completed),
            h('span', t.seconds(time.remainingMs)),
          ]),
          h('div', button(t.tabs(clicks.state.value.value), () => clicks.set(count => count + 1))),
        ]),

        h('section', [
          h('h4', t.scroll),
          h('div', {
            ref: scrollBox,
            class: 'state-demo__card state-demo__scroll',
            tabindex: 0,
            role: 'group',
            'aria-label': t.scroll,
            onScroll: () => countUpdate.call(),
          }, [
            h('p', t.scrollStart),
            h('p', { ref: finishLine, class: 'state-demo__finish' }, t.finish),
          ]),
          h('p', `${finish.value.inView ? t.seen : t.notSeen} ${scrollText(t, scroll.value, updates.value)}`),
        ]),

        h('section', [
          h('h4', t.device),
          h('div', { ref: card, class: 'state-demo__card' }, [
            h('p', { ref: receipt }, t.receipt),
            h('div', { class: 'state-demo__row' }, [
              fullscreen.state.value.supported
                ? button(fullscreenText(t, fullscreen.state.value), () => { void fullscreen.toggle() })
                : h('span', t.fullscreenMissing),
              button(t.print, () => { print.print() }),
            ]),
          ]),
          h('div', { class: 'state-demo__row' }, [
            button(t.share, () => { void share.share({ title: t.receipt, url: window.location.href }) }),
            h('span', { role: 'status' }, t.shareStatus[share.state.value.status]),
          ]),
          h('label', [t.picture, h('input', {
            type: 'file',
            accept: 'image/*',
            onChange: (event: Event) => { picture.value = (event.target as HTMLInputElement).files?.[0] ?? null },
          })]),
          pictureUrl.value ? h('img', { src: pictureUrl.value, alt: t.pictureAlt }) : null,
        ]),

        h('section', [
          h('h4', t.sound),
          h('div', { class: 'state-demo__row' }, [
            button(t.speak, () => { speech.speak(t.sample) }, !speech.state.value.selectedVoice),
            button(t.stop, () => speech.cancel(), speech.state.value.status !== 'speaking'),
            h('span', speechText(t, speech.state.value)),
          ]),
          heard.supported ? h('p', heard.onDevice ? t.soundStays : t.soundLeaves) : null,
          heard.requiresDisclosure
            ? h('label', { class: 'state-demo__row' }, [
                h('input', {
                  type: 'checkbox',
                  checked: heard.disclosureAcknowledged,
                  onChange: (event: Event) => checked(event) ? dictation.acknowledgeDisclosure() : dictation.revokeDisclosure(),
                }),
                t.agree,
              ])
            : null,
          h('div', { class: 'state-demo__row' }, [
            button(t.dictate, () => { dictation.start() }, !heard.supported || heard.listening),
            button(t.stop, () => dictation.stop(), !heard.listening),
            h('span', { role: 'status' }, dictationText(t, heard)),
          ]),
          h('p', `${heard.transcript} ${heard.interimTranscript}`),
        ]),
      ])
    }
  },
})

export function mountVueStateHooks(container: HTMLElement): () => void {
  const app = createApp(StateHooksExample)
  app.mount(container)
  return () => app.unmount()
}
