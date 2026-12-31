const accordion = `<Accordion>
  <AccordionItem title="Course dates" defaultOpen>
    The course starts on September 8.
  </AccordionItem>
  <AccordionItem title="Assessment">Submit the final project by December 4.</AccordionItem>
</Accordion>`

const breadcrumbs = `<Breadcrumbs>
  <BreadcrumbItem href="/courses">Courses</BreadcrumbItem>
  <BreadcrumbItem isCurrent>Course details</BreadcrumbItem>
</Breadcrumbs>`

function navbar(toggle = '', menu = '') {
  return `<Navbar>
  <NavbarBrand><a href="/">Course portal</a></NavbarBrand>
  <NavbarContent justify="end">
    <NavbarItem active><a href="/courses" aria-current="page">Courses</a></NavbarItem>
    <NavbarMenuToggle${toggle}></NavbarMenuToggle>
  </NavbarContent>
  <NavbarMenu${menu}>
    <a href="/reports" role="menuitem">Reports</a>
  </NavbarMenu>
</Navbar>`
}

const stepper = `<Stepper label="Course setup" defaultActiveStep="details">
  <StepperItem value="details" title="Course details"></StepperItem>
  <StepperItem value="students" title="Students"></StepperItem>
  <StepperItem value="review" title="Review"></StepperItem>
</Stepper>`

const tabs = `<Tabs defaultSelectedKey="summary">
  <TabList ariaLabel="Course sections">
    <Tab id="summary">Summary</Tab>
    <Tab id="schedule">Schedule</Tab>
  </TabList>
  <TabPanel id="summary">Course overview</TabPanel>
  <TabPanel id="schedule">Sessions and deadlines</TabPanel>
</Tabs>`

const tabParts = `<Tabs>
  <TabList ariaLabel="Course sections">
    <Tab tabId="summary" selected>Summary</Tab>
  </TabList>
  <TabPanel tabId="summary">Course overview</TabPanel>
</Tabs>`

// The parity suites compare a second, unselected tab too, which these adapters leave to the application.
const tabPair = `<Tabs>
  <TabList ariaLabel="Course sections">
    <Tab tabId="summary" selected>Summary</Tab>
    <Tab tabId="schedule">Schedule</Tab>
  </TabList>
  <TabPanel tabId="summary">Course overview</TabPanel>
  <TabPanel tabId="schedule" hidden={true}>Sessions and deadlines</TabPanel>
</Tabs>`
const webTabs = tabs.replace('defaultSelectedKey', 'default-selected-key')
  .replace('ariaLabel', 'aria-label')
  .replaceAll(' id=', ' tab-id=')

const table = `<Table aria-label="Course enrollment">
  <TableHeader>
    <TableRow>
      <TableColumn>Course</TableColumn>
      <TableColumn>Enrollment</TableColumn>
    </TableRow>
  </TableHeader>
  <TableBody>
    <TableRow>
      <TableCell>Algorithms</TableCell>
      <TableCell>24 students</TableCell>
    </TableRow>
  </TableBody>
</Table>`
const tableFooter = '<TableFooter>1 course</TableFooter>'
const tableWithFooter = `<div>
${table.split('\n').map(line => `  ${line}`).join('\n')}
  ${tableFooter}
</div>`

const listbox = `<Listbox aria-label="Course" selectionMode="single">
  <ListboxSection title="Computer science">
    <ListboxItem value="algorithms" selected>Algorithms</ListboxItem>
    <ListboxItem value="systems">Operating systems</ListboxItem>
  </ListboxSection>
</Listbox>`

const menu = `<Menu aria-label="File actions">
  <MenuSection title="Manage file">
    <MenuItem value="rename">Rename file</MenuItem>
    <MenuDivider></MenuDivider>
    <MenuItem value="delete" danger>Delete file</MenuItem>
  </MenuSection>
</Menu>`

const treeItems = `[{ value: 'lessons', label: 'Lessons', children: [{ value: 'intro', label: 'Introduction' }] }]`
const treeJson = '[{"value":"lessons","label":"Lessons","children":[{"value":"intro","label":"Introduction"}]}]'

const kanbanColumns = `[{ value: 'todo', label: 'To do', cards: [{ value: 'outline', label: 'Write the outline' }] }, { value: 'done', label: 'Done', limit: 3, cards: [] }]`
const kanbanJson = '[{"value":"todo","label":"To do","cards":[{"value":"outline","label":"Write the outline"}]},{"value":"done","label":"Done","limit":3,"cards":[]}]'

export const examples = [
  {
    components: ['accordion', 'accordion-item'],
    notes: 'Give each disclosure a descriptive title. Keep native disclosure behavior and use stable item keys for group selection in Web and Remix.',
    markup: accordion,
    variants: { web: accordion.replace('defaultOpen', 'default-open') },
  },
  {
    components: ['breadcrumbs', 'breadcrumb-item'],
    notes: 'Link parent pages with real destinations. Mark the final item as current so assistive technology can identify the page. Set maxItems to collapse long paths into an accessible overflow menu that keeps hidden items as real links.',
    markup: breadcrumbs,
    variants: { web: breadcrumbs.replace('isCurrent', 'current') },
  },
  {
    components: ['nav-link'],
    notes: 'Derive the active state from the current route and provide a real href. A disabled NavLink omits its destination and leaves the tab order.',
    markup: `<nav aria-label="Course navigation">
  <NavLink href="/courses" active>Courses</NavLink>
  <NavLink href="/reports">Reports</NavLink>
</nav>`,
  },
  {
    components: ['navbar', 'navbar-brand', 'navbar-content', 'navbar-item', 'navbar-menu-toggle', 'navbar-menu'],
    notes: 'Use real links for the brand and destinations. Web associates the toggle and menu within the same navbar and closes the menu on Escape. Framework examples pass one owner-controlled state to the toggle and menu. Extend that owner to manage keyboard dismissal and focus return when those behaviors are needed.',
    markup: navbar(' isOpen={menuOpen} onChange={setMenuOpen}', ' isOpen={menuOpen}'),
    variants: {
      web: navbar(),
      remix: navbar(' isOpen={menuOpen} menuId="course-menu" onChange={open => { menuOpen = open; handle.update() }}', ' id="course-menu" isOpen={menuOpen}'),
      vue: navbar(' :isOpen="menuOpen" @change="menuOpen = $event"', ' :isOpen="menuOpen"'),
      svelte: navbar(' isOpen={menuOpen} onChange={open => { menuOpen = open }}', ' isOpen={menuOpen}'),
      solid: navbar(' isOpen={menuOpen()} onChange={setMenuOpen}', ' isOpen={menuOpen()}'),
      angular: navbar(' [isOpen]="menuOpen()" (onChange)="menuOpen.set($event)"', ' [isOpen]="menuOpen()"'),
    },
    variantSetup: {
      remix: { body: 'let menuOpen = false' },
      react: { imports: ["import { useState } from 'react'"], body: 'const [menuOpen, setMenuOpen] = useState(false)' },
      vue: { imports: ["import { ref } from 'vue'"], body: 'const menuOpen = ref(false)' },
      svelte: { body: 'let menuOpen = $state(false)' },
      solid: { imports: ["import { createSignal } from 'solid-js'"], body: 'const [menuOpen, setMenuOpen] = createSignal(false)' },
      angular: { imports: ["import { signal } from '@angular/core'"], body: 'readonly menuOpen = signal(false)' },
    },
  },
  {
    components: ['pagination'],
    notes: 'Give each paginator a label tied to its results. Set total to the number of pages and map page-change notifications to data loading when the selected page comes from a URL or server.',
    markup: '<Pagination label="Course results" total={12} defaultPage={3} showControls></Pagination>',
    variants: {
      web: '<Pagination label="Course results" total="12" page="3" show-controls></Pagination>',
    },
  },
  {
    components: ['stepper', 'stepper-item'],
    notes: 'Give the stepper a process-specific navigation label and each item a stable value. Use panelId only when the matching content panel exists. If you control activeStep, decide whether to accept each request before changing the displayed step.',
    markup: stepper,
    variants: { web: stepper.replace('defaultActiveStep', 'default-active-step') },
  },
  {
    components: ['tabs', 'tab-list', 'tab', 'tab-panel'],
    notes: 'Name the tab list and use matching keys for each tab and its panel. Web, Remix, React and Solid manage group selection in these examples. Vue, Svelte and Angular show the selected tab and panel markup. Applications using those parts for multiple panels must manage selection, visibility and keyboard focus.',
    markup: tabs,
    variants: {
      web: webTabs,
      vue: tabParts,
      svelte: tabParts,
      angular: tabParts,
    },
    parity: { variants: { web: webTabs, vue: tabPair, svelte: tabPair, angular: tabPair } },
  },
  {
    components: ['table', 'table-header', 'table-column', 'table-body', 'table-row', 'table-cell', 'table-footer'],
    notes: 'Name the native table and use column headers for the data. For sortable columns, React and Remix render a native sort button only when sortable and onSort are both supplied; Web renders a sort button and emits bubbling um-sort events only when both sortable and sort-button are present (so authored header buttons are never nested). TableFooter renders summary content in a div. Place it after the framework table. Web accepts the footer as a child and moves it outside the native table.',
    markup: tableWithFooter,
    variants: {
      web: table.replace('</Table>', `  ${tableFooter}\n</Table>`),
      vue: tableWithFooter.replace('aria-label', 'ariaLabel'),
    },
  },
  {
    components: ['listbox', 'listbox-item', 'listbox-section'],
    notes: 'Give the collection an accessible name and keep option content noninteractive. All adapters use stable values for selection and built-in keyboard navigation. For a standard single-choice field, prefer Select and its native form behavior.',
    markup: listbox,
    variants: { web: listbox.replace('selectionMode', 'selection-mode') },
  },
  {
    components: ['menu', 'menu-item', 'menu-section', 'menu-divider'],
    notes: 'Name the menu, group related commands and keep dividers decorative. Wire application actions using each adapter’s event API. All adapters provide collection keyboard navigation and close requests. For a popup, the owner is responsible for dismissing it and restoring focus to its trigger.',
    markup: menu,
  },
  {
    components: ['tree-view'],
    notes: 'Name the tree and give every item a value that is unique in the whole tree. Set hasChildren and loadChildren to fetch a branch when it opens. Keep custom item content free of controls, and use SidebarNav for site navigation. See the [tree view contract](../tree-view.md).',
    markup: `<TreeView label="Course files" selectionMode="single" defaultExpandedKeys={['lessons']} items={${treeItems}}></TreeView>`,
    variants: {
      web: `<TreeView label="Course files" selection-mode="single" default-expanded-keys='["lessons"]' items='${treeJson}'></TreeView>`,
    },
  },
  {
    components: ['kanban'],
    notes: 'Name the board and give every column and card a unique value. The board never changes columns: apply each reported move with moveKanbanCard and supply the result, or leave columns as they are to refuse the move and put the card back. To answer later, return a promise from onMove, or pass it to move.waitUntil in Vue, Angular, and Web. Cards may contain links and buttons. Built-in texts follow the localization provider; labels replace single texts. See the [Kanban contract](../kanban.md).',
    markup: `<Kanban label="Course preparation" columns={${kanbanColumns}}></Kanban>`,
    variants: {
      web: `<Kanban label="Course preparation" columns='${kanbanJson}'></Kanban>`,
    },
  },
  {
    components: ['sidebar-nav', 'sidebar-nav-group'],
    notes: 'Name the navigation landmark and organize links inside native <details> disclosure groups. Compose with NavLink and mark the active destination. Set collapsible to allow folding the sidebar into an icon rail.',
    markup: `<SidebarNav label="Course sections" collapsible>
  <SidebarNavGroup title="Settings" defaultOpen>
    <NavLink href="/courses/roles" active>Roles</NavLink>
    <NavLink href="/courses/billing">Billing</NavLink>
  </SidebarNavGroup>
</SidebarNav>`,
  },
  {
    components: ['app-frame'],
    notes: 'Use AppFrame as the shared desktop and mobile application shell. Keep navigation links real anchors and supply header, sidebar, and optional bottomNav regions.',
    markup: `<AppFrame collapsible>
  <p>Course workspace</p>
</AppFrame>`,
    variants: {
      angular: `<AppFrame collapsible noSidebar>
  <p>Course workspace</p>
</AppFrame>`,
    },
  },
  {
    components: ['bottom-nav'],
    notes: 'Keep mobile bottom navigation destinations real links with clear labels and concise badges. Use position="static" inside previews or non-viewport containers.',
    markup: `<BottomNav label="Phone navigation" defaultValue="courses" items={[{ value: 'courses', label: 'Courses', href: '/courses' }, { value: 'schedule', label: 'Schedule', href: '/schedule' }]}></BottomNav>`,
    variants: {
      web: `<BottomNav label="Phone navigation" default-value="courses" items='[{"value":"courses","label":"Courses","href":"/courses"},{"value":"schedule","label":"Schedule","href":"/schedule"}]'></BottomNav>`,
    },
  },
  {
    components: ['tab-bar'],
    notes: 'TabBar moves tabs that do not fit into a More menu and keeps the current tab in the row. It only reports close, add, and move requests: change items yourself, and the bar then moves focus and announces the change. For a tab without href, set panelId to the id of its panel. Translate every name through labels.',
    markup: `<TabBar label="Workspace tabs" defaultValue="overview" addable reorderable items={[{ value: 'overview', label: 'Overview', pinned: true }, { value: 'syllabus', label: 'Syllabus', closable: true }]}></TabBar>`,
    variants: {
      web: `<TabBar label="Workspace tabs" default-value="overview" addable reorderable items='[{"value":"overview","label":"Overview","pinned":true},{"value":"syllabus","label":"Syllabus","closable":true}]'></TabBar>`,
    },
  },
  {
    components: ['table-of-contents'],
    notes: 'Provide section ids that match real headings on the page so hash links work without JavaScript and active section tracking updates aria-current="location".',
    markup: `<TableOfContents title="On this page" defaultActiveId="overview" items={[{ id: 'overview', label: 'Overview', level: 2 }, { id: 'grading', label: 'Grading', level: 2 }]}></TableOfContents>`,
    variants: {
      web: `<TableOfContents title="On this page" default-active-id="overview" items='[{"id":"overview","label":"Overview","level":2},{"id":"grading","label":"Grading","level":2}]'></TableOfContents>`,
    },
  },
  {
    components: ['page-header'],
    notes: 'Compose PageHeader with a clear title, optional breadcrumbs, primary action buttons, and real-link tabs.',
    markup: `<PageHeader title="Algorithms" subtitle="Fall 2026 syllabus" defaultActiveTab="overview" tabs={[{ value: 'overview', label: 'Overview', href: '#overview' }, { value: 'modules', label: 'Modules', href: '#modules' }]}></PageHeader>`,
    variants: {
      web: `<PageHeader title="Algorithms" subtitle="Fall 2026 syllabus" default-active-tab="overview" tabs='[{"value":"overview","label":"Overview","href":"#overview"},{"value":"modules","label":"Modules","href":"#modules"}]'></PageHeader>`,
    },
  },
  {
    components: ['account-switcher'],
    notes: 'Group organizations and personal accounts clearly, keep URL-backed items as real links, and localize search and empty labels through labels.',
    markup: `<AccountSwitcher defaultValue="knu" searchable items={[{ value: 'knu', name: 'Kyiv University', group: 'Organizations' }, { value: 'personal', name: 'Olena Koval', group: 'Accounts' }]}></AccountSwitcher>`,
    variants: {
      web: `<AccountSwitcher default-value="knu" searchable items='[{"value":"knu","name":"Kyiv University","group":"Organizations"},{"value":"personal","name":"Olena Koval","group":"Accounts"}]'></AccountSwitcher>`,
    },
  },
  {
    components: ['navigation-progress'],
    notes: 'Place NavigationProgress once at the top of the app frame to track browser Navigation API transitions automatically, or control it via active and value.',
    markup: `<NavigationProgress color="primary" position="fixed"></NavigationProgress>`,
  },
  {
    components: ['mega-menu'],
    notes: 'Keep direct top-level items as real links and panel items as structured column links. Escape closes any open panel and restores focus to its trigger.',
    markup: `<MegaMenu label="Site navigation" items={[{ value: 'academics', label: 'Academics', columns: [{ heading: 'Programs', links: [{ label: 'Computer Science', href: '/cs' }] }] }, { value: 'about', label: 'About', href: '/about' }]}></MegaMenu>`,
    variants: {
      web: `<MegaMenu label="Site navigation" items='[{"value":"academics","label":"Academics","columns":[{"heading":"Programs","links":[{"label":"Computer Science","href":"/cs"}]}]},{"value":"about","label":"About","href":"/about"}]'></MegaMenu>`,
    },
  },
  {
    components: ['help-panel'],
    notes: 'Pass the current route as pageKey so HelpPanel displays matching context articles, shortcuts, and links while allowing search across all topics.',
    markup: `<HelpPanel pageKey="/courses/algorithms" defaultOpen contexts={[{ id: 'courses', match: '/courses/*', title: 'Course help', articles: [{ id: 'enroll', title: 'Inviting students', body: 'Share the course invite link.' }] }]}></HelpPanel>`,
    variants: {
      web: `<HelpPanel page-key="/courses/algorithms" default-open="true" contexts='[{"id":"courses","match":"/courses/*","title":"Course help","articles":[{"id":"enroll","title":"Inviting students","body":"Share the course invite link."}]}]'></HelpPanel>`,
    },
  },
]
