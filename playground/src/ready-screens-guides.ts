import type { ParsedFrameworkGuide } from './component-docs'
import type { FrameworkId } from './framework-preference'
import { getReadyScreenMeta, isReadyScreenSlug, type ReadyScreenSlug } from './ready-screens-data'

interface ScreenBlueprint {
  readonly componentName: string
  readonly imports: readonly string[]
  readonly angularImports: readonly string[]
  readonly webMarkup: string
  readonly remixBody: string
  readonly reactBody: string
  readonly vueBody: string
  readonly svelteBody: string
  readonly solidBody: string
  readonly angularTemplate: string
}

const BLUEPRINTS: Record<ReadyScreenSlug, ScreenBlueprint> = {
  'screen-auth': {
    componentName: 'AuthScreen',
    imports: ['Alert', 'Button', 'Checkbox', 'EmptyState', 'InputOTP', 'Skeleton'],
    angularImports: ['UmAlert', 'UmButton', 'UmCheckbox', 'UmEmptyState', 'UmInputOtp', 'UmSkeleton'],
    webMarkup: `<section class="screen-auth" aria-label="Northstar Campus account">
  <form id="auth-form" novalidate>
    <label>Work email <input name="email" type="email" placeholder="olena.m@northstar.example" required /></label>
    <label>Password <input name="password" type="password" autocomplete="off" required /></label>
    <um-checkbox name="remember" color="primary">Keep this browser signed in</um-checkbox>
    <um-input-otp length="6" aria-label="6-digit verification code"></um-input-otp>
    <um-button type="submit" color="primary" full-width>Sign in</um-button>
  </form>
  <um-alert id="auth-status" color="success" variant="flat" hidden></um-alert>
</section>`,
    remixBody: `<form noValidate mix={on('submit', e => { e.preventDefault(); status = 'Signed in locally.'; void handle.update() })}>
        <label>Work email <input name="email" type="email" placeholder="olena.m@northstar.example" /></label>
        <label>Password <input name="password" type="password" autoComplete="off" /></label>
        <Checkbox name="remember" setup={{ color: 'primary' }}>Keep signed in</Checkbox>
        <InputOTP length={6} />
        <Button setup={{ type: 'submit', color: 'primary', fullWidth: true }}>Sign in</Button>
      </form>`,
    reactBody: `<form noValidate onSubmit={e => { e.preventDefault(); setStatus('Signed in locally.') }}>
      <label>Work email <input name="email" type="email" placeholder="olena.m@northstar.example" /></label>
      <label>Password <input name="password" type="password" autoComplete="off" /></label>
      <Checkbox name="remember" color="primary">Keep signed in</Checkbox>
      <InputOTP length={6} aria-label="6-digit verification code" />
      <Button type="submit" color="primary" fullWidth>Sign in</Button>
    </form>`,
    vueBody: `<form novalidate @submit.prevent="status = 'Signed in locally.'">
    <label>Work email <input name="email" type="email" placeholder="olena.m@northstar.example" /></label>
    <label>Password <input name="password" type="password" autocomplete="off" /></label>
    <Checkbox name="remember" color="primary">Keep signed in</Checkbox>
    <InputOTP :length="6" aria-label="6-digit verification code" />
    <Button type="submit" color="primary" full-width>Sign in</Button>
  </form>`,
    svelteBody: `<form novalidate onsubmit={(e) => { e.preventDefault(); status = 'Signed in locally.' }}>
  <label>Work email <input name="email" type="email" placeholder="olena.m@northstar.example" /></label>
  <label>Password <input name="password" type="password" autocomplete="off" /></label>
  <Checkbox name="remember" color="primary">Keep signed in</Checkbox>
  <InputOTP length={6} />
  <Button type="submit" color="primary" fullWidth>Sign in</Button>
</form>`,
    solidBody: `<form novalidate onSubmit={e => { e.preventDefault(); setStatus('Signed in locally.') }}>
      <label>Work email <input name="email" type="email" placeholder="olena.m@northstar.example" /></label>
      <label>Password <input name="password" type="password" autocomplete="off" /></label>
      <Checkbox name="remember" color="primary">Keep signed in</Checkbox>
      <InputOTP length={6} aria-label="6-digit verification code" />
      <Button type="submit" color="primary" fullWidth>Sign in</Button>
    </form>`,
    angularTemplate: `<form novalidate (submit)="onSubmit($event)">
      <label>Work email <input name="email" type="email" placeholder="olena.m@northstar.example" /></label>
      <label>Password <input name="password" type="password" autocomplete="off" /></label>
      <um-checkbox name="remember" color="primary">Keep signed in</um-checkbox>
      <um-input-otp [length]="6" ariaLabel="6-digit verification code" />
      <um-btn type="submit" color="primary" [fullWidth]="true">Sign in</um-btn>
    </form>`,
  },
  'screen-list': {
    componentName: 'CourseDirectoryScreen',
    imports: ['Alert', 'Button', 'Chip', 'EmptyState', 'Pagination', 'Skeleton'],
    angularImports: ['UmAlert', 'UmButton', 'UmChip', 'UmEmptyState', 'UmPagination', 'UmSkeleton'],
    webMarkup: `<section aria-label="Course directory">
  <input type="search" aria-label="Search courses" placeholder="Search by title or instructor…" />
  <table>
    <thead><tr><th>Course</th><th>Department</th><th>Status</th></tr></thead>
    <tbody><tr><td>Foundations of Algorithms</td><td>Computing</td><td><um-chip color="success" variant="flat" size="sm">Active</um-chip></td></tr></tbody>
  </table>
  <um-pagination total="2" page="1" show-controls color="primary" label="Course directory"></um-pagination>
</section>`,
    remixBody: `<Chip setup={{ color: 'success', variant: 'flat', size: 'sm' }}>Active</Chip>
      <Pagination total={2} page={1} showControls color="primary" label="Course directory" />`,
    reactBody: `<Chip color="success" variant="flat" size="sm">Active</Chip>
      <Pagination total={2} page={1} showControls color="primary" label="Course directory" />`,
    vueBody: `<Chip color="success" variant="flat" size="sm">Active</Chip>
  <Pagination :total="2" :page="1" show-controls color="primary" label="Course directory" />`,
    svelteBody: `<Chip color="success" variant="flat" size="sm">Active</Chip>
<Pagination total={2} page={1} showControls color="primary" label="Course directory" />`,
    solidBody: `<Chip color="success" variant="flat" size="sm">Active</Chip>
      <Pagination total={2} page={1} showControls color="primary" label="Course directory" />`,
    angularTemplate: `<um-chip color="success" variant="flat" size="sm">Active</um-chip>
    <um-pagination [total]="2" [page]="1" [showControls]="true" color="primary" label="Course directory" />`,
  },
  'screen-detail': {
    componentName: 'DetailPageScreen',
    imports: ['Alert', 'BreadcrumbItem', 'Breadcrumbs', 'Button', 'Chip', 'EmptyState', 'KeyValue', 'KeyValueItem', 'Skeleton', 'Timeline', 'TimelineItem'],
    angularImports: ['UmAlert', 'UmBreadcrumbItem', 'UmBreadcrumbs', 'UmButton', 'UmChip', 'UmEmptyState', 'UmKeyValue', 'UmKeyValueItem', 'UmSkeleton', 'UmTimeline', 'UmTimelineItem'],
    webMarkup: `<section aria-label="Accessible Interface Design">
  <um-breadcrumbs size="sm"><um-breadcrumb-item>Courses</um-breadcrumb-item><um-breadcrumb-item is-current>UX-112</um-breadcrumb-item></um-breadcrumbs>
  <um-key-value divided><um-key-value-item label="Instructor">Iryna Savchenko</um-key-value-item></um-key-value>
  <um-timeline label="History"><um-timeline-item title="Rubric updated" time="Today, 09:40">Added keyboard criteria.</um-timeline-item></um-timeline>
</section>`,
    remixBody: `<Breadcrumbs setup={{ size: 'sm' }}><BreadcrumbItem>Courses</BreadcrumbItem><BreadcrumbItem isCurrent>UX-112</BreadcrumbItem></Breadcrumbs>
      <KeyValue divided><KeyValueItem label="Instructor">Iryna Savchenko</KeyValueItem></KeyValue>
      <Timeline label="History"><TimelineItem title="Rubric updated" time="Today, 09:40">Added keyboard criteria.</TimelineItem></Timeline>`,
    reactBody: `<Breadcrumbs size="sm"><BreadcrumbItem>Courses</BreadcrumbItem><BreadcrumbItem isCurrent>UX-112</BreadcrumbItem></Breadcrumbs>
      <KeyValue divided><KeyValueItem label="Instructor">Iryna Savchenko</KeyValueItem></KeyValue>
      <Timeline label="History"><TimelineItem title="Rubric updated" time="Today, 09:40">Added keyboard criteria.</TimelineItem></Timeline>`,
    vueBody: `<Breadcrumbs size="sm"><BreadcrumbItem>Courses</BreadcrumbItem><BreadcrumbItem is-current>UX-112</BreadcrumbItem></Breadcrumbs>
  <KeyValue divided><KeyValueItem label="Instructor">Iryna Savchenko</KeyValueItem></KeyValue>
  <Timeline label="History"><TimelineItem title="Rubric updated" time="Today, 09:40">Added keyboard criteria.</TimelineItem></Timeline>`,
    svelteBody: `<Breadcrumbs size="sm"><BreadcrumbItem>Courses</BreadcrumbItem><BreadcrumbItem isCurrent>UX-112</BreadcrumbItem></Breadcrumbs>
<KeyValue divided><KeyValueItem label="Instructor">Iryna Savchenko</KeyValueItem></KeyValue>
<Timeline label="History"><TimelineItem title="Rubric updated" time="Today, 09:40">Added keyboard criteria.</TimelineItem></Timeline>`,
    solidBody: `<Breadcrumbs size="sm"><BreadcrumbItem>Courses</BreadcrumbItem><BreadcrumbItem isCurrent>UX-112</BreadcrumbItem></Breadcrumbs>
      <KeyValue divided><KeyValueItem label="Instructor">Iryna Savchenko</KeyValueItem></KeyValue>
      <Timeline label="History"><TimelineItem title="Rubric updated" time="Today, 09:40">Added keyboard criteria.</TimelineItem></Timeline>`,
    angularTemplate: `<um-breadcrumbs size="sm"><um-breadcrumb-item>Courses</um-breadcrumb-item><um-breadcrumb-item [isCurrent]="true">UX-112</um-breadcrumb-item></um-breadcrumbs>
    <dl um-key-value [divided]="true"><div um-key-value-item label="Instructor">Iryna Savchenko</div></dl>
    <ol um-timeline label="History"><li um-timeline-item title="Rubric updated" time="Today, 09:40">Added keyboard criteria.</li></ol>`,
  },
  'screen-settings': {
    componentName: 'WorkspaceSettingsScreen',
    imports: ['Alert', 'Button', 'Chip', 'EmptyState', 'Skeleton', 'Switch'],
    angularImports: ['UmAlert', 'UmButton', 'UmChip', 'UmEmptyState', 'UmSkeleton', 'UmSwitch'],
    webMarkup: `<section aria-label="Workspace settings">
  <um-chip color="success" variant="flat" size="sm">All changes saved</um-chip>
  <form novalidate>
    <label>Workspace name <input value="Northstar Campus" /></label>
    <um-switch checked color="primary">Show course catalog to guests</um-switch>
    <um-button type="submit" color="primary" size="sm">Save changes</um-button>
  </form>
</section>`,
    remixBody: `<Chip setup={{ color: 'success', variant: 'flat', size: 'sm' }}>All changes saved</Chip>
      <Switch setup={{ color: 'primary' }} defaultChecked>Show course catalog to guests</Switch>
      <Button setup={{ type: 'submit', color: 'primary', size: 'sm' }}>Save changes</Button>`,
    reactBody: `<Chip color="success" variant="flat" size="sm">All changes saved</Chip>
      <Switch color="primary" defaultChecked>Show course catalog to guests</Switch>
      <Button type="submit" color="primary" size="sm">Save changes</Button>`,
    vueBody: `<Chip color="success" variant="flat" size="sm">All changes saved</Chip>
  <Switch color="primary" :model-value="true">Show course catalog to guests</Switch>
  <Button type="submit" color="primary" size="sm">Save changes</Button>`,
    svelteBody: `<Chip color="success" variant="flat" size="sm">All changes saved</Chip>
<Switch color="primary" defaultChecked>Show course catalog to guests</Switch>
<Button type="submit" color="primary" size="sm">Save changes</Button>`,
    solidBody: `<Chip color="success" variant="flat" size="sm">All changes saved</Chip>
      <Switch color="primary" defaultChecked>Show course catalog to guests</Switch>
      <Button type="submit" color="primary" size="sm">Save changes</Button>`,
    angularTemplate: `<um-chip color="success" variant="flat" size="sm">All changes saved</um-chip>
    <um-switch color="primary" [checked]="true">Show course catalog to guests</um-switch>
    <um-btn type="submit" color="primary" size="sm">Save changes</um-btn>`,
  },
  'screen-members': {
    componentName: 'MembersScreen',
    imports: ['Alert', 'Button', 'CopyButton', 'EmptyState', 'Skeleton'],
    angularImports: ['UmAlert', 'UmButton', 'UmCopyButton', 'UmEmptyState', 'UmSkeleton'],
    webMarkup: `<section aria-label="Members and invitations">
  <form novalidate>
    <label>Email <input type="email" placeholder="new.member@northstar.example" /></label>
    <um-button type="submit" color="primary" size="sm">Send invite</um-button>
  </form>
  <um-copy-button text="https://northstar.example/invite/demo-7041" label="Copy invite link" copied-label="Copied" size="sm" variant="flat"></um-copy-button>
</section>`,
    remixBody: `<CopyButton text="https://northstar.example/invite/demo-7041" label="Copy invite link" copiedLabel="Copied" setup={{ size: 'sm', variant: 'flat' }} />
      <Button setup={{ color: 'danger', variant: 'light', size: 'sm' }}>Revoke</Button>`,
    reactBody: `<CopyButton text="https://northstar.example/invite/demo-7041" label="Copy invite link" copiedLabel="Copied" size="sm" variant="flat" />
      <Button color="danger" variant="light" size="sm">Revoke</Button>`,
    vueBody: `<CopyButton text="https://northstar.example/invite/demo-7041" label="Copy invite link" copied-label="Copied" size="sm" variant="flat" />
  <Button color="danger" variant="light" size="sm">Revoke</Button>`,
    svelteBody: `<CopyButton text="https://northstar.example/invite/demo-7041" label="Copy invite link" copiedLabel="Copied" size="sm" variant="flat" />
<Button color="danger" variant="light" size="sm">Revoke</Button>`,
    solidBody: `<CopyButton text="https://northstar.example/invite/demo-7041" label="Copy invite link" copiedLabel="Copied" size="sm" variant="flat" />
      <Button color="danger" variant="light" size="sm">Revoke</Button>`,
    angularTemplate: `<um-copy-button text="https://northstar.example/invite/demo-7041" label="Copy invite link" copiedLabel="Copied" size="sm" variant="flat" />
    <um-btn color="danger" variant="light" size="sm">Revoke</um-btn>`,
  },
  'screen-approvals': {
    componentName: 'ApprovalInboxScreen',
    imports: ['Alert', 'Button', 'Chip', 'EmptyState', 'KeyValue', 'KeyValueItem', 'Skeleton'],
    angularImports: ['UmAlert', 'UmButton', 'UmChip', 'UmEmptyState', 'UmKeyValue', 'UmKeyValueItem', 'UmSkeleton'],
    webMarkup: `<section aria-label="Approval inbox">
  <um-chip color="warning" variant="flat" size="sm">Pending</um-chip>
  <um-key-value divided><um-key-value-item label="Requester">Bohdan Kovalchuk</um-key-value-item></um-key-value>
  <um-button color="success" size="sm">Approve</um-button>
  <um-button color="danger" variant="flat" size="sm">Reject</um-button>
</section>`,
    remixBody: `<KeyValue divided><KeyValueItem label="Requester">Bohdan Kovalchuk</KeyValueItem></KeyValue>
      <Button setup={{ color: 'success', size: 'sm' }}>Approve</Button>
      <Button setup={{ color: 'danger', variant: 'flat', size: 'sm' }}>Reject</Button>`,
    reactBody: `<KeyValue divided><KeyValueItem label="Requester">Bohdan Kovalchuk</KeyValueItem></KeyValue>
      <Button color="success" size="sm">Approve</Button>
      <Button color="danger" variant="flat" size="sm">Reject</Button>`,
    vueBody: `<KeyValue divided><KeyValueItem label="Requester">Bohdan Kovalchuk</KeyValueItem></KeyValue>
  <Button color="success" size="sm">Approve</Button>
  <Button color="danger" variant="flat" size="sm">Reject</Button>`,
    svelteBody: `<KeyValue divided><KeyValueItem label="Requester">Bohdan Kovalchuk</KeyValueItem></KeyValue>
<Button color="success" size="sm">Approve</Button>
<Button color="danger" variant="flat" size="sm">Reject</Button>`,
    solidBody: `<KeyValue divided><KeyValueItem label="Requester">Bohdan Kovalchuk</KeyValueItem></KeyValue>
      <Button color="success" size="sm">Approve</Button>
      <Button color="danger" variant="flat" size="sm">Reject</Button>`,
    angularTemplate: `<dl um-key-value [divided]="true"><div um-key-value-item label="Requester">Bohdan Kovalchuk</div></dl>
    <um-btn color="success" size="sm">Approve</um-btn>
    <um-btn color="danger" variant="flat" size="sm">Reject</um-btn>`,
  },
  'screen-dashboard': {
    componentName: 'DashboardScreen',
    imports: ['Alert', 'BarChart', 'Button', 'DonutChart', 'EmptyState', 'LineChart', 'Skeleton', 'Stat'],
    angularImports: ['UmAlert', 'UmBarChart', 'UmButton', 'UmDonutChart', 'UmEmptyState', 'UmLineChart', 'UmSkeleton', 'UmStat'],
    webMarkup: `<section aria-label="Operations dashboard">
  <um-stat label="Active learners" value="1,240" trend="+8% vs prior week" direction="up" tone="primary" variant="card"></um-stat>
  <um-line-chart label="Weekly active learners" height="220" categories='["Mon","Tue","Wed"]' series='[{"name":"Learners","values":[310,420,390]}]'></um-line-chart>
  <um-bar-chart label="Submissions by department" height="220" categories='["Computing","Design"]' series='[{"name":"Completed","values":[148,94]}]'></um-bar-chart>
  <um-donut-chart label="Course status share" items='[{"label":"Active","value":24},{"label":"Draft","value":7}]'></um-donut-chart>
</section>`,
    remixBody: `<Stat setup={{ tone: 'primary', variant: 'card' }} label="Active learners" value="1,240" trend="+8% vs prior week" direction="up" />
      <LineChart label="Weekly active learners" height={220} categories={['Mon', 'Tue', 'Wed']} series={[{ name: 'Learners', values: [310, 420, 390] }]} />
      <BarChart label="Submissions by department" height={220} categories={['Computing', 'Design']} series={[{ name: 'Completed', values: [148, 94] }]} />
      <DonutChart label="Course status share" items={[{ label: 'Active', value: 24 }, { label: 'Draft', value: 7 }]} />`,
    reactBody: `<Stat label="Active learners" value="1,240" trend="+8% vs prior week" direction="up" tone="primary" variant="card" />
      <LineChart label="Weekly active learners" height={220} categories={['Mon', 'Tue', 'Wed']} series={[{ name: 'Learners', values: [310, 420, 390] }]} />
      <BarChart label="Submissions by department" height={220} categories={['Computing', 'Design']} series={[{ name: 'Completed', values: [148, 94] }]} />
      <DonutChart label="Course status share" items={[{ label: 'Active', value: 24 }, { label: 'Draft', value: 7 }]} />`,
    vueBody: `<Stat label="Active learners" value="1,240" trend="+8% vs prior week" direction="up" tone="primary" variant="card" />
  <LineChart label="Weekly active learners" :height="220" :categories="['Mon', 'Tue', 'Wed']" :series="[{ name: 'Learners', values: [310, 420, 390] }]" />
  <DonutChart label="Course status share" :items="[{ label: 'Active', value: 24 }, { label: 'Draft', value: 7 }]" />`,
    svelteBody: `<Stat label="Active learners" value="1,240" trend="+8% vs prior week" direction="up" tone="primary" variant="card" />
<LineChart label="Weekly active learners" height={220} categories={['Mon', 'Tue', 'Wed']} series={[{ name: 'Learners', values: [310, 420, 390] }]} />
<DonutChart label="Course status share" items={[{ label: 'Active', value: 24 }, { label: 'Draft', value: 7 }]} />`,
    solidBody: `<Stat label="Active learners" value="1,240" trend="+8% vs prior week" direction="up" tone="primary" variant="card" />
      <LineChart label="Weekly active learners" height={220} categories={['Mon', 'Tue', 'Wed']} series={[{ name: 'Learners', values: [310, 420, 390] }]} />
      <DonutChart label="Course status share" items={[{ label: 'Active', value: 24 }, { label: 'Draft', value: 7 }]} />`,
    angularTemplate: `<um-stat label="Active learners" value="1,240" trend="+8% vs prior week" direction="up" tone="primary" variant="card" />
    <um-line-chart label="Weekly active learners" [height]="220" [categories]="['Mon', 'Tue', 'Wed']" [series]="[{ name: 'Learners', values: [310, 420, 390] }]" />
    <um-donut-chart label="Course status share" [items]="[{ label: 'Active', value: 24 }, { label: 'Draft', value: 7 }]" />`,
  },
  'screen-chat': {
    componentName: 'AssistantChatScreen',
    imports: ['Alert', 'Button', 'ChatMessage', 'ChatMessageList', 'CopyButton', 'EmptyState', 'Skeleton'],
    angularImports: ['UmAlert', 'UmButton', 'UmChatMessage', 'UmChatMessageList', 'UmCopyButton', 'UmEmptyState', 'UmSkeleton'],
    webMarkup: `<section aria-label="Knowledge assistant">
  <um-chat-message-list label="Handbook conversation">
    <um-chat-message author="You" side="end" time="10:12" status="read"><p>What is the policy for late lab submissions?</p></um-chat-message>
    <um-chat-message author="Handbook assistant" variant="plain" time="10:12"><p>Students receive two 48-hour grace tokens per semester.</p></um-chat-message>
  </um-chat-message-list>
</section>`,
    remixBody: `<ChatMessageList label="Handbook conversation">
        <ChatMessage author="Handbook assistant" variant="plain" time="10:12" sources={[{ title: 'Academic policy §4.2', url: 'https://northstar.example/handbook/late-work' }]}>
          <p>Students receive two 48-hour grace tokens per semester.</p>
        </ChatMessage>
      </ChatMessageList>`,
    reactBody: `<ChatMessageList label="Handbook conversation">
      <ChatMessage author="Handbook assistant" variant="plain" time="10:12" sources={[{ title: 'Academic policy §4.2', url: 'https://northstar.example/handbook/late-work' }]}>
        <p>Students receive two 48-hour grace tokens per semester.</p>
      </ChatMessage>
    </ChatMessageList>`,
    vueBody: `<ChatMessageList label="Handbook conversation">
    <ChatMessage author="Handbook assistant" variant="plain" time="10:12" :sources="[{ title: 'Academic policy §4.2', url: 'https://northstar.example/handbook/late-work' }]">
      <p>Students receive two 48-hour grace tokens per semester.</p>
    </ChatMessage>
  </ChatMessageList>`,
    svelteBody: `<ChatMessageList label="Handbook conversation">
  <ChatMessage author="Handbook assistant" variant="plain" time="10:12" sources={[{ title: 'Academic policy §4.2', url: 'https://northstar.example/handbook/late-work' }]}>
    <p>Students receive two 48-hour grace tokens per semester.</p>
  </ChatMessage>
</ChatMessageList>`,
    solidBody: `<ChatMessageList label="Handbook conversation">
      <ChatMessage author="Handbook assistant" variant="plain" time="10:12" sources={[{ title: 'Academic policy §4.2', url: 'https://northstar.example/handbook/late-work' }]}>
        <p>Students receive two 48-hour grace tokens per semester.</p>
      </ChatMessage>
    </ChatMessageList>`,
    angularTemplate: `<um-chat-message-list label="Handbook conversation">
      <um-chat-message author="Handbook assistant" variant="plain" time="10:12" [sources]="[{ title: 'Academic policy §4.2', url: 'https://northstar.example/handbook/late-work' }]">
        <p>Students receive two 48-hour grace tokens per semester.</p>
      </um-chat-message>
    </um-chat-message-list>`,
  },
  'screen-files': {
    componentName: 'FileManagerScreen',
    imports: ['Alert', 'Button', 'Chip', 'EmptyState', 'KeyValue', 'KeyValueItem', 'Skeleton', 'TreeView', 'Upload'],
    angularImports: ['UmAlert', 'UmButton', 'UmChip', 'UmEmptyState', 'UmKeyValue', 'UmKeyValueItem', 'UmSkeleton', 'UmTreeView', 'UmUpload'],
    webMarkup: `<section aria-label="Course file manager">
  <um-tree-view label="Folders" selection-mode="single"></um-tree-view>
  <um-upload label="Add files to folder" hint="Files stay in browser memory only." multiple></um-upload>
</section>`,
    remixBody: `<TreeView label="Folders" selectionMode="single" items={[{ value: 'root', label: 'Spring 2026', children: [{ value: 'syllabi', label: 'Syllabi' }] }]} expandedKeys={['root']} />
      <Upload label="Add files to folder" hint="Files stay in browser memory only." multiple />`,
    reactBody: `<TreeView label="Folders" selectionMode="single" items={[{ value: 'root', label: 'Spring 2026', children: [{ value: 'syllabi', label: 'Syllabi' }] }]} expandedKeys={['root']} />
      <Upload label="Add files to folder" hint="Files stay in browser memory only." multiple />`,
    vueBody: `<TreeView label="Folders" selection-mode="single" :items="[{ value: 'root', label: 'Spring 2026', children: [{ value: 'syllabi', label: 'Syllabi' }] }]" :expanded-keys="['root']" />
  <Upload label="Add files to folder" hint="Files stay in browser memory only." multiple />`,
    svelteBody: `<TreeView label="Folders" selectionMode="single" items={[{ value: 'root', label: 'Spring 2026', children: [{ value: 'syllabi', label: 'Syllabi' }] }]} expandedKeys={['root']} />
<Upload label="Add files to folder" hint="Files stay in browser memory only." multiple />`,
    solidBody: `<TreeView label="Folders" selectionMode="single" items={[{ value: 'root', label: 'Spring 2026', children: [{ value: 'syllabi', label: 'Syllabi' }] }]} expandedKeys={['root']} />
      <Upload label="Add files to folder" hint="Files stay in browser memory only." multiple />`,
    angularTemplate: `<um-tree-view label="Folders" selectionMode="single" [items]="[{ value: 'root', label: 'Spring 2026', children: [{ value: 'syllabi', label: 'Syllabi' }] }]" [expandedKeys]="['root']" />
    <um-upload label="Add files to folder" hint="Files stay in browser memory only." [multiple]="true" />`,
  },
  'screen-notifications': {
    componentName: 'NotificationSettingsScreen',
    imports: ['Alert', 'Button', 'EmptyState', 'Skeleton', 'Switch'],
    angularImports: ['UmAlert', 'UmButton', 'UmEmptyState', 'UmSkeleton', 'UmSwitch'],
    webMarkup: `<section aria-label="Notification settings">
  <um-switch color="warning">Pause all non-security notifications</um-switch>
  <um-switch checked color="primary" aria-label="Approval requests — Email"></um-switch>
  <um-button color="primary" size="sm">Save preferences</um-button>
</section>`,
    remixBody: `<Switch setup={{ color: 'warning' }}>Pause all non-security notifications</Switch>
      <Switch setup={{ color: 'primary', size: 'sm' }} defaultChecked aria-label="Approval requests — Email" />
      <Button setup={{ color: 'primary', size: 'sm' }}>Save preferences</Button>`,
    reactBody: `<Switch color="warning">Pause all non-security notifications</Switch>
      <Switch color="primary" size="sm" defaultChecked aria-label="Approval requests — Email" />
      <Button color="primary" size="sm">Save preferences</Button>`,
    vueBody: `<Switch color="warning">Pause all non-security notifications</Switch>
  <Switch color="primary" size="sm" :model-value="true" aria-label="Approval requests — Email" />
  <Button color="primary" size="sm">Save preferences</Button>`,
    svelteBody: `<Switch color="warning">Pause all non-security notifications</Switch>
<Switch color="primary" size="sm" defaultChecked ariaLabel="Approval requests — Email" />
<Button color="primary" size="sm">Save preferences</Button>`,
    solidBody: `<Switch color="warning">Pause all non-security notifications</Switch>
      <Switch color="primary" size="sm" defaultChecked aria-label="Approval requests — Email" />
      <Button color="primary" size="sm">Save preferences</Button>`,
    angularTemplate: `<um-switch color="warning">Pause all non-security notifications</um-switch>
    <um-switch color="primary" size="sm" [checked]="true" ariaLabel="Approval requests — Email" />
    <um-btn color="primary" size="sm">Save preferences</um-btn>`,
  },
  'screen-audit-log': {
    componentName: 'AuditLogScreen',
    imports: ['Alert', 'Button', 'Chip', 'CopyButton', 'EmptyState', 'KeyValue', 'KeyValueItem', 'Skeleton'],
    angularImports: ['UmAlert', 'UmButton', 'UmChip', 'UmCopyButton', 'UmEmptyState', 'UmKeyValue', 'UmKeyValueItem', 'UmSkeleton'],
    webMarkup: `<section aria-label="Audit log">
  <um-copy-button text="id,actor,action&#10;au-1,Olena Marchenko,Updated 2FA policy" label="Copy CSV" copied-label="Copied" size="sm" variant="flat" color="primary"></um-copy-button>
  <um-key-value divided><um-key-value-item label="Resource">workspace/security</um-key-value-item></um-key-value>
</section>`,
    remixBody: `<CopyButton text="id,actor,action\nau-1,Olena Marchenko,Updated 2FA policy" label="Copy CSV" copiedLabel="Copied" setup={{ size: 'sm', variant: 'flat', color: 'primary' }} />
      <KeyValue divided><KeyValueItem label="Resource">workspace/security</KeyValueItem></KeyValue>`,
    reactBody: `<CopyButton text="id,actor,action\nau-1,Olena Marchenko,Updated 2FA policy" label="Copy CSV" copiedLabel="Copied" size="sm" variant="flat" color="primary" />
      <KeyValue divided><KeyValueItem label="Resource">workspace/security</KeyValueItem></KeyValue>`,
    vueBody: `<CopyButton text="id,actor,action\nau-1,Olena Marchenko,Updated 2FA policy" label="Copy CSV" copied-label="Copied" size="sm" variant="flat" color="primary" />
  <KeyValue divided><KeyValueItem label="Resource">workspace/security</KeyValueItem></KeyValue>`,
    svelteBody: `<CopyButton text="id,actor,action\nau-1,Olena Marchenko,Updated 2FA policy" label="Copy CSV" copiedLabel="Copied" size="sm" variant="flat" color="primary" />
<KeyValue divided><KeyValueItem label="Resource">workspace/security</KeyValueItem></KeyValue>`,
    solidBody: `<CopyButton text="id,actor,action\nau-1,Olena Marchenko,Updated 2FA policy" label="Copy CSV" copiedLabel="Copied" size="sm" variant="flat" color="primary" />
      <KeyValue divided><KeyValueItem label="Resource">workspace/security</KeyValueItem></KeyValue>`,
    angularTemplate: `<um-copy-button text="id,actor,action\nau-1,Olena Marchenko,Updated 2FA policy" label="Copy CSV" copiedLabel="Copied" size="sm" variant="flat" color="primary" />
    <dl um-key-value [divided]="true"><div um-key-value-item label="Resource">workspace/security</div></dl>`,
  },
  'screen-report': {
    componentName: 'PrintableReportScreen',
    imports: ['Alert', 'BarChart', 'Button', 'EmptyState', 'Skeleton', 'Stat'],
    angularImports: ['UmAlert', 'UmBarChart', 'UmButton', 'UmEmptyState', 'UmSkeleton', 'UmStat'],
    webMarkup: `<article class="report-sheet" aria-label="Quarterly teaching report">
  <um-button class="no-print" color="primary" size="sm" onclick="window.print()">Print report</um-button>
  <um-stat label="Enrolled learners" value="1,420" variant="card" tone="primary"></um-stat>
  <um-bar-chart label="Learners by department" height="200" categories='["Computing","Design"]' series='[{"name":"Learners","values":[540,310]}]'></um-bar-chart>
</article>`,
    remixBody: `<Button setup={{ color: 'primary', size: 'sm' }} mix={on('click', () => window.print())}>Print report</Button>
      <Stat setup={{ variant: 'card', tone: 'primary' }} label="Enrolled learners" value="1,420" />
      <BarChart label="Learners by department" height={200} categories={['Computing', 'Design']} series={[{ name: 'Learners', values: [540, 310] }]} />`,
    reactBody: `<Button color="primary" size="sm" onClick={() => window.print()}>Print report</Button>
      <Stat label="Enrolled learners" value="1,420" variant="card" tone="primary" />
      <BarChart label="Learners by department" height={200} categories={['Computing', 'Design']} series={[{ name: 'Learners', values: [540, 310] }]} />`,
    vueBody: `<Button color="primary" size="sm" @click="printReport">Print report</Button>
  <Stat label="Enrolled learners" value="1,420" variant="card" tone="primary" />
  <BarChart label="Learners by department" :height="200" :categories="['Computing', 'Design']" :series="[{ name: 'Learners', values: [540, 310] }]" />`,
    svelteBody: `<Button color="primary" size="sm" onclick={() => window.print()}>Print report</Button>
<Stat label="Enrolled learners" value="1,420" variant="card" tone="primary" />
<BarChart label="Learners by department" height={200} categories={['Computing', 'Design']} series={[{ name: 'Learners', values: [540, 310] }]} />`,
    solidBody: `<Button color="primary" size="sm" onClick={() => window.print()}>Print report</Button>
      <Stat label="Enrolled learners" value="1,420" variant="card" tone="primary" />
      <BarChart label="Learners by department" height={200} categories={['Computing', 'Design']} series={[{ name: 'Learners', values: [540, 310] }]} />`,
    angularTemplate: `<um-btn color="primary" size="sm" (click)="printReport()">Print report</um-btn>
    <um-stat label="Enrolled learners" value="1,420" variant="card" tone="primary" />
    <um-bar-chart label="Learners by department" [height]="200" [categories]="['Computing', 'Design']" [series]="[{ name: 'Learners', values: [540, 310] }]" />`,
  },
  'screen-onboarding': {
    componentName: 'OnboardingChecklistScreen',
    imports: ['Alert', 'Button', 'Checkbox', 'Chip', 'EmptyState', 'Progress', 'Skeleton'],
    angularImports: ['UmAlert', 'UmButton', 'UmCheckbox', 'UmChip', 'UmEmptyState', 'UmProgress', 'UmSkeleton'],
    webMarkup: `<section aria-label="First-steps checklist">
  <um-progress value="25" color="primary" label="1 of 4 steps completed" show-value-label></um-progress>
  <um-checkbox checked color="success" line-through>Confirm workspace profile</um-checkbox>
  <um-checkbox color="success" line-through>Invite your teaching team</um-checkbox>
</section>`,
    remixBody: `<Progress setup={{ color: 'primary' }} showValueLabel value={25} label="1 of 4 steps completed" />
      <Checkbox setup={{ color: 'success', lineThrough: true }} defaultChecked>Confirm workspace profile</Checkbox>`,
    reactBody: `<Progress value={25} color="primary" label="1 of 4 steps completed" showValueLabel />
      <Checkbox color="success" lineThrough defaultChecked>Confirm workspace profile</Checkbox>`,
    vueBody: `<Progress :value="25" color="primary" label="1 of 4 steps completed" show-value-label />
  <Checkbox color="success" line-through :model-value="true">Confirm workspace profile</Checkbox>`,
    svelteBody: `<Progress value={25} color="primary" label="1 of 4 steps completed" showValueLabel />
<Checkbox color="success" lineThrough defaultChecked>Confirm workspace profile</Checkbox>`,
    solidBody: `<Progress value={25} color="primary" label="1 of 4 steps completed" showValueLabel />
      <Checkbox color="success" lineThrough defaultChecked>Confirm workspace profile</Checkbox>`,
    angularTemplate: `<um-progress [value]="25" color="primary" label="1 of 4 steps completed" [showValueLabel]="true" />
    <um-checkbox color="success" [lineThrough]="true" [checked]="true">Confirm workspace profile</um-checkbox>`,
  },
}

const guideCache = new Map<ReadyScreenSlug, Record<FrameworkId, ParsedFrameworkGuide>>()

export function getReadyScreenGuide(slug: string): Record<FrameworkId, ParsedFrameworkGuide> | null {
  if (!isReadyScreenSlug(slug)) return null
  const cached = guideCache.get(slug)
  if (cached) return cached

  const meta = getReadyScreenMeta(slug)
  const bp = BLUEPRINTS[slug]
  const named = bp.imports.join(', ')
  const angularNamed = bp.angularImports.join(', ')

  const built: Record<FrameworkId, ParsedFrameworkGuide> = {
    web: {
      framework: 'web',
      language: 'html',
      code: `<script type="module">
import '@umstack/web'
</script>

<!-- ${meta.name}: supports ready, empty (<um-empty-state>), loading (<um-skeleton>), and error (<um-alert>) states. -->
${bp.webMarkup}`,
      imports: ["import '@umstack/web'"],
      fallback: false,
      registerWeb: false,
      vueCustomElement: false,
    },
    remix: {
      framework: 'remix',
      language: 'tsx',
      code: `import { on, type Handle } from '@remix-run/component'
import '@umstack/core/css'
import { ${named} } from '@umstack/remix'

export function ${bp.componentName}(handle: Handle<{ state?: 'ready' | 'empty' | 'loading' | 'error' }>) {
  let status = ''
  return ({ state = 'ready' } = {}) => {
    if (state === 'loading') return <Skeleton />
    if (state === 'error') return <Alert setup={{ color: 'danger', variant: 'flat' }} title="Could not load screen">Retry to restore sample data.</Alert>
    if (state === 'empty') return <EmptyState title="Nothing here yet" description="Load sample data to get started." />
    return (
      <section aria-label="${meta.name}">
        ${bp.remixBody}
        {status ? <Alert setup={{ color: 'success', variant: 'flat' }}>{status}</Alert> : null}
      </section>
    )
  }
}`,
      imports: [
        "import { on, type Handle } from '@remix-run/component'",
        "import '@umstack/core/css'",
        `import { ${named} } from '@umstack/remix'`,
      ],
      fallback: false,
      registerWeb: false,
      vueCustomElement: false,
    },
    react: {
      framework: 'react',
      language: 'tsx',
      code: `import { useState } from 'react'
import '@umstack/core/css'
import { ${named} } from '@umstack/react'

export function ${bp.componentName}({ state = 'ready' }: { state?: 'ready' | 'empty' | 'loading' | 'error' }) {
  const [status, setStatus] = useState('')
  if (state === 'loading') return <Skeleton />
  if (state === 'error') return <Alert color="danger" variant="flat" title="Could not load screen">Retry to restore sample data.</Alert>
  if (state === 'empty') return <EmptyState title="Nothing here yet" description="Load sample data to get started." />
  return (
    <section aria-label="${meta.name}">
      ${bp.reactBody}
      {status && <Alert color="success" variant="flat">{status}</Alert>}
    </section>
  )
}`,
      imports: [
        "import { useState } from 'react'",
        "import '@umstack/core/css'",
        `import { ${named} } from '@umstack/react'`,
      ],
      fallback: false,
      registerWeb: false,
      vueCustomElement: false,
    },
    vue: {
      framework: 'vue',
      language: 'vue',
      code: `<script setup lang="ts">
import { ref } from 'vue'
import '@umstack/core/css'
import { ${named} } from '@umstack/vue'

const props = withDefaults(defineProps<{ state?: 'ready' | 'empty' | 'loading' | 'error' }>(), { state: 'ready' })
const status = ref('')
const printReport = () => window.print()
</script>

<template>
  <Skeleton v-if="props.state === 'loading'" />
  <Alert v-else-if="props.state === 'error'" color="danger" variant="flat" title="Could not load screen">Retry to restore sample data.</Alert>
  <EmptyState v-else-if="props.state === 'empty'" title="Nothing here yet" description="Load sample data to get started." />
  <section v-else aria-label="${meta.name}">
    ${bp.vueBody}
    <Alert v-if="status" color="success" variant="flat">{{ status }}</Alert>
  </section>
</template>`,
      imports: [
        "import { ref } from 'vue'",
        "import '@umstack/core/css'",
        `import { ${named} } from '@umstack/vue'`,
      ],
      fallback: false,
      registerWeb: false,
      vueCustomElement: false,
    },
    svelte: {
      framework: 'svelte',
      language: 'svelte',
      code: `<script lang="ts">
  import '@umstack/core/css'
  import { ${named} } from '@umstack/svelte'

  let { state = 'ready' }: { state?: 'ready' | 'empty' | 'loading' | 'error' } = $props()
  let status = $state('')
</script>

{#if state === 'loading'}
  <Skeleton />
{:else if state === 'error'}
  <Alert color="danger" variant="flat" title="Could not load screen">Retry to restore sample data.</Alert>
{:else if state === 'empty'}
  <EmptyState title="Nothing here yet" description="Load sample data to get started." />
{:else}
  <section aria-label="${meta.name}">
    ${bp.svelteBody}
    {#if status}<Alert color="success" variant="flat">{status}</Alert>{/if}
  </section>
{/if}`,
      imports: [
        "import '@umstack/core/css'",
        `import { ${named} } from '@umstack/svelte'`,
      ],
      fallback: false,
      registerWeb: false,
      vueCustomElement: false,
    },
    solid: {
      framework: 'solid',
      language: 'tsx',
      code: `import { createSignal, Match, Show, Switch } from 'solid-js'
import '@umstack/core/css'
import { ${named} } from '@umstack/solid'

export function ${bp.componentName}(props: { state?: 'ready' | 'empty' | 'loading' | 'error' }) {
  const [status, setStatus] = createSignal('')
  return (
    <Switch fallback={
      <section aria-label="${meta.name}">
        ${bp.solidBody}
        <Show when={status()}><Alert color="success" variant="flat">{status()}</Alert></Show>
      </section>
    }>
      <Match when={props.state === 'loading'}><Skeleton /></Match>
      <Match when={props.state === 'error'}><Alert color="danger" variant="flat" title="Could not load screen">Retry to restore sample data.</Alert></Match>
      <Match when={props.state === 'empty'}><EmptyState title="Nothing here yet" description="Load sample data to get started." /></Match>
    </Switch>
  )
}`,
      imports: [
        "import { createSignal, Match, Show, Switch } from 'solid-js'",
        "import '@umstack/core/css'",
        `import { ${named} } from '@umstack/solid'`,
      ],
      fallback: false,
      registerWeb: false,
      vueCustomElement: false,
    },
    angular: {
      framework: 'angular',
      language: 'ts',
      code: `import { Component, input, signal } from '@angular/core'
import '@umstack/core/css'
import { ${angularNamed} } from '@umstack/angular'

@Component({
  selector: 'app-${slug}',
  standalone: true,
  imports: [${angularNamed}],
  template: \`
    @if (state() === 'loading') {
      <um-skeleton />
    } @else if (state() === 'error') {
      <um-alert color="danger" variant="flat" title="Could not load screen">Retry to restore sample data.</um-alert>
    } @else if (state() === 'empty') {
      <um-empty-state title="Nothing here yet" description="Load sample data to get started." />
    } @else {
      <section aria-label="${meta.name}">
        ${bp.angularTemplate}
      </section>
    }
  \`,
})
export class ${bp.componentName} {
  readonly state = input<'ready' | 'empty' | 'loading' | 'error'>('ready')
  readonly status = signal('')
  onSubmit(event: Event) { event.preventDefault(); this.status.set('Saved locally.') }
  printReport() { window.print() }
}`,
      imports: [
        "import { Component, input, signal } from '@angular/core'",
        "import '@umstack/core/css'",
        `import { ${angularNamed} } from '@umstack/angular'`,
      ],
      fallback: false,
      registerWeb: false,
      vueCustomElement: false,
    },
  }

  guideCache.set(slug, built)
  return built
}
