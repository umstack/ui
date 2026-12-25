import { SearchInput } from '@umstack/react'
import { pair, Pair, type Scene } from '../scene'

export default {
  own: ['web'],
  react: () => (
    <Pair>
      <SearchInput label="Empty" placeholder="Course title" />
      <SearchInput label="Filled" defaultValue="Algebra" clearable />
      <SearchInput label="Invalid" defaultValue="?" errorMessage="Use letters" />
      <SearchInput label="Disabled" defaultValue="Algebra" disabled />
    </Pair>
  ),
  web: pair(
    '<um-search-input label="Empty" placeholder="Course title"></um-search-input>',
    '<um-search-input label="Filled" default-value="Algebra" clearable></um-search-input>',
    '<um-search-input label="Invalid" default-value="?" error-message="Use letters"></um-search-input>',
    '<um-search-input label="Disabled" default-value="Algebra" disabled></um-search-input>',
  ),
} satisfies Scene
