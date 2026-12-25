import { Avatar, AvatarGroup } from '@umstack/react'
import { colors, each, type Scene } from '../scene'

const avatars = each(colors, color => `<um-avatar name="${color}" color="${color}"></um-avatar>`)

export default {
  own: ['angular'],
  react: () => <AvatarGroup max={3}>{colors.map(color => <Avatar key={color} name={color} color={color} />)}</AvatarGroup>,
  web: `<um-avatar-group max="3">${avatars}</um-avatar-group>`,
  angular: async () => {
    const { UmAvatar, UmAvatarGroup } = await import('@umstack/angular')
    return { imports: [UmAvatar, UmAvatarGroup], template: `<um-avatar-group [max]="3">${avatars}</um-avatar-group>` }
  },
} satisfies Scene
