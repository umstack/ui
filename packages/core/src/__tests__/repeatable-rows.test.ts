import { describe, expect, it } from 'vitest'
import { formatRepeatableFieldName, RepeatableRowsState } from '../repeatable-rows.js'

const fields = [
  { name: 'student', label: 'Student', required: true },
  { name: 'role', label: 'Role', type: 'select' as const, defaultValue: 'member', options: [{ value: 'lead', label: 'Lead' }, { value: 'member', label: 'Member' }] },
]

describe('RepeatableRows core logic', () => {
  it('formats indexed field names cleanly', () => {
    expect(formatRepeatableFieldName('team', 0, 'student')).toBe('team[0].student')
    expect(formatRepeatableFieldName('team', 2, 'role')).toBe('team[2].role')
    expect(formatRepeatableFieldName(undefined, 0, 'student')).toBe('student[]')
  })

  it('adds, duplicates, removes, and reorders rows while keeping stable keys and announcements', () => {
    const state = new RepeatableRowsState('r1', {
      name: 'team',
      fields,
      minRows: 1,
      maxRows: 3,
      defaultValue: [{ student: 'Олена Коваль', role: 'lead' }],
    })
    const initialKey = state.view.rows[0]!.key
    expect(state.view.rows).toHaveLength(1)
    expect(state.view.rows[0]!.canRemove).toBe(false)

    const dup = state.duplicateRow(0)
    expect(dup.changed).toBe(true)
    expect(state.view.rows).toHaveLength(2)
    expect(state.view.rows[0]!.key).toBe(initialKey)
    expect(state.view.rows[1]!.key).not.toBe(initialKey)
    expect(state.view.rows[1]!.fields[0]!.value).toBe('Олена Коваль')
    expect(state.view.status).toBe('Copied row 1 to row 2.')

    state.updateField(1, 'student', 'Богдан Шевченко')
    const secondKey = state.view.rows[1]!.key

    const moved = state.moveRow(1, -1)
    expect(moved.changed).toBe(true)
    expect(state.view.rows.map(r => r.key)).toEqual([secondKey, initialKey])
    expect(state.view.rows[0]!.fields[0]!.name).toBe('team[0].student')
    expect(state.view.rows[0]!.fields[0]!.value).toBe('Богдан Шевченко')
    expect(state.view.status).toBe('Moved row 2 to position 1 of 2.')

    const added = state.addRow()
    expect(added.changed).toBe(true)
    expect(state.view.rows).toHaveLength(3)
    expect(state.view.canAdd).toBe(false)
    expect(state.addRow().changed).toBe(false)

    const removed = state.removeRow(0)
    expect(removed.changed).toBe(true)
    expect(state.view.rows).toHaveLength(2)
    expect(state.view.rows[0]!.key).toBe(initialKey)
    expect(state.view.status).toBe('Removed row 1.')
  })

  it('enforces minimum rows, required validation, and reset', () => {
    const state = new RepeatableRowsState('r2', { name: 'items', fields, required: true })
    expect(state.view.rows).toHaveLength(0)
    expect(state.view.customValidity).toContain('1')
    state.showValidation()
    expect(state.view.error).toContain('1')

    state.addRow()
    expect(state.view.customValidity).toBe('')
    expect(state.removeRow(0).changed).toBe(false)

    state.reset()
    expect(state.view.rows).toHaveLength(0)
  })

  it('blocks mutations when disabled or readOnly', () => {
    const state = new RepeatableRowsState('r3', {
      fields,
      defaultValue: [{ student: 'A', role: 'lead' }],
      readOnly: true,
    })
    expect(state.addRow().changed).toBe(false)
    expect(state.updateField(0, 'student', 'B').changed).toBe(false)
    expect(state.removeRow(0).changed).toBe(false)
  })
})
