/** One failing listener must not stop the others that share its DOM event, matching separate DOM listeners. */
export function callListener<T>(listener: (event: T) => void, event: T) {
  try { listener(event) } catch (error) { reportError(error) }
}
