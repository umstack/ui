import { ChangeDetectionStrategy, Component } from '@angular/core'
import { UmButton } from '@umstack/angular/button'
import { UmCopyButton } from '@umstack/angular/copy-button'
import { UmMenu, UmMenuItem } from '@umstack/angular/menu'
import '@umstack/core/css'

@Component({
  selector: 'app-toolbar',
  standalone: true,
  imports: [UmButton, UmCopyButton, UmMenu, UmMenuItem],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div role="toolbar" aria-label="Document actions">
      <um-btn [iconOnly]="true" aria-label="Refresh list" variant="flat">
        <svg aria-hidden="true" viewBox="0 0 24 24"></svg>
      </um-btn>
      <um-copy-button text="pnpm add @umstack/angular" label="Copy install command" />
      <um-menu aria-label="More actions">
        <um-menu-item value="duplicate">Duplicate</um-menu-item>
        <um-menu-item value="archive">Archive</um-menu-item>
      </um-menu>
    </div>
  `,
})
export class ToolbarComponent {}
