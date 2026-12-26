<script lang="ts">
  import { Button } from '@umstack/svelte/button'
  import { Input } from '@umstack/svelte/input'
  import { Select } from '@umstack/svelte/select'
  import { Switch } from '@umstack/svelte/switch'
  import { Tabs, TabList, Tab, TabPanel } from '@umstack/svelte/tabs'
  import { Accordion, AccordionItem } from '@umstack/svelte/accordion'
  import { Alert } from '@umstack/svelte/alert'
  import { Badge } from '@umstack/svelte/badge'
  import { Slider } from '@umstack/svelte/slider'
  import { Progress } from '@umstack/svelte/progress'
  import { AspectRatio, Container, Grid, Stack } from '@umstack/svelte/layout'
  import { Timeline, TimelineItem } from '@umstack/svelte/timeline'
  import { KeyValue, KeyValueItem } from '@umstack/svelte/key-value'
  import { Banner } from '@umstack/svelte/banner'
  import { Carousel, CarouselSlide } from '@umstack/svelte/carousel'
  import { DiffViewer, type DiffViewerView } from '@umstack/svelte/diff-viewer'
  import { FileViewer } from '@umstack/svelte/file-viewer'
  import { FloatingAction } from '@umstack/svelte/floating-action'
  import { SidebarNav, SidebarNavGroup } from '@umstack/svelte/sidebar-nav'
  import { TreeSelect } from '@umstack/svelte/tree-select'
  import { TreeView } from '@umstack/svelte/tree-view'
  import { TransferList } from '@umstack/svelte/transfer-list'
  import { Kanban, moveKanbanCard, type KanbanMove } from '@umstack/svelte/kanban'
  import { saveTaskMove, taskColumns, taskLabels, taskTexts } from './kanban-example-data'
  import { NavLink } from '@umstack/svelte/nav-link'
  import { Calendar } from '@umstack/svelte/calendar'
  import { ColorPicker } from '@umstack/svelte/color-picker'
  import { MaskedInput } from '@umstack/svelte/masked-input'
  import { SignaturePad } from '@umstack/svelte/signature-pad'
  import { PhoneField } from '@umstack/svelte/phone-field'
  import { MoneyField } from '@umstack/svelte/money-field'
  import { DateInput } from '@umstack/svelte/date-input'
  import { MultiAutocomplete } from '@umstack/svelte/multi-autocomplete'
  import { CheckboxGroup } from '@umstack/svelte/checkbox-group'
  import { Checkbox } from '@umstack/svelte/checkbox'
  import { Pagination } from '@umstack/svelte/pagination'
  import { CommandPalette } from '@umstack/svelte/command-palette'
  import { BarChart, CalendarHeatmap, DonutChart, Heatmap, LineChart, Sparkline } from '@umstack/svelte/chart'
  import { FeatureHint, ProductTour } from '@umstack/svelte/product-tour'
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
  } from '@umstack/svelte/hooks'
  import SvelteChatMessageExample from './SvelteChatMessageExample.svelte'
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
  import { diffExample } from './diff-viewer-example-data'
  import { createSampleFiles } from './file-viewer-samples'

  let { kind }: { kind: CatalogKind } = $props()

  const tileStyle = 'padding:0.5rem 0.75rem;border:1px solid var(--um-default-200,#e4e4e7);border-radius:var(--um-radius-medium,8px)'
  const frameStyle = 'border:1px dashed var(--um-default-300,#d4d4d8);border-radius:var(--um-radius-medium,8px);padding:0.75rem'
  const fabStageStyle = 'position:relative;contain:layout;transform:translateZ(0);min-block-size:9.5rem;inline-size:100%;max-inline-size:24rem;border:1px dashed var(--um-default-300,#d4d4d8);border-radius:var(--um-radius-large,12px);padding:1rem;overflow:hidden'

  const aspectFrames = [
    { label: 'Svelte 16 / 9 thumbnail', ratio: '16 / 9', alt: 'Course catalog preview in 16 by 9 aspect ratio' },
    { label: 'Svelte 4 / 3 slide', ratio: '4 / 3', alt: 'Lecture slide preview in 4 by 3 aspect ratio' },
    { label: 'Svelte 1 / 1 square', ratio: 1, alt: 'Instructor portrait in square aspect ratio' },
  ]

  let result = $state('')
  let bannerDismissed = $state(false)
  let bannerKey = $state(0)
  let fabCount = $state(0)
  let slideIndex = $state(0)
  let diffView: DiffViewerView = $state('split')
  const diff = diffExample()
  let fileIndex = $state(0)
  const sampleFiles = createSampleFiles()
  let activeNav = $state('Courses')
  let calendarValue = $state(calendarRange.defaultValue)
  let accent = $state(defaultAccent)
  const maskCopy = maskedInputCopy()
  let iban = $state('')
  let ibanShown = $state('')
  let signature = $state('')
  const signatureTexts = signaturePadTexts()
  const transferList = transferListExample()
  let enrolled = $state(transferList.enrolled)
  let phone = $state('')
  let phoneCountry = $state<string | undefined>('UA')
  const phoneExample = phoneExamples[getLocale()]
  const money = moneyExample()
  let price = $state(money.defaultPrice)
  let priceCurrency = $state(money.defaultCurrency)
  let dateInputValue = $state(calendarRange.defaultValue)
  let selectedCities = $state<string[]>(['kyiv'])
  let audience = $state(defaultAudience)
  const loadGroups = createGroupLoader()
  let selectedFiles = $state(['week-1'])
  const loadArchive = createArchiveLoader()
  const boardTexts = taskTexts()
  let boardColumns = $state.raw(taskColumns())
  let boardStatus = $state(boardTexts.hint)
  async function saveBoard(move: KanbanMove) {
    boardStatus = boardTexts.saving
    const accepted = await saveTaskMove(move)
    if (accepted) boardColumns = moveKanbanCard(boardColumns, move)
    boardStatus = accepted ? boardTexts.saved : boardTexts.refused
  }
  let page = $state(1)
  let buttonClicks = $state(0)
  let buttonLoading = $state(false)
  let inputTitle = $state('Algorithms & Data Structures')
  let selectedCampus = $state('kyiv')
  let selectedCampusLabel = $state(campusOptions[0]!.label)
  let switchEnabled = $state(true)
  let activeTab = $state<string>(courseTabItems[0].id)
  let accordionCompact = $state(false)
  let alertToneIndex = $state(0)
  let alertTone = $derived(alertTones[alertToneIndex]!)
  let alertKey = $state(0)
  let alertDismissed = $state(false)
  let badgeUnread = $state(3)
  let sliderHours = $state(8)
  let progressValue = $state(60)
  let progressStriped = $state(false)

  function bindTabClicks(node: HTMLElement) {
    const handle = (event: MouseEvent) => {
      const key = (event.target as Element | null)?.closest<HTMLElement>('button[role="tab"][data-key]')?.dataset.key
      if (key) activeTab = key
    }
    node.addEventListener('click', handle)
    return () => node.removeEventListener('click', handle)
  }
  let paletteOpen = $state(false)
  let tourOpen = $state(false)
  const svelteTourSteps = tourSteps('svelte')

  let hookStatus = $state('Ready')
  let hookQuery = $state('')
  let wideBox = $state(false)
  let triggerEl: HTMLButtonElement | undefined = $state()
  let panelEl: HTMLDivElement | undefined = $state()

  const disclosure = useDisclosure({
    onOpenChange: (open) => {
      hookStatus = open ? 'Quick panel opened' : 'Quick panel closed'
    },
  })
  useHotkey(
    'mod+shift+e',
    () => {
      disclosure.toggle()
      hookStatus = $disclosure ? 'Opened via Mod+Shift+E' : 'Closed via Mod+Shift+E'
    },
    () => ({ disabled: kind !== 'hooks' }),
  )
  useInteractOutside(
    () => [panelEl, triggerEl],
    () => {
      disclosure.close()
      hookStatus = 'Closed on outside press'
    },
    () => ({ disabled: kind !== 'hooks' || !$disclosure }),
  )
  const clipboard = useCopy(
    () => inviteCode,
    () => ({
      disabled: kind !== 'hooks',
      onCopy: (text) => { hookStatus = `Copied ${text}` },
      onCopyError: () => { hookStatus = 'Clipboard unavailable' },
    }),
  )
  const debouncedQuery = useDebouncedValue(() => hookQuery, 200)
  const boxSize = useElementSize()
  const announcer = useAnnouncer()
  const isWide = useMediaQuery('(min-width: 48rem)')
  const reducedMotion = useReducedMotion()

  function selectSection(name: string) {
    return (event: MouseEvent) => {
      event.preventDefault()
      activeNav = name
      result = `Active section: ${name}`
    }
  }
</script>

{#if kind === 'button'}
  <div style="display:grid;gap:0.75rem">
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">
      <Button type="button" color="primary" variant="solid" onclick={() => { buttonClicks++ }}>
        Save draft ({buttonClicks})
      </Button>
      <Button type="button" color="secondary" variant="bordered" loading={buttonLoading} onclick={() => { buttonLoading = !buttonLoading }}>
        {buttonLoading ? 'Syncing' : 'Toggle loading'}
      </Button>
      <Button
        type="button"
        color="default"
        variant="flat"
        onclick={() => {
          buttonClicks = 0
          buttonLoading = false
        }}
      >
        Reset
      </Button>
    </div>
    <output aria-live="polite">Svelte clicks: {buttonClicks} · Loading: {buttonLoading ? 'active' : 'idle'}</output>
  </div>
{:else if kind === 'input'}
  <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
    <Input
      label="Svelte course title"
      placeholder="Enter a course title"
      description="Visible in the student syllabus."
      variant="bordered"
      clearable
      bind:value={inputTitle}
      onClear={() => { inputTitle = '' }}
    />
    <output aria-live="polite">Value: {inputTitle || 'empty'} ({inputTitle.length} chars)</output>
  </div>
{:else if kind === 'select'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <Select
      label="Svelte campus"
      placeholder="Choose a campus"
      variant="bordered"
      options={campusOptions}
      bind:value={selectedCampus}
      clearable
      onSelectionChange={(nextValue, nextLabel) => {
        selectedCampus = nextValue
        selectedCampusLabel = nextLabel
      }}
    />
    <output aria-live="polite">
      Selected campus: {selectedCampus ? `${selectedCampusLabel} (${selectedCampus})` : 'none'}
    </output>
  </div>
{:else if kind === 'switch'}
  <div style="display:grid;gap:0.75rem">
    <Switch color="success" name="svelteNotifications" bind:checked={switchEnabled}>
      Enable Svelte course notifications
    </Switch>
    <output aria-live="polite">Notifications: {switchEnabled ? 'enabled' : 'paused'}</output>
  </div>
{:else if kind === 'tabs'}
  <div {@attach bindTabClicks} style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem">
    <Tabs variant="underlined" color="primary">
      <TabList ariaLabel="Svelte course sections">
        {#each courseTabItems as tab (tab.id)}
          <Tab tabId={tab.id} selected={activeTab === tab.id}>{tab.label}</Tab>
        {/each}
      </TabList>
      {#each courseTabItems as tab (tab.id)}
        <TabPanel tabId={tab.id} hidden={activeTab !== tab.id}>
          <p style="margin:0.75rem 0 0">{tab.body}</p>
        </TabPanel>
      {/each}
    </Tabs>
    <output aria-live="polite">Active Svelte tab: {activeTab}</output>
  </div>
{:else if kind === 'accordion'}
  <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:32rem">
    <div>
      <Button type="button" size="sm" variant="bordered" onclick={() => { accordionCompact = !accordionCompact }}>
        {accordionCompact ? 'Standard spacing' : 'Compact spacing'}
      </Button>
    </div>
    <Accordion variant="splitted" selectionMode="single" compact={accordionCompact}>
      {#each courseFaqItems as faq, index (faq.key)}
        <AccordionItem title={faq.title} subtitle={faq.subtitle} defaultOpen={index === 0}>
          {faq.body}
        </AccordionItem>
      {/each}
    </Accordion>
    <output aria-live="polite">
      Svelte accordion density: {accordionCompact ? 'compact' : 'standard'} ({courseFaqItems.length} items)
    </output>
  </div>
{:else if kind === 'alert'}
  <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:34rem">
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
      {#each alertTones as item, index (item.color)}
        <Button
          type="button"
          size="sm"
          color={item.color}
          variant={index === alertToneIndex ? 'solid' : 'bordered'}
          onclick={() => {
            alertToneIndex = index
            if (alertDismissed) {
              alertDismissed = false
              alertKey++
            }
          }}
        >
          {item.label}
        </Button>
      {/each}
    </div>
    {#if !alertDismissed}
      {#key alertKey}
        <Alert color={alertTone.color} variant="flat" title={alertTone.title} dismissible onDismiss={() => { alertDismissed = true }}>
          {alertTone.body}
        </Alert>
      {/key}
    {:else}
      <div>
        <Button
          type="button"
          size="sm"
          variant="flat"
          onclick={() => {
            alertDismissed = false
            alertKey++
          }}
        >
          Restore alert
        </Button>
      </div>
    {/if}
    <output aria-live="polite">
      Svelte alert: {alertDismissed ? 'dismissed' : `${alertTone.label} (${alertTone.title})`}
    </output>
  </div>
{:else if kind === 'badge'}
  <div style="display:grid;gap:0.75rem">
    <div style="display:flex;gap:1.25rem;align-items:center;flex-wrap:wrap">
      <Badge content={badgeUnread} color="danger" invisible={badgeUnread === 0}>
        <Button type="button" variant="flat" onclick={() => { badgeUnread++ }}>Inbox</Button>
      </Badge>
      <Badge dot color="success">
        <span style={tileStyle}>Live status</span>
      </Badge>
      <Button type="button" size="sm" variant="bordered" onclick={() => { badgeUnread++ }}>+1 unread</Button>
      <Button type="button" size="sm" variant="light" onclick={() => { badgeUnread = 0 }}>Mark read</Button>
    </div>
    <output aria-live="polite">Svelte unread notifications: {badgeUnread}</output>
  </div>
{:else if kind === 'slider'}
  <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
    <Slider
      label="Svelte study hours per week"
      min={1}
      max={20}
      step={1}
      color="primary"
      showValue
      bind:value={sliderHours}
    />
    <output aria-live="polite">Target workload: {sliderHours} hours/week</output>
  </div>
{:else if kind === 'progress'}
  <div style="display:grid;gap:0.75rem;inline-size:100%;max-inline-size:28rem">
    <Progress
      label="Svelte course completion"
      value={progressValue}
      color={progressValue >= 100 ? 'success' : 'primary'}
      striped={progressStriped}
      showValueLabel
    />
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
      <Button type="button" size="sm" variant="bordered" onclick={() => { progressValue = Math.max(0, progressValue - 10) }}>-10%</Button>
      <Button type="button" size="sm" color="primary" variant="flat" onclick={() => { progressValue = Math.min(100, progressValue + 10) }}>+10%</Button>
      <Button type="button" size="sm" variant="light" onclick={() => { progressStriped = !progressStriped }}>
        {progressStriped ? 'Solid bar' : 'Striped bar'}
      </Button>
    </div>
    <output aria-live="polite">
      Svelte progress: {progressValue}% ({progressStriped ? 'striped' : 'solid'})
    </output>
  </div>
{:else if kind === 'stack'}
  <div style="display:grid;gap:1rem">
    <section>
      <p>Svelte vertical stack</p>
      <Stack gap={12}>
        {#each courses as course (course)}
          <div style={tileStyle}>{course}</div>
        {/each}
      </Stack>
    </section>
    <section>
      <p>Svelte horizontal wrapped stack</p>
      <Stack direction="horizontal" gap={8} align="center" justify="between" wrap>
        {#each courses as course (course)}
          <div style={tileStyle}>{course}</div>
        {/each}
      </Stack>
    </section>
    <output aria-live="polite">Showing {courses.length} courses in 2 stack layouts</output>
  </div>
{:else if kind === 'grid'}
  <div style="display:grid;gap:1rem">
    <section>
      <p>Svelte fixed 2-column grid</p>
      <Grid columns={2} gap={12}>
        {#each courses as course (course)}
          <div style={tileStyle}>{course}</div>
        {/each}
      </Grid>
    </section>
    <section>
      <p>Svelte auto-fit grid (min 150px)</p>
      <Grid minItemWidth={150} gap={12}>
        {#each courses as course (course)}
          <div style={tileStyle}>{course}</div>
        {/each}
      </Grid>
    </section>
    <output aria-live="polite">Showing {courses.length} courses in fixed and auto-fit grids</output>
  </div>
{:else if kind === 'container'}
  <div style="display:grid;gap:1rem">
    <section style={frameStyle}>
      <p>Svelte small container</p>
      <Container size="sm">
        <div style={tileStyle}>{courses.join(' · ')}</div>
      </Container>
    </section>
    <section style={frameStyle}>
      <p>Svelte medium flush container</p>
      <Container size="md" flush>
        <div style={tileStyle}>{courses[0]} &amp; {courses[1]} (flush inline edges)</div>
      </Container>
    </section>
    <output aria-live="polite">Rendered small and medium flush containers</output>
  </div>
{:else if kind === 'aspect-ratio'}
  <div style="display:grid;gap:0.75rem">
    <Grid minItemWidth={160} gap={12}>
      {#each aspectFrames as frame (frame.label)}
        <figure style="margin:0;display:grid;gap:0.375rem">
          <figcaption>{frame.label}</figcaption>
          <AspectRatio ratio={frame.ratio}>
            <img src="/avatar-demo.svg" alt={frame.alt} />
          </AspectRatio>
        </figure>
      {/each}
    </Grid>
    <output aria-live="polite">Rendered 16/9, 4/3, and 1/1 aspect ratios</output>
  </div>
{:else if kind === 'timeline'}
  <div style="display:grid;gap:0.75rem;max-inline-size:28rem">
    <p>Svelte course milestones</p>
    <Timeline label="Svelte course milestones">
      {#each milestones as item, index (item.title)}
        <TimelineItem title={item.title} time={item.time} color={item.color} current={index === 1}>
          {item.description}
        </TimelineItem>
      {/each}
    </Timeline>
    <output aria-live="polite">Current milestone: {milestones[1].title}</output>
  </div>
{:else if kind === 'line-chart'}
  <LineChart {...enrollment} />
{:else if kind === 'bar-chart'}
  <BarChart {...revenue} />
{:else if kind === 'donut-chart'}
  <DonutChart {...workload} />
{:else if kind === 'sparkline'}
  <Sparkline {...applications} dataTable />
{:else if kind === 'heatmap'}
  <Heatmap {...roomLoad} />
{:else if kind === 'calendar-heatmap'}
  <CalendarHeatmap {...libraryVisits} />
{:else if kind === 'key-value'}
  <div style="display:grid;gap:0.75rem;max-inline-size:28rem">
    <p>Svelte course metadata</p>
    <KeyValue divided>
      {#each courseDetails as detail (detail.label)}
        <KeyValueItem label={detail.label}>{detail.value}</KeyValueItem>
      {/each}
    </KeyValue>
    <output aria-live="polite">{courseDetails.length} course details listed</output>
  </div>
{:else if kind === 'banner'}
  <div style="display:grid;gap:0.75rem;max-inline-size:32rem">
    <p>Svelte enrollment banner</p>
    {#key bannerKey}
      <Banner
        label="Svelte enrollment notice"
        color="warning"
        dismissible
        closeLabel="Dismiss Svelte notice"
        onDismiss={() => {
          bannerDismissed = true
          result = 'Banner dismissed'
        }}
      >
        Fall semester enrollment closes Friday.
        {#snippet actions()}
          <button
            type="button"
            onclick={() => {
              result = 'Action clicked: Review schedule'
            }}
          >Review schedule</button>
        {/snippet}
      </Banner>
    {/key}
    {#if bannerDismissed}
      <button
        type="button"
        style="justify-self:start"
        onclick={() => {
          bannerDismissed = false
          bannerKey++
          result = 'Banner restored'
        }}
      >Restore banner</button>
    {/if}
    <output aria-live="polite">{result || 'Banner visible'}</output>
  </div>
{:else if kind === 'chat-message'}
  <SvelteChatMessageExample />
{:else if kind === 'carousel'}
  <div style="display:grid;gap:0.75rem;inline-size:100%">
    <Carousel label="Svelte courses" slidesPerView={2} index={slideIndex} onIndexChange={(next) => { slideIndex = next }}>
      {#each courses as course (course)}
        <CarouselSlide label={course}><div style={tileStyle}>{course}</div></CarouselSlide>
      {/each}
    </Carousel>
    <output>First visible course: {courses[slideIndex]}</output>
  </div>
{:else if kind === 'diff-viewer'}
  <div style="display:grid;gap:0.75rem;inline-size:100%">
    <DiffViewer
      label={`Svelte: ${diff.name}`}
      oldText={diff.oldText}
      newText={diff.newText}
      labels={diff.labels}
      view={diffView}
      onViewChange={(next) => { diffView = next }}
    />
    <output>view: {diffView}</output>
  </div>
{:else if kind === 'file-viewer'}
  <div style="display:grid;gap:0.75rem;inline-size:100%">
    <FileViewer label="Svelte course attachments" files={sampleFiles} index={fileIndex} onIndexChange={(next) => { fileIndex = next }} />
    <output>Showing file {fileIndex + 1}</output>
  </div>
{:else if kind === 'floating-action'}
  <div style="display:grid;gap:0.75rem">
    <div style={fabStageStyle}>
      <p style="margin:0">Svelte contained floating action</p>
      <FloatingAction
        label="Add course"
        extended
        placement="bottom-end"
        color="primary"
        onclick={() => {
          fabCount++
          result = `Add course triggered (${fabCount})`
        }}
      >
        {#snippet icon()}+{/snippet}
      </FloatingAction>
    </div>
    <output aria-live="polite">{result || 'Actions triggered: 0'}</output>
  </div>
{:else if kind === 'sidebar-nav'}
  <div style="display:grid;gap:0.75rem;max-inline-size:18rem">
    <div style={frameStyle}>
      <SidebarNav label="Svelte course workspace">
        <SidebarNavGroup title="Curriculum" defaultOpen>
          <NavLink
            href="#/components/sidebar-nav"
            active={activeNav === 'Courses'}
            onClick={selectSection('Courses')}
          >Courses</NavLink>
          <NavLink
            href="#/components/sidebar-nav"
            active={activeNav === 'Syllabus'}
            onClick={selectSection('Syllabus')}
          >Syllabus</NavLink>
        </SidebarNavGroup>
        <SidebarNavGroup title="Administration">
          <NavLink
            href="#/components/sidebar-nav"
            active={activeNav === 'Enrollment'}
            onClick={selectSection('Enrollment')}
          >Enrollment</NavLink>
          <NavLink
            href="#/components/sidebar-nav"
            active={activeNav === 'Archive'}
            onClick={selectSection('Archive')}
          >Archive</NavLink>
        </SidebarNavGroup>
      </SidebarNav>
    </div>
    <output aria-live="polite">{result || `Active section: ${activeNav}`}</output>
  </div>
{:else if kind === 'calendar'}
  <div style="display:grid;gap:0.75rem">
    <Calendar
      label="Svelte course calendar"
      value={calendarValue}
      locale={calendarRange.locale}
      min={calendarRange.min}
      max={calendarRange.max}
      description="Select a date between Sep 7 and Oct 30, 2026."
      onValueChange={(next) => {
        calendarValue = next
        result = `Selected date: ${next}`
      }}
    />
    <output aria-live="polite">{result || `Selected date: ${calendarValue}`}</output>
  </div>
{:else if kind === 'color-picker'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        const submitted = new FormData(event.currentTarget).get('accent')
        result = `Submitted FormData: ${String(submitted || 'empty')}`
      }}
      onreset={() => {
        accent = defaultAccent
        result = `Reset color: ${defaultAccent}`
      }}
    >
      <ColorPicker
        name="accent"
        label="Svelte course color"
        description="Pick a swatch, open the picker, or type a color."
        value={accent}
        alpha
        required
        swatches={accentSwatches}
        onValueChange={(next) => {
          accent = next
          result = `Value: ${next || 'empty'}`
        }}
      />
      <div style="display:flex;gap:0.5rem">
        <button type="submit">Submit color</button>
        <button type="reset">Reset color</button>
      </div>
    </form>
    <output aria-live="polite">{result || `Value: ${accent}`}</output>
  </div>
{:else if kind === 'masked-input'}
  <form
    style="display:grid;gap:0.75rem;max-inline-size:26rem"
    onsubmit={(event) => {
      event.preventDefault()
      result = `${maskCopy.sent}: ${rawText(new FormData(event.currentTarget).get('iban'))}`
    }}
    onreset={() => { iban = ibanShown = result = '' }}
  >
    <MaskedInput
      mask="iban"
      name="iban"
      label={`Svelte: ${maskCopy.iban}`}
      description={maskCopy.ibanHelp}
      incompleteMessage={maskCopy.ibanShort}
      required
      value={iban}
      onValueChange={(next, details) => {
        iban = next
        ibanShown = details.masked
      }}
    />
    <div style="display:flex;gap:0.5rem">
      <button type="submit">{maskCopy.save}</button>
      <button type="reset">{maskCopy.reset}</button>
    </div>
    <p role="status" style="margin:0">{maskCopy.shown}: {rawText(ibanShown)} · {maskCopy.raw}: {rawText(iban)} · {result || maskCopy.nothing}</p>
  </form>
{:else if kind === 'signature-pad'}
  <div style="display:grid;gap:0.75rem;max-inline-size:30rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        result = signatureTexts.describe(new FormData(event.currentTarget).get('signature'))
      }}
      onreset={() => {
        signature = ''
        result = ''
      }}
    >
      <SignaturePad
        name="signature"
        label={`${signatureTexts.label} (Svelte)`}
        description={signatureTexts.description}
        labels={signatureTexts.labels}
        required
        value={signature}
        onValueChange={(next) => { signature = next }}
      />
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
        <button type="submit">{signatureTexts.submit}</button>
        <button type="reset">{signatureTexts.reset}</button>
      </div>
    </form>
    <output aria-live="polite">{result || signatureTexts.describe(signature)}</output>
  </div>
{:else if kind === 'phone-field'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        result = String(new FormData(event.currentTarget).get('phone'))
      }}
      onreset={() => {
        phone = ''
        phoneCountry = 'UA'
        result = ''
      }}
    >
      <PhoneField
        name="phone"
        label={`Svelte: ${phoneExample.label}`}
        description={phoneExample.description}
        locale={phoneExample.locale}
        labels={phoneExample.labels}
        defaultCountry="UA"
        value={phone}
        required
        onValueChange={(next) => { phone = next }}
        onCountryChange={(next) => { phoneCountry = next }}
      />
      <div style="display:flex;gap:0.5rem">
        <button type="submit">{phoneExample.submit}</button>
        <button type="reset">{phoneExample.reset}</button>
      </div>
    </form>
    <output aria-live="polite">{phoneCountry}: {phone || '—'} · FormData: {result || '—'}</output>
  </div>
{:else if kind === 'money-field'}
  <form
    style="display:grid;gap:0.75rem;max-inline-size:22rem"
    onsubmit={(event) => {
      event.preventDefault()
      result = money.describeSubmission(event.currentTarget)
    }}
    onreset={() => {
      price = money.defaultPrice
      priceCurrency = money.defaultCurrency
      result = ''
    }}
  >
    <MoneyField
      name="price"
      currencyName="currency"
      label={`Svelte: ${money.price}`}
      description={money.priceHelp}
      locale={money.locale}
      labels={money.labels}
      currencies={money.currencies}
      value={price}
      currency={priceCurrency}
      required
      onValueChange={(next) => { price = next }}
      onCurrencyChange={(next) => { priceCurrency = next }}
    />
    <div style="display:flex;gap:0.5rem">
      <button type="submit">{money.submit}</button>
      <button type="reset">{money.reset}</button>
    </div>
    <!-- Not an output element: a form reset replaces its text node, and later updates would be lost. -->
    <p role="status" style="margin:0">{result || money.describe(price, priceCurrency)}</p>
  </form>
{:else if kind === 'date-input'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        const submitted = new FormData(event.currentTarget).get('courseDate')
        result = `Submitted FormData: ${String(submitted || 'empty')}`
      }}
      onreset={() => {
        dateInputValue = calendarRange.defaultValue
        result = `Reset date: ${calendarRange.defaultValue}`
      }}
    >
      <DateInput
        name="courseDate"
        label="Svelte start date"
        value={dateInputValue}
        locale={calendarRange.locale}
        min={calendarRange.min}
        max={calendarRange.max}
        clearable
        description="Choose a date between Sep 7 and Oct 30, 2026."
        onValueChange={(next) => {
          dateInputValue = next
          result = `Value: ${next || 'empty'}`
        }}
      />
      <div style="display:flex;gap:0.5rem">
        <button type="submit">Submit date</button>
        <button type="reset">Reset date</button>
      </div>
    </form>
    <output aria-live="polite">{result || `Value: ${dateInputValue}`}</output>
  </div>
{:else if kind === 'multi-autocomplete'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <MultiAutocomplete
      items={cities}
      value={selectedCities}
      label="Svelte study cities"
      placeholder="Filter cities"
      description="Choose one or more campuses."
      clearable
      onSelectionChange={(keys) => {
        selectedCities = keys
        result = `Selected: ${keys.join(', ') || 'none'}`
      }}
    />
    <output aria-live="polite">{result || `Selected: ${selectedCities.join(', ')}`}</output>
  </div>
{:else if kind === 'product-tour'}
  <div style="display:grid;gap:0.75rem;justify-items:start">
    <button type="button" onclick={() => { tourOpen = true }}>Start the Svelte tour</button>
    <div style="display:flex;flex-wrap:wrap;gap:0.5rem">
      <input id="tour-svelte-search" type="search" aria-label="Search Svelte courses" />
      <button type="button" id="tour-svelte-filter">Filter</button>
      <button type="button" id="tour-svelte-create">New course</button>
    </div>
    <ProductTour
      steps={svelteTourSteps}
      version="2026-12"
      bind:open={tourOpen}
      onEnd={({ reason, version }) => { result = `Seen version ${version} (${reason})` }}
    />
    <output aria-live="polite">{result || 'Not seen yet'}</output>
  </div>
{:else if kind === 'feature-hint'}
  <div>
    <button type="button" id="hint-svelte" onclick={() => { tourOpen = true }}>Export from Svelte</button>
    <FeatureHint {...exportHint} target="#hint-svelte" bind:open={tourOpen} />
  </div>
{:else if kind === 'command-palette'}
  <div style="display:grid;gap:0.75rem;justify-items:start">
    <button type="button" aria-haspopup="dialog" onclick={() => { paletteOpen = true }}>Open Svelte commands</button>
    <CommandPalette
      label="Svelte course commands"
      items={commands}
      bind:open={paletteOpen}
      onAction={(_, item) => { result = `Ran: ${item.label}` }}
    />
    <output aria-live="polite">{result || 'No command yet'}</output>
  </div>
{:else if kind === 'transfer-list'}
  <form
    style="display:grid;gap:0.75rem;inline-size:100%"
    onsubmit={(event) => {
      event.preventDefault()
      result = `${transferList.text.saved}: ${new FormData(event.currentTarget).getAll('students').join(', ')}`
    }}
    onreset={() => {
      enrolled = transferList.enrolled
      result = ''
    }}
  >
    <TransferList
      label={`Svelte: ${transferList.text.students}`}
      name="students"
      items={transferList.students}
      labels={transferList.labels}
      required
      reorderable
      value={enrolled}
      onValueChange={(next) => { enrolled = next }}
    />
    <div style="display:flex;gap:0.5rem">
      <button type="submit">{transferList.text.save}</button>
      <button type="reset">{transferList.text.reset}</button>
    </div>
    <p role="status" style="margin:0">{result}</p>
  </form>
{:else if kind === 'tree-select'}
  <div style="display:grid;gap:0.75rem;max-inline-size:22rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        result = `Submitted: ${new FormData(event.currentTarget).getAll('audience').join(', ')}`
      }}
      onreset={() => {
        audience = defaultAudience
        result = 'Reset'
      }}
    >
      <TreeSelect
        name="audience"
        label="Svelte course audience"
        items={facultyTree}
        selectionMode="multiple"
        searchable
        clearable
        required
        loadChildren={loadGroups}
        bind:selectedKeys={audience}
      />
      <div style="display:flex;gap:0.5rem">
        <button type="submit">Submit audience</button>
        <button type="reset">Reset audience</button>
      </div>
    </form>
    <output aria-live="polite">Value: {audience.join(', ') || 'empty'}; {result || 'Not submitted yet'}</output>
  </div>
{:else if kind === 'kanban'}
  <div style="display:grid;gap:0.75rem;min-inline-size:0">
    <Kanban label={`Svelte: ${boardTexts.name}`} columns={boardColumns} labels={taskLabels()} onMove={saveBoard} />
    <output>{boardStatus}</output>
  </div>
{:else if kind === 'tree-view'}
  <div style="display:grid;gap:0.75rem;max-inline-size:24rem">
    <TreeView
      label="Svelte course files"
      items={courseTree}
      defaultExpandedKeys={['lessons']}
      selectionMode="multiple"
      loadChildren={loadArchive}
      bind:selectedKeys={selectedFiles}
    />
    <output aria-live="polite">Selected: {selectedFiles.join(', ') || 'none'}</output>
  </div>
{:else if kind === 'checkbox-group'}
  <div style="display:grid;gap:0.75rem">
    <form
      style="display:grid;gap:0.75rem"
      onsubmit={(event) => {
        event.preventDefault()
        const values = new FormData(event.currentTarget).getAll('cities')
        result = `Submitted: ${values.join(', ') || 'none'}`
      }}
      onreset={() => {
        result = 'Form reset'
      }}
    >
      <CheckboxGroup
        name="cities"
        label="Svelte required cities"
        defaultValue={['kyiv']}
        required
        description="Select at least one city."
      >
        {#each cities as city (city.value)}
          <Checkbox value={city.value}>{city.label}</Checkbox>
        {/each}
      </CheckboxGroup>
      <div style="display:flex;gap:0.5rem">
        <button type="submit">Submit cities</button>
        <button type="reset">Reset cities</button>
      </div>
    </form>
    <output aria-live="polite">{result || 'Not submitted yet'}</output>
  </div>
{:else if kind === 'pagination'}
  <div style="display:grid;gap:0.75rem">
    <Pagination
      label="Svelte pages"
      total={12}
      {page}
      showControls
      onPageChange={(next) => {
        page = next
        result = `Page ${next} of 12`
      }}
    />
    <output aria-live="polite">{result || `Page ${page} of 12`}</output>
  </div>
{:else if kind === 'hooks'}
  <div style="display:grid;gap:0.75rem;max-inline-size:32rem">
    <div style="display:flex;gap:0.5rem;flex-wrap:wrap;align-items:center">
      <button
        bind:this={triggerEl}
        type="button"
        aria-expanded={$disclosure}
        onclick={disclosure.toggle}
      >{$disclosure ? 'Close Svelte panel' : 'Open Svelte panel (Mod+Shift+E)'}</button>
      <button type="button" onclick={clipboard.copy}>Copy {inviteCode} ({$clipboard})</button>
      <button
        type="button"
        onclick={() => {
          announcer.announce('Svelte course changes saved', 'polite')
          hookStatus = 'Announced: Svelte course changes saved'
        }}
      >Announce status</button>
    </div>
    <div
      bind:this={panelEl}
      hidden={!$disclosure}
      style={`${frameStyle};background:var(--um-content1,#fff)`}
    >
      Quick panel: press outside or Mod+Shift+E to close.
    </div>
    <label style="display:grid;gap:0.25rem">
      Svelte filter query (200 ms debounce)
      <input type="text" bind:value={hookQuery} placeholder="Type to debounce" />
    </label>
    <div style="font-size:0.875rem">
      Immediate: {hookQuery || '—'} · Debounced: {$debouncedQuery || '—'}
    </div>
    <div style="display:grid;gap:0.5rem">
      <button
        type="button"
        style="justify-self:start"
        onclick={() => {
          wideBox = !wideBox
          hookStatus = `Resized measured box to ${wideBox ? '280px' : '180px'}`
        }}
      >{wideBox ? 'Shrink measured box' : 'Expand measured box'}</button>
      <div
        {@attach boxSize.attach}
        style={`${frameStyle};inline-size:${wideBox ? '280px' : '180px'}`}
      >
        Box size: {Math.round($boxSize.width)} × {Math.round($boxSize.height)} px
      </div>
    </div>
    <div style="font-size:0.875rem">
      Viewport &gt;= 48rem: {$isWide ? 'yes' : 'no'} · Motion: {$reducedMotion ? 'reduced' : 'standard'}
    </div>
    <output aria-live="polite">{hookStatus}</output>
  </div>
{/if}
