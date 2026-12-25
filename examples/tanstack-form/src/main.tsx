import '@umstack/core/css'
import { createRoot } from 'react-dom/client'
import { TanStackRegistrationForm } from './RegistrationForm'

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(<TanStackRegistrationForm />)
}
