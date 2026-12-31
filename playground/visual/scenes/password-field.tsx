import { createPasswordRules } from '@umstack/core'
import { PasswordField } from '@umstack/react'
import { Pair, pair, type Scene } from '../scene'

const rules = createPasswordRules({ minLength: 12, disallowEdgeSpaces: true })

export default {
  react: () => (
    <Pair>
      <PasswordField label="New password" purpose="new-password" rules={rules} defaultValue="short" required />
      <PasswordField label="Bordered" variant="bordered" purpose="current-password" defaultValue="correct-horse-battery" />
      <PasswordField label="Disabled" variant="bordered" defaultValue="secret123456" disabled />
    </Pair>
  ),
  web: pair(
    '<um-password-field label="New password" purpose="new-password" default-value="short" required></um-password-field>',
    '<um-password-field label="Bordered" variant="bordered" purpose="current-password" default-value="correct-horse-battery"></um-password-field>',
    '<um-password-field label="Disabled" variant="bordered" default-value="secret123456" disabled></um-password-field>',
  ),
} satisfies Scene
