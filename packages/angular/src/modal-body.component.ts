import { ChangeDetectionStrategy, Component } from '@angular/core'

@Component({
  selector: 'um-mdl-body',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'modal-body' },
  template: '<ng-content />',
})
export class UmModalBody {}
