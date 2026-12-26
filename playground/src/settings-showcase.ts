import type { UmInput, UmSelect, UmSlider, UmSwitch } from '@umstack/web'

interface WorkspaceSettings {
  workspaceName: string
  contactEmail: string
  language: string
  timezone: string
  emailDigest: boolean
  releaseAlerts: boolean
  mentionAlerts: boolean
  digestFrequency: string
  themeMode: string
  density: string
  fontSize: number
  compactSidebar: boolean
  reducedMotion: boolean
}

const DEFAULTS: Readonly<WorkspaceSettings> = {
  workspaceName: 'UMSystem Learning Lab',
  contactEmail: 'ops@umsystem.example',
  language: 'en',
  timezone: 'Europe/Kyiv',
  emailDigest: true,
  releaseAlerts: true,
  mentionAlerts: false,
  digestFrequency: 'weekly',
  themeMode: 'system',
  density: 'comfortable',
  fontSize: 15,
  compactSidebar: false,
  reducedMotion: false,
}

const LANGUAGE_OPTIONS = JSON.stringify([
  { value: 'en', label: 'English' },
  { value: 'uk', label: 'Ukrainian (Українська)' },
  { value: 'pl', label: 'Polish (Polski)' },
])

const TIMEZONE_OPTIONS = JSON.stringify([
  { value: 'Europe/Kyiv', label: 'Europe/Kyiv (UTC+2)' },
  { value: 'Europe/Warsaw', label: 'Europe/Warsaw (UTC+1)' },
  { value: 'UTC', label: 'UTC (UTC+0)' },
])

const DIGEST_OPTIONS = JSON.stringify([
  { value: 'daily', label: 'Daily summary' },
  { value: 'weekly', label: 'Weekly digest' },
  { value: 'off', label: 'Never' },
])

const THEME_OPTIONS = JSON.stringify([
  { value: 'system', label: 'Follow system' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
])

const DENSITY_OPTIONS = JSON.stringify([
  { value: 'compact', label: 'Compact' },
  { value: 'comfortable', label: 'Comfortable' },
  { value: 'spacious', label: 'Spacious' },
])

const SETTING_KEYS = Object.keys(DEFAULTS) as (keyof WorkspaceSettings)[]

function escapeAttr(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll("'", '&#39;').replaceAll('"', '&quot;')
}

/** Interactive Workspace Settings screen combining tabs, form controls, dirty badge, alert, and live status. */
export function settingsShowcasePreview(container: HTMLElement): () => void {
  const saved: WorkspaceSettings = { ...DEFAULTS }
  const current: WorkspaceSettings = { ...DEFAULTS }

  container.innerHTML = `
    <section
      data-testid="settings-showcase"
      style="inline-size:100%;min-inline-size:0;display:grid;gap:1rem;box-sizing:border-box"
    >
      <um-card shadow="sm">
        <um-card-header>
          <div style="inline-size:100%;display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap">
            <div>
              <h3 style="margin:0;font-size:1.125rem">Workspace settings</h3>
              <p style="margin:0.25rem 0 0;color:var(--um-foreground-600);font-size:0.875rem">
                Configure profile defaults, notification delivery, and workspace appearance.
              </p>
            </div>
            <div style="display:flex;align-items:center;gap:0.75rem">
              <um-badge data-dirty-badge content="0" color="warning" variant="solid" invisible>
                <span
                  data-dirty-pill
                  style="display:inline-flex;align-items:center;padding:0.25rem 0.625rem;border-radius:var(--um-radius-medium,8px);border:1px solid var(--um-default-200);font-size:0.8125rem;font-weight:500"
                >All changes saved</span>
              </um-badge>
            </div>
          </div>
        </um-card-header>

        <um-card-body>
          <div style="display:grid;gap:1rem">
            <div data-save-alert-wrap hidden>
              <um-alert
                data-save-alert
                color="success"
                variant="flat"
                title="Workspace settings saved"
              >Your changes are active across the workspace.</um-alert>
            </div>

            <um-tabs data-settings-tabs variant="underlined" color="primary" default-selected-key="profile">
              <um-tab-list aria-label="Settings sections">
                <um-tab tab-id="profile">Profile</um-tab>
                <um-tab tab-id="notifications">Notifications</um-tab>
                <um-tab tab-id="appearance">Appearance</um-tab>
              </um-tab-list>

              <um-tab-panel tab-id="profile">
                <div style="display:grid;gap:1rem;padding-block-start:1rem">
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:1rem;min-inline-size:0">
                    <um-input
                      data-field="workspaceName"
                      name="workspaceName"
                      label="Workspace name"
                      value="${escapeAttr(DEFAULTS.workspaceName)}"
                      variant="bordered"
                      description="Displayed in navigation headers and shared invites."
                    ></um-input>
                    <um-input
                      data-field="contactEmail"
                      name="contactEmail"
                      type="email"
                      label="Admin contact email"
                      value="${escapeAttr(DEFAULTS.contactEmail)}"
                      variant="bordered"
                      description="Receives billing notices and security updates."
                    ></um-input>
                  </div>
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:1rem;min-inline-size:0">
                    <um-select
                      data-field="language"
                      name="language"
                      label="Default language"
                      variant="bordered"
                      value="${DEFAULTS.language}"
                      options='${LANGUAGE_OPTIONS}'
                    ></um-select>
                    <um-select
                      data-field="timezone"
                      name="timezone"
                      label="Workspace timezone"
                      variant="bordered"
                      value="${DEFAULTS.timezone}"
                      options='${TIMEZONE_OPTIONS}'
                    ></um-select>
                  </div>
                </div>
              </um-tab-panel>

              <um-tab-panel tab-id="notifications" hidden>
                <div style="display:grid;gap:1rem;padding-block-start:1rem">
                  <um-switch data-field="emailDigest" name="emailDigest" color="primary" checked>
                    Weekly activity digest emails
                  </um-switch>
                  <um-switch data-field="releaseAlerts" name="releaseAlerts" color="success" checked>
                    Product release and security alerts
                  </um-switch>
                  <um-switch data-field="mentionAlerts" name="mentionAlerts" color="secondary">
                    Instant notifications for direct mentions
                  </um-switch>
                  <div style="max-inline-size:20rem">
                    <um-select
                      data-field="digestFrequency"
                      name="digestFrequency"
                      label="Digest cadence"
                      variant="bordered"
                      value="${DEFAULTS.digestFrequency}"
                      options='${DIGEST_OPTIONS}'
                    ></um-select>
                  </div>
                </div>
              </um-tab-panel>

              <um-tab-panel tab-id="appearance" hidden>
                <div style="display:grid;gap:1rem;padding-block-start:1rem">
                  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:1rem;min-inline-size:0">
                    <um-select
                      data-field="themeMode"
                      name="themeMode"
                      label="Color theme"
                      variant="bordered"
                      value="${DEFAULTS.themeMode}"
                      options='${THEME_OPTIONS}'
                    ></um-select>
                    <um-select
                      data-field="density"
                      name="density"
                      label="Interface density"
                      variant="bordered"
                      value="${DEFAULTS.density}"
                      options='${DENSITY_OPTIONS}'
                    ></um-select>
                  </div>
                  <div style="max-inline-size:24rem">
                    <um-slider
                      data-field="fontSize"
                      name="fontSize"
                      label="Base reading font size (px)"
                      min="12"
                      max="20"
                      step="1"
                      value="${DEFAULTS.fontSize}"
                      color="primary"
                      show-value
                    ></um-slider>
                  </div>
                  <um-switch data-field="compactSidebar" name="compactSidebar" color="primary">
                    Collapse sidebar labels by default
                  </um-switch>
                  <um-switch data-field="reducedMotion" name="reducedMotion" color="secondary">
                    Prefer reduced UI transitions
                  </um-switch>
                </div>
              </um-tab-panel>
            </um-tabs>
          </div>
        </um-card-body>

        <um-card-footer>
          <div style="inline-size:100%;display:flex;justify-content:space-between;align-items:center;gap:0.75rem;flex-wrap:wrap">
            <p
              role="status"
              aria-live="polite"
              data-settings-status
              style="margin:0;font-size:0.875rem;color:var(--um-foreground-600)"
            >No unsaved changes.</p>
            <div style="display:flex;gap:0.5rem;flex-wrap:wrap">
              <um-button data-action="reset" type="button" color="default" variant="bordered">
                Reset to defaults
              </um-button>
              <um-button data-action="save" type="button" color="primary" variant="solid" disabled>
                Save changes
              </um-button>
            </div>
          </div>
        </um-card-footer>
      </um-card>
    </section>
  `

  const root = container.querySelector<HTMLElement>('[data-testid="settings-showcase"]')!
  const dirtyBadge = root.querySelector<HTMLElement>('[data-dirty-badge]')!
  const dirtyPill = root.querySelector<HTMLElement>('[data-dirty-pill]')!
  const alertWrap = root.querySelector<HTMLElement>('[data-save-alert-wrap]')!
  const statusEl = root.querySelector<HTMLElement>('[data-settings-status]')!
  const saveBtn = root.querySelector<HTMLElement>('[data-action="save"]')!
  const resetBtn = root.querySelector<HTMLElement>('[data-action="reset"]')!

  const abort = new AbortController()
  const { signal } = abort

  const countChanges = (): number =>
    SETTING_KEYS.reduce((total, key) => total + (current[key] !== saved[key] ? 1 : 0), 0)

  const syncDirtyState = (announcement?: string) => {
    const dirty = countChanges()
    if (dirty > 0) {
      dirtyBadge.setAttribute('content', String(dirty))
      dirtyBadge.removeAttribute('invisible')
      dirtyPill.textContent = dirty === 1 ? '1 unsaved change' : `${dirty} unsaved changes`
      saveBtn.removeAttribute('disabled')
      alertWrap.hidden = true
      statusEl.textContent = announcement ?? `${dirty} unsaved ${dirty === 1 ? 'change' : 'changes'} pending.`
    } else {
      dirtyBadge.setAttribute('content', '0')
      dirtyBadge.setAttribute('invisible', '')
      dirtyPill.textContent = 'All changes saved'
      saveBtn.setAttribute('disabled', '')
      if (announcement) statusEl.textContent = announcement
    }
  }

  const applyControls = (values: WorkspaceSettings) => {
    for (const key of ['workspaceName', 'contactEmail'] as const) {
      const field = root.querySelector<UmInput>(`[data-field="${key}"]`)!
      field.setAttribute('value', values[key])
      const nativeInput = field.querySelector<HTMLInputElement>('input')
      if (nativeInput) {
        nativeInput.defaultValue = values[key]
        nativeInput.value = values[key]
      }
    }

    for (const key of ['language', 'timezone', 'digestFrequency', 'themeMode', 'density'] as const) {
      const select = root.querySelector<UmSelect>(`[data-field="${key}"]`)!
      select.setAttribute('value', values[key])
      const nativeSelect = select.querySelector<HTMLSelectElement>('select')
      if (nativeSelect) nativeSelect.value = values[key]
    }

    for (const key of ['emailDigest', 'releaseAlerts', 'mentionAlerts', 'compactSidebar', 'reducedMotion'] as const) {
      const toggle = root.querySelector<UmSwitch>(`[data-field="${key}"]`)!
      toggle.toggleAttribute('checked', values[key])
      toggle.checked = values[key]
    }

    const slider = root.querySelector<UmSlider>('[data-field="fontSize"]')!
    slider.setAttribute('value', String(values.fontSize))
    slider.value = values.fontSize
  }

  root.addEventListener('um-value-change', event => {
    const target = event.target as HTMLElement | null
    const field = target?.dataset.field
    const detail = (event as CustomEvent<{ value: string }>).detail
    if (field === 'workspaceName' || field === 'contactEmail') {
      current[field] = detail.value
      syncDirtyState()
    }
  }, { signal })

  root.addEventListener('um-selection-change', event => {
    const target = event.target as HTMLElement | null
    const field = target?.dataset.field
    const detail = (event as CustomEvent<{ value: string }>).detail
    if (
      field === 'language' ||
      field === 'timezone' ||
      field === 'digestFrequency' ||
      field === 'themeMode' ||
      field === 'density'
    ) {
      if (detail.value) {
        current[field] = detail.value
        syncDirtyState()
      }
    }
  }, { signal })

  root.addEventListener('um-change', event => {
    const target = event.target as HTMLElement | null
    const field = target?.dataset.field
    if (!field) return
    const detail = (event as CustomEvent<{ checked?: boolean; value?: number }>).detail
    if (
      (field === 'emailDigest' ||
        field === 'releaseAlerts' ||
        field === 'mentionAlerts' ||
        field === 'compactSidebar' ||
        field === 'reducedMotion') &&
      typeof detail.checked === 'boolean'
    ) {
      current[field] = detail.checked
      syncDirtyState()
    } else if (field === 'fontSize' && typeof detail.value === 'number') {
      current.fontSize = detail.value
      syncDirtyState()
    }
  }, { signal })

  saveBtn.addEventListener('click', () => {
    if (saveBtn.hasAttribute('disabled')) return
    Object.assign(saved, current)
    alertWrap.hidden = false
    syncDirtyState(`Saved settings for ${saved.workspaceName} (${saved.fontSize}px font).`)
  }, { signal })

  resetBtn.addEventListener('click', () => {
    Object.assign(current, DEFAULTS)
    Object.assign(saved, DEFAULTS)
    applyControls(DEFAULTS)
    alertWrap.hidden = true
    syncDirtyState('Settings reset to defaults.')
  }, { signal })

  syncDirtyState('No unsaved changes.')

  return () => {
    abort.abort()
  }
}
