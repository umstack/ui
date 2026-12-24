import { ChangeDetectionStrategy, Component } from '@angular/core'

@Component({
  selector: 'um-mdl-header',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'modal-header' },
  template: '<ng-content />',
})
export class UmModalHeader {}
