import { provideBrowserGlobalErrorListeners } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { RegistrationSignalFormComponent } from './registration-signal-form.component'

bootstrapApplication(RegistrationSignalFormComponent, {
  providers: [provideBrowserGlobalErrorListeners()],
}).catch((error: unknown) => console.error(error))
