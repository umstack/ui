/** Clicks a submit button. jsdom ignores `formnovalidate` on the button, which every browser follows. */
export function pressSubmit(button: HTMLButtonElement): void {
  const { form } = button
  const skipCheck = button.hasAttribute('formnovalidate') && form !== null && !form.noValidate
  if (skipCheck) form.setAttribute('novalidate', '')
  button.click()
  if (skipCheck) form.removeAttribute('novalidate')
}
