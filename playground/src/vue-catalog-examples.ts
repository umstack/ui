import { createApp, defineComponent, h, onBeforeUnmount, ref, shallowRef } from 'vue'
import { Button } from '@umstack/vue/button'
import { Input } from '@umstack/vue/input'
import { Select } from '@umstack/vue/select'
import { Switch } from '@umstack/vue/switch'
import { Tabs, TabList, Tab, TabPanel } from '@umstack/vue/tabs'
import { Accordion, AccordionItem } from '@umstack/vue/accordion'
import { Alert } from '@umstack/vue/alert'
import { Badge } from '@umstack/vue/badge'
import { Slider } from '@umstack/vue/slider'
import { Progress } from '@umstack/vue/progress'
import { AspectRatio, Container, Grid, Stack } from '@umstack/vue/layout'
import { Timeline, TimelineItem } from '@umstack/vue/timeline'
import { KeyValue, KeyValueItem } from '@umstack/vue/key-value'
import { Banner } from '@umstack/vue/banner'
import { Carousel, CarouselSlide } from '@umstack/vue/carousel'
import { ChatMessage, ChatMessageList } from '@umstack/vue/chat-message'
import { CopyButton } from '@umstack/vue/copy-button'
import { DiffViewer, type DiffViewerView } from '@umstack/vue/diff-viewer'
import { FileViewer } from '@umstack/vue/file-viewer'
import { FloatingAction } from '@umstack/vue/floating-action'
import { SidebarNav, SidebarNavGroup } from '@umstack/vue/sidebar-nav'
import { TreeSelect } from '@umstack/vue/tree-select'
import { TreeView } from '@umstack/vue/tree-view'
import { TransferList } from '@umstack/vue/transfer-list'
import { Kanban, moveKanbanCard, type KanbanMoveEvent } from '@umstack/vue/kanban'
import { saveTaskMove, taskColumns, taskLabels, taskTexts } from './kanban-example-data'
import { NavLink } from '@umstack/vue/nav-link'
import { Calendar } from '@umstack/vue/calendar'
import { ColorPicker } from '@umstack/vue/color-picker'
import { MaskedInput } from '@umstack/vue/masked-input'
import { SignaturePad } from '@umstack/vue/signature-pad'
import { PhoneField } from '@umstack/vue/phone-field'
import { MoneyField } from '@umstack/vue/money-field'
import { DateInput } from '@umstack/vue/date-input'
import { MultiAutocomplete } from '@umstack/vue/multi-autocomplete'
import { CheckboxGroup } from '@umstack/vue/checkbox-group'
import { Checkbox } from '@umstack/vue/checkbox'
import { Pagination } from '@umstack/vue/pagination'
import { CommandPalette, type CommandItem } from '@umstack/vue/command-palette'
import { BarChart, CalendarHeatmap, DonutChart, Heatmap, LineChart, Sparkline } from '@umstack/vue/chart'
import { FeatureHint, ProductTour, type TourEndDetails } from '@umstack/vue/product-tour'
import {
  useAnnouncer,
  useCopy,
  useDebouncedValue,
  useDisclosure,
  useElementSize,
  useHotkey,
  useInteractOutside,
  useMediaQuery,
  useReducedMotion,
} from '@umstack/vue/hooks'
import {
  accentSwatches,
  alertTones,
  calendarRange,
  campusOptions,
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
  applications,
  libraryVisits,
  roomLoad,
  type CatalogKind,
  exportHint,
  tourSteps,
} from './catalog-example-data'
import { maskedInputCopy, rawText } from './masked-input-copy'
import { signaturePadTexts } from './signature-pad-texts'
import { transferListExample } from './transfer-list-example'
import { getLocale } from './i18n'
import { moneyExample } from './money-example'
import { ChatExample, chatExampleInitials, takeChatInput } from './chat-example'
import { diffExample } from './diff-viewer-example-data'
import { createSampleFiles } from './file-viewer-samples'

const tileStyle = 'padding:0.5rem 0.75rem;border:1px solid var(--um-default-200,#e4e4e7);border-radius:var(--um-radius-medium,8px)'
const frameStyle = 'border:1px dashed var(--um-default-300,#d4d4d8);border-radius:var(--um-radius-medium,8px);padding:0.75rem'
const fabStageStyle = 'position:relative;contain:layout;transform:translateZ(0);min-block-size:9.5rem;inline-size:100%;max-inline-size:24rem;border:1px dashed var(--um-default-300,#d4d4d8);border-radius:var(--um-radius-large,12px);padding:1rem;overflow:hidden'

const VueHooksDemo = defineComponent({
  setup() {
    const status = ref('Ready')
    const query = ref('')
    const wideBox = ref(false)
    const triggerRef = ref<HTMLButtonElement | null>(null)
    const panelRef = ref<HTMLDivElement | null>(null)
    const boxRef = ref<HTMLDivElement | null>(null)

    const { isOpen, toggle, close } = useDisclosure({
      onOpenChange: (open) => {
        status.value = open ? 'Quick panel opened' : 'Quick panel closed'
      },
    })
    useHotkey('mod+shift+e', () => {
      toggle()
      status.value = isOpen.value ? 'Opened via Mod+Shift+E' : 'Closed via Mod+Shift+E'
    })
    useInteractOutside(
      [panelRef, triggerRef],
      () => {
        close()
        status.value = 'Closed on outside press'
      },
      { disabled: () => !isOpen.value },
    )

    const { state: copyState, copy } = useCopy(() => inviteCode, {
      onCopy: (text) => { status.value = `Copied ${text}` },
      onCopyError: () => { status.value = 'Clipboard unavailable' },
    })
    const debouncedQuery = useDebouncedValue(query, 200)
    const { width, height } = useElementSize(boxRef)
    const { announce } = useAnnouncer()
    const isWide = useMediaQuery('(min-width: 48rem)')
    const reducedMotion = useReducedMotion()

    return () =>
      h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:32rem' }, [
        h('div', { style: 'display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center' }, [
          h(
            'button',
            {
              ref: triggerRef,
              type: 'button',
              'aria-expanded': isOpen.value,
              onClick: toggle,
            },
            isOpen.value ? 'Close Vue panel' : 'Open Vue panel (Mod+Shift+E)',
          ),
          h(
            'button',
            { type: 'button', onClick: copy },
            `Copy ${inviteCode} (${copyState.value})`,
          ),
          h(
            'button',
            {
              type: 'button',
              onClick: () => {
                announce('Vue course changes saved', 'polite')
                status.value = 'Announced: Vue course changes saved'
              },
            },
            'Announce status',
          ),
        ]),
        h(
          'div',
          {
            ref: panelRef,
            hidden: !isOpen.value,
            style: `${frameStyle};background:var(--um-content1,#fff)`,
          },
          'Quick panel: press outside or Mod+Shift+E to close.',
        ),
        h('label', { style: 'display:grid;gap:0.25rem' }, [
          'Vue filter query (200 ms debounce)',
          h('input', {
            type: 'text',
            value: query.value,
            placeholder: 'Type to debounce',
            onInput: (event: Event) => {
              query.value = (event.target as HTMLInputElement).value
            },
          }),
        ]),
        h('div', { style: 'font-size:0.875rem' }, `Immediate: ${query.value || '—'} · Debounced: ${debouncedQuery.value || '—'}`),
        h('div', { style: 'display:grid;gap:0.5rem' }, [
          h(
            'button',
            {
              type: 'button',
              style: 'justify-self:start',
              onClick: () => {
                wideBox.value = !wideBox.value
                status.value = `Resized measured box to ${wideBox.value ? '280px' : '180px'}`
              },
            },
            wideBox.value ? 'Shrink measured box' : 'Expand measured box',
          ),
          h(
            'div',
            {
              ref: boxRef,
              style: `${frameStyle};inline-size:${wideBox.value ? '280px' : '180px'}`,
            },
            `Box size: ${Math.round(width.value)} × ${Math.round(height.value)} px`,
          ),
        ]),
        h(
          'div',
          { style: 'font-size:0.875rem' },
          `Viewport >= 48rem: ${isWide.value ? 'yes' : 'no'} · Motion: ${reducedMotion.value ? 'reduced' : 'standard'}`,
        ),
        h('output', { 'aria-live': 'polite' }, status.value),
      ])
  },
})

const ChatMessageDemo = defineComponent({
  setup() {
    const chat = new ChatExample(next => { state.value = next })
    const { text } = chat
    const state = shallowRef(chat.state)
    onBeforeUnmount(() => chat.dispose())
    const actions = (id: string, content: string, status: string | undefined, plain: boolean) => {
      if (status === 'failed') return h('button', { type: 'button', class: 'chat-example-button', onClick: () => chat.retry(id) }, text.retry)
      return plain && !status
        ? h(CopyButton, { text: content, label: text.copy, copiedLabel: text.copied, size: 'sm', variant: 'light', iconOnly: true })
        : undefined
    }

    return () => h('div', { class: 'chat-example' }, [
      h(ChatMessageList, {
        label: `Vue: ${text.conversation}`,
        labels: text.list,
        hasOlder: state.value.hasOlder,
        loadingOlder: state.value.loadingOlder,
        followOwn: true,
        onLoadOlder: () => chat.loadOlder(),
      }, () => state.value.messages.map(({ id, text: content, ...message }) => {
        const action = actions(id, content, message.status, message.variant === 'plain')
        return h(ChatMessage, { key: id, ...message }, {
          default: () => h('p', content),
          avatar: () => h('span', { class: 'chat-example-avatar' }, chatExampleInitials(message.author)),
          ...(action && { actions: () => action }),
        })
      })),
      h('form', {
        class: 'chat-example-form',
        onSubmit: (event: Event) => { if (state.value.busy) event.preventDefault(); else chat.send(takeChatInput(event)) },
      }, [
        h('input', { name: 'message', required: true, autocomplete: 'off', 'aria-label': text.input, placeholder: text.placeholder }),
        h('button', { type: 'submit', class: 'chat-example-button', disabled: state.value.busy }, text.send),
        h('button', { type: 'button', class: 'chat-example-button', onClick: () => chat.receive() }, text.receive),
      ]),
    ])
  },
})

export function mount(container: HTMLElement, kind: CatalogKind): () => void {
  const result = ref('')
  const bannerDismissed = ref(false)
  const bannerKey = ref(0)
  const fabCount = ref(0)
  const slideIndex = ref(0)
  const diffView = ref<DiffViewerView>('split')
  const fileIndex = ref(0)
  const sampleFiles = kind === 'file-viewer' ? createSampleFiles() : []
  const activeNav = ref('Courses')
  const calendarValue = ref(calendarRange.defaultValue)
  const accent = ref(defaultAccent)
  const iban = ref('')
  const ibanShown = ref('')
  const signature = ref('')
  const transferList = transferListExample()
  const enrolled = ref(transferList.enrolled)
  const phone = ref('')
  const phoneCountry = ref<string | undefined>('UA')
  const money = moneyExample()
  const price = ref(money.defaultPrice)
  const priceCurrency = ref(money.defaultCurrency)
  const dateInputValue = ref(calendarRange.defaultValue)
  const selectedCities = ref<string[]>(['kyiv'])
  const paletteOpen = ref(false)
  const audience = ref<string[]>(defaultAudience)
  const loadGroups = createGroupLoader()
  const tourOpen = ref(false)
  const vueTourSteps = tourSteps('vue')
  const selectedFiles = ref<string[]>(['week-1'])
  const loadArchive = createArchiveLoader()
  const boardTexts = taskTexts()
  const boardColumns = ref(taskColumns())
  const boardStatus = ref(boardTexts.hint)
  const saveBoard = async (move: KanbanMoveEvent) => {
    boardStatus.value = boardTexts.saving
    const accepted = await saveTaskMove(move)
    if (accepted) boardColumns.value = moveKanbanCard(boardColumns.value, move)
    boardStatus.value = accepted ? boardTexts.saved : boardTexts.refused
  }
  const page = ref(1)
  const buttonClicks = ref(0)
  const buttonLoading = ref(false)
  const inputTitle = ref('Algorithms & Data Structures')
  const selectedCampus = ref('kyiv')
  const selectedCampusLabel = ref(campusOptions[0]!.label)
  const switchEnabled = ref(true)
  const activeTab = ref<string>(courseTabItems[0].id)
  const accordionCompact = ref(false)
  const alertToneIndex = ref(0)
  const alertKey = ref(0)
  const alertDismissed = ref(false)
  const badgeUnread = ref(3)
  const sliderHours = ref(8)
  const progressValue = ref(60)
  const progressStriped = ref(false)

  const app = createApp({
    render: () => {
      if (kind === 'button') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h('div', { style: 'display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center' }, [
            h(
              Button,
              { type: 'button', color: 'primary', variant: 'solid', onClick: () => { buttonClicks.value++ } },
              () => `Save draft (${buttonClicks.value})`,
            ),
            h(
              Button,
              {
                type: 'button',
                color: 'secondary',
                variant: 'bordered',
                loading: buttonLoading.value,
                onClick: () => { buttonLoading.value = !buttonLoading.value },
              },
              () => (buttonLoading.value ? 'Syncing' : 'Toggle loading'),
            ),
            h(
              Button,
              {
                type: 'button',
                color: 'default',
                variant: 'flat',
                onClick: () => {
                  buttonClicks.value = 0
                  buttonLoading.value = false
                },
              },
              () => 'Reset',
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, `Vue clicks: ${buttonClicks.value} · Loading: ${buttonLoading.value ? 'active' : 'idle'}`),
        ])
      }

      if (kind === 'input') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:24rem' }, [
          h(Input, {
            label: 'Vue course title',
            placeholder: 'Enter a course title',
            description: 'Visible in the student syllabus.',
            variant: 'bordered',
            clearable: true,
            modelValue: inputTitle.value,
            'onUpdate:modelValue': (next: string | undefined) => { inputTitle.value = next ?? '' },
            onClear: () => { inputTitle.value = '' },
          }),
          h('output', { 'aria-live': 'polite' }, `Value: ${inputTitle.value || 'empty'} (${inputTitle.value.length} chars)`),
        ])
      }

      if (kind === 'select') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(Select, {
            label: 'Vue campus',
            placeholder: 'Choose a campus',
            variant: 'bordered',
            options: campusOptions,
            value: selectedCampus.value,
            clearable: true,
            'onUpdate:value': (next: string | undefined) => { selectedCampus.value = next ?? '' },
            onSelectionChange: (nextValue: string, nextLabel: string) => {
              selectedCampus.value = nextValue
              selectedCampusLabel.value = nextLabel
            },
          }),
          h(
            'output',
            { 'aria-live': 'polite' },
            `Selected campus: ${selectedCampus.value ? `${selectedCampusLabel.value} (${selectedCampus.value})` : 'none'}`,
          ),
        ])
      }

      if (kind === 'switch') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(
            Switch,
            {
              color: 'success',
              name: 'vueNotifications',
              modelValue: switchEnabled.value,
              'onUpdate:modelValue': (checked: boolean) => { switchEnabled.value = checked },
            },
            () => 'Enable Vue course notifications',
          ),
          h('output', { 'aria-live': 'polite' }, `Notifications: ${switchEnabled.value ? 'enabled' : 'paused'}`),
        ])
      }

      if (kind === 'tabs') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem' }, [
          h(Tabs, { variant: 'underlined', color: 'primary' }, () => [
            h(TabList, { ariaLabel: 'Vue course sections' }, () =>
              courseTabItems.map(item =>
                h(
                  Tab,
                  {
                    key: item.id,
                    tabId: item.id,
                    selected: activeTab.value === item.id,
                    onClick: () => { activeTab.value = item.id },
                  },
                  () => item.label,
                ),
              ),
            ),
            ...courseTabItems.map(item =>
              h(
                TabPanel,
                { key: item.id, tabId: item.id, hidden: activeTab.value !== item.id },
                () => h('p', { style: 'margin:0.75rem 0 0' }, item.body),
              ),
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, `Active Vue tab: ${activeTab.value}`),
        ])
      }

      if (kind === 'accordion') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem' }, [
          h('div', [
            h(
              Button,
              { type: 'button', size: 'sm', variant: 'bordered', onClick: () => { accordionCompact.value = !accordionCompact.value } },
              () => (accordionCompact.value ? 'Standard spacing' : 'Compact spacing'),
            ),
          ]),
          h(Accordion, { variant: 'splitted', selectionMode: 'single', compact: accordionCompact.value }, () =>
            courseFaqItems.map((faq, index) =>
              h(
                AccordionItem,
                { key: faq.key, title: faq.title, subtitle: faq.subtitle, defaultOpen: index === 0 },
                () => faq.body,
              ),
            ),
          ),
          h(
            'output',
            { 'aria-live': 'polite' },
            `Vue accordion density: ${accordionCompact.value ? 'compact' : 'standard'} (${courseFaqItems.length} items)`,
          ),
        ])
      }

      if (kind === 'alert') {
        const tone = alertTones[alertToneIndex.value]!
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:34rem' }, [
          h('div', { style: 'display:flex;gap:0.5rem;flex-wrap:wrap' },
            alertTones.map((item, index) =>
              h(
                Button,
                {
                  key: item.color,
                  type: 'button',
                  size: 'sm',
                  color: item.color,
                  variant: index === alertToneIndex.value ? 'solid' : 'bordered',
                  onClick: () => {
                    alertToneIndex.value = index
                    if (alertDismissed.value) {
                      alertDismissed.value = false
                      alertKey.value++
                    }
                  },
                },
                () => item.label,
              ),
            ),
          ),
          !alertDismissed.value
            ? h(
                Alert,
                {
                  key: alertKey.value,
                  color: tone.color,
                  variant: 'flat',
                  title: tone.title,
                  dismissible: true,
                  onDismiss: () => { alertDismissed.value = true },
                },
                () => tone.body,
              )
            : h('div', [
                h(
                  Button,
                  {
                    type: 'button',
                    size: 'sm',
                    variant: 'flat',
                    onClick: () => {
                      alertDismissed.value = false
                      alertKey.value++
                    },
                  },
                  () => 'Restore alert',
                ),
              ]),
          h(
            'output',
            { 'aria-live': 'polite' },
            `Vue alert: ${alertDismissed.value ? 'dismissed' : `${tone.label} (${tone.title})`}`,
          ),
        ])
      }

      if (kind === 'badge') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h('div', { style: 'display:flex;gap:1.25rem;align-items:center;flex-wrap:wrap' }, [
            h(Badge, { content: badgeUnread.value, color: 'danger', invisible: badgeUnread.value === 0 }, () =>
              h(Button, { type: 'button', variant: 'flat', onClick: () => { badgeUnread.value++ } }, () => 'Inbox'),
            ),
            h(Badge, { dot: true, color: 'success' }, () => h('span', { style: tileStyle }, 'Live status')),
            h(Button, { type: 'button', size: 'sm', variant: 'bordered', onClick: () => { badgeUnread.value++ } }, () => '+1 unread'),
            h(Button, { type: 'button', size: 'sm', variant: 'light', onClick: () => { badgeUnread.value = 0 } }, () => 'Mark read'),
          ]),
          h('output', { 'aria-live': 'polite' }, `Vue unread notifications: ${badgeUnread.value}`),
        ])
      }

      if (kind === 'slider') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:24rem' }, [
          h(Slider, {
            label: 'Vue study hours per week',
            min: 1,
            max: 20,
            step: 1,
            color: 'primary',
            showValue: true,
            modelValue: sliderHours.value,
            'onUpdate:modelValue': (next: number | undefined) => {
              if (typeof next === 'number') sliderHours.value = next
            },
          }),
          h('output', { 'aria-live': 'polite' }, `Target workload: ${sliderHours.value} hours/week`),
        ])
      }

      if (kind === 'progress') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%;max-inline-size:28rem' }, [
          h(Progress, {
            label: 'Vue course completion',
            value: progressValue.value,
            color: progressValue.value >= 100 ? 'success' : 'primary',
            striped: progressStriped.value,
            showValueLabel: true,
          }),
          h('div', { style: 'display:flex;gap:0.5rem;flex-wrap:wrap' }, [
            h(Button, { type: 'button', size: 'sm', variant: 'bordered', onClick: () => { progressValue.value = Math.max(0, progressValue.value - 10) } }, () => '-10%'),
            h(Button, { type: 'button', size: 'sm', color: 'primary', variant: 'flat', onClick: () => { progressValue.value = Math.min(100, progressValue.value + 10) } }, () => '+10%'),
            h(Button, { type: 'button', size: 'sm', variant: 'light', onClick: () => { progressStriped.value = !progressStriped.value } }, () => (progressStriped.value ? 'Solid bar' : 'Striped bar')),
          ]),
          h('output', { 'aria-live': 'polite' }, `Vue progress: ${progressValue.value}% (${progressStriped.value ? 'striped' : 'solid'})`),
        ])
      }

      if (kind === 'hooks') return h(VueHooksDemo)

      if (kind === 'stack') {
        return h('div', { style: 'display:grid;gap:1rem' }, [
          h('section', [
            h('p', 'Vue vertical stack'),
            h(
              Stack,
              { gap: 12 },
              () => courses.map((course) => h('div', { key: course, style: tileStyle }, course)),
            ),
          ]),
          h('section', [
            h('p', 'Vue horizontal wrapped stack'),
            h(
              Stack,
              { direction: 'horizontal', gap: 8, align: 'center', justify: 'between', wrap: true },
              () => courses.map((course) => h('div', { key: course, style: tileStyle }, course)),
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, `Showing ${courses.length} courses in 2 stack layouts`),
        ])
      }

      if (kind === 'grid') {
        return h('div', { style: 'display:grid;gap:1rem' }, [
          h('section', [
            h('p', 'Vue fixed 2-column grid'),
            h(
              Grid,
              { columns: 2, gap: 12 },
              () => courses.map((course) => h('div', { key: course, style: tileStyle }, course)),
            ),
          ]),
          h('section', [
            h('p', 'Vue auto-fit grid (min 150px)'),
            h(
              Grid,
              { minItemWidth: 150, gap: 12 },
              () => courses.map((course) => h('div', { key: course, style: tileStyle }, course)),
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, `Showing ${courses.length} courses in fixed and auto-fit grids`),
        ])
      }

      if (kind === 'container') {
        return h('div', { style: 'display:grid;gap:1rem' }, [
          h('section', { style: frameStyle }, [
            h('p', 'Vue small container'),
            h(Container, { size: 'sm' }, () => h('div', { style: tileStyle }, courses.join(' · '))),
          ]),
          h('section', { style: frameStyle }, [
            h('p', 'Vue medium flush container'),
            h(Container, { size: 'md', flush: true }, () =>
              h('div', { style: tileStyle }, `${courses[0]} & ${courses[1]} (flush inline edges)`),
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, 'Rendered small and medium flush containers'),
        ])
      }

      if (kind === 'aspect-ratio') {
        const frames = [
          { label: 'Vue 16 / 9 thumbnail', ratio: '16 / 9', alt: 'Course catalog preview in 16 by 9 aspect ratio' },
          { label: 'Vue 4 / 3 slide', ratio: '4 / 3', alt: 'Lecture slide preview in 4 by 3 aspect ratio' },
          { label: 'Vue 1 / 1 square', ratio: 1, alt: 'Instructor portrait in square aspect ratio' },
        ]
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(
            Grid,
            { minItemWidth: 160, gap: 12 },
            () =>
              frames.map((frame) =>
                h('figure', { key: frame.label, style: 'margin:0;display:grid;gap:0.375rem' }, [
                  h('figcaption', frame.label),
                  h(AspectRatio, { ratio: frame.ratio }, () =>
                    h('img', { src: '/avatar-demo.svg', alt: frame.alt }),
                  ),
                ]),
              ),
          ),
          h('output', { 'aria-live': 'polite' }, 'Rendered 16/9, 4/3, and 1/1 aspect ratios'),
        ])
      }

      if (kind === 'timeline') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:28rem' }, [
          h('p', 'Vue course milestones'),
          h(Timeline, { label: 'Vue course milestones' }, () =>
            milestones.map((item, index) =>
              h(
                TimelineItem,
                {
                  key: item.title,
                  title: item.title,
                  time: item.time,
                  color: item.color,
                  current: index === 1,
                },
                () => item.description,
              ),
            ),
          ),
          h('output', { 'aria-live': 'polite' }, `Current milestone: ${milestones[1].title}`),
        ])
      }

      if (kind === 'line-chart') return h(LineChart, enrollment)
      if (kind === 'bar-chart') return h(BarChart, revenue)
      if (kind === 'donut-chart') return h(DonutChart, workload)
      if (kind === 'sparkline') return h(Sparkline, { ...applications, dataTable: true })
      if (kind === 'heatmap') return h(Heatmap, roomLoad)
      if (kind === 'calendar-heatmap') return h(CalendarHeatmap, libraryVisits)

      if (kind === 'key-value') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:28rem' }, [
          h('p', 'Vue course metadata'),
          h(KeyValue, { divided: true }, () =>
            courseDetails.map((detail) =>
              h(KeyValueItem, { key: detail.label, label: detail.label }, () => detail.value),
            ),
          ),
          h('output', { 'aria-live': 'polite' }, `${courseDetails.length} course details listed`),
        ])
      }

      if (kind === 'banner') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:32rem' }, [
          h('p', 'Vue enrollment banner'),
          h(
            Banner,
            {
              key: bannerKey.value,
              label: 'Vue enrollment notice',
              color: 'warning',
              dismissible: true,
              closeLabel: 'Dismiss Vue notice',
              onDismiss: () => {
                bannerDismissed.value = true
                result.value = 'Banner dismissed'
              },
            },
            {
              default: () => 'Fall semester enrollment closes Friday.',
              actions: () =>
                h(
                  'button',
                  {
                    type: 'button',
                    onClick: () => {
                      result.value = 'Action clicked: Review schedule'
                    },
                  },
                  'Review schedule',
                ),
            },
          ),
          bannerDismissed.value
            ? h(
                'button',
                {
                  type: 'button',
                  style: 'justify-self:start',
                  onClick: () => {
                    bannerDismissed.value = false
                    bannerKey.value++
                    result.value = 'Banner restored'
                  },
                },
                'Restore banner',
              )
            : null,
          h('output', { 'aria-live': 'polite' }, result.value || 'Banner visible'),
        ])
      }

      if (kind === 'chat-message') return h(ChatMessageDemo)

      if (kind === 'carousel') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%' }, [
          h(
            Carousel,
            {
              label: 'Vue courses',
              slidesPerView: 2,
              index: slideIndex.value,
              'onUpdate:index': (next: number) => { slideIndex.value = next },
            },
            () => courses.map((course) =>
              h(CarouselSlide, { key: course, label: course }, () => h('div', { style: tileStyle }, course)),
            ),
          ),
          h('output', `First visible course: ${courses[slideIndex.value]}`),
        ])
      }

      if (kind === 'diff-viewer') {
        const { name, oldText, newText, labels } = diffExample()
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%' }, [
          h(DiffViewer, {
            label: `Vue: ${name}`,
            oldText,
            newText,
            labels,
            view: diffView.value,
            'onUpdate:view': (next: DiffViewerView) => { diffView.value = next },
          }),
          h('output', `view: ${diffView.value}`),
        ])
      }

      if (kind === 'file-viewer') {
        return h('div', { style: 'display:grid;gap:0.75rem;inline-size:100%' }, [
          h(FileViewer, {
            label: 'Vue course attachments',
            files: sampleFiles,
            index: fileIndex.value,
            'onUpdate:index': (next: number) => { fileIndex.value = next },
          }),
          h('output', `Showing file ${fileIndex.value + 1}`),
        ])
      }

      if (kind === 'floating-action') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h('div', { style: fabStageStyle }, [
            h('p', { style: 'margin:0' }, 'Vue contained floating action'),
            h(
              FloatingAction,
              {
                label: 'Add course',
                extended: true,
                placement: 'bottom-end',
                color: 'primary',
                onClick: () => {
                  fabCount.value++
                  result.value = `Add course triggered (${fabCount.value})`
                },
              },
              { icon: () => '+' },
            ),
          ]),
          h('output', { 'aria-live': 'polite' }, result.value || 'Actions triggered: 0'),
        ])
      }

      if (kind === 'sidebar-nav') {
        const selectSection = (name: string) => (event: MouseEvent) => {
          event.preventDefault()
          activeNav.value = name
          result.value = `Active section: ${name}`
        }
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:18rem' }, [
          h('div', { style: frameStyle }, [
            h(SidebarNav, { label: 'Vue course workspace' }, () => [
              h(SidebarNavGroup, { title: 'Curriculum', defaultOpen: true }, () => [
                h(
                  NavLink,
                  {
                    href: '#/components/sidebar-nav',
                    active: activeNav.value === 'Courses',
                    onClick: selectSection('Courses'),
                  },
                  () => 'Courses',
                ),
                h(
                  NavLink,
                  {
                    href: '#/components/sidebar-nav',
                    active: activeNav.value === 'Syllabus',
                    onClick: selectSection('Syllabus'),
                  },
                  () => 'Syllabus',
                ),
              ]),
              h(SidebarNavGroup, { title: 'Administration' }, () => [
                h(
                  NavLink,
                  {
                    href: '#/components/sidebar-nav',
                    active: activeNav.value === 'Enrollment',
                    onClick: selectSection('Enrollment'),
                  },
                  () => 'Enrollment',
                ),
                h(
                  NavLink,
                  {
                    href: '#/components/sidebar-nav',
                    active: activeNav.value === 'Archive',
                    onClick: selectSection('Archive'),
                  },
                  () => 'Archive',
                ),
              ]),
            ]),
          ]),
          h('output', { 'aria-live': 'polite' }, result.value || `Active section: ${activeNav.value}`),
        ])
      }

      if (kind === 'calendar') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(Calendar, {
            label: 'Vue course calendar',
            value: calendarValue.value,
            locale: calendarRange.locale,
            min: calendarRange.min,
            max: calendarRange.max,
            description: 'Select a date between Sep 7 and Oct 30, 2026.',
            onValueChange: (next: string) => {
              calendarValue.value = next
              result.value = `Selected date: ${next}`
            },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || `Selected date: ${calendarValue.value}`),
        ])
      }

      if (kind === 'color-picker') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                const submitted = new FormData(event.currentTarget as HTMLFormElement).get('accent')
                result.value = `Submitted FormData: ${String(submitted || 'empty')}`
              },
              onReset: () => {
                accent.value = defaultAccent
                result.value = `Reset color: ${defaultAccent}`
              },
            },
            [
              h(ColorPicker, {
                name: 'accent',
                label: 'Vue course color',
                description: 'Pick a swatch, open the picker, or type a color.',
                value: accent.value,
                alpha: true,
                required: true,
                swatches: accentSwatches,
                onValueChange: (next: string) => {
                  accent.value = next
                  result.value = `Value: ${next || 'empty'}`
                },
              }),
              h('div', { style: 'display:flex;gap:0.5rem' }, [
                h('button', { type: 'submit' }, 'Submit color'),
                h('button', { type: 'reset' }, 'Reset color'),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, result.value || `Value: ${accent.value}`),
        ])
      }

      if (kind === 'masked-input') {
        const copy = maskedInputCopy()
        return h(
          'form',
          {
            style: 'display:grid;gap:0.75rem;max-inline-size:26rem',
            onSubmit: (event: SubmitEvent) => {
              event.preventDefault()
              result.value = `${copy.sent}: ${rawText(new FormData(event.currentTarget as HTMLFormElement).get('iban'))}`
            },
            onReset: () => { iban.value = ibanShown.value = result.value = '' },
          },
          [
            h(MaskedInput, {
              mask: 'iban',
              name: 'iban',
              label: `Vue: ${copy.iban}`,
              description: copy.ibanHelp,
              incompleteMessage: copy.ibanShort,
              required: true,
              value: iban.value,
              onValueChange: (next: string, details: { masked: string }) => {
                iban.value = next
                ibanShown.value = details.masked
              },
            }),
            h('div', { style: 'display:flex;gap:0.5rem' }, [
              h('button', { type: 'submit' }, copy.save),
              h('button', { type: 'reset' }, copy.reset),
            ]),
            h('p', { role: 'status', style: 'margin:0' },
              `${copy.shown}: ${rawText(ibanShown.value)} · ${copy.raw}: ${rawText(iban.value)} · ${result.value || copy.nothing}`),
          ],
        )
      }

      if (kind === 'signature-pad') {
        const texts = signaturePadTexts()
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:30rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                result.value = texts.describe(new FormData(event.currentTarget as HTMLFormElement).get('signature'))
              },
              onReset: () => {
                signature.value = ''
                result.value = ''
              },
            },
            [
              h(SignaturePad, {
                name: 'signature',
                label: `${texts.label} (Vue)`,
                description: texts.description,
                labels: texts.labels,
                required: true,
                value: signature.value,
                onValueChange: (next: string) => { signature.value = next },
              }),
              h('div', { style: 'display:flex;flex-wrap:wrap;gap:0.5rem' }, [
                h('button', { type: 'submit' }, texts.submit),
                h('button', { type: 'reset' }, texts.reset),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, result.value || texts.describe(signature.value)),
        ])
      }

      if (kind === 'phone-field') {
        const example = phoneExamples[getLocale()]
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                result.value = String(new FormData(event.currentTarget as HTMLFormElement).get('phone'))
              },
              onReset: () => {
                phone.value = ''
                phoneCountry.value = 'UA'
                result.value = ''
              },
            },
            [
              h(PhoneField, {
                name: 'phone',
                label: `Vue: ${example.label}`,
                description: example.description,
                locale: example.locale,
                labels: example.labels,
                defaultCountry: 'UA',
                value: phone.value,
                required: true,
                onValueChange: (next: string) => { phone.value = next },
                onCountryChange: (next: string | undefined) => { phoneCountry.value = next },
              }),
              h('div', { style: 'display:flex;gap:0.5rem' }, [
                h('button', { type: 'submit' }, example.submit),
                h('button', { type: 'reset' }, example.reset),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, `${phoneCountry.value}: ${phone.value || '—'} · FormData: ${result.value || '—'}`),
        ])
      }

      if (kind === 'money-field') {
        return h(
          'form',
          {
            style: 'display:grid;gap:0.75rem;max-inline-size:22rem',
            onSubmit: (event: SubmitEvent) => {
              event.preventDefault()
              result.value = money.describeSubmission(event.currentTarget as HTMLFormElement)
            },
            onReset: () => {
              price.value = money.defaultPrice
              priceCurrency.value = money.defaultCurrency
              result.value = ''
            },
          },
          [
            h(MoneyField, {
              name: 'price',
              currencyName: 'currency',
              label: `Vue: ${money.price}`,
              description: money.priceHelp,
              locale: money.locale,
              labels: money.labels,
              currencies: money.currencies,
              value: price.value,
              currency: priceCurrency.value,
              required: true,
              'onUpdate:value': (next: string) => { price.value = next },
              'onUpdate:currency': (next: string) => { priceCurrency.value = next },
            }),
            h('div', { style: 'display:flex;gap:0.5rem' }, [
              h('button', { type: 'submit' }, money.submit),
              h('button', { type: 'reset' }, money.reset),
            ]),
            h('p', { role: 'status', style: 'margin:0' }, result.value || money.describe(price.value, priceCurrency.value)),
          ],
        )
      }

      if (kind === 'date-input') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                const submitted = new FormData(event.currentTarget as HTMLFormElement).get('courseDate')
                result.value = `Submitted FormData: ${String(submitted || 'empty')}`
              },
              onReset: () => {
                dateInputValue.value = calendarRange.defaultValue
                result.value = `Reset date: ${calendarRange.defaultValue}`
              },
            },
            [
              h(DateInput, {
                name: 'courseDate',
                label: 'Vue start date',
                value: dateInputValue.value,
                locale: calendarRange.locale,
                min: calendarRange.min,
                max: calendarRange.max,
                clearable: true,
                description: 'Choose a date between Sep 7 and Oct 30, 2026.',
                onValueChange: (next: string) => {
                  dateInputValue.value = next
                  result.value = `Value: ${next || 'empty'}`
                },
              }),
              h('div', { style: 'display:flex;gap:0.5rem' }, [
                h('button', { type: 'submit' }, 'Submit date'),
                h('button', { type: 'reset' }, 'Reset date'),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, result.value || `Value: ${dateInputValue.value}`),
        ])
      }

      if (kind === 'multi-autocomplete') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(MultiAutocomplete, {
            items: cities,
            value: selectedCities.value,
            label: 'Vue study cities',
            placeholder: 'Filter cities',
            description: 'Choose one or more campuses.',
            clearable: true,
            onSelectionChange: (keys: string[]) => {
              selectedCities.value = keys
              result.value = `Selected: ${keys.join(', ') || 'none'}`
            },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || `Selected: ${selectedCities.value.join(', ')}`),
        ])
      }

      if (kind === 'product-tour') {
        return h('div', { style: 'display:grid;gap:0.75rem;justify-items:start' }, [
          h('button', { type: 'button', onClick: () => { tourOpen.value = true } }, 'Start the Vue tour'),
          h('div', { style: 'display:flex;flex-wrap:wrap;gap:0.5rem' }, [
            h('input', { id: 'tour-vue-search', type: 'search', 'aria-label': 'Search Vue courses' }),
            h('button', { type: 'button', id: 'tour-vue-filter' }, 'Filter'),
            h('button', { type: 'button', id: 'tour-vue-create' }, 'New course'),
          ]),
          h(ProductTour, {
            steps: vueTourSteps,
            version: '2026-12',
            open: tourOpen.value,
            'onUpdate:open': (open: boolean) => { tourOpen.value = open },
            onEnd: ({ reason, version }: TourEndDetails) => { result.value = `Seen version ${version} (${reason})` },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || 'Not seen yet'),
        ])
      }

      if (kind === 'feature-hint') {
        return h('div', [
          h('button', { type: 'button', id: 'hint-vue', onClick: () => { tourOpen.value = true } }, 'Export from Vue'),
          h(FeatureHint, {
            ...exportHint,
            target: '#hint-vue',
            open: tourOpen.value,
            'onUpdate:open': (open: boolean) => { tourOpen.value = open },
          }),
        ])
      }

      if (kind === 'command-palette') {
        return h('div', { style: 'display:grid;gap:0.75rem;justify-items:start' }, [
          h('button', { type: 'button', 'aria-haspopup': 'dialog', onClick: () => { paletteOpen.value = true } }, 'Open Vue commands'),
          h(CommandPalette, {
            label: 'Vue course commands',
            items: commands,
            open: paletteOpen.value,
            'onUpdate:open': (open: boolean) => { paletteOpen.value = open },
            onAction: (_value: string, item: CommandItem) => { result.value = `Ran: ${item.label}` },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || 'No command yet'),
        ])
      }

      if (kind === 'transfer-list') {
        const { students, labels, text } = transferList
        return h(
          'form',
          {
            style: 'display:grid;gap:0.75rem;inline-size:100%',
            onSubmit: (event: SubmitEvent) => {
              event.preventDefault()
              const submitted = new FormData(event.currentTarget as HTMLFormElement).getAll('students')
              result.value = `${text.saved}: ${submitted.join(', ')}`
            },
            onReset: () => {
              enrolled.value = transferList.enrolled
              result.value = ''
            },
          },
          [
            h(TransferList, {
              label: `Vue: ${text.students}`,
              name: 'students',
              items: students,
              labels,
              required: true,
              reorderable: true,
              value: enrolled.value,
              'onUpdate:value': (value: string[]) => { enrolled.value = value },
            }),
            h('div', { style: 'display:flex;gap:0.5rem' }, [
              h('button', { type: 'submit' }, text.save),
              h('button', { type: 'reset' }, text.reset),
            ]),
            h('p', { role: 'status', style: 'margin:0' }, result.value),
          ],
        )
      }

      if (kind === 'tree-select') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:22rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                const submitted = new FormData(event.currentTarget as HTMLFormElement).getAll('audience')
                result.value = `Submitted: ${submitted.join(', ')}`
              },
              onReset: () => {
                audience.value = defaultAudience
                result.value = 'Reset'
              },
            },
            [
              h(TreeSelect, {
                name: 'audience',
                label: 'Vue course audience',
                items: facultyTree,
                selectionMode: 'multiple',
                searchable: true,
                clearable: true,
                required: true,
                selectedKeys: audience.value,
                loadChildren: loadGroups,
                'onUpdate:selectedKeys': (keys: string[]) => { audience.value = keys },
              }),
              h('div', { style: 'display:flex;gap:0.5rem' }, [
                h('button', { type: 'submit' }, 'Submit audience'),
                h('button', { type: 'reset' }, 'Reset audience'),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, `Value: ${audience.value.join(', ') || 'empty'}; ${result.value || 'Not submitted yet'}`),
        ])
      }

      if (kind === 'kanban') {
        return h('div', { style: 'display:grid;gap:0.75rem;min-inline-size:0' }, [
          h(Kanban, {
            label: `Vue: ${boardTexts.name}`,
            columns: boardColumns.value,
            labels: taskLabels(),
            onMove: (move: KanbanMoveEvent) => { move.waitUntil(saveBoard(move)) },
          }),
          h('output', boardStatus.value),
        ])
      }

      if (kind === 'tree-view') {
        return h('div', { style: 'display:grid;gap:0.75rem;max-inline-size:24rem' }, [
          h(TreeView, {
            label: 'Vue course files',
            items: courseTree,
            defaultExpandedKeys: ['lessons'],
            selectionMode: 'multiple',
            selectedKeys: selectedFiles.value,
            loadChildren: loadArchive,
            'onUpdate:selectedKeys': (keys: string[]) => { selectedFiles.value = keys },
          }),
          h('output', { 'aria-live': 'polite' }, `Selected: ${selectedFiles.value.join(', ') || 'none'}`),
        ])
      }

      if (kind === 'checkbox-group') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(
            'form',
            {
              style: 'display:grid;gap:0.75rem',
              onSubmit: (event: SubmitEvent) => {
                event.preventDefault()
                const values = new FormData(event.currentTarget as HTMLFormElement).getAll('cities')
                result.value = `Submitted: ${values.join(', ') || 'none'}`
              },
              onReset: () => {
                result.value = 'Form reset'
              },
            },
            [
              h(
                CheckboxGroup,
                {
                  name: 'cities',
                  label: 'Vue required cities',
                  defaultValue: ['kyiv'],
                  required: true,
                  description: 'Select at least one city.',
                },
                () => cities.map((city) => h(Checkbox, { key: city.value, value: city.value }, () => city.label)),
              ),
              h('div', { style: 'display:flex;gap:0.5rem' }, [
                h('button', { type: 'submit' }, 'Submit cities'),
                h('button', { type: 'reset' }, 'Reset cities'),
              ]),
            ],
          ),
          h('output', { 'aria-live': 'polite' }, result.value || 'Not submitted yet'),
        ])
      }

      if (kind === 'pagination') {
        return h('div', { style: 'display:grid;gap:0.75rem' }, [
          h(Pagination, {
            label: 'Vue pages',
            total: 12,
            page: page.value,
            showControls: true,
            onPageChange: (next: number) => {
              page.value = next
              result.value = `Page ${next} of 12`
            },
          }),
          h('output', { 'aria-live': 'polite' }, result.value || `Page ${page.value} of 12`),
        ])
      }

      return h('output', { 'aria-live': 'polite' }, result.value)
    },
  })

  app.mount(container)
  return () => app.unmount()
}
