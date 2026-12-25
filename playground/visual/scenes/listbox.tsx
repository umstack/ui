import { Listbox, ListboxItem, ListboxSection } from '@umstack/react'
import type { Scene } from '../scene'

export default {
  react: () => (
    <Listbox label="Course" selectionMode="single" defaultSelectedKeys={['algebra']} disabledKeys={['physics']}>
      <ListboxSection title="Mathematics">
        <ListboxItem value="algebra">Algebra</ListboxItem>
        <ListboxItem value="geometry">Geometry</ListboxItem>
      </ListboxSection>
      <ListboxSection title="Science">
        <ListboxItem value="physics">Physics</ListboxItem>
      </ListboxSection>
    </Listbox>
  ),
  web: `
    <um-listbox label="Course" selection-mode="single" default-selected-keys='["algebra"]' disabled-keys='["physics"]'>
      <um-listbox-section title="Mathematics">
        <um-listbox-item value="algebra">Algebra</um-listbox-item>
        <um-listbox-item value="geometry">Geometry</um-listbox-item>
      </um-listbox-section>
      <um-listbox-section title="Science">
        <um-listbox-item value="physics">Physics</um-listbox-item>
      </um-listbox-section>
    </um-listbox>`,
  angular: async () => {
    const { UmListbox, UmListboxItem, UmListboxSection } = await import('@umstack/angular')
    return {
      imports: [UmListbox, UmListboxItem, UmListboxSection],
      template: `
        <um-listbox label="Course" selectionMode="single" [defaultSelectedKeys]="['algebra']" [disabledKeys]="['physics']">
          <um-listbox-section title="Mathematics">
            <um-listbox-item value="algebra">Algebra</um-listbox-item>
            <um-listbox-item value="geometry">Geometry</um-listbox-item>
          </um-listbox-section>
          <um-listbox-section title="Science">
            <um-listbox-item value="physics">Physics</um-listbox-item>
          </um-listbox-section>
        </um-listbox>`,
    }
  },
} satisfies Scene
