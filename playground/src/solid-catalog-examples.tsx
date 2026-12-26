/** @jsxImportSource @solidjs/web */
import { createSignal, For, Match, onCleanup, Show, Switch } from 'solid-js'
import { render, type JSX } from '@solidjs/web'
import { Button } from '@umstack/solid/button'
import { Input } from '@umstack/solid/input'
import { Select } from '@umstack/solid/select'
import { Switch as ToggleSwitch } from '@umstack/solid/switch'
import { Tabs, TabList, Tab, TabPanel } from '@umstack/solid/tabs'
import { Accordion, AccordionItem } from '@umstack/solid/accordion'
import { Alert } from '@umstack/solid/alert'
import { Badge } from '@umstack/solid/badge'
import { Slider } from '@umstack/solid/slider'
import { Progress } from '@umstack/solid/progress'
import { AspectRatio, Container, Grid, Stack } from '@umstack/solid/layout'
import { Timeline, TimelineItem } from '@umstack/solid/timeline'
import { KeyValue, KeyValueItem } from '@umstack/solid/key-value'
import { Banner } from '@umstack/solid/banner'
import { Carousel, CarouselSlide } from '@umstack/solid/carousel'
import { ChatMessage, ChatMessageList } from '@umstack/solid/chat-message'
import { CopyButton } from '@umstack/solid/copy-button'
import { DiffViewer, type DiffViewerView } from '@umstack/solid/diff-viewer'
import { FileViewer } from '@umstack/solid/file-viewer'
import { FloatingAction } from '@umstack/solid/floating-action'
import { SidebarNav, SidebarNavGroup } from '@umstack/solid/sidebar-nav'
import { TreeSelect } from '@umstack/solid/tree-select'
import { TreeView } from '@umstack/solid/tree-view'
import { TransferList } from '@umstack/solid/transfer-list'
import { Kanban, moveKanbanCard } from '@umstack/solid/kanban'
import { saveTaskMove, taskColumns, taskLabels, taskTexts } from './kanban-example-data'
import { NavLink } from '@umstack/solid/nav-link'
import { Calendar } from '@umstack/solid/calendar'
import { ColorPicker } from '@umstack/solid/color-picker'
import { MaskedInput } from '@umstack/solid/masked-input'
import { SignaturePad } from '@umstack/solid/signature-pad'
import { PhoneField } from '@umstack/solid/phone-field'
import { MoneyField } from '@umstack/solid/money-field'
import { DateInput } from '@umstack/solid/date-input'
import { MultiAutocomplete } from '@umstack/solid/multi-autocomplete'
import { CheckboxGroup } from '@umstack/solid/checkbox-group'
import { Checkbox } from '@umstack/solid/checkbox'
import { Pagination } from '@umstack/solid/pagination'
import { CommandPalette } from '@umstack/solid/command-palette'
import { BarChart, CalendarHeatmap, DonutChart, Heatmap, LineChart, Sparkline } from '@umstack/solid/chart'
import { FeatureHint, ProductTour } from '@umstack/solid/product-tour'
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
} from '@umstack/solid/hooks'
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

const tileStyle: JSX.CSSProperties = {
  padding: '0.5rem 0.75rem',
  'border-radius': 'var(--um-radius-medium, 8px)',
  border: '1px solid var(--um-default-200, #e4e4e7)',
  background: 'var(--um-content1, #ffffff)',
  'font-size': '0.875rem',
}

const frameStyle: JSX.CSSProperties = {
  border: '1px dashed var(--um-default-300, #d4d4d8)',
  'border-radius': 'var(--um-radius-medium, 8px)',
  padding: '0.75rem',
  background: 'var(--um-default-50, transparent)',
}

const fabStageStyle: JSX.CSSProperties = {
  position: 'relative',
  contain: 'layout',
  transform: 'translateZ(0)',
  'min-block-size': '10.5rem',
  'inline-size': '100%',
  'max-inline-size': '26rem',
  border: '1px dashed var(--um-default-300, #d4d4d8)',
  'border-radius': 'var(--um-radius-large, 12px)',
  padding: '1rem',
  background: 'var(--um-content1, #ffffff)',
  overflow: 'hidden',
}

function StackDemo() {
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid vertical stack (gap 8)</p>
      <div style={frameStyle}>
        <Stack gap={8}>
          <For each={courses}>{course => <div style={tileStyle}>{course}</div>}</For>
        </Stack>
      </div>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid horizontal wrap stack (justify between)</p>
      <div style={frameStyle}>
        <Stack direction="horizontal" gap={12} align="center" justify="between" wrap>
          <For each={courses}>{course => <div style={tileStyle}>{course}</div>}</For>
        </Stack>
      </div>
      <output aria-live="polite">Showing 2 Solid stack variants with {courses.length} courses.</output>
    </div>
  )
}

function GridDemo() {
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid 2-column grid</p>
      <Grid columns={2} gap={12}>
        <For each={courses}>{course => <div style={tileStyle}>{course}</div>}</For>
      </Grid>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid auto-fit grid (minItemWidth 140)</p>
      <Grid minItemWidth={140} gap={8}>
        <For each={courses}>{course => <div style={tileStyle}>{course}</div>}</For>
      </Grid>
      <output aria-live="polite">Showing 2 Solid grid variants with {courses.length} courses.</output>
    </div>
  )
}

function ContainerDemo() {
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid container variants (sm, md, md flush)</p>
      <div style={frameStyle}>
        <Container size="sm">
          <div style={tileStyle}>size=&quot;sm&quot;: {courses.slice(0, 2).join(' · ')}</div>
        </Container>
      </div>
      <div style={frameStyle}>
        <Container size="md">
          <div style={tileStyle}>size=&quot;md&quot;: {courses.join(' · ')}</div>
        </Container>
      </div>
      <div style={frameStyle}>
        <Container size="md" flush>
          <div style={tileStyle}>size=&quot;md&quot; flush: {courses.join(' · ')}</div>
        </Container>
      </div>
      <output aria-live="polite">Showing 3 Solid container variants.</output>
    </div>
  )
}

function AspectRatioDemo() {
  const variants = [
    { label: '16 / 9', ratio: '16 / 9' as const, alt: `${courses[0]} course cover in 16 by 9 frame` },
    { label: '4 / 3', ratio: '4 / 3' as const, alt: `${courses[1]} lecture slide in 4 by 3 frame` },
    { label: '1 / 1', ratio: 1 as const, alt: `${courses[2]} square course thumbnail` },
  ]
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid aspect ratio variants</p>
      <Grid minItemWidth={140} gap={12}>
        <For each={variants}>{variant => (
          <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.25rem' }}>
            <span style={{ 'font-size': '0.8125rem' }}>{variant.label}</span>
            <div style={{ 'border-radius': '8px', overflow: 'hidden' }}>
              <AspectRatio ratio={variant.ratio}>
                <img src="/avatar-demo.svg" alt={variant.alt} />
              </AspectRatio>
            </div>
          </div>
        )}</For>
      </Grid>
      <output aria-live="polite">Showing 3 Solid aspect ratio frames: 16 / 9, 4 / 3, and 1 / 1.</output>
    </div>
  )
}

function TimelineDemo() {
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '32rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid course timeline</p>
      <Timeline label="Solid course milestones">
        <For each={milestones}>{item => (
          <TimelineItem
            title={item.title}
            time={item.time}
            color={item.color}
            current={item.title === 'Approved'}
          >
            {item.description}
          </TimelineItem>
        )}</For>
      </Timeline>
      <output aria-live="polite">Current milestone: Approved ({milestones.length} steps).</output>
    </div>
  )
}

function KeyValueDemo() {
  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '28rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid course details</p>
      <KeyValue divided>
        <For each={courseDetails}>{detail => (
          <KeyValueItem label={detail.label}>{detail.value}</KeyValueItem>
        )}</For>
      </KeyValue>
      <output aria-live="polite">Showing {courseDetails.length} divided course details.</output>
    </div>
  )
}

function BannerDemo() {
  const [dismissed, setDismissed] = createSignal(false)
  const [status, setStatus] = createSignal('Banner visible')

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid dismissible banner</p>
      <Show when={!dismissed()}>
        <Banner
          label="Solid enrollment notice"
          color="warning"
          dismissible
          closeLabel="Dismiss Solid enrollment notice"
          onDismiss={() => {
            setDismissed(true)
            setStatus('Banner dismissed')
          }}
          actions={
            <button type="button" onClick={() => setStatus('Course schedule requested')}>
              View schedule
            </button>
          }
        >
          Enrollment closes on Friday for {courses[0]} and {courses[1]}.
        </Banner>
      </Show>
      <Show when={dismissed()}>
        <div>
          <button
            type="button"
            onClick={() => {
              setDismissed(false)
              setStatus('Banner restored')
            }}
          >
            Restore Solid banner
          </button>
        </div>
      </Show>
      <output aria-live="polite">{status()}</output>
    </div>
  )
}

function CarouselDemo() {
  const [index, setIndex] = createSignal(0)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}>
      <Carousel label="Solid courses" slidesPerView={2} index={index()} onIndexChange={next => setIndex(next)}>
        <For each={courses}>
          {course => <CarouselSlide label={course}><div style={tileStyle}>{course}</div></CarouselSlide>}
        </For>
      </Carousel>
      <output>First visible course: {courses[index()]}</output>
    </div>
  )
}

function ChatMessageDemo() {
  const chat = new ChatExample(next => { setState(next) })
  const { text } = chat
  const [state, setState] = createSignal(chat.state)
  onCleanup(() => chat.dispose())

  return (
    <div class="chat-example">
      <ChatMessageList label={`Solid: ${text.conversation}`} labels={text.list} hasOlder={state().hasOlder} loadingOlder={state().loadingOlder} followOwn onLoadOlder={() => chat.loadOlder()}>
        <For each={state().messages} keyed={message => message.id}>
          {message => (
            <ChatMessage
              author={message().author}
              time={message().time}
              side={message().side}
              variant={message().variant}
              status={message().status}
              statusText={message().statusText}
              continued={message().continued}
              sources={message().sources}
              labels={message().labels}
              avatar={<span class="chat-example-avatar">{chatExampleInitials(message().author)}</span>}
              actions={
                <>
                  <Show when={message().status === 'failed'}>
                    <button type="button" class="chat-example-button" onClick={() => chat.retry(message().id)}>{text.retry}</button>
                  </Show>
                  <Show when={message().variant === 'plain' && !message().status}>
                    <CopyButton text={message().text} label={text.copy} copiedLabel={text.copied} size="sm" variant="light" iconOnly />
                  </Show>
                </>
              }
            >
              <p>{message().text}</p>
            </ChatMessage>
          )}
        </For>
      </ChatMessageList>
      <form class="chat-example-form" onSubmit={event => { if (chat.state.busy) event.preventDefault(); else chat.send(takeChatInput(event, event.currentTarget)) }}>
        <input name="message" required autocomplete="off" aria-label={text.input} placeholder={text.placeholder} />
        <button type="submit" class="chat-example-button" disabled={state().busy}>{text.send}</button>
        <button type="button" class="chat-example-button" onClick={() => chat.receive()}>{text.receive}</button>
      </form>
    </div>
  )
}

function DiffViewerDemo() {
  const { name, oldText, newText, labels } = diffExample()
  const [view, setView] = createSignal<DiffViewerView>('split')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}>
      <DiffViewer label={`Solid: ${name}`} oldText={oldText} newText={newText} labels={labels} view={view()} onViewChange={next => setView(next)} />
      <output>view: {view()}</output>
    </div>
  )
}

function FileViewerDemo() {
  const files = createSampleFiles()
  const [index, setIndex] = createSignal(0)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}>
      <FileViewer label="Solid course attachments" files={files} index={index()} onIndexChange={next => setIndex(next)} />
      <output>Showing file {index() + 1}</output>
    </div>
  )
}

function FloatingActionDemo() {
  const [count, setCount] = createSignal(0)

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid floating action</p>
      <div style={fabStageStyle}>
        <p style={{ margin: 0, 'font-size': '0.875rem' }}>
          Contained stage for the extended floating action button.
        </p>
        <FloatingAction
          label="Solid add course"
          extended
          placement="bottom-end"
          color="primary"
          icon={<span>+</span>}
          onClick={() => setCount(n => n + 1)}
        />
      </div>
      <output aria-live="polite">
        {count() === 0 ? 'No action triggered yet.' : `Solid add course triggered ${count()} time(s).`}
      </output>
    </div>
  )
}

function SidebarNavDemo() {
  const [active, setActive] = createSignal(courses[0])
  const [groupOpen, setGroupOpen] = createSignal(false)

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '18rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid sidebar navigation</p>
      <div style={frameStyle}>
        <SidebarNav label="Solid course sidebar">
          <SidebarNavGroup title="Core courses" defaultOpen>
            <For each={courses.slice(0, 2)}>{course => (
              <NavLink
                href="#/components/sidebar-nav"
                active={active() === course}
                onClick={event => {
                  event.preventDefault()
                  setActive(course)
                }}
              >
                {course}
              </NavLink>
            )}</For>
          </SidebarNavGroup>
          <SidebarNavGroup
            title="Electives"
            onToggle={event => setGroupOpen(event.currentTarget.open)}
          >
            <For each={courses.slice(2)}>{course => (
              <NavLink
                href="#/components/sidebar-nav"
                active={active() === course}
                onClick={event => {
                  event.preventDefault()
                  setActive(course)
                }}
              >
                {course}
              </NavLink>
            )}</For>
          </SidebarNavGroup>
        </SidebarNav>
      </div>
      <output aria-live="polite">
        Active: {active()}; Electives: {groupOpen() ? 'open' : 'closed'}
      </output>
    </div>
  )
}

function CalendarDemo() {
  const [value, setValue] = createSignal(calendarRange.defaultValue)

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid calendar</p>
      <Calendar
        label="Solid course calendar"
        value={value()}
        locale={calendarRange.locale}
        min={calendarRange.min}
        max={calendarRange.max}
        description="Pick a date between 7 September and 30 October 2026."
        onValueChange={setValue}
      />
      <output aria-live="polite">Selected date: {value()}</output>
    </div>
  )
}

function ColorPickerDemo() {
  const [value, setValue] = createSignal(defaultAccent)
  const [submitted, setSubmitted] = createSignal('Not submitted yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '22rem' }}
        onSubmit={event => {
          event.preventDefault()
          const entry = new FormData(event.currentTarget).get('accent')
          setSubmitted(`Submitted: ${typeof entry === 'string' && entry ? entry : '(empty)'}`)
        }}
        onReset={() => {
          setValue(defaultAccent)
          setSubmitted(`Reset to ${defaultAccent}`)
        }}
      >
        <ColorPicker
          name="accent"
          label="Solid course color"
          description="Pick a swatch, open the picker, or type a color."
          value={value()}
          alpha
          required
          swatches={accentSwatches}
          onValueChange={setValue}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">Submit color</button>
          <button type="reset">Reset color</button>
        </div>
      </form>
      <output aria-live="polite">Value: {value() || '(empty)'}; {submitted()}</output>
    </div>
  )
}

function MaskedInputDemo() {
  const copy = maskedInputCopy()
  const [value, setValue] = createSignal('')
  const [shown, setShown] = createSignal('')
  const [sent, setSent] = createSignal(copy.nothing)

  return (
    <form
      style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '26rem' }}
      onSubmit={event => {
        event.preventDefault()
        setSent(`${copy.sent}: ${rawText(new FormData(event.currentTarget).get('iban'))}`)
      }}
      onReset={() => {
        setValue('')
        setShown('')
        setSent(copy.nothing)
      }}
    >
      <MaskedInput
        mask="iban"
        name="iban"
        label={`Solid: ${copy.iban}`}
        description={copy.ibanHelp}
        incompleteMessage={copy.ibanShort}
        required
        value={value()}
        onValueChange={(next, details) => {
          setValue(next)
          setShown(details.masked)
        }}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{copy.save}</button>
        <button type="reset">{copy.reset}</button>
      </div>
      <p role="status" style="margin:0">{copy.shown}: {rawText(shown())} · {copy.raw}: {rawText(value())} · {sent()}</p>
    </form>
  )
}

function SignaturePadDemo() {
  const texts = signaturePadTexts()
  const [value, setValue] = createSignal('')
  const [submitted, setSubmitted] = createSignal('')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '30rem' }}>
      <form
        style={{ display: 'grid', gap: '0.75rem' }}
        onSubmit={event => {
          event.preventDefault()
          setSubmitted(texts.describe(new FormData(event.currentTarget).get('signature')))
        }}
        onReset={() => {
          setValue('')
          setSubmitted('')
        }}
      >
        <SignaturePad
          name="signature"
          label={`${texts.label} (Solid)`}
          description={texts.description}
          labels={texts.labels}
          required
          value={value()}
          onValueChange={setValue}
        />
        <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem' }}>
          <button type="submit">{texts.submit}</button>
          <button type="reset">{texts.reset}</button>
        </div>
      </form>
      <output aria-live="polite">{submitted() || texts.describe(value())}</output>
    </div>
  )
}

function PhoneFieldDemo() {
  const example = phoneExamples[getLocale()]
  const [value, setValue] = createSignal('')
  const [country, setCountry] = createSignal<string | undefined>('UA')
  const [submitted, setSubmitted] = createSignal('')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '22rem' }}
        onSubmit={event => {
          event.preventDefault()
          setSubmitted(String(new FormData(event.currentTarget).get('phone')))
        }}
        onReset={() => {
          setValue('')
          setCountry('UA')
          setSubmitted('')
        }}
      >
        <PhoneField
          name="phone"
          label={`Solid: ${example.label}`}
          description={example.description}
          locale={example.locale}
          labels={example.labels}
          defaultCountry="UA"
          value={value()}
          required
          onValueChange={setValue}
          onCountryChange={setCountry}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">{example.submit}</button>
          <button type="reset">{example.reset}</button>
        </div>
      </form>
      <output aria-live="polite">{country()}: {value() || '—'} · FormData: {submitted() || '—'}</output>
    </div>
  )
}

function MoneyFieldDemo() {
  const example = moneyExample()
  const [value, setValue] = createSignal(example.defaultPrice)
  const [currency, setCurrency] = createSignal(example.defaultCurrency)
  const [submitted, setSubmitted] = createSignal('')

  return (
    <form
      style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '22rem' }}
      onSubmit={event => {
        event.preventDefault()
        setSubmitted(example.describeSubmission(event.currentTarget))
      }}
      onReset={() => {
        setValue(example.defaultPrice)
        setCurrency(example.defaultCurrency)
        setSubmitted('')
      }}
    >
      <MoneyField
        name="price"
        currencyName="currency"
        label={`Solid: ${example.price}`}
        description={example.priceHelp}
        locale={example.locale}
        labels={example.labels}
        currencies={example.currencies}
        value={value()}
        currency={currency()}
        required
        onValueChange={setValue}
        onCurrencyChange={setCurrency}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{example.submit}</button>
        <button type="reset">{example.reset}</button>
      </div>
      <p role="status" style="margin:0">{submitted() || example.describe(value(), currency())}</p>
    </form>
  )
}

function DateInputDemo() {
  const [value, setValue] = createSignal(calendarRange.defaultValue)
  const [submitted, setSubmitted] = createSignal('Not submitted yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '22rem' }}
        onSubmit={event => {
          event.preventDefault()
          const formData = new FormData(event.currentTarget)
          const entry = formData.get('courseDate')
          setSubmitted(`Submitted: ${typeof entry === 'string' && entry ? entry : '(empty)'}`)
        }}
        onReset={() => {
          setValue(calendarRange.defaultValue)
          setSubmitted(`Reset to ${calendarRange.defaultValue}`)
        }}
      >
        <DateInput
          name="courseDate"
          label="Solid enrollment date"
          value={value()}
          locale={calendarRange.locale}
          min={calendarRange.min}
          max={calendarRange.max}
          description="Choose a date between 2026-09-07 and 2026-10-30."
          onValueChange={setValue}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">Submit date</button>
          <button type="reset">Reset date</button>
        </div>
      </form>
      <output aria-live="polite">Value: {value() || '(empty)'}; {submitted()}</output>
    </div>
  )
}

function MultiAutocompleteDemo() {
  const [selected, setSelected] = createSignal<string[]>([cities[0]!.value])

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '24rem' }}>
      <MultiAutocomplete
        label="Solid campus cities"
        placeholder="Filter cities"
        items={cities}
        value={selected()}
        clearable
        onSelectionChange={setSelected}
      />
      <output aria-live="polite">Selected cities: {selected().join(', ') || 'none'}</output>
    </div>
  )
}

function TransferListDemo() {
  const { students, enrolled, labels, text } = transferListExample()
  const [value, setValue] = createSignal(enrolled)
  const [saved, setSaved] = createSignal('')

  return (
    <form
      style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%' }}
      onSubmit={event => {
        event.preventDefault()
        setSaved(`${text.saved}: ${new FormData(event.currentTarget).getAll('students').join(', ')}`)
      }}
      onReset={() => {
        setValue(enrolled)
        setSaved('')
      }}
    >
      <TransferList
        label={`Solid: ${text.students}`}
        name="students"
        items={students}
        labels={labels}
        required
        reorderable
        value={value()}
        onValueChange={setValue}
      />
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        <button type="submit">{text.save}</button>
        <button type="reset">{text.reset}</button>
      </div>
      <p role="status" style="margin:0">{saved()}</p>
    </form>
  )
}

function TreeSelectDemo() {
  const [selected, setSelected] = createSignal<string[]>(defaultAudience)
  const [submitted, setSubmitted] = createSignal('Not submitted yet')
  const loadChildren = createGroupLoader()

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '22rem' }}>
      <form
        style={{ display: 'grid', gap: '0.75rem' }}
        onSubmit={event => {
          event.preventDefault()
          setSubmitted(`Submitted: ${new FormData(event.currentTarget).getAll('audience').join(', ')}`)
        }}
        onReset={() => {
          setSelected(defaultAudience)
          setSubmitted('Reset')
        }}
      >
        <TreeSelect
          name="audience"
          label="Solid course audience"
          items={facultyTree}
          selectionMode="multiple"
          searchable
          clearable
          required
          selectedKeys={selected()}
          loadChildren={loadChildren}
          onSelectionChange={setSelected}
        />
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">Submit audience</button>
          <button type="reset">Reset audience</button>
        </div>
      </form>
      <output aria-live="polite">Value: {selected().join(', ') || 'empty'}; {submitted()}</output>
    </div>
  )
}

function KanbanDemo() {
  const texts = taskTexts()
  const [columns, setColumns] = createSignal(taskColumns())
  const [status, setStatus] = createSignal(texts.hint)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'min-inline-size': '0' }}>
      <Kanban
        label={`Solid: ${texts.name}`}
        columns={columns()}
        labels={taskLabels()}
        onMove={async move => {
          setStatus(texts.saving)
          const accepted = await saveTaskMove(move)
          if (accepted) setColumns(current => moveKanbanCard(current, move))
          setStatus(accepted ? texts.saved : texts.refused)
        }}
      />
      <output>{status()}</output>
    </div>
  )
}

function TreeViewDemo() {
  const [selected, setSelected] = createSignal<string[]>(['week-1'])
  const loadChildren = createArchiveLoader()

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '24rem' }}>
      <TreeView
        label="Solid course files"
        items={courseTree}
        defaultExpandedKeys={['lessons']}
        selectionMode="multiple"
        selectedKeys={selected()}
        loadChildren={loadChildren}
        onSelectionChange={setSelected}
      />
      <output aria-live="polite">Selected: {selected().join(', ') || 'none'}</output>
    </div>
  )
}

function CheckboxGroupDemo() {
  const [submitted, setSubmitted] = createSignal('Not submitted yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <form
        style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}
        onSubmit={event => {
          event.preventDefault()
          const values = new FormData(event.currentTarget).getAll('courses').map(String)
          setSubmitted(`Submitted: ${values.join(', ') || 'none'}`)
        }}
        onReset={() => setSubmitted('Form reset')}
      >
        <CheckboxGroup
          name="courses"
          label="Solid required courses"
          description="Select at least one course."
          defaultValue={[courses[0]]}
          required
        >
          <For each={courses}>{course => <Checkbox value={course}>{course}</Checkbox>}</For>
        </CheckboxGroup>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button type="submit">Submit courses</button>
          <button type="reset">Reset courses</button>
        </div>
      </form>
      <output aria-live="polite">{submitted()}</output>
    </div>
  )
}

function PaginationDemo() {
  const [page, setPage] = createSignal(1)

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid pagination</p>
      <Pagination
        total={12}
        page={page()}
        showControls
        label="Solid pages"
        onPageChange={setPage}
      />
      <output aria-live="polite">Page {page()} of 12</output>
    </div>
  )
}

function CommandPaletteDemo() {
  const [open, setOpen] = createSignal(false)
  const [status, setStatus] = createSignal('No command yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'justify-items': 'start' }}>
      <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}>Open Solid commands</button>
      <CommandPalette
        label="Solid course commands"
        items={commands}
        open={open()}
        onOpenChange={setOpen}
        onAction={(_, item) => setStatus(`Ran: ${item.label}`)}
      />
      <output aria-live="polite">{status()}</output>
    </div>
  )
}

const solidTourSteps = tourSteps('solid')

function ProductTourDemo() {
  const [open, setOpen] = createSignal(false)
  const [status, setStatus] = createSignal('Not seen yet')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'justify-items': 'start' }}>
      <button type="button" onClick={() => setOpen(true)}>Start the Solid tour</button>
      <div style={{ display: 'flex', 'flex-wrap': 'wrap', gap: '0.5rem' }}>
        <input id="tour-solid-search" type="search" aria-label="Search Solid courses" />
        <button type="button" id="tour-solid-filter">Filter</button>
        <button type="button" id="tour-solid-create">New course</button>
      </div>
      <ProductTour
        steps={solidTourSteps}
        version="2026-12"
        open={open()}
        onOpenChange={setOpen}
        onEnd={({ reason, version }) => setStatus(`Seen version ${version} (${reason})`)}
      />
      <output aria-live="polite">{status()}</output>
    </div>
  )
}

function FeatureHintDemo() {
  const [open, setOpen] = createSignal(false)

  return (
    <div>
      <button type="button" id="hint-solid" onClick={() => setOpen(true)}>Export from Solid</button>
      <FeatureHint {...exportHint} target="#hint-solid" open={open()} onOpenChange={setOpen} />
    </div>
  )
}

function HooksDemo() {
  const [lastEvent, setLastEvent] = createSignal('Ready')
  const disclosure = useDisclosure({
    onOpenChange: open => setLastEvent(open ? 'Panel opened' : 'Panel closed'),
  })
  let toggleEl: HTMLButtonElement | undefined
  let panelEl: HTMLDivElement | undefined
  useHotkey('mod+shift+e', () => {
    disclosure.toggle()
    setLastEvent('Toggled via Mod+Shift+E')
  })
  useInteractOutside(() => [panelEl, toggleEl], () => {
    disclosure.close()
    setLastEvent('Closed via outside press')
  }, { disabled: () => !disclosure.isOpen() })

  const copy = useCopy(() => inviteCode, {
    onCopy: text => setLastEvent(`Copied ${text}`),
    onCopyError: () => setLastEvent('Clipboard unavailable'),
  })

  const [query, setQuery] = createSignal('')
  const debouncedQuery = useDebouncedValue(query, 200)

  const [wideBox, setWideBox] = createSignal(false)
  const [measuredEl, setMeasuredEl] = createSignal<HTMLDivElement | undefined>(undefined)
  const size = useElementSize(measuredEl)

  const { announce } = useAnnouncer()
  const [announceCount, setAnnounceCount] = createSignal(0)

  const isWide = useMediaQuery('(min-width: 48rem)')
  const reducedMotion = useReducedMotion()

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem', 'max-inline-size': '30rem' }}>
      <p style={{ margin: 0, 'font-weight': 600 }}>Solid hooks panel</p>

      <div style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap', 'align-items': 'center' }}>
        <button
          ref={node => { toggleEl = node }}
          type="button"
          aria-expanded={disclosure.isOpen() ? 'true' : 'false'}
          onClick={disclosure.toggle}
        >
          {disclosure.isOpen() ? 'Close panel' : 'Open panel'} (Mod+Shift+E)
        </button>
        <button type="button" onClick={copy.copy}>
          Copy {inviteCode} ({copy.state()})
        </button>
        <button
          type="button"
          onClick={() => {
            const next = announceCount() + 1
            setAnnounceCount(next)
            announce(`Solid announcement ${next}`, 'polite')
            setLastEvent(`Announced #${next}`)
          }}
        >
          Announce status
        </button>
      </div>

      <div ref={node => { panelEl = node }} hidden={!disclosure.isOpen()} style={frameStyle}>
        Disclosure panel open. Click outside or press Mod+Shift+E to close.
      </div>

      <label style={{ display: 'flex', 'flex-direction': 'column', gap: '0.25rem' }}>
        <span>Solid debounced filter</span>
        <input
          type="text"
          value={query()}
          placeholder="Type to debounce"
          onInput={event => setQuery(event.currentTarget.value)}
        />
      </label>

      <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.5rem' }}>
        <div>
          <button type="button" onClick={() => setWideBox(v => !v)}>
            Resize box ({wideBox() ? '280px' : '180px'})
          </button>
        </div>
        <div
          ref={setMeasuredEl}
          style={{
            ...tileStyle,
            'inline-size': wideBox() ? '280px' : '180px',
            'max-inline-size': '100%',
            resize: 'horizontal',
            overflow: 'auto',
          }}
        >
          Measured: {Math.round(size().width)} × {Math.round(size().height)} px
        </div>
      </div>

      <div style={{ 'font-size': '0.875rem' }}>
        Debounced: {debouncedQuery() || '—'} | Wide (&ge;48rem): {isWide() ? 'yes' : 'no'} | Reduced motion: {reducedMotion() ? 'yes' : 'no'}
      </div>

      <output aria-live="polite">{lastEvent()}</output>
    </div>
  )
}

function ButtonDemo() {
  const [clicks, setClicks] = createSignal(0)
  const [loading, setLoading] = createSignal(false)

  return (
    <div style={{ display: 'flex', 'flex-direction': 'column', gap: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap', 'align-items': 'center' }}>
        <Button type="button" color="primary" variant="solid" onClick={() => setClicks(n => n + 1)}>
          Save draft ({clicks()})
        </Button>
        <Button type="button" color="secondary" variant="bordered" loading={loading()} onClick={() => setLoading(v => !v)}>
          {loading() ? 'Syncing' : 'Toggle loading'}
        </Button>
        <Button
          type="button"
          color="default"
          variant="flat"
          onClick={() => {
            setClicks(0)
            setLoading(false)
          }}
        >
          Reset
        </Button>
      </div>
      <output aria-live="polite">
        Solid clicks: {clicks()} · Loading: {loading() ? 'active' : 'idle'}
      </output>
    </div>
  )
}

function InputDemo() {
  const [value, setValue] = createSignal('Algorithms & Data Structures')

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '24rem' }}>
      <Input
        label="Solid course title"
        placeholder="Enter a course title"
        description="Visible in the student syllabus."
        variant="bordered"
        clearable
        value={value()}
        onValueChange={next => setValue(next)}
        onClear={() => setValue('')}
      />
      <output aria-live="polite">
        Value: {value() || 'empty'} ({value().length} chars)
      </output>
    </div>
  )
}

function SelectDemo() {
  const [campus, setCampus] = createSignal('kyiv')
  const [campusLabel, setCampusLabel] = createSignal(campusOptions[0]!.label)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '22rem' }}>
      <Select
        label="Solid campus"
        placeholder="Choose a campus"
        variant="bordered"
        options={campusOptions}
        value={campus()}
        clearable
        onSelectionChange={(nextValue, nextLabel) => {
          setCampus(nextValue)
          setCampusLabel(nextLabel)
        }}
      />
      <output aria-live="polite">
        Selected campus: {campus() ? `${campusLabel()} (${campus()})` : 'none'}
      </output>
    </div>
  )
}

function SwitchDemo() {
  const [enabled, setEnabled] = createSignal(true)

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <ToggleSwitch
        color="success"
        name="solidNotifications"
        checked={enabled()}
        onChange={event => setEnabled(event.currentTarget.checked)}
      >
        Enable Solid course notifications
      </ToggleSwitch>
      <output aria-live="polite">
        Notifications: {enabled() ? 'enabled' : 'paused'}
      </output>
    </div>
  )
}

function TabsDemo() {
  const [selectedKey, setSelectedKey] = createSignal<string>(courseTabItems[0].id)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '32rem' }}>
      <Tabs variant="underlined" color="primary" selectedKey={selectedKey()} onSelectionChange={key => setSelectedKey(key)}>
        <TabList ariaLabel="Solid course sections">
          <For each={courseTabItems}>{item => <Tab id={item.id}>{item.label}</Tab>}</For>
        </TabList>
        <For each={courseTabItems}>
          {item => (
            <TabPanel id={item.id}>
              <p style={{ margin: '0.75rem 0 0' }}>{item.body}</p>
            </TabPanel>
          )}
        </For>
      </Tabs>
      <output aria-live="polite">Active Solid tab: {selectedKey()}</output>
    </div>
  )
}

function AccordionDemo() {
  const [compact, setCompact] = createSignal(false)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '32rem' }}>
      <div>
        <Button type="button" size="sm" variant="bordered" onClick={() => setCompact(v => !v)}>
          {compact() ? 'Standard spacing' : 'Compact spacing'}
        </Button>
      </div>
      <Accordion variant="splitted" selectionMode="single" compact={compact()}>
        <For each={courseFaqItems}>
          {(faq, index) => (
            <AccordionItem
              itemKey={faq.key}
              title={faq.title}
              subtitle={faq.subtitle}
              defaultOpen={index() === 0}
            >
              {faq.body}
            </AccordionItem>
          )}
        </For>
      </Accordion>
      <output aria-live="polite">
        Solid accordion density: {compact() ? 'compact' : 'standard'} ({courseFaqItems.length} items)
      </output>
    </div>
  )
}

function AlertDemo() {
  const [toneIndex, setToneIndex] = createSignal(0)
  const [dismissed, setDismissed] = createSignal(false)
  const tone = () => alertTones[toneIndex()]!

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '34rem' }}>
      <div style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap' }}>
        <For each={alertTones}>
          {(item, index) => (
            <Button
              type="button"
              size="sm"
              color={item.color}
              variant={index() === toneIndex() ? 'solid' : 'bordered'}
              onClick={() => {
                setToneIndex(index())
                setDismissed(false)
              }}
            >
              {item.label}
            </Button>
          )}
        </For>
      </div>
      <Show
        when={!dismissed()}
        fallback={(
          <div>
            <Button type="button" size="sm" variant="flat" onClick={() => setDismissed(false)}>
              Restore alert
            </Button>
          </div>
        )}
      >
        <Alert
          color={tone().color}
          variant="flat"
          title={tone().title}
          dismissible
          onDismiss={() => setDismissed(true)}
        >
          {tone().body}
        </Alert>
      </Show>
      <output aria-live="polite">
        Solid alert: {dismissed() ? 'dismissed' : `${tone().label} (${tone().title})`}
      </output>
    </div>
  )
}

function BadgeDemo() {
  const [unread, setUnread] = createSignal(3)

  return (
    <div style={{ display: 'grid', gap: '0.75rem' }}>
      <div style={{ display: 'flex', gap: '1.25rem', 'align-items': 'center', 'flex-wrap': 'wrap' }}>
        <Badge content={unread()} color="danger" invisible={unread() === 0}>
          <Button type="button" variant="flat" onClick={() => setUnread(n => n + 1)}>
            Inbox
          </Button>
        </Badge>
        <Badge dot color="success">
          <span style={tileStyle}>Live status</span>
        </Badge>
        <Button type="button" size="sm" variant="bordered" onClick={() => setUnread(n => n + 1)}>
          +1 unread
        </Button>
        <Button type="button" size="sm" variant="light" onClick={() => setUnread(0)}>
          Mark read
        </Button>
      </div>
      <output aria-live="polite">Solid unread notifications: {unread()}</output>
    </div>
  )
}

function SliderDemo() {
  const [hours, setHours] = createSignal(8)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'max-inline-size': '24rem' }}>
      <Slider
        label="Solid study hours per week"
        min={1}
        max={20}
        step={1}
        color="primary"
        showValue
        value={hours()}
        onChange={next => setHours(next)}
      />
      <output aria-live="polite">Target workload: {hours()} hours/week</output>
    </div>
  )
}

function ProgressDemo() {
  const [value, setValue] = createSignal(60)
  const [striped, setStriped] = createSignal(false)

  return (
    <div style={{ display: 'grid', gap: '0.75rem', 'inline-size': '100%', 'max-inline-size': '28rem' }}>
      <Progress
        label="Solid course completion"
        value={value()}
        color={value() >= 100 ? 'success' : 'primary'}
        striped={striped()}
        showValueLabel
      />
      <div style={{ display: 'flex', gap: '0.5rem', 'flex-wrap': 'wrap' }}>
        <Button type="button" size="sm" variant="bordered" onClick={() => setValue(v => Math.max(0, v - 10))}>
          -10%
        </Button>
        <Button type="button" size="sm" color="primary" variant="flat" onClick={() => setValue(v => Math.min(100, v + 10))}>
          +10%
        </Button>
        <Button type="button" size="sm" variant="light" onClick={() => setStriped(s => !s)}>
          {striped() ? 'Solid bar' : 'Striped bar'}
        </Button>
      </div>
      <output aria-live="polite">
        Solid progress: {value()}% ({striped() ? 'striped' : 'solid'})
      </output>
    </div>
  )
}

function Example(props: { kind: CatalogKind }) {
  return (
    <Switch>
      <Match when={props.kind === 'button'}><ButtonDemo /></Match>
      <Match when={props.kind === 'input'}><InputDemo /></Match>
      <Match when={props.kind === 'select'}><SelectDemo /></Match>
      <Match when={props.kind === 'switch'}><SwitchDemo /></Match>
      <Match when={props.kind === 'tabs'}><TabsDemo /></Match>
      <Match when={props.kind === 'accordion'}><AccordionDemo /></Match>
      <Match when={props.kind === 'alert'}><AlertDemo /></Match>
      <Match when={props.kind === 'badge'}><BadgeDemo /></Match>
      <Match when={props.kind === 'slider'}><SliderDemo /></Match>
      <Match when={props.kind === 'progress'}><ProgressDemo /></Match>
      <Match when={props.kind === 'stack'}><StackDemo /></Match>
      <Match when={props.kind === 'grid'}><GridDemo /></Match>
      <Match when={props.kind === 'container'}><ContainerDemo /></Match>
      <Match when={props.kind === 'aspect-ratio'}><AspectRatioDemo /></Match>
      <Match when={props.kind === 'timeline'}><TimelineDemo /></Match>
      <Match when={props.kind === 'key-value'}><KeyValueDemo /></Match>
      <Match when={props.kind === 'banner'}><BannerDemo /></Match>
      <Match when={props.kind === 'floating-action'}><FloatingActionDemo /></Match>
      <Match when={props.kind === 'sidebar-nav'}><SidebarNavDemo /></Match>
      <Match when={props.kind === 'calendar'}><CalendarDemo /></Match>
      <Match when={props.kind === 'color-picker'}><ColorPickerDemo /></Match>
      <Match when={props.kind === 'masked-input'}><MaskedInputDemo /></Match>
      <Match when={props.kind === 'signature-pad'}><SignaturePadDemo /></Match>
      <Match when={props.kind === 'phone-field'}><PhoneFieldDemo /></Match>
      <Match when={props.kind === 'money-field'}><MoneyFieldDemo /></Match>
      <Match when={props.kind === 'date-input'}><DateInputDemo /></Match>
      <Match when={props.kind === 'tree-select'}><TreeSelectDemo /></Match>
      <Match when={props.kind === 'tree-view'}><TreeViewDemo /></Match>
      <Match when={props.kind === 'transfer-list'}><TransferListDemo /></Match>
      <Match when={props.kind === 'kanban'}><KanbanDemo /></Match>
      <Match when={props.kind === 'multi-autocomplete'}><MultiAutocompleteDemo /></Match>
      <Match when={props.kind === 'checkbox-group'}><CheckboxGroupDemo /></Match>
      <Match when={props.kind === 'pagination'}><PaginationDemo /></Match>
      <Match when={props.kind === 'command-palette'}><CommandPaletteDemo /></Match>
      <Match when={props.kind === 'hooks'}><HooksDemo /></Match>
      <Match when={props.kind === 'carousel'}><CarouselDemo /></Match>
      <Match when={props.kind === 'diff-viewer'}><DiffViewerDemo /></Match>
      <Match when={props.kind === 'line-chart'}><LineChart {...enrollment} /></Match>
      <Match when={props.kind === 'bar-chart'}><BarChart {...revenue} /></Match>
      <Match when={props.kind === 'donut-chart'}><DonutChart {...workload} /></Match>
      <Match when={props.kind === 'product-tour'}><ProductTourDemo /></Match>
      <Match when={props.kind === 'feature-hint'}><FeatureHintDemo /></Match>
      <Match when={props.kind === 'sparkline'}><Sparkline {...applications} dataTable /></Match>
      <Match when={props.kind === 'heatmap'}><Heatmap {...roomLoad} /></Match>
      <Match when={props.kind === 'calendar-heatmap'}><CalendarHeatmap {...libraryVisits} /></Match>
      <Match when={props.kind === 'chat-message'}><ChatMessageDemo /></Match>
      <Match when={props.kind === 'file-viewer'}><FileViewerDemo /></Match>
    </Switch>
  )
}

export function mount(container: HTMLElement, kind: CatalogKind) {
  return render(() => <Example kind={kind} />, container)
}
