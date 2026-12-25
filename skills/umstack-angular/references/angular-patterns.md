# Angular standalone composition with umstack

Import `@umstack/core/css` once in your global styles or `main.ts`, then import the standalone `Um*` classes into your component's `imports` array:

```ts
import { ChangeDetectionStrategy, Component, signal } from '@angular/core'
import { UmButton, UmInput, UmModal, UmModalBody, UmModalFooter, UmModalHeader, injectDisclosure } from '@umstack/angular'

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

    <um-mdl [open]="details.isOpen()" (openChange)="details.setOpen($event)">
      <um-mdl-header>Profile preview</um-mdl-header>
      <um-mdl-body>Name: {{ fullName() || 'Not set' }}</um-mdl-body>
      <um-mdl-footer>
        <um-btn variant="light" (click)="details.close()">Close</um-btn>
      </um-mdl-footer>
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

- Uses exact Angular selectors (`<um-btn>`, `<um-inp>`, `<um-mdl>`, `<um-mdl-header>`) without `CUSTOM_ELEMENTS_SCHEMA`.
- Passes the read-only signal of `injectDisclosure` with `[open]` + `(openChange)` on `<um-mdl>`; with your own `signal(false)` use `[(open)]="open"`. Uses `[value]` + `(valueChange)` on `<um-inp>`.
- `UmButton` inside `<form>` explicitly sets `type="submit"`.
