import { Component } from '@angular/core'
import { UmButton } from '@umstack/angular/button'

@Component({
  selector: 'app-toolbar',
  standalone: true,
  imports: [UmButton],
  template: `
    <div>
      <um-btn [iconOnly]="true" variant="primary"><svg></svg></um-btn>
      <um-btn><a href="/docs">Docs</a></um-btn>
    </div>
  `,
})
export class ToolbarComponent {}
