/**
 * Fast class-name joiner for the React adapter.
 * Avoids rest-array and filter-array allocations on the common 1-2 argument path
 * and keeps lightweight component subpaths from pulling in the full @umstack/core barrel.
 */
export function cls(
  a?: string | false | null,
  b?: string | false | null,
  ...rest: (string | false | null | undefined)[]
): string {
  let out = a || ''
  if (b) out = out ? `${out} ${b}` : b
  for (let i = 0; i < rest.length; i++) {
    const part = rest[i]
    if (part) out = out ? `${out} ${part}` : part
  }
  return out
}
