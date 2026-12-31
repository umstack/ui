import type { UmTreeSelect } from '@umstack/web'
import { createGroupLoader, facultyTree } from './catalog-example-data'
import { grid, section, showcase } from './showcase'

export function treeSelectPreview(c: HTMLElement) {
  const VARIANTS = ['flat', 'bordered', 'faded', 'underlined'] as const

  c.innerHTML = showcase(
    section('Native form', `<um-form><um-tree-select label="Who sees the course" name="audience" selection-mode="multiple" searchable clearable required full-width
        description="Tick a faculty to include everyone in it. Law loads when it opens, and its first attempt fails on purpose." default-selected-keys='["algebra"]'></um-tree-select>
      <um-button type="submit">Save audience</um-button><um-button type="reset">Reset audience</um-button></um-form>
      <output aria-live="polite">No submission</output>`),
    section('One choice', `<um-tree-select label="Your group" searchable clearable placeholder="Choose a group" style="inline-size:min(100%,20rem)"></um-tree-select>
      <output aria-live="polite">Nothing chosen</output>`),
    section('Independent choices', `<um-tree-select label="Responsible units" selection-mode="multiple" independent-selection default-selected-keys='["science","ma-11"]' style="inline-size:min(100%,20rem)"></um-tree-select>
      <output aria-live="polite">A parent and its children are ticked separately.</output>`),
    section('Ukrainian, a value that is not loaded yet', '<div lang="uk"><um-tree-select data-uk label="Підрозділ" selection-mode="multiple" searchable clearable placeholder="Оберіть підрозділ" default-selected-keys=\'["law-21"]\' style="inline-size:min(100%,20rem)"></um-tree-select></div>'),
    section('Right to left', '<div dir="rtl" style="inline-size:min(100%,20rem)"><um-tree-select label="Groups" selection-mode="multiple" searchable clearable default-selected-keys=\'["algebra"]\'></um-tree-select></div>'),
    section('Variants', grid(
      VARIANTS.map(variant => `<um-tree-select variant="${variant}" label="${variant}"></um-tree-select>`).join('')
    )),
    section('Sizes', grid([
      '<um-tree-select variant="bordered" size="sm" label="Small"></um-tree-select>',
      '<um-tree-select variant="bordered" size="md" label="Medium"></um-tree-select>',
      '<um-tree-select variant="bordered" size="lg" label="Large"></um-tree-select>',
    ].join(''))),
    section('States', grid([
      '<um-tree-select variant="bordered" label="With error" default-selected-keys=\'["arts"]\' error-message="This faculty is closed for enrollment. Choose another one"></um-tree-select>',
      '<um-tree-select variant="bordered" label="Disabled" default-selected-keys=\'["arts"]\' disabled></um-tree-select>',
      '<um-tree-select variant="bordered" label="Read only" default-selected-keys=\'["arts"]\' readonly></um-tree-select>',
    ].join(''))),
    section('Remix', '<div id="remix-tree-select-demo"></div>'),
  )

  for (const field of c.querySelectorAll<UmTreeSelect>('um-tree-select')) {
    field.loadChildren = createGroupLoader()
    field.items = facultyTree
    const output = field.closest('.showcase__section')!.querySelector('output')
    field.addEventListener('um-selection-change', event => {
      const { selectedKeys } = (event as CustomEvent<{ selectedKeys: string[] }>).detail
      if (output) output.textContent = `Value: ${selectedKeys.join(', ') || 'empty'}`
    })
  }
  const ukrainian = c.querySelector<UmTreeSelect>('[data-uk]')!
  ukrainian.valueLabels = { 'law-21': 'Група П-21' }
  ukrainian.labels = {
    search: 'Пошук',
    clear: 'Очистити вибір',
    matches: count => `Знайдено: ${count}`,
    noMatches: 'Нічого не знайдено',
    empty: 'Немає підрозділів',
    loading: 'Завантаження…',
    loaded: 'Завантажено',
    loadError: 'Не вдалося завантажити. Спробуйте ще раз',
    required: 'Оберіть підрозділ.',
  }
  ukrainian.items = [
    { value: 'science', label: 'Факультет природничих наук', children: [
      { value: 'mathematics', label: 'Кафедра математики', children: [{ value: 'ma-11', label: 'Група М-11' }, { value: 'ma-12', label: 'Група М-12' }] },
      { value: 'physics', label: 'Кафедра фізики', children: [{ value: 'ph-11', label: 'Група Ф-11' }] },
    ] },
    { value: 'law', label: 'Юридичний факультет', hasChildren: true },
  ]
  let attempts = 0
  ukrainian.loadChildren = async () => {
    await new Promise(resolve => { setTimeout(resolve, 600) })
    if (++attempts === 1) throw new Error('offline')
    return [{ value: 'law-11', label: 'Група П-11' }, { value: 'law-21', label: 'Група П-21' }]
  }
  c.querySelector('um-form')!.addEventListener('um-submit', event => {
    event.preventDefault()
    const { data } = (event as CustomEvent<{ data: FormData }>).detail
    c.querySelector('output')!.textContent = `Saved: ${data.getAll('audience').join(', ')}`
  })

  let disposed = false
  let dispose: (() => void) | undefined
  void import('./remix-tree-select').then(({ mountRemixTreeSelect }) => {
    if (!disposed) dispose = mountRemixTreeSelect(c.querySelector('#remix-tree-select-demo')!)
  })
  return () => { disposed = true; dispose?.() }
}
