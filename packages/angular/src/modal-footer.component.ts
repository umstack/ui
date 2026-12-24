import { ChangeDetectionStrategy, Component } from '@angular/core'

@Component({
  selector: 'um-mdl-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'modal-footer' },
  template: '<ng-content />',
})
export class UmModalFooter {}
