import { createRoot, on, type Handle } from '@remix-run/component'
import { iconCheck, iconChevronRight, iconInfo } from '@umstack/icons'
import { UmIcon } from '@umstack/icons/remix'

function IconsDemo(handle: Handle) {
  let size = 20
  const resize = () => {
    size = size === 20 ? 32 : 20
    handle.update()
  }
  return () => (
    <div style="display:flex;flex-wrap:wrap;gap:1rem;align-items:center">
      <span style="display:inline-flex;align-items:center;gap:0.375rem"><UmIcon icon={iconCheck} size={size} /> Saved</span>
      <UmIcon icon={iconInfo} size={size} label="Remix information" />
      <span dir="rtl" style="display:inline-flex"><UmIcon icon={iconChevronRight} size={size} /></span>
      <button type="button" mix={[on('click', resize)]}>Change icon size</button>
    </div>
  )
}

export function mountRemixIcons(container: HTMLElement) {
  const root = createRoot(container)
  root.render(<IconsDemo />)
  return () => root.dispose()
}
