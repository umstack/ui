/**
 * Documented exceptions for the plain HTML `<form>` participation suite.
 *
 * The suite discovers every registered `um-*` element whose `observedAttributes`
 * includes `name`. Elements listed here either use `name` for display/metadata
 * rather than form submission, or have a known limitation recorded explicitly.
 */

export const NON_FORM_FIELD_NAMED_TAGS: Readonly<Record<string, string>> = {
  'um-accordion': 'Uses `name` for native exclusive `<details name="...">` disclosure grouping, not form submission.',
  'um-avatar': 'Uses `name` for display initials and accessible fallback text, not form submission.',
  'um-button': 'Tested separately as a plain HTML form submitter (`type="submit"` with `name`/`value`) and reset trigger (`type="reset"`).',
  'um-file-viewer': 'Uses `name` for the displayed file name, not form submission.',
  'um-user': 'Uses `name` for the displayed person name, not form submission.',
}

export const FORM_PARTICIPATION_EXCEPTIONS: Readonly<Record<string, string>> = {
  'um-input-otp': 'Renders per-digit inputs without a `name` attribute or hidden aggregate input yet; tracked for a follow-up.',
}
