import { TagInput } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

export default {
  react: () => (
    <Pair>
      <TagInput label="Invite emails" type="email" defaultValue={['anna@edu.ua', 'bohdan@edu.ua']} placeholder="Add email" required />
      <TagInput label="Bordered" variant="bordered" color="primary" defaultValue={['algebra', 'physics']} />
      <TagInput label="Invalid" variant="bordered" defaultValue={['anna@edu.ua']} errorMessage='"bad" is not a valid email address.' />
      <TagInput label="Disabled" variant="bordered" defaultValue={['locked@edu.ua']} disabled />
    </Pair>
  ),
  web: pair(
    `<um-tag-input label="Invite emails" type="email" default-value='["anna@edu.ua","bohdan@edu.ua"]' placeholder="Add email" required></um-tag-input>`,
    `<um-tag-input label="Bordered" variant="bordered" color="primary" default-value='["algebra","physics"]'></um-tag-input>`,
    `<um-tag-input label="Invalid" variant="bordered" default-value='["anna@edu.ua"]' error-message='"bad" is not a valid email address.'></um-tag-input>`,
    `<um-tag-input label="Disabled" variant="bordered" default-value='["locked@edu.ua"]' disabled></um-tag-input>`,
  ),
} satisfies Scene
