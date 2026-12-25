import '@umstack/web'
import type { Scheme } from './theme-model'

/**
 * Real components for one scheme. The caller sets `data-theme` and the changed properties on the
 * element that receives this markup. Radio names differ per scheme so the two groups stay separate.
 */
export function themePreviewMarkup(scheme: Scheme): string {
  const colors = ['default', 'primary', 'secondary', 'success', 'warning', 'danger']
  const name = (color: string) => color[0]!.toUpperCase() + color.slice(1)
  return `
    <div class="theme-preview__row">${colors.map(color => `<um-button color="${color}">${name(color)}</um-button>`).join('')}</div>
    <div class="theme-preview__row">${colors.map(color => `<um-button color="${color}" variant="bordered" size="sm">${name(color)}</um-button>`).join('')}</div>
    <div class="theme-preview__row">${colors.map(color => `<um-chip color="${color}" variant="flat">${name(color)}</um-chip>`).join('')}</div>
    <um-card shadow="sm">
      <um-card-header>Course setup</um-card-header>
      <um-card-body>
        <div class="theme-preview__stack">
          <um-tabs color="primary" default-selected-key="details">
            <um-tab-list aria-label="Course sections"><um-tab tab-id="details">Details</um-tab><um-tab tab-id="students">Students</um-tab></um-tab-list>
            <um-tab-panel tab-id="details">Edit the course before you publish it.</um-tab-panel>
            <um-tab-panel tab-id="students" hidden>24 students are registered.</um-tab-panel>
          </um-tabs>
          <um-input label="Course name" value="Introduction to Programming" variant="bordered" description="Students see this name."></um-input>
          <um-select label="Semester" value="autumn" options='[{"value":"autumn","label":"Autumn"},{"value":"spring","label":"Spring"}]'></um-select>
          <um-radio-group name="theme-preview-${scheme}" value="open" aria-label="Enrolment"><um-radio value="open">Open enrolment</um-radio><um-radio value="closed">By invitation</um-radio></um-radio-group>
          <um-checkbox checked>Send a weekly summary</um-checkbox>
          <um-switch checked color="success">Published</um-switch>
          <um-progress value="64" label="Lessons ready" show-value-label></um-progress>
        </div>
      </um-card-body>
      <um-card-footer><div class="theme-preview__row"><um-button color="primary">Save course</um-button><um-button variant="light">Cancel</um-button></div></um-card-footer>
    </um-card>
    <um-alert color="primary" title="Saved">Your changes are visible to students.</um-alert>
    <um-alert color="warning" variant="faded" title="Check the dates">The semester starts in two weeks.</um-alert>`
}
