import { countText, type LoadScreen, type ScreenLocale } from '../screen'

export type MemberRole = 'owner' | 'editor' | 'viewer'

export interface Member {
  id: string
  name: string
  email: string
  role: MemberRole
}

export interface Invitation {
  id: string
  email: string
  role: MemberRole
  date: string
}

export interface MembersData {
  members: Member[]
  invitations: Invitation[]
}

export interface MembersState extends MembersData {
  email: string
  role: MemberRole
  error: string
  message: string
  /** The lists before the last removal. */
  undo?: MembersData
}

export const membersTexts = {
  en: {
    title: 'Members',
    subtitle: 'People who can work on this course.',
    emptyTitle: 'Nobody is here yet',
    emptyText: 'Members appear after the course is created.',
    invite: 'Invite a person',
    email: 'Email',
    role: 'Role',
    send: 'Send the invitation',
    roles: [{ value: 'owner', label: 'Owner' }, { value: 'editor', label: 'Editor' }, { value: 'viewer', label: 'Viewer' }],
    members: 'Members',
    invitations: 'Waiting for an answer',
    noInvitations: 'There are no open invitations.',
    invited: (date: string) => `Invited on ${date}`,
    roleOf: (name: string) => `Role: ${name}`,
    remove: 'Remove',
    removeOf: (name: string) => `Remove ${name}`,
    revoke: 'Cancel',
    revokeOf: (email: string) => `Cancel the invitation of ${email}`,
    undo: 'Undo',
    errors: { email: 'Enter an email such as name@example.com.', member: 'This person is already a member.', invited: 'This person already has an invitation.' },
    sent: (email: string) => `The invitation for ${email} was sent.`,
    roleChanged: (name: string) => `The role was changed: ${name}.`,
    removed: (name: string) => `${name} was removed.`,
    revoked: (email: string) => `The invitation of ${email} was cancelled.`,
    restored: 'The last removal was undone.',
    lastOwner: 'A course needs at least one owner. Give this role to somebody else first.',
  },
  uk: {
    title: 'Учасники',
    subtitle: 'Люди, які працюють над цим курсом.',
    emptyTitle: 'Тут ще нікого немає',
    emptyText: 'Учасники з’являться після створення курсу.',
    invite: 'Запросити людину',
    email: 'Електронна пошта',
    role: 'Роль',
    send: 'Надіслати запрошення',
    roles: [{ value: 'owner', label: 'Власник' }, { value: 'editor', label: 'Редактор' }, { value: 'viewer', label: 'Читач' }],
    members: 'Учасники',
    invitations: 'Очікують на відповідь',
    noInvitations: 'Відкритих запрошень немає.',
    invited: (date: string) => `Запрошено ${date}`,
    roleOf: (name: string) => `Роль: ${name}`,
    remove: 'Вилучити',
    removeOf: (name: string) => `Вилучити: ${name}`,
    revoke: 'Скасувати',
    revokeOf: (email: string) => `Скасувати запрошення для ${email}`,
    undo: 'Повернути',
    errors: { email: 'Введіть адресу на зразок name@example.com.', member: 'Ця людина вже є учасником.', invited: 'Цій людині вже надіслано запрошення.' },
    sent: (email: string) => `Запрошення для ${email} надіслано.`,
    roleChanged: (name: string) => `Роль змінено: ${name}.`,
    removed: (name: string) => `Учасника вилучено: ${name}.`,
    revoked: (email: string) => `Запрошення для ${email} скасовано.`,
    restored: 'Останнє вилучення скасовано.',
    lastOwner: 'Курс повинен мати хоча б одного власника. Спочатку передайте цю роль іншій людині.',
  },
} satisfies Record<ScreenLocale, object>

export const loadMembers: LoadScreen<MembersData> = async locale => {
  const uk = locale === 'uk'
  return {
    status: 'ready',
    data: {
      members: [
        { id: 'm1', name: uk ? 'Олена Коваль' : 'Olena Koval', email: 'olena@example.com', role: 'owner' },
        { id: 'm2', name: uk ? 'Марко Левченко' : 'Marko Levchenko', email: 'marko@example.com', role: 'editor' },
        { id: 'm3', name: uk ? 'Ірина Бондар' : 'Iryna Bondar', email: 'iryna@example.com', role: 'viewer' },
      ],
      invitations: [{ id: 'i1', email: 'taras@example.com', role: 'editor', date: '2026-12-21T10:00:00Z' }],
    },
  }
}

export function startMembers({ members, invitations }: MembersData = { members: [], invitations: [] }): MembersState {
  return { members, invitations, email: '', role: 'viewer', error: '', message: '' }
}

export function membersCount(state: MembersState, locale: ScreenLocale): string {
  return countText(locale, state.members.length, locale === 'uk'
    ? { one: 'учасник', few: 'учасники', many: 'учасників', other: 'учасника' }
    : { one: 'member', other: 'members' })
}

export function changeInvitation(state: MembersState, change: { email?: string; role?: string }): MembersState {
  return { ...state, ...change as Partial<MembersState>, error: 'email' in change ? '' : state.error }
}

export function sendInvitation(state: MembersState, locale: ScreenLocale, now = new Date()): MembersState {
  const texts = membersTexts[locale]
  const email = state.email.trim().toLowerCase()
  const error = !/^\S+@\S+\.\S+$/.test(email) ? texts.errors.email
    : state.members.some(member => member.email === email) ? texts.errors.member
      : state.invitations.some(invitation => invitation.email === email) ? texts.errors.invited : ''
  if (error) return { ...state, error, message: '' }
  const invitation = { id: `i-${email}`, email, role: state.role, date: now.toISOString() }
  return { ...state, invitations: [invitation, ...state.invitations], email: '', role: 'viewer', error: '', message: texts.sent(email), undo: undefined }
}

const isLastOwner = (state: MembersState, id: string) =>
  state.members.every(member => (member.role === 'owner') === (member.id === id))

export function changeRole(state: MembersState, id: string, role: string, locale: ScreenLocale): MembersState {
  const texts = membersTexts[locale]
  const member = state.members.find(item => item.id === id)
  if (!member || member.role === role) return state
  if (isLastOwner(state, id)) return { ...state, message: texts.lastOwner }
  return {
    ...state,
    members: state.members.map(item => item.id === id ? { ...item, role: role as MemberRole } : item),
    message: texts.roleChanged(member.name),
    undo: undefined,
  }
}

/** Removes a member or an invitation. `undoRemoval` brings it back. */
export function removeFromMembers(state: MembersState, id: string, locale: ScreenLocale): MembersState {
  const texts = membersTexts[locale]
  if (isLastOwner(state, id)) return { ...state, message: texts.lastOwner }
  const member = state.members.find(item => item.id === id)
  const invitation = state.invitations.find(item => item.id === id)
  if (!member && !invitation) return state
  return {
    ...state,
    members: state.members.filter(item => item.id !== id),
    invitations: state.invitations.filter(item => item.id !== id),
    message: member ? texts.removed(member.name) : texts.revoked(invitation!.email),
    undo: { members: state.members, invitations: state.invitations },
  }
}

export function undoRemoval(state: MembersState, locale: ScreenLocale): MembersState {
  if (!state.undo) return state
  return { ...state, ...state.undo, undo: undefined, message: membersTexts[locale].restored }
}
