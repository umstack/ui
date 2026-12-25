# Angular standalone composition with umstack

Import `@umstack/core/css` once in your global styles or `main.ts`, then import the standalone `Um*` classes into your component's `imports` array:

```ts
import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmInput } from '@umstack/angular/input'
import { UmModal, UmModalBody, UmModalFooter, UmModalHeader } from '@umstack/angular/modal'
import { injectDisclosure } from '@umstack/angular/hooks'

@Component({
  selector: 'app-profile-form',
  standalone: true,
  imports: [UmButton, UmInput, UmModal, UmModalHeader, UmModalBody, UmModalFooter],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <form (submit)="onSubmit($event)">
      <um-inp
        name="fullName"
        label="Full name"
        [value]="fullName()"
        (valueChange)="fullName.set($event)"
        [required]="true"
      />
      <um-btn type="submit" color="primary" [disabled]="!fullName().trim()">
        Save profile
      </um-btn>
      <um-btn variant="flat" (click)="details.open()">
        Preview
      </um-btn>
    </form>

    <um-mdl [(open)]="details.isOpen">
      <um-modal-header>Profile preview</um-modal-header>
      <um-modal-body>Name: {{ fullName() || 'Not set' }}</um-modal-body>
      <um-modal-footer>
        <um-btn variant="light" (click)="details.close()">Close</um-btn>
      </um-modal-footer>
    </um-mdl>
  `,
})
export class ProfileFormComponent {
  readonly fullName = signal('')
  readonly details = injectDisclosure()

  onSubmit(event: Event) {
    event.preventDefault()
    this.details.open()
  }
}
```

Key checks:

- Uses exact Angular selectors (`<um-btn>`, `<um-inp>`, `<um-mdl>`) without `CUSTOM_ELEMENTS_SCHEMA`.
- Uses two-way `[(open)]` on `<um-mdl>` and `[value]` + `(valueChange)` on `<um-inp>`.
- `UmButton` inside `<form>` explicitly sets `type="submit"`.
