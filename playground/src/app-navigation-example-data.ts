import type {
  AccountSwitcherAction,
  AccountSwitcherItem,
  BottomNavItem,
  HelpPanelContext,
  MegaMenuItem,
  PageHeaderTab,
  TabBarItem,
  TocItem,
} from '@umstack/core'

export const sampleBottomNavItems: BottomNavItem[] = [
  { value: 'courses', label: 'Courses', href: '#bottom-courses', icon: 'M4 6h16M4 12h16M4 18h10' },
  { value: 'schedule', label: 'Schedule', href: '#bottom-schedule', icon: 'M4 6h16v14H4ZM4 10h16M8 3v4M16 3v4', badge: 2 },
  { value: 'messages', label: 'Inbox', href: '#bottom-inbox', icon: 'M4 6h16v12H4ZM4 7l8 6 8-6', badge: 9 },
  { value: 'profile', label: 'Profile', href: '#bottom-profile', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20a8 8 0 0 1 16 0' },
]

export const sampleTabBarItems: TabBarItem[] = [
  { value: 'overview', label: 'Overview', pinned: true },
  { value: 'syllabus', label: 'Syllabus', closable: true },
  { value: 'lectures', label: 'Lectures', closable: true, badge: '12' },
  { value: 'labs', label: 'Lab work', closable: true },
  { value: 'grades', label: 'Gradebook', closable: true },
  { value: 'announcements', label: 'Announcements', closable: true },
  { value: 'students', label: 'Students', closable: true },
]

export const sampleTocItems: TocItem[] = [
  { id: 'toc-overview', label: 'Overview', level: 2 },
  { id: 'toc-structure', label: 'Course structure', level: 2 },
  { id: 'toc-modules', label: 'Weekly modules', level: 3 },
  { id: 'toc-labs', label: 'Laboratory work', level: 3 },
  { id: 'toc-grading', label: 'Grading policy', level: 2 },
  { id: 'toc-faq', label: 'Frequently asked questions', level: 2 },
]

export const samplePageHeaderTabs: PageHeaderTab[] = [
  { value: 'overview', label: 'Overview', href: '#header-overview' },
  { value: 'modules', label: 'Modules', href: '#header-modules', badge: '8' },
  { value: 'students', label: 'Students', href: '#header-students' },
  { value: 'settings', label: 'Settings', href: '#header-settings' },
]

export const sampleBreadcrumbTrail = [
  { label: 'University', href: '#uni' },
  { label: 'Faculty of Informatics', href: '#faculty' },
  { label: 'Computer Science', href: '#cs' },
  { label: 'Algorithms 2026', href: '#algo' },
  { label: 'Week 4: Graph Search', current: true },
]

export const sampleAccounts: AccountSwitcherItem[] = [
  { value: 'knu', name: 'Kyiv University', subtitle: 'Administrator', group: 'Organizations', badge: 'Edu' },
  { value: 'lviv', name: 'Lviv Polytechnic', subtitle: 'Instructor', group: 'Organizations', href: '#org-lviv' },
  { value: 'odesa', name: 'Odesa Science Lab', subtitle: 'Reviewer', group: 'Organizations' },
  { value: 'personal', name: 'Olena Koval', subtitle: 'olena@example.edu', group: 'Personal accounts' },
]

export const sampleAccountActions: AccountSwitcherAction[] = [
  { value: 'create', label: 'Create organization' },
  { value: 'manage', label: 'Manage account', href: '#manage-account' },
]

export const sampleMegaMenuItems: MegaMenuItem[] = [
  {
    value: 'academics',
    label: 'Academics',
    columns: [
      {
        heading: 'Faculties',
        links: [
          { label: 'Computer Science', href: '#mega-cs', description: 'Algorithms, systems, and software engineering', badge: 'Popular' },
          { label: 'Applied Mathematics', href: '#mega-math', description: 'Modeling, optimization, and probability' },
          { label: 'Physics & Astronomy', href: '#mega-phys', description: 'Experimental and theoretical tracks' },
        ],
      },
      {
        heading: 'Resources',
        links: [
          { label: 'Course catalog', href: '#mega-catalog', description: 'Browse every semester syllabus' },
          { label: 'Academic calendar', href: '#mega-calendar', description: 'Exam periods and enrollment dates' },
        ],
      },
    ],
    featured: {
      title: 'Fall 2026 Admissions',
      description: 'Submit applications and scholarship forms before August 20.',
      href: '#mega-admissions',
      cta: 'View schedule',
    },
    footerLinks: [
      { label: 'Accreditation', href: '#mega-accreditation' },
      { label: 'International exchange', href: '#mega-exchange' },
    ],
  },
  {
    value: 'research',
    label: 'Research',
    columns: [
      {
        heading: 'Centers',
        links: [
          { label: 'Open Data Lab', href: '#mega-data', description: 'Datasets and reproducible benchmarks' },
          { label: 'Library archive', href: '#mega-library', description: 'Journals, theses, and digital editions' },
        ],
      },
    ],
  },
  { value: 'about', label: 'About', href: '#mega-about' },
]

export const sampleHelpContexts: HelpPanelContext[] = [
  {
    id: 'general',
    match: '*',
    fallback: true,
    title: 'Workspace help',
    summary: 'Quick answers for navigating the course portal.',
    articles: [
      { id: 'nav', title: 'Moving between sections', body: 'Use the side menu on desktop or the bottom bar on phones to switch workspaces.', defaultOpen: true },
      { id: 'search', title: 'Finding a course fast', body: 'Filter courses by name or department code from the main header.' },
    ],
    links: [
      { label: 'Portal handbook', href: '#help-handbook' },
      { label: 'Keyboard guide', href: '#help-keys' },
    ],
    shortcuts: [
      { keys: 'g h', label: 'Go to home' },
      { keys: '?', label: 'Toggle help panel' },
    ],
  },
  {
    id: 'courses',
    match: '/courses/*',
    title: 'Course management help',
    summary: 'Publishing modules, grading, and student access.',
    articles: [
      { id: 'enroll', title: 'Inviting students', body: 'Share the course invite link or upload a CSV roster from the Students tab.', defaultOpen: true },
      { id: 'publish', title: 'Publishing a syllabus', body: 'Move a course from Draft to Published once every weekly module has dates.' },
    ],
    links: [
      { label: 'Course setup checklist', href: '#help-course-setup' },
      { label: 'Grading policy template', href: '#help-grading' },
    ],
    shortcuts: [
      { keys: 'g c', label: 'Go to courses' },
      { keys: 'n m', label: 'New module' },
    ],
  },
  {
    id: 'billing',
    match: '/billing/*',
    title: 'Billing & invoices help',
    summary: 'Organization seats, payment receipts, and tax documents.',
    articles: [
      { id: 'invoice', title: 'Downloading invoices', body: 'Every monthly statement is available as a PDF under Billing history.', defaultOpen: true },
    ],
    links: [{ label: 'Invoice policy', href: '#help-invoices' }],
    shortcuts: [{ keys: 'g b', label: 'Go to billing' }],
  },
]
