export const examples = [
  {
    components: ['button'],
    notes: 'Use a button for actions and a link for navigation. Set the native type explicitly in forms and give icon-only actions an accessible name.',
    markup: '<Button type="button" variant="solid" color="primary">Save draft</Button>',
    variants: {
      remix: `<Button setup={{ type: 'button', variant: 'solid', color: 'primary' }}>Save draft</Button>`,
    },
  },
  {
    components: ['button-group'],
    notes: 'Group related actions and keep each button independently named. Use explicit submit or reset types when the action belongs to a form.',
    markup: `<ButtonGroup>
  <Button type="button">Previous slide</Button>
  <Button type="button">Next slide</Button>
</ButtonGroup>`,
    variants: {
      remix: `<ButtonGroup>
  <Button setup={{ type: 'button' }}>Previous slide</Button>
  <Button setup={{ type: 'button' }}>Next slide</Button>
</ButtonGroup>`,
    },
  },
  {
    components: ['copy-button'],
    notes: 'Use a task-specific label. Clipboard writes require a secure context and can fail, so keep the built-in status feedback available.',
    markup: `<CopyButton text="https://example.com/courses/42" label="Copy course link"
  copiedLabel="Course link copied"></CopyButton>`,
  },
  {
    components: ['link'],
    notes: 'Provide a real href and choose link text that describes the destination. Preserve native navigation and modifier-click behavior.',
    markup: '<Link href="/courses">Browse courses</Link>',
  },
  {
    components: ['toggle-button'],
    notes: 'Keep the label stable when the pressed state changes. Update the selected state from the application when the native button is activated.',
    markup: '<ToggleButton isSelected>Show archived courses</ToggleButton>',
    variants: {
      web: '<ToggleButton selected>Show archived courses</ToggleButton>',
    },
  },
  {
    components: ['toggle-button-group'],
    notes: 'Use a group for related independent toggles. Keep the pressed state of each button under the application owner, even when buttons share styling.',
    markup: `<ToggleButtonGroup aria-label="Course filters">
  <ToggleButton isSelected>Show completed courses</ToggleButton>
  <ToggleButton>Show archived courses</ToggleButton>
</ToggleButtonGroup>`,
    variants: {
      web: `<ToggleButtonGroup aria-label="Course filters">
  <ToggleButton selected>Show completed courses</ToggleButton>
  <ToggleButton>Show archived courses</ToggleButton>
</ToggleButtonGroup>`,
    },
  },
  {
    components: ['avatar'],
    notes: 'Use alt text when the avatar conveys the person’s identity. If the adjacent text already names the person, use the adapter’s decorative option or an empty alt when supported.',
    markup: '<Avatar src="/avatar-demo.svg" name="Olena Kovalenko" alt="Olena Kovalenko"></Avatar>',
  },
  {
    components: ['avatar-group'],
    notes: 'Provide named avatars and verify any overflow count in the target adapter before limiting visible members. A person’s name should remain available outside the stack when it is needed to complete a task.',
    markup: `<AvatarGroup>
  <Avatar name="Olena Kovalenko" alt="Olena Kovalenko"></Avatar>
  <Avatar name="Taras Melnyk" alt="Taras Melnyk"></Avatar>
</AvatarGroup>`,
  },
  {
    components: ['badge'],
    notes: 'Put information needed to use a control in its accessible name or nearby text. A visual badge can summarize the same count.',
    markup: `<Badge content="3">
  <a href="/messages" aria-label="Messages, 3 unread">Messages</a>
</Badge>`,
  },
  {
    components: ['card', 'card-header', 'card-body', 'card-footer'],
    notes: 'Use the header for a heading, the body for related content, and the footer for actions. Keep actions as real buttons or links and avoid nested interactive controls.',
    markup: `<Card>
  <CardHeader><h2>Linear Algebra</h2></CardHeader>
  <CardBody><p>12 learning modules.</p></CardBody>
  <CardFooter><a href="/courses/algebra">Open Linear Algebra</a></CardFooter>
</Card>`,
  },
  {
    components: ['chip'],
    notes: 'Choose text that conveys the status without depending on color. Wire removal to application state before enabling a close control.',
    markup: '<Chip>Evening class</Chip>',
  },
  {
    components: ['code'],
    notes: 'Use inline Code for commands and identifiers. Render user-provided code as text.',
    markup: '<p>Run <Code>pnpm test</Code> to check your changes.</p>',
  },
  {
    components: ['divider'],
    notes: 'Use Divider for a boundary between content sections. Use layout spacing when the separation has no meaning.',
    markup: `<div>
  <p>Changes to your schedule</p>
  <Divider></Divider>
  <p>Published course materials</p>
</div>`,
  },
  {
    components: ['empty-state'],
    notes: 'Use the title to describe what is empty and show a relevant next action. Set the heading level to fit the surrounding page.',
    markup: `<EmptyState title="No courses yet" description="Create a course to begin planning.">
  <a href="/courses/new">Create course</a>
</EmptyState>`,
  },
  {
    components: ['image'],
    notes: 'Choose an alternative appropriate to the surrounding content. Give width and height when known to reserve space before the image loads.',
    markup: '<Image src="/avatar-demo.svg" alt="White profile silhouette on a blue background" width={80} height={80}></Image>',
  },
  {
    components: ['kbd'],
    notes: 'Use Kbd to document a shortcut or key. The target control or application implements the actual shortcut.',
    markup: '<p>Press <Kbd>Escape</Kbd> to dismiss the menu.</p>',
  },
  {
    components: ['progress'],
    notes: 'Give progress an accessible task label and keep the value within its configured range. Use indeterminate progress when the total is unknown.',
    markup: '<Progress label="Importing courses" value={40}></Progress>',
  },
  {
    components: ['progress-circle'],
    notes: 'Give the circle a task label so the progress remains understandable without the visual ring. Use determinate progress only when you have a usable total.',
    markup: '<ProgressCircle label="Indexing files" value={60}></ProgressCircle>',
  },
  {
    components: ['scroll-shadow'],
    notes: 'Constrain the block size of the rendered scroll area in application CSS so its content can overflow. Keep scrollbars visible and preserve keyboard access to content.',
    markup: `<ScrollShadow>
  <ul>
    <li><a href="/courses/algebra">Linear Algebra</a></li>
    <li><a href="/courses/physics">Physics</a></li>
    <li><a href="/courses/writing">Academic Writing</a></li>
  </ul>
</ScrollShadow>`,
    variants: {
      web: `<ScrollShadow label="Course list" style="height: 4rem">
  <ul>
    <li><a href="/courses/algebra">Linear Algebra</a></li>
    <li><a href="/courses/physics">Physics</a></li>
    <li><a href="/courses/writing">Academic Writing</a></li>
  </ul>
</ScrollShadow>`,
    },
  },
  {
    components: ['skeleton'],
    notes: 'Bind the loaded state to the request or data owner. If loading status needs to be announced, expose it on the surrounding region and keep the placeholder decorative.',
    markup: '<Skeleton isLoaded><p>12 courses are available.</p></Skeleton>',
    variants: {
      web: '<Skeleton loaded><p>12 courses are available.</p></Skeleton>',
      remix: '<Skeleton loaded><p>12 courses are available.</p></Skeleton>',
    },
  },
  {
    components: ['snippet'],
    notes: 'Keep the command text copyable on its own. The prompt symbol is presentation and should stay outside the copied command.',
    markup: '<Snippet>pnpm add @umstack/web</Snippet>',
  },
  {
    components: ['spacer'],
    notes: 'Use Spacer for visual spacing without adding a focus stop or an accessible label. CSS gap is also suitable between adjacent children of a layout.',
    markup: `<div>
  <p>Account settings</p>
  <Spacer y="1rem"></Spacer>
  <p>Notification preferences</p>
</div>`,
  },
  {
    components: ['spinner'],
    notes: 'Give a standalone spinner a label describing the pending task. Avoid repeating the same loading text when an adjacent live status already announces it.',
    markup: '<Spinner label="Loading courses"></Spinner>',
  },
  {
    components: ['stat'],
    notes: 'Include a label, a value, and units or a time range where they help interpretation. Write trend text so color and arrow direction are supplementary.',
    markup: `<Stat label="Course enrollments" value="72" description="Across all courses"
  trend="8 more this week" direction="up"></Stat>`,
  },
  {
    components: ['user'],
    notes: 'Use the visible name as the identifying text and show a useful secondary description. Keep a redundant portrait decorative.',
    markup: '<User name="Olena Kovalenko" description="Course coordinator"></User>',
  },
  {
    components: ['alert'],
    notes: 'State what happened and give users the information they need to respond. Use alert announcements for messages that warrant immediate attention.',
    markup: '<Alert title="Draft could not be saved" color="danger">Check your connection and try again.</Alert>',
    variants: {
      remix: `<Alert title="Draft could not be saved" setup={{ color: 'danger' }}>Check your connection and try again.</Alert>`,
    },
  },
  {
    components: ['stack'],
    notes: 'Arrange children in a vertical or horizontal flex stack with shared gap, alignment, distribution, and wrapping. Defaults to vertical with a 1rem gap.',
    markup: `<Stack direction="horizontal" gap={12} align="center" justify="between" wrap>
  <span>Linear Algebra</span>
  <button type="button">Enroll</button>
</Stack>`,
  },
  {
    components: ['grid'],
    notes: 'Use columns for a fixed track count or minItemWidth (min-item-width in Web) for an auto-fitting responsive grid. When minItemWidth is set, it takes precedence over columns.',
    markup: `<Grid minItemWidth={240} gap="1rem">
  <div>Module 1</div>
  <div>Module 2</div>
</Grid>`,
  },
  {
    components: ['container'],
    notes: 'Center page content within a maximum width (sm, md, lg, xl, 2xl, or full; defaults to lg). Set flush to remove responsive inline padding.',
    markup: `<Container size="md">
  <p>Course syllabus overview.</p>
</Container>`,
  },
  {
    components: ['aspect-ratio'],
    notes: 'Constrain media children to a numeric ratio or CSS aspect-ratio expression (defaults to 16 / 9). Provide meaningful alt text on images.',
    markup: `<AspectRatio ratio="4 / 3">
  <img src="/avatar-demo.svg" alt="Course cover" />
</AspectRatio>`,
  },
  {
    components: ['timeline', 'timeline-item'],
    notes: 'Give the timeline an accessible label; the rendered ordered list keeps role="list" for Safari. Mark the active step with current (aria-current="step") and supply dateTime (date-time in Web) when showing dates.',
    markup: `<Timeline label="Course history">
  <TimelineItem title="Created" time="1 September" dateTime="2026-09-01">Draft saved.</TimelineItem>
  <TimelineItem title="Review" color="primary" current>Waiting for faculty approval.</TimelineItem>
</Timeline>`,
  },
  {
    components: ['key-value', 'key-value-item'],
    notes: 'Pair semantic labels (<dt>) with values (<dd>) in a description list. Use vertical orientation for narrow containers and divided to separate rows.',
    markup: `<KeyValue divided>
  <KeyValueItem label="Credits">5 ECTS</KeyValueItem>
  <KeyValueItem label="Format">Hybrid</KeyValueItem>
</KeyValue>`,
  },
  {
    components: ['line-chart'],
    notes: 'Use a line for change over ordered categories. label is the accessible name; the range input inside the plot and the data table expose every value. Use null for a missing value, which breaks the line. Pass a stable color to a series that must keep its look when others are filtered out. See the [chart contract](../charts.md).',
    markup: `<LineChart
  label="Course enrollment"
  description="Students per month"
  categories={['September', 'October', 'November']}
  series={[{ name: 'Day courses', values: [320, 342, 338] }, { name: 'Online courses', values: [210, null, 262] }]}
/>`,
    variants: {
      web: `<LineChart
  label="Course enrollment"
  description="Students per month"
  categories='["September","October","November"]'
  series='[{"name":"Day courses","values":[320,342,338]},{"name":"Online courses","values":[210,null,262]}]'
></LineChart>`,
    },
  },
  {
    components: ['bar-chart'],
    notes: 'Use bars to compare amounts between categories; the axis always includes zero. Set layout to "grouped" (default), "stacked" (diverging positive and negative stacks around zero), or "percent" (100%-stacked positive shares). Series differ by texture as well as color. Supports targets, ranges, min/max, and previous-period comparison. See the [chart contract](../charts.md).',
    markup: `<BarChart
  label="Balance by quarter"
  layout="stacked"
  categories={['Q1', 'Q2']}
  series={[{ name: 'Tuition', values: [420, 380] }, { name: 'Operating result', values: [60, -35] }]}
/>`,
    variants: {
      web: `<BarChart
  label="Balance by quarter"
  layout="stacked"
  categories='["Q1","Q2"]'
  series='[{"name":"Tuition","values":[420,380]},{"name":"Operating result","values":[60,-35]}]'
></BarChart>`,
    },
  },
  {
    components: ['area-chart'],
    notes: 'Use an area chart for volume over ordered categories, single or stacked. Missing values break the area and line cleanly; set stacked to accumulate series around zero with totals in the readout and table. Supports targets, ranges, min/max, and previous-period comparison. See the [chart contract](../charts.md).',
    markup: `<AreaChart
  label="Active learners"
  stacked
  categories={['Week 1', 'Week 2', 'Week 3']}
  series={[{ name: 'Organic', values: [320, 360, 390] }, { name: 'Partners', values: [140, 155, 165] }]}
/>`,
    variants: {
      web: `<AreaChart
  label="Active learners"
  stacked
  categories='["Week 1","Week 2","Week 3"]'
  series='[{"name":"Organic","values":[320,360,390]},{"name":"Partners","values":[140,155,165]}]'
></AreaChart>`,
    },
  },
  {
    components: ['combo-chart'],
    notes: 'Combine bars and lines in one chart. Series share one axis by default; set axis="secondary" on a series to add a clearly labelled second axis on the right with its own scale and optional formatSecondaryValue. Supports barLayout, targets, ranges, and comparison. See the [chart contract](../charts.md).',
    markup: `<ComboChart
  label="Applications and conversion"
  primaryAxisLabel="Applications"
  secondaryAxisLabel="Conversion (%)"
  categories={['Sep', 'Oct', 'Nov']}
  series={[{ name: 'Applications', type: 'bar', values: [420, 510, 480] }, { name: 'Conversion', type: 'line', axis: 'secondary', values: [14.2, 16.8, 15.9] }]}
/>`,
    variants: {
      web: `<ComboChart
  label="Applications and conversion"
  primary-axis-label="Applications"
  secondary-axis-label="Conversion (%)"
  categories='["Sep","Oct","Nov"]'
  series='[{"name":"Applications","type":"bar","values":[420,510,480]},{"name":"Conversion","type":"line","axis":"secondary","values":[14.2,16.8,15.9]}]'
></ComboChart>`,
    },
  },
  {
    components: ['small-multiples'],
    notes: 'Compare several small line, bar, or area charts on one automatically unified value scale with consistent series colors and a shared legend. Each panel keeps its own keyboard range input and data table. See the [chart contract](../charts.md).',
    markup: `<SmallMultiples
  label="Quarterly tuition by campus"
  type="bar"
  categories={['Q1', 'Q2']}
  panels={[{ label: 'Kyiv', series: [{ name: 'Online', values: [180, 210] }] }, { label: 'Lviv', series: [{ name: 'Online', values: [90, 110] }] }]}
/>`,
    variants: {
      web: `<SmallMultiples
  label="Quarterly tuition by campus"
  type="bar"
  categories='["Q1","Q2"]'
  panels='[{"label":"Kyiv","series":[{"name":"Online","values":[180,210]}]},{"label":"Lviv","series":[{"name":"Online","values":[90,110]}]}]'
></SmallMultiples>`,
    },
  },
  {
    components: ['donut-chart'],
    notes: 'Use a donut for a few parts of one whole; prefer bars for close values. Negative and missing values have no share, but stay in the legend and table. Set hideTotal (hide-total in Web) when adding the values up is meaningless. See the [chart contract](../charts.md).',
    markup: `<DonutChart
  label="Teaching load"
  description="Hours in the autumn semester"
  items={[{ label: 'Lectures', value: 64 }, { label: 'Seminars', value: 48 }]}
/>`,
    variants: {
      web: `<DonutChart
  label="Teaching load"
  description="Hours in the autumn semester"
  items='[{"label":"Lectures","value":64},{"label":"Seminars","value":48}]'
></DonutChart>`,
    },
  },
  {
    components: ['sparkline'],
    notes: 'Use a sparkline for the shape of a trend next to the number it belongs to, in a table cell or a Stat. label is spoken together with a summary, but not visible. It has no Tab stop; set dataTable (data-table in Web) where people need every value and no table around it shows them. Give rows that are compared the same min and max. null is a gap in a line and an empty place between bars, while a zero bar is a flat stub. Size it with --sparkline-width and --sparkline-height. See the [chart contract](../charts.md).',
    markup: `<Sparkline
  label="Applications per week"
  values={[14, 18, null, 25, 31]}
  min={0}
  max={40}
/>`,
    variants: {
      web: `<Sparkline
  label="Applications per week"
  values='[14,18,null,25,31]'
  min="0"
  max="40"
></Sparkline>`,
    },
  },
  {
    components: ['heatmap'],
    notes: 'Use a heatmap for a pattern across two dimensions, such as weekdays by hours. values holds one list per row. A missing value is a crossed-out cell and zero is a step of its own, both named in the legend. One Tab stop reads the cells: arrow keys move by row and column, Home and End within a row, and Ctrl+Home and Ctrl+End to the first and last cell. See the [chart contract](../charts.md).',
    markup: `<Heatmap
  label="Timetable load"
  description="Rooms in use"
  rows={['Monday', 'Tuesday']}
  columns={['08:30', '10:20', '12:10']}
  values={[[21, 38, 0], [18, null, 39]]}
/>`,
    variants: {
      web: `<Heatmap
  label="Timetable load"
  description="Rooms in use"
  rows='["Monday","Tuesday"]'
  columns='["08:30","10:20","12:10"]'
  values='[[21,38,0],[18,null,39]]'
></Heatmap>`,
    },
  },
  {
    components: ['calendar-heatmap'],
    notes: 'Use a calendar heatmap for activity per day. It shows the year of the data, year, or the range from start to end. A day that is absent from items has no data, so pass zero for a day on which nothing happened. Up and Down move by day, Left and Right by week, Page Up and Page Down by month. Prefer a shorter range on narrow screens. See the [chart contract](../charts.md).',
    markup: `<CalendarHeatmap
  label="Library visits"
  year={2026}
  firstDayOfWeek="mon"
  items={[{ date: '2026-01-12', value: 84 }, { date: '2026-01-13', value: 0 }]}
/>`,
    variants: {
      web: `<CalendarHeatmap
  label="Library visits"
  year="2026"
  first-day-of-week="mon"
  items='[{"date":"2026-01-12","value":84},{"date":"2026-01-13","value":0}]'
></CalendarHeatmap>`,
    },
  },
  {
    components: ['banner'],
    notes: 'Use Banner for static announcements (role="region"), not live alerts. Give the region a specific label; dismissing hides it and fires the dismiss callback once.',
    markup: `<Banner label="Maintenance" color="warning" dismissible closeLabel="Hide notice">
  Scheduled maintenance tonight at 23:00 UTC.
</Banner>`,
  },
  {
    components: ['floating-action'],
    notes: 'Use a fixed-position native button for a primary screen action. label is required: it renders as visible text when extended and as aria-label otherwise. Place the preview inside a transformed or contain: layout ancestor to scope fixed positioning locally.',
    markup: '<FloatingAction label="Add course" extended placement="bottom-end" color="primary" icon="+"></FloatingAction>',
    variants: {
      web: `<FloatingAction label="Add course" extended placement="bottom-end" color="primary">
  <span slot="icon">+</span>
</FloatingAction>`,
      vue: `<FloatingAction label="Add course" extended placement="bottom-end" color="primary">
  <template #icon>+</template>
</FloatingAction>`,
      svelte: `<FloatingAction label="Add course" extended placement="bottom-end" color="primary">
  {#snippet icon()}+{/snippet}
</FloatingAction>`,
      angular: `<FloatingAction label="Add course" extended placement="bottom-end" color="primary">
  <span icon>+</span>
</FloatingAction>`,
    },
  },
  {
    components: ['carousel', 'carousel-slide'],
    notes: 'Name the region with label and leave out the word "carousel", which is announced as its role. Slides scroll natively and off-screen slides stay in the Tab order; focusing one scrolls it into view. Use index with onIndexChange to own the position, or defaultIndex to leave it to the component. For a responsive count, omit slidesPerView and set --carousel-slides-per-view in CSS. loop continues endlessly and sets CSS order on the slides, so do not set it yourself. orientation="vertical" takes its height from --carousel-block-size. mouseDrag is opt-in because it replaces selecting text. A slide thumbnail is an image URL shown in its indicator. autoplay is off by default and always renders a pause button. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<Carousel label="Campus news" slidesPerView={2}>
  <CarouselSlide label="Open day">Meet the teachers on 12 September.</CarouselSlide>
  <CarouselSlide label="Library">The reading room is open until 22:00.</CarouselSlide>
  <CarouselSlide label="Sports week">Teams from six faculties compete.</CarouselSlide>
</Carousel>`,
  },
  {
    components: ['chat-message', 'chat-message-list'],
    notes: 'Give messages stable keys, oldest first. Pass ready content: the component never parses HTML or Markdown, so sanitize rendered Markdown before it becomes children. Set status to "streaming" while an answer grows and remove it when the answer is complete, because that is when the list announces it. In Web Components, stream into your own child element. The list follows new text only while the reader is at the end; followOwn also returns there when the reader sends a message. Set --chat-message-list-block-size for the height. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<ChatMessageList label="Course assistant">
  <ChatMessage author="You" side="end" status="read" time="10:24">When is the exam?</ChatMessage>
  <ChatMessage author="Assistant" variant="plain" time="10:25">The exam is on Monday at 09:00.</ChatMessage>
</ChatMessageList>`,
  },
  {
    components: ['diff-viewer'],
    notes: 'oldText and newText are plain strings; separate lines with a newline character. Text is never parsed as HTML. Changed lines carry a sign and hidden words for screen readers, and changed words are struck through or underlined, so color is never the only signal. Unchanged lines beyond context (3) fold behind a button. Omit view to let the viewer choose: one column below 640 pixels, side by side above. Each text may have up to 1,000,000 characters; above maxLength nothing is compared, a message explains the limit, and onCompare reports status "too-long". Texts are compared in short steps and at most 300 rows are in the page at a time. Built-in texts follow the localization provider; labels replace single texts, and its count functions handle plural forms. Set textLang when the texts are in another language than the labels. Set --diff-viewer-max-block-size and --diff-viewer-font-family to change the height and font.',
    markup: `<DiffViewer label="Changes in the course rules" oldText="Lectures start at 9:00 in room 214." newText="Lectures start at 9:30 in room 214."></DiffViewer>`,
  },
  {
    components: ['file-viewer'],
    notes: 'Pass URLs, File objects, or { src, name, type, alt, encoding } in files. Keep the same File objects between renders, because a new one loads again. URLs other than images are requested with fetch, so another origin must allow it; use fetchFile to add an authorization header. The browser shows PDF files; use renderers to plug in a PDF engine or another format. HTML and other markup is always shown as text. Give images an alt text. Set the height with --file-viewer-block-size. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<FileViewer label="Attachments"
  files={['/files/course-plan.pdf', { src: '/files/campus-map.png', alt: 'Campus map' }]}></FileViewer>`,
    variants: {
      web: `<FileViewer label="Attachments"
  files='["/files/course-plan.pdf", {"src":"/files/campus-map.png","alt":"Campus map"}]'></FileViewer>`,
    },
  },
  {
    components: ['relative-time'],
    notes: 'Renders a native <time> that follows the clock and shows the exact date on focus and hover; Escape hides it. Every one is a tab stop, so set disableTooltip in long tables: the exact date stays as a title. The server and the first render write the exact date in UTC, and the browser changes it to relative text after mounting. Set locale, because the default is en-US everywhere.',
    markup: `<RelativeTime value="2026-12-25T11:55:00Z" locale="en"></RelativeTime>`,
  },
  {
    components: ['countdown'],
    notes: 'Computes the remaining time from the clock, so it is right again after sleep or in a hidden tab. Screen readers hear only the end, once. Unit words and plural forms follow locale; labels replaces them. onComplete runs once for each deadline. The browser clock can be wrong, so check the deadline on the server too.',
    markup: `<Countdown target="2026-12-31T23:59:59Z" variant="cards" locale="en"></Countdown>`,
  },
  {
    components: ['count-up'],
    notes: 'Animates numeric transitions with requestAnimationFrame and stays completely still whenever prefers-reduced-motion: reduce or disableAnimation is active. Screen readers get the final number at once.',
    markup: `<CountUp value={12840} locale="en-US" prefix="$"></CountUp>`,
    variants: {
      web: `<CountUp value="12840" locale="en-US" prefix="$"></CountUp>`,
    },
  },
  {
    components: ['meter'],
    notes: 'Wraps a native HTML <meter> element for scalar measurements in a known range (such as storage used). Set low, high, and optimum thresholds to classify optimal, warning, and danger states automatically.',
    markup: `<Meter label="Storage used" value={78} min={0} max={100} low={60} high={85} optimum={20} valueLabel="78 GB / 100 GB"></Meter>`,
    variants: {
      web: `<Meter label="Storage used" value="78" min="0" max="100" low="60" high="85" optimum="20" value-label="78 GB / 100 GB"></Meter>`,
    },
  },
  {
    components: ['status-dot'],
    notes: 'Always pairs semantic color with a distinct geometric shape and visible text so status is never conveyed by color alone. Pulse animations disable automatically under prefers-reduced-motion: reduce.',
    markup: `<StatusDot status="online" label="Online" pulse></StatusDot>`,
    variants: {
      angular: `<StatusDot status="online" label="Online" [pulse]="true"></StatusDot>`,
    },
  },
  {
    components: ['reaction-bar'],
    notes: 'Renders native toggle buttons with aria-pressed, RTL-aware arrow navigation, an add-reaction picker, and announcements after the owner accepts a change. Pass names to show who reacted. Translate all labels together for another language.',
    markup: `<ReactionBar defaultReactions={[{ id: 'like', emoji: '👍', label: 'Thumbs up', count: 4 }]}></ReactionBar>`,
    variants: {
      web: `<ReactionBar default-reactions='[{"id":"like","emoji":"👍","label":"Thumbs up","count":4}]'></ReactionBar>`,
    },
  },
  {
    components: ['result-page'],
    notes: 'Use ResultPage for done, failed, waiting, warning, or info outcomes with clear next-step actions. Set live when the result changes in place, or focusTitle when the page replaces a form.',
    markup: `<ResultPage status="success" title="Payment confirmed" description="A receipt has been sent to your email.">
  <button type="button">Continue</button>
</ResultPage>`,
  },
  {
    components: ['error-page'],
    notes: 'Provides ready HTTP 403, 404, 500, and offline error screens built on ResultPage styling, with optional referenceId and localized labels. onReconnect runs when the browser is online again on the offline page; repeat the request there, because the network can be back before your server is.',
    markup: `<ErrorPage code="404" referenceId="REQ-404">
  <button type="button">Back home</button>
</ErrorPage>`,
    variants: {
      web: `<ErrorPage code="404" reference-id="REQ-404">
  <button type="button">Back home</button>
</ErrorPage>`,
    },
  },
  {
    components: ['settings-list'],
    notes: 'Pairs each setting label, description, and visible value with a native switch input that participates in HTML form submission and reset, and respects readOnly guards. The server renders the full list. Use values with onValuesChange to accept or reject a change.',
    markup: `<SettingsList title="Notifications" items={[{ id: 'alerts', label: 'Email alerts', checkedValue: 'Daily', uncheckedValue: 'Off', checked: true, name: 'alerts' }]}></SettingsList>`,
    variants: {
      web: `<SettingsList title="Notifications" items='[{"id":"alerts","label":"Email alerts","checkedValue":"Daily","uncheckedValue":"Off","checked":true,"name":"alerts"}]'></SettingsList>`,
    },
  },
  {
    components: ['watermark'],
    notes: 'Renders an aria-hidden, pointer-events-none repeating SVG watermark over content, images, or the full viewport. It is a reminder, not a security feature: anyone can remove it in the browser, also with protect, so put the mark into the file on the server when it matters. Text is escaped and works in light and dark themes and in print.',
    markup: `<Watermark text="CONFIDENTIAL" opacity={0.16}>
  <p>Protected content</p>
</Watermark>`,
    variants: {
      web: `<Watermark text="CONFIDENTIAL" opacity="0.16">
  <p>Protected content</p>
</Watermark>`,
    },
  },
  {
    components: ['histogram'],
    notes: 'Pass raw numeric observations in values; automatic Freedman-Diaconis binning (with Sturges fallback) or explicit bins/binEdges groups them into frequency or density bars with a native data table. zoomable adds zoom and moving, and exportable saves SVG, PNG, or CSV with the raw numbers.',
    markup: `<Histogram
  label="Exam score distribution"
  values={[52, 58, 63, 67, 71, 74, 78, 82, 86, 91, 95]}
  bins={4}
  min={50}
  max={100}
  zoomable
  exportable
/>`,
    variants: {
      web: `<Histogram
  label="Exam score distribution"
  values="[52,58,63,67,71,74,78,82,86,91,95]"
  bins="4"
  min="50"
  max="100"
  zoomable
  exportable
></Histogram>`,
    },
  },
  {
    components: ['scatter-chart'],
    notes: 'Each series receives a distinct marker shape in addition to color, so identity never depends on color alone. Optional size scales bubble radius; zoomable adds zoom with Ctrl or ⌘ and the wheel, a two-finger pinch, a drag, the keys +, -, 0 and Shift+Arrows, and buttons; the plain wheel and one finger still scroll the page. exportable saves SVG, PNG, or CSV with the raw numbers; locale sets the decimal and list separators of the file.',
    markup: `<ScatterChart
  label="Study hours vs exam score"
  xLabel="Hours"
  yLabel="Score"
  zoomable
  exportable
  series={[{ name: 'Computer science', points: [{ x: 4, y: 64, size: 8 }, { x: 10, y: 86, size: 18 }] }]}
/>`,
    variants: {
      web: `<ScatterChart
  label="Study hours vs exam score"
  x-label="Hours"
  y-label="Score"
  zoomable
  exportable
  series='[{"name":"Computer science","points":[{"x":4,"y":64,"size":8},{"x":10,"y":86,"size":18}]}]'
></ScatterChart>`,
    },
  },
  {
    components: ['gauge'],
    notes: 'Displays a value in [min, max] with a native <meter> element, textured threshold zones (never color alone), an optional target marker, and a full data table disclosure.',
    markup: `<Gauge
  label="Cluster load"
  value={74}
  min={0}
  max={100}
  unit="%"
  target={80}
  zones={[{ from: 0, to: 60, label: 'Normal', color: 2 }, { from: 60, to: 85, label: 'Elevated', color: 4 }, { from: 85, to: 100, label: 'Critical', color: 5 }]}
  exportable
/>`,
    variants: {
      web: `<Gauge
  label="Cluster load"
  value="74"
  min="0"
  max="100"
  unit="%"
  target="80"
  zones='[{"from":0,"to":60,"label":"Normal","color":2},{"from":60,"to":85,"label":"Elevated","color":4},{"from":85,"to":100,"label":"Critical","color":5}]'
  exportable
></Gauge>`,
    },
  },
  {
    components: ['funnel-chart'],
    notes: 'Renders proportional tapering stages with distinct SVG textures, step-by-step conversion rates, share of the first stage, keyboard exploration, and a native data table.',
    markup: `<FunnelChart
  label="Admissions funnel"
  exportable
  stages={[{ label: 'Visits', value: 4200 }, { label: 'Applications', value: 1680 }, { label: 'Enrolled', value: 630 }]}
/>`,
    variants: {
      web: `<FunnelChart
  label="Admissions funnel"
  exportable
  stages='[{"label":"Visits","value":4200},{"label":"Applications","value":1680},{"label":"Enrolled","value":630}]'
></FunnelChart>`,
    },
  },
  {
    components: ['treemap'],
    notes: 'Squarifies proportional tiles with group textures, in-tile labels, 2D spatial arrow-key navigation, optional zoom, and a native data table that preserves zero or missing entries.',
    markup: `<Treemap
  label="Faculty budget"
  zoomable
  exportable
  items={[{ label: 'Engineering', children: [{ label: 'Compute', value: 420 }, { label: 'Labs', value: 210 }] }, { label: 'Research', children: [{ label: 'Library', value: 260 }] }]}
/>`,
    variants: {
      web: `<Treemap
  label="Faculty budget"
  zoomable
  exportable
  items='[{"label":"Engineering","children":[{"label":"Compute","value":420},{"label":"Labs","value":210}]},{"label":"Research","children":[{"label":"Library","value":260}]}]'
></Treemap>`,
    },
  },
  {
    components: ['radar-chart'],
    notes: 'Compares two or three series over the same criteria on one scale that starts at the center. Give at least three categories: fewer make no shape and show only lines. A missing value opens the outline and leaves the series without a fill. Negative values move the center below zero and mark the ring of zero. Set hideArea (hide-area in Web) for more series. See the [chart contract](../charts.md).',
    markup: `<RadarChart
  label="Supplier scores"
  max={100}
  exportable
  categories={['Price', 'Quality', 'Delivery', 'Support']}
  series={[{ name: 'Nova', values: [82, 64, 91, 70] }, { name: 'Orion', values: [61, 88, 73, 79] }]}
/>`,
    variants: {
      web: `<RadarChart
  label="Supplier scores"
  max="100"
  exportable
  categories='["Price","Quality","Delivery","Support"]'
  series='[{"name":"Nova","values":[82,64,91,70]},{"name":"Orion","values":[61,88,73,79]}]'
></RadarChart>`,
    },
  },
  {
    components: ['sankey-chart'],
    notes: 'Draws each flow as wide as its value. Nodes come from the links; pass nodes for other names, colors, or an order. A Sankey cannot show a circle: a flow that leads back to an earlier node is not drawn, and the legend, the summary, and the data table say so. Zero, negative, and missing values are only in the table. Left and right arrows follow the flows. See the [chart contract](../charts.md).',
    markup: `<SankeyChart
  label="Applicants"
  zoomable
  exportable
  links={[{ source: 'Website', target: 'Applied', value: 420 }, { source: 'School visits', target: 'Applied', value: 260 }, { source: 'Applied', target: 'Enrolled', value: 390 }, { source: 'Applied', target: 'Rejected', value: 290 }]}
/>`,
    variants: {
      web: `<SankeyChart
  label="Applicants"
  zoomable
  exportable
  links='[{"source":"Website","target":"Applied","value":420},{"source":"School visits","target":"Applied","value":260},{"source":"Applied","target":"Enrolled","value":390},{"source":"Applied","target":"Rejected","value":290}]'
></SankeyChart>`,
    },
  },
  {
    components: ['candlestick-chart'],
    notes: 'Shows the opening, highest, lowest, and closing value of each period. A rising body is hollow and a falling one is solid, so the direction never depends on color alone; risingColor and fallingColor (rising-color and falling-color in Web) set the palette slots, because some markets read red as rising. A period without all four values leaves a gap. The value axis does not start at zero. See the [chart contract](../charts.md).',
    markup: `<CandlestickChart
  label="Share price"
  zoomable
  exportable
  items={[{ label: '2 Mar', open: 142, high: 149, low: 140, close: 147 }, { label: '3 Mar', open: 147, high: 151, low: 143, close: 144 }]}
/>`,
    variants: {
      web: `<CandlestickChart
  label="Share price"
  zoomable
  exportable
  items='[{"label":"2 Mar","open":142,"high":149,"low":140,"close":147},{"label":"3 Mar","open":147,"high":151,"low":143,"close":144}]'
></CandlestickChart>`,
    },
  },
  {
    components: ['sunburst-chart'],
    notes: 'Shows nested parts of a whole in rings. Give values to the items without children: an item with children is the sum of them. Zero, negative, and missing values have no part of the ring and stay in the data table. maxDepth (max-depth in Web) limits the rings, and deeper items count in the ring above. Up and down arrows move between the levels. See the [chart contract](../charts.md).',
    markup: `<SunburstChart
  label="University spending"
  exportable
  items={[{ label: 'Teaching', children: [{ label: 'Salaries', value: 60 }, { label: 'Materials', value: 12 }] }, { label: 'Campus', value: 23 }]}
/>`,
    variants: {
      web: `<SunburstChart
  label="University spending"
  exportable
  items='[{"label":"Teaching","children":[{"label":"Salaries","value":60},{"label":"Materials","value":12}]},{"label":"Campus","value":23}]'
></SunburstChart>`,
    },
  },
  {
    components: ['live-chart'],
    notes: 'Streams rolling samples without jumping: Y-axis bounds stabilize with expansion headroom and gentle shrink damping, a minimum gutter prevents horizontal shifts, and a Pause/Resume button stops the picture while the reader looks. Leave paused out to let the chart keep that state, or control it with paused and onPausedChange. LiveChartBuffer from @umstack/core keeps a rolling window; pass the time of a sample to push() when samples can arrive late or twice.',
    markup: `<LiveChart
  label="API latency stream"
  categories={['10:00', '10:05', '10:10']}
  series={[{ name: 'p50', values: [39, 41, 40] }, { name: 'p95', values: [88, 92, 87] }]}
  windowSize={12}
  zoomable
  exportable
/>`,
    variants: {
      web: `<LiveChart
  label="API latency stream"
  categories='["10:00","10:05","10:10"]'
  series='[{"name":"p50","values":[39,41,40]},{"name":"p95","values":[88,92,87]}]'
  window-size="12"
  zoomable
  exportable
></LiveChart>`,
    },
  },
  {
    components: ['interactive-chart'],
    notes: 'The options of LineChart, BarChart, AreaChart, ComboChart, and DonutChart behind one type, with zoomable and exportable. Use those components when a page needs no zoom or export: they load less code. Zoom moves along the categories and keeps the value axis, so heights stay comparable; the data table and the CSV always hold the whole chart. A donut can be exported, but it does not zoom.',
    markup: `<InteractiveChart
  type="bar"
  label="Applications by month"
  zoomable
  exportable
  categories={['September', 'October', 'November', 'December']}
  series={[{ name: 'Applications', values: [320, 180, 150, 110] }]}
/>`,
    variants: {
      web: `<InteractiveChart
  type="bar"
  label="Applications by month"
  zoomable
  exportable
  categories='["September","October","November","December"]'
  series='[{"name":"Applications","values":[320,180,150,110]}]'
></InteractiveChart>`,
    },
  },
  {
    components: ['overflow-list'],
    notes: 'Shows items that fit in a single horizontal row and collapses the rest into a "+N" button that opens an accessible keyboard menu. It measures the real width and follows late fonts and new items. Set maxVisible for predictable server-rendered output. Built-in texts follow the localization provider; labels replace single texts; a text with a count takes {count} or a function, for languages with several plural forms.',
    markup: `<OverflowList
  label="Course topics"
  maxVisible={3}
  items={[{ key: 'algorithms', label: 'Algorithms' }, { key: 'a11y', label: 'Accessibility' }, { key: 'tokens', label: 'Tokens' }, { key: 'testing', label: 'Testing' }]}
/>`,
    variants: {
      web: `<OverflowList label="Course topics" max-visible="3" items='[{"key":"algorithms","label":"Algorithms"},{"key":"a11y","label":"Accessibility"},{"key":"tokens","label":"Tokens"},{"key":"testing","label":"Testing"}]'></OverflowList>`,
    },
  },
  {
    components: ['container-visibility'],
    notes: 'Shows or hides content based on the container inline size rather than the browser window. Named presets (xs, sm, md, lg, xl) run purely with CSS @container queries and display: none so hidden content also leaves the accessibility tree; custom minWidth/maxWidth pixels use ResizeObserver and the HTML hidden attribute.',
    markup: `<ContainerVisibility above="sm">
  <p>Visible when the container is at least 480px wide.</p>
</ContainerVisibility>`,
  },
  {
    components: ['sticky-section'],
    notes: 'Renders a semantic <section> with sticky header and footer bars. With maxHeight the section scrolls inside itself; without it the bars stick to the page or the nearest scrolling ancestor. A control that gets keyboard focus is scrolled clear of both bars. Give the section a label, or it is not a landmark.',
    markup: `<StickySection label="Syllabus checkpoints" maxHeight={260} bordered header="Checkpoints" footer="Saved">
  <button type="button">Edit week 1</button>
</StickySection>`,
    variants: {
      web: `<StickySection label="Syllabus checkpoints" max-height="260" bordered>
  <strong slot="header">Checkpoints</strong>
  <button type="button">Edit week 1</button>
  <span slot="footer">Saved</span>
</StickySection>`,
      vue: `<StickySection label="Syllabus checkpoints" :maxHeight="260" bordered>
  <template #header><strong>Checkpoints</strong></template>
  <button type="button">Edit week 1</button>
  <template #footer><span>Saved</span></template>
</StickySection>`,
      svelte: `<StickySection label="Syllabus checkpoints" maxHeight={260} bordered>
  {#snippet header()}<strong>Checkpoints</strong>{/snippet}
  <button type="button">Edit week 1</button>
  {#snippet footer()}<span>Saved</span>{/snippet}
</StickySection>`,
      angular: `<StickySection label="Syllabus checkpoints" [maxHeight]="260" [bordered]="true">
  <strong header>Checkpoints</strong>
  <button type="button">Edit week 1</button>
  <span footer>Saved</span>
</StickySection>`,
    },
  },
  {
    components: ['masonry'],
    notes: 'Renders an uneven-height card wall using CSS Grid row spanning so DOM order, reading order, RTL column flow, and Tab order always stay aligned. Server rendering outputs a clean grid before client ResizeObserver refines uneven row spans.',
    markup: `<Masonry minItemWidth={200} gap={14}>
  <article>Short note</article>
  <article>Taller card with extra details</article>
  <article>Third card kept in Tab order</article>
</Masonry>`,
  },
  {
    components: ['splitter'],
    notes: 'Sizes are percent of the first panel. Give the border a label that says what it resizes. Save the size from onSizeCommit, not from onSizeChange, which runs while the border is dragged. A press without a drag goes on to the next size, or closes a collapsible panel, so nobody has to drag. A vertical splitter needs a height; it has 24rem by default. For three panels put one splitter into another. See the [splitter contract](../splitter.md).',
    markup: `<Splitter label="Size of the course list" defaultSize={35} minSize={20} collapsible start={<ul><li>Algorithms</li><li>Databases</li></ul>} end={<p>Lectures on Monday at 9:00.</p>} />`,
    variants: {
      web: `<Splitter label="Size of the course list" default-size="35" min-size="20" collapsible>
  <ul><li>Algorithms</li><li>Databases</li></ul>
  <p slot="end">Lectures on Monday at 9:00.</p>
</Splitter>`,
      vue: `<Splitter label="Size of the course list" :defaultSize="35" :minSize="20" collapsible>
  <template #start><ul><li>Algorithms</li><li>Databases</li></ul></template>
  <template #end><p>Lectures on Monday at 9:00.</p></template>
</Splitter>`,
      svelte: `<Splitter label="Size of the course list" defaultSize={35} minSize={20} collapsible>
  {#snippet start()}<ul><li>Algorithms</li><li>Databases</li></ul>{/snippet}
  {#snippet end()}<p>Lectures on Monday at 9:00.</p>{/snippet}
</Splitter>`,
      angular: `<Splitter label="Size of the course list" [defaultSize]="35" [minSize]="20" [collapsible]="true">
  <ul start><li>Algorithms</li><li>Databases</li></ul>
  <p end>Lectures on Monday at 9:00.</p>
</Splitter>`,
    },
  },
  {
    components: ['split-tabs'],
    notes: 'Displays two side-by-side columns above the container breakpoint and switches to WAI-ARIA tabs below it. Both panels always stay mounted, so inputs and local state survive switching and resizing, and the side with focus stays on screen when the columns become tabs. Named breakpoints need no script for the first paint; a pixel breakpoint uses the nearest named one until the script runs.',
    markup: `<SplitTabs startLabel="Notes" endLabel="Checklist" breakpoint="md" start="Notes panel" end="Checklist panel" />`,
    variants: {
      web: `<SplitTabs start-label="Notes" end-label="Checklist" breakpoint="md">
  <div>Notes panel</div>
  <div slot="end">Checklist panel</div>
</SplitTabs>`,
      vue: `<SplitTabs startLabel="Notes" endLabel="Checklist" breakpoint="md">
  <template #start><div>Notes panel</div></template>
  <template #end><div>Checklist panel</div></template>
</SplitTabs>`,
      svelte: `<SplitTabs startLabel="Notes" endLabel="Checklist" breakpoint="md">
  {#snippet start()}<div>Notes panel</div>{/snippet}
  {#snippet end()}<div>Checklist panel</div>{/snippet}
</SplitTabs>`,
      angular: `<SplitTabs startLabel="Notes" endLabel="Checklist" breakpoint="md">
  <div start>Notes panel</div>
  <div end>Checklist panel</div>
</SplitTabs>`,
    },
  },
  {
    components: ['snap-row'],
    notes: 'Horizontal CSS scroll-snap strip that stops at each card (scroll-snap-stop: always), supports RTL-aware Arrow, Home, End, PageUp, and PageDown navigation, and shows both clickable position markers and a visible counter. With index the owner decides: a swipe it does not accept scrolls back. Rows whose cards all fit show no controls.',
    markup: `<SnapRow label="Featured modules" itemWidth={240} gap={12}>
  <article>Linear Algebra</article>
  <article>Algorithms</article>
  <article>Accessibility</article>
</SnapRow>`,
  },
  {
    components: ['auto-hide-header'],
    notes: 'Sticky header that hides when scrolling down past threshold, returns on scroll up or keyboard focus inside the header, and stays permanently visible whenever prefers-reduced-motion: reduce is active. When it comes back over a control that has keyboard focus, it scrolls that control clear.',
    markup: `<AutoHideHeader scrollTarget="nearest" threshold={40} bordered blurred>
  <strong>Course Reader</strong>
</AutoHideHeader>`,
  },
  {
    components: ['text'],
    notes: 'Body and inline text primitive sharing one size scale (xs through 4xl) with Heading, with logical alignment, semantic tones, single-line truncation, and multi-line clamping. With as="label", point it at a field with for (htmlFor in React).',
    markup: `<Text size="lg" weight="semibold" tone="primary">Course overview</Text>`,
  },
  {
    components: ['heading'],
    notes: 'Semantic heading (h1-h6) whose outline level is decoupled from its visual look on the shared typography size scale (xs through 4xl).',
    markup: `<Heading level={3} size="3xl">Visual display heading as h3</Heading>`,
  },
  {
    components: ['visually-hidden'],
    notes: 'Hides content visually while keeping it accessible to screen readers. Set focusable to reveal the element cleanly on :focus, :focus-visible, or :focus-within (ideal for skip links).',
    markup: `<VisuallyHidden focusable>
  <a href="#main">Skip to main content</a>
</VisuallyHidden>`,
  },
  {
    components: ['qr-code'],
    notes: 'Generates a standards-compliant ISO/IEC 18004 SVG QR code in pure TypeScript with UTF-8 support and error correction levels L, M, Q, and H. Keeps dark modules on a light background even in dark theme so scanners can read it, also under forced-colors. Leave quietZone at 4: scanners need the light margin. Set label to say what the code opens ("Course page"); without it the value itself is read aloud. Enable showDownload (show-download in Web) to offer an SVG download button. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<QrCode value="https://umstack.dev/courses/algebra" level="M" caption="Course invite link" showDownload></QrCode>`,
    variants: {
      web: `<QrCode value="https://umstack.dev/courses/algebra" level="M" caption="Course invite link" show-download></QrCode>`,
    },
  },
  {
    components: ['image-gallery'],
    notes: 'Renders a responsive lazy-loaded thumbnail grid that opens a native modal <dialog> full-screen viewer with Escape dismissal, focus restoration, arrow/Home/End navigation (RTL-aware), touch swipe, and 1x–3x zoom; arrows move around an enlarged image. Describe every image in alt, because the viewer announces it. Pass a separate fullSrc on each item so high-resolution images load only when the viewer opens. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<ImageGallery label="Campus photos" items={[{ src: '/media/campus-hall.svg', alt: 'Main university hall', caption: 'Kyiv campus' }]}></ImageGallery>`,
    variants: {
      web: `<ImageGallery label="Campus photos" items='[{"src":"/media/campus-hall.svg","alt":"Main university hall","caption":"Kyiv campus"}]'></ImageGallery>`,
    },
  },
  {
    components: ['image-compare'],
    notes: 'Compares two images with a native range input and pointer dragging in horizontal or vertical orientation. Respects right-to-left direction automatically, guards disabled and readOnly states, and participates in native form submission and reset when name is set. On a phone a vertical swipe over a horizontal slider still scrolls the page. Give both images the same proportions; set --image-compare-aspect-ratio when they are not 16 / 9. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<ImageCompare label="Renovation comparison" beforeSrc="/media/room-before.svg" beforeAlt="Before renovation" afterSrc="/media/room-after.svg" afterAlt="After renovation"></ImageCompare>`,
    variants: {
      web: `<ImageCompare label="Renovation comparison" before-src="/media/room-before.svg" before-alt="Before renovation" after-src="/media/room-after.svg" after-alt="After renovation"></ImageCompare>`,
    },
  },
  {
    components: ['audio-player'],
    notes: 'Wraps a native <audio preload="metadata"> element with play/pause, skip back/forward, seek slider, playback speed selector, mute/volume controls, keyboard shortcuts, and clickable chapter time marks. Markers are sorted chronologically and the current section carries aria-current="true". Players on one page are independent; to stop the others, pause them in onPlayChange. A browser may refuse to start playback: the player then says so and calls onError. When currentTime is controlled, give back the value of onTimeChange unchanged. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<AudioPlayer src="/media/demo-lecture.wav" title="Linear Algebra — Audio Notes" duration={9} markers={[{ time: 0, label: 'Introduction' }, { time: 3, label: 'Vector basis' }]}></AudioPlayer>`,
    variants: {
      web: `<AudioPlayer src="/media/demo-lecture.wav" title="Linear Algebra — Audio Notes" duration="9" markers='[{"time":0,"label":"Introduction"},{"time":3,"label":"Vector basis"}]'></AudioPlayer>`,
    },
  },
  {
    components: ['video-player'],
    notes: 'Wraps a native <video playsinline preload="metadata"> element with WebVTT <track> caption support, a captions toggle, multi-language track switcher, optional clickable transcript disclosure, playback speed, volume, full screen, and picture in picture; buttons the browser cannot serve are hidden. Pass the text of a track in vtt or cues to get the styled captions and the transcript; a track with src alone is drawn by the browser. Without a default track, captions start in the page language. Inline VTT text is stripped to plain text so untrusted cues cannot inject HTML. Set crossOrigin when caption files come from another origin. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<VideoPlayer src="/media/demo-video.mp4" poster="/media/video-poster.svg" title="Linear Algebra — Week 1" tracks={[{ src: '/media/demo-en.vtt', srcLang: 'en', label: 'English', default: true }]}></VideoPlayer>`,
    variants: {
      web: `<VideoPlayer src="/media/demo-video.mp4" poster="/media/video-poster.svg" title="Linear Algebra — Week 1" tracks='[{"src":"/media/demo-en.vtt","srcLang":"en","label":"English","default":true}]'></VideoPlayer>`,
    },
  },
  {
    components: ['locale'],
    notes: 'Sets the language and reading direction for the components inside it: built-in texts, dates, numbers, sorting, first day of the week and overlays. Import only the language packs the application uses from @umstack/core/locales; en, uk, pl and de are ready, and defineLocale() from @umstack/core/i18n adds any other. A text prop on a component wins over messages, messages over the language pack, and the pack over English. Providers can be nested and changed at any time without losing component state. For server rendering pass the same locale and packs on the server and in the browser. Set wrapper={false} when the provider is around <html>, and put lang and dir on <html> yourself. In Angular use provideUmI18n() for a whole application. See the [localization guide](../localization.md).',
    markup: `<I18nProvider locale="uk" locales={[uk]}>
  <Pagination total={8} page={2} />
</I18nProvider>`,
    variants: {
      web: `<I18nProvider lang="uk" id="app-locale">
  <Pagination total="8" page="2"></Pagination>
</I18nProvider>`,
      angular: `<I18nProvider locale="uk" locales={packs}>
  <Pagination total={8} page={2} />
</I18nProvider>`,
    },
    variantSetup: {
      web: {
        imports: ["import { uk } from '@umstack/core/locales/uk'"],
        body: "document.getElementById('app-locale').locales = [uk]",
      },
      react: { imports: ["import { uk } from '@umstack/core/locales/uk'"] },
      vue: { imports: ["import { uk } from '@umstack/core/locales/uk'"] },
      svelte: { imports: ["import { uk } from '@umstack/core/locales/uk'"] },
      solid: { imports: ["import { uk } from '@umstack/core/locales/uk'"] },
      remix: { imports: ["import { uk } from '@umstack/core/locales/uk'"] },
      angular: {
        imports: ["import { uk } from '@umstack/core/locales/uk'"],
        body: 'protected readonly packs = [uk]',
      },
    },
  },
  {
    components: ['org-chart'],
    notes: 'Pass hierarchical OrgChartNode items (compatible with TreeItem). Use expandedKeys and selectedKeys for controlled ownership, or defaultExpandedKeys and defaultSelectedKeys for uncontrolled state. Search matches Ukrainian and Latin text and shows the managers and the reports of a match. Arrow keys follow the levels and the reading direction, and letters move to a name. A repeated value is shown once, so a loop in the data cannot repeat a branch. A person shows only the fields of OrgChartNode; there is no slot for custom content. The first HTML already holds the content in React, Remix, Vue, Svelte, and Angular; Web and Solid fill it in the browser. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<OrgChart label="University leadership" searchable
  items={[{ value: 'rector', label: 'Olena Kovalenko', title: 'Rector', children: [{ value: 'dean', label: 'Taras Melnyk', title: 'Dean' }] }]}></OrgChart>`,
    variants: {
      web: `<OrgChart label="University leadership" searchable
  items='[{"value":"rector","label":"Olena Kovalenko","title":"Rector","children":[{"value":"dean","label":"Taras Melnyk","title":"Dean"}]}]'></OrgChart>`,
    },
  },
  {
    components: ['flow-diagram'],
    notes: 'Pass approval steps in nodes and directed transitions in edges. Parallel branches share a stage. A route may return to an earlier step: the stages stay in order, and the text says where it returns. Connections are written as text in each step and in the details, and no arrows are drawn between the steps. Every status has a symbol and a visible text. A step shows only the fields of FlowNode; there is no slot for custom content. The first HTML already holds the content in React, Remix, Vue, Svelte, and Angular; Web and Solid fill it in the browser. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<FlowDiagram label="Purchase approval"
  nodes={[{ id: 'draft', label: 'Request', status: 'approved' }, { id: 'legal', label: 'Legal review', status: 'active' }]}
  edges={[{ from: 'draft', to: 'legal', label: 'Submitted' }]}></FlowDiagram>`,
    variants: {
      web: `<FlowDiagram label="Purchase approval"
  nodes='[{"id":"draft","label":"Request","status":"approved"},{"id":"legal","label":"Legal review","status":"active"}]'
  edges='[{"from":"draft","to":"legal","label":"Submitted"}]'></FlowDiagram>`,
    },
  },
  {
    components: ['comparison-table'],
    notes: 'Compare plans or versions side by side with native column, row, and row group headers. Included, partial, and missing values have a symbol and a text. Enable differencesOnly (or let people toggle it) to keep only the rows that differ. The header and the first column stay in view: the table scrolls inside its frame, whose height comes from --comparison-table-max-height (min(40rem, 80vh) by default). A cell shows a boolean, a text, a number, or a status with a label; there is no slot for custom content. The first HTML already holds the content in React, Remix, Vue, Svelte, and Angular; Web and Solid fill it in the browser. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<ComparisonTable label="Plan comparison"
  columns={[{ key: 'free', label: 'Starter', price: '$0' }, { key: 'pro', label: 'Pro', price: '$29', highlighted: true }]}
  rows={[{ key: 'sso', label: 'SAML SSO', values: { free: false, pro: true } }]}></ComparisonTable>`,
    variants: {
      web: `<ComparisonTable label="Plan comparison"
  columns='[{"key":"free","label":"Starter","price":"$0"},{"key":"pro","label":"Pro","price":"$29","highlighted":true}]'
  rows='[{"key":"sso","label":"SAML SSO","values":{"free":false,"pro":true}}]'></ComparisonTable>`,
    },
  },
  {
    components: ['pivot-table'],
    notes: 'Pass raw records in data, one or more row dimensions in rows, optional column dimensions in columns, and a numeric valueField. Every total is computed from the records, so an average is not an average of averages. Values that are not numbers are left out, and a cell without any number shows a dash instead of zero. Numbers follow locale, which comes from the localization provider, or from the page without one; pass formatValue for your own format. Tables above 100 visible rows draw only the rows in view. Cells become buttons with onCellSelect; in Vue, Angular, and Web set selectableCells as well. The first HTML already holds the content in React, Remix, Vue, Svelte, and Angular; Web and Solid fill it in the browser. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<PivotTable label="Course enrollment"
  data={[{ faculty: 'CS', semester: 'Autumn', students: 145 }]}
  rows={['faculty']} columns={['semester']} valueField="students"></PivotTable>`,
    variants: {
      web: `<PivotTable label="Course enrollment" value-field="students"
  data='[{"faculty":"CS","semester":"Autumn","students":145}]'
  rows='["faculty"]' columns='["semester"]'></PivotTable>`,
    },
  },
  {
    components: ['virtual-table'],
    notes: 'Use it for hundreds or thousands of rows with one line each. For longer text or fewer rows use Table with Pagination. Give each row a unique id, or set rowKey. Pass a new rows list when values change, because the order is computed once per list. The first column names the row and must have text. For rows on a server set rowCount, answer onRangeChange with a rows list that has gaps, and sort on the server. A cell shows text, a link from href, or content from render, which is built with h() of @umstack/core and not with components. Built-in texts follow the localization provider; labels replace single texts. See the [virtual table contract](../virtual-table.md).',
    markup: `<VirtualTable label="Payments" selectionMode="multiple"
  columns={[{ key: 'student', label: 'Student', sortable: true }, { key: 'amount', label: 'Amount', align: 'end' }]}
  rows={[{ id: '1', student: 'Olena Kovalenko', amount: 12000 }]}></VirtualTable>`,
    variants: {
      web: `<VirtualTable label="Payments" selection-mode="multiple"
  columns='[{"key":"student","label":"Student","sortable":true},{"key":"amount","label":"Amount","align":"end"}]'
  rows='[{"id":"1","student":"Olena Kovalenko","amount":12000}]'></VirtualTable>`,
    },
  },
  {
    components: ['comment-thread'],
    notes: 'Pass nested comments with optional replies, in the order to show. The text of a comment is never HTML, and only http and https addresses in it become links. Return a promise from onReply, or call event.waitUntil(promise), to keep the text in the field until the comment is saved; a rejected promise shows an error and loses nothing. Ctrl/Cmd+Enter posts and Escape closes a reply, whose draft stays. Update comments yourself in onReply, onResolveChange, and onDelete. In Vue, Angular, and Web set allowDelete to show the delete button. There is no slot for custom content. The first HTML already holds the content in React, Remix, Vue, Svelte, and Angular; Web and Solid fill it in the browser. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<CommentThread label="Syllabus review"
  comments={[{ id: 'c1', author: 'Olena Kovalenko', body: 'Check Week 3 dates.', time: '10:15' }]}></CommentThread>`,
    variants: {
      web: `<CommentThread label="Syllabus review"
  comments='[{"id":"c1","author":"Olena Kovalenko","body":"Check Week 3 dates.","time":"10:15"}]'></CommentThread>`,
    },
  },
  {
    components: ['activity-feed'],
    notes: 'Pass ActivityEvent items, newest first or oldest first. Neighbours that match groupBy are joined into one group that opens: by default the same type and target, from any person. groupWindowMs limits the gap between two neighbours. Events of different days are never joined; set timeZone to the zone of the reader, because the default is UTC. Unsafe addresses in href stay plain text. For languages with several plural forms, pass groupedSummary and the count labels with Intl.PluralRules. An event has no slot for custom content. The first HTML already holds the content in React, Remix, Vue, Svelte, and Angular; Web and Solid fill it in the browser.',
    markup: `<ActivityFeed label="Workspace activity" filterable
  items={[{ id: '1', type: 'edit', actor: 'Olena', target: 'Syllabus', summary: 'Updated Week 1', time: '10:00' }]}></ActivityFeed>`,
    variants: {
      web: `<ActivityFeed label="Workspace activity" filterable
  items='[{"id":"1","type":"edit","actor":"Olena","target":"Syllabus","summary":"Updated Week 1","time":"10:00"}]'></ActivityFeed>`,
    },
  },
  {
    components: ['seat-map'],
    notes: 'Render auditorium seating (mode="seats") or a floor plan (mode="floor-plan") with labeled zones. Every place is a native button whose state is written in its name and shown by a mark, not only by color. Arrow keys move in two dimensions and follow the reading direction. A chosen place that becomes occupied, reserved, or disabled in new items leaves the choice, and onSelectionChange reports it. Set name to send the choice with a form, and required to stop a form without one; a reset restores the first choice. A place has no slot for custom content. The first HTML already holds the content in React, Remix, Vue, Svelte, and Angular; Web and Solid fill it in the browser. Built-in texts follow the localization provider; labels replace single texts.',
    markup: `<SeatMap label="Lecture Hall A" stageLabel="Stage" name="seats" maxSelected={4}
  items={[{ id: 'a1', label: 'A1', row: 'A', x: 1, y: 1, status: 'available', price: '$20' }]}></SeatMap>`,
    variants: {
      web: `<SeatMap label="Lecture Hall A" stage-label="Stage" name="seats" max-selected="4"
  items='[{"id":"a1","label":"A1","row":"A","x":1,"y":1,"status":"available","price":"$20"}]'></SeatMap>`,
    },
  },
  {
    components: ['json-viewer'],
    notes: 'Pass any JavaScript value in value, or untrusted JSON text in source. Text in source keeps numbers and key order as written, also numbers that are too long for JavaScript. Cycles, BigInt, and mistakes in the text are shown safely. It follows the ARIA tree keyboard pattern. Built-in texts follow the localization provider; labels replace single texts. See docs/components/code-and-text.md for limits.',
    markup: `<JsonViewer label="API response" value={{ service: 'umstack', active: true }} defaultExpandDepth={2}></JsonViewer>`,
    variants: {
      web: `<JsonViewer label="API response" default-expand-depth="2" source='{"service":"umstack","active":true}'></JsonViewer>`,
    },
  },
  {
    components: ['log-viewer'],
    notes: 'Pass structured entries, or plain text in text. Give entries an id when old ones are removed, so that rows keep their line numbers and open details. Following the end stops when the reader scrolls up, and new lines are announced once per pause, not one by one. Every shown line is in the page, so keep the last 5,000 to 10,000. Built-in texts follow the localization provider; labels replace single texts. See docs/components/code-and-text.md for limits.',
    markup: `<LogViewer label="Server logs" entries={[{ level: 'info', timestamp: '09:14:03', message: 'Ready' }]}></LogViewer>`,
    variants: {
      web: `<LogViewer label="Server logs" text="09:14:03 [INFO] Ready"></LogViewer>`,
    },
  },
  {
    components: ['code-block'],
    notes: 'The code is untrusted text. Line numbers are not copied and not read aloud. markedLines takes an array or a range string such as "2, 4-6", and screen readers hear "Marked line" (labels.markedLine). The code stays left to right on RTL pages. Built-in texts follow the localization provider; labels replace single texts. See docs/components/code-and-text.md for limits.',
    markup: `<CodeBlock title="demo.ts" language="ts" markedLines="2" code={'const a = 1\\nconst b = 2'}></CodeBlock>`,
    variants: {
      web: `<CodeBlock title="demo.ts" language="ts" marked-lines="2">
  const a = 1
  const b = 2
</CodeBlock>`,
    },
  },
  {
    components: ['markdown-viewer'],
    notes: 'The Markdown is untrusted: HTML in it is shown as text, and only http, https, mailto, and tel links work. It follows CommonMark with documented differences, plus tables, task lists, and strikethrough. Use headingOffset to fit the headings to the page. Set allowImages to false when readers must not contact other servers. Built-in texts follow the localization provider; labels replace single texts. See docs/components/code-and-text.md for limits.',
    markup: `<MarkdownViewer label="Release notes" headingOffset={2} content={'# Overview\\n\\nSafe **Markdown** with [docs](https://umstack.dev).'}></MarkdownViewer>`,
    variants: {
      web: `<MarkdownViewer label="Release notes" heading-offset="2">
  # Overview

  Safe **Markdown** with [docs](https://umstack.dev).
</MarkdownViewer>`,
    },
  },
  {
    components: ['formula-viewer'],
    notes: 'Shows a part of LaTeX math as native MathML. A formula with a mistake or an unsupported command shows a message and its source text. The spoken name is in English, so set label in other languages. Use display="inline" in a sentence; the copy and source buttons work in block display. Built-in texts follow the localization provider; labels replace single texts. See docs/components/code-and-text.md for limits.',
    markup: `<FormulaViewer label="Quadratic formula" formula={'x = \\\\frac{-b \\\\pm \\\\sqrt{b^2 - 4ac}}{2a}'} showCopyButton></FormulaViewer>`,
    variants: {
      web: `<FormulaViewer label="Quadratic formula" show-copy-button>x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}</FormulaViewer>`,
      angular: `<FormulaViewer label="Quadratic formula" formula={formula} showCopyButton></FormulaViewer>`,
    },
    variantSetup: {
      angular: { body: `readonly formula = 'x = \\\\frac{-b \\\\pm \\\\sqrt{b^2 - 4ac}}{2a}'` },
    },
  },
  {
    components: ['expandable-text'],
    notes: 'Shortens untrusted plain text behind a native button. Use lines to limit visible lines, or maxChars to cut at the end of a word. The whole text stays in the page, so search engines and find-in-page still get it. Add label to say which text the button opens. Built-in texts follow the localization provider; labels replace single texts. See docs/components/code-and-text.md for limits.',
    markup: `<ExpandableText label="Course overview" lines={3} text="Long course description text..."></ExpandableText>`,
  },
  {
    components: ['event-calendar'],
    notes: 'Pass ScheduleEvent items in events with ISO dates or datetimes. All-day events span a dedicated top track, overlapping timed events pack into side-by-side lanes, overnight events split across midnight without ghosting exact-midnight endings, and hour grids adapt to 23-hour and 25-hour DST days. Set timeZone, or the server and the browser show their own local hours. Hours outside startHour and endHour appear when an event needs them, and showWeekNumbers adds ISO weeks. Every drag has both a keyboard lift-and-arrow handle and an action menu. Update events from onEventMove using moveScheduleEvent; leave them as they are to refuse the move, or return a promise to answer later. Times are written back in the format of the event. A local time cannot name the second of two equal hours on the day the clocks go back, so use an offset or UTC when that matters.',
    markup: `<EventCalendar label="Faculty calendar" defaultView="week" defaultDate="2026-09-15"
  events={[{ id: 'lec', title: 'Linear Algebra', start: '2026-09-15T09:00', end: '2026-09-15T10:30' }]}></EventCalendar>`,
    variants: {
      web: `<EventCalendar label="Faculty calendar" default-view="week" default-date="2026-09-15"
  events='[{"id":"lec","title":"Linear Algebra","start":"2026-09-15T09:00","end":"2026-09-15T10:30"}]'></EventCalendar>`,
    },
  },
  {
    components: ['timetable'],
    notes: 'Provide days, numbered periods (with optional startTime and endTime), and entries assigned by day and period. An entry can have week (odd or even), several groups, and a span of periods. Two entries conflict when they need one room at the same time in the same week; entries with the same title and teacher are one joint lesson. Conflicts of teachers and groups are not checked. Conflicts are shown in text rather than color alone, and native selects filter by room and week. Where the table does not fit, a list by day replaces it; layout fixes one of them. Every lesson can be moved by pointer drag, keyboard handle + arrow keys, or its action menu; update entries from onEntryMove using moveTimetableEntry, leave them as they are to refuse, or return a promise to answer later.',
    markup: `<Timetable label="Group CS-21 timetable"
  days={[{ id: 'mon', label: 'Monday' }, { id: 'tue', label: 'Tuesday' }]}
  periods={[{ id: 'p1', number: 1, startTime: '08:30', endTime: '10:05' }]}
  entries={[{ id: 'alg', day: 'mon', period: 'p1', title: 'Linear Algebra', room: 'Room 204' }]}></Timetable>`,
    variants: {
      web: `<Timetable label="Group CS-21 timetable"
  days='[{"id":"mon","label":"Monday"},{"id":"tue","label":"Tuesday"}]'
  periods='[{"id":"p1","number":1,"startTime":"08:30","endTime":"10:05"}]'
  entries='[{"id":"alg","day":"mon","period":"p1","title":"Linear Algebra","room":"Room 204"}]'></Timetable>`,
    },
  },
  {
    components: ['agenda-list'],
    notes: 'Groups events chronologically by calendar day using the shared event layout engine. All-day events appear first in each day, overnight events appear on every spanned day with continuation notes, and ArrowUp/ArrowDown move focus between items. Pass onEventMove (or allowMove in Web/Angular) to show previous/next-day shift buttons; leave events as they are to refuse the move, or return a promise to answer later.',
    markup: `<AgendaList label="Upcoming agenda" today="2026-09-15"
  events={[{ id: 'lec', title: 'Linear Algebra', start: '2026-09-15T09:00', end: '2026-09-15T10:30' }]}></AgendaList>`,
    variants: {
      web: `<AgendaList label="Upcoming agenda" today="2026-09-15"
  events='[{"id":"lec","title":"Linear Algebra","start":"2026-09-15T09:00","end":"2026-09-15T10:30"}]'></AgendaList>`,
    },
  },
  {
    components: ['gantt-chart'],
    notes: 'Displays project or course tasks on day, week, or month scales with progress fills, milestone markers, and dependency links. A task without an end keeps it open until it is resized. Dates that break a link, circular links, and links to missing tasks are named in text next to the task. A plan too long for the chosen scale uses the next larger one. Move or resize bars via pointer drag, keyboard handle (Arrows shift, Shift+Arrows resize), or the action menu; apply changes with updateGanttTask, leave tasks as they are to refuse, or return a promise from onTaskChange to answer later.',
    markup: `<GanttChart label="Course launch plan" today="2026-09-08"
  tasks={[{ id: 'syllabus', title: 'Approve syllabus', start: '2026-09-01', end: '2026-09-05', progress: 100 }]}></GanttChart>`,
    variants: {
      web: `<GanttChart label="Course launch plan" today="2026-09-08"
  tasks='[{"id":"syllabus","title":"Approve syllabus","start":"2026-09-01","end":"2026-09-05","progress":100}]'></GanttChart>`,
    },
  },
  {
    components: ['resource-planner'],
    notes: 'Shows one row per room, person, or equipment resource across day or week timelines. Overlapping bookings on the same resource automatically stack into sub-lanes and show a visible double-booked conflict badge. The day view shows hours outside startHour and endHour when a booking needs them, and the week view moves by whole days. Disabled resources cannot receive bookings. An allocation whose resourceId is not in resources is not shown. Reassign allocations across rows or times using pointer drag, keyboard handle + arrow keys, or the action menu; apply updates with moveResourceAllocation, leave allocations as they are to refuse, or return a promise from onAllocationMove to answer later.',
    markup: `<ResourcePlanner label="Room and faculty planner" defaultView="day" defaultDate="2026-09-15"
  resources={[{ id: 'room-204', name: 'Room 204', capacity: 60 }]}
  allocations={[{ id: 'a1', resourceId: 'room-204', title: 'Linear Algebra', start: '2026-09-15T09:00', end: '2026-09-15T11:00' }]}></ResourcePlanner>`,
    variants: {
      web: `<ResourcePlanner label="Room and faculty planner" default-view="day" default-date="2026-09-15"
  resources='[{"id":"room-204","name":"Room 204","capacity":60}]'
  allocations='[{"id":"a1","resourceId":"room-204","title":"Linear Algebra","start":"2026-09-15T09:00","end":"2026-09-15T11:00"}]'></ResourcePlanner>`,
    },
  },
]
