/**
 * Exceptions of the plain HTML `<form>` test. It finds the elements by itself and fails when an entry here is
 * missing, or when it is no longer true.
 */

/** Elements whose `name` attribute has nothing to do with sending a value. */
export const NOT_FORM_FIELDS: Readonly<Record<string, string>> = {
  'um-avatar': 'The name of a person, shown as initials.',
  'um-button': 'Sends its value only as the submitter, which has a test of its own.',
  'um-file-viewer': 'The name of the shown file.',
  'um-user': 'The name of the shown person.',
}

/** Fields without an `error-message` attribute. Show the server's error next to them, for example in `um-alert`. */
export const FIELDS_WITHOUT_ERROR_TEXT: Readonly<Record<string, string>> = {
  'um-checkbox': 'Has no helper text in any adapter. `um-checkbox-group` shows one for the whole group.',
  'um-image-compare': 'Always holds a position between the pictures, so it has no invalid state.',
  'um-input-otp': 'Has no helper text in any adapter.',
  'um-radio': 'One option of `um-radio-group`.',
  'um-radio-group': 'Has no helper text in any adapter.',
  'um-range-slider': 'Always holds two numbers inside its range, so it has no invalid state.',
  'um-slider': 'Always holds a number inside its range, so it has no invalid state.',
  'um-switch': 'Has no helper text in any adapter.',
}

/** Fields without a `required` attribute. */
export const FIELDS_WITHOUT_REQUIRED: Readonly<Record<string, string>> = {
  'um-image-compare': 'Always has a value. HTML ignores `required` on a range input too.',
  'um-input-otp': 'No adapter has `required` here. The server has to check the length of the code.',
  'um-range-slider': 'Always has both values. HTML ignores `required` on a range input too.',
  'um-slider': 'Always has a value. HTML ignores `required` on a range input too.',
}
