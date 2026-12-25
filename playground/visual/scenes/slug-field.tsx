import { SlugField } from '@umstack/react'
import { Pair, pair, type Scene } from '../scene'

export default {
  react: () => (
    <Pair>
      <SlugField name="slug" label="Course URL" prefix="https://courses.edu.ua/" source="Вступ до алгебри" required />
      <SlugField name="manual" label="Manual slug" variant="bordered" prefix="https://courses.edu.ua/" defaultValue="custom-course" source="Вступ до алгебри" />
      <SlugField name="disabled" label="Disabled" variant="bordered" prefix="https://courses.edu.ua/" defaultValue="locked-slug" disabled />
    </Pair>
  ),
  web: pair(
    '<um-slug-field name="slug" label="Course URL" prefix="https://courses.edu.ua/" source="Вступ до алгебри" required></um-slug-field>',
    '<um-slug-field name="manual" label="Manual slug" variant="bordered" prefix="https://courses.edu.ua/" default-value="custom-course" source="Вступ до алгебри"></um-slug-field>',
    '<um-slug-field name="disabled" label="Disabled" variant="bordered" prefix="https://courses.edu.ua/" default-value="locked-slug" disabled></um-slug-field>',
  ),
} satisfies Scene
