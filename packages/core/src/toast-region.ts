/**
 * Puts a mounted toast region with `popover="manual"` in the top layer, so that an open modal dialog does not
 * cover its toasts. Returns the cleanup.
 */
export function openToastRegion(region: HTMLElement): () => void {
  if (typeof region.showPopover !== 'function') {
    // jsdom hides `[popover]` but cannot open it, so the toasts would be neither visible nor focusable.
    region.removeAttribute('popover')
    return () => {}
  }
  if (region.isConnected && !region.matches(':popover-open')) region.showPopover()
  return () => {
    if (region.isConnected && region.matches(':popover-open')) region.hidePopover()
  }
}
