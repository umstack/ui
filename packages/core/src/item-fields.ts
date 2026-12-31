type Fields = Readonly<Record<string, unknown>>

/**
 * Whether an item still has the fields it had, for owners that change items in place. A renderer may read any field,
 * and what is inside an object cannot be compared with an earlier look, so an object always counts as changed.
 */
export function sameFields(now: Fields, before: Fields): boolean {
  const names = Object.keys(now)
  return names.length === Object.keys(before).length && names.every(name =>
    now[name] === before[name] && Object.hasOwn(before, name) && (typeof now[name] !== 'object' || now[name] === null))
}
