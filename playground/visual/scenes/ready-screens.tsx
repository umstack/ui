import { ApprovalsScreen } from '../../src/screens/approvals/react-approvals'
import { mountApprovalsScreen } from '../../src/screens/approvals/web-approvals'
import type { Scene } from '../scene'

/** The real approvals screen: it uses most of the layout rules in `src/screens/screen.css`. */
export default {
  react: () => <ApprovalsScreen headingLevel={2} />,
  web: root => void mountApprovalsScreen(root, { headingLevel: 2 }),
  viewport: { width: 1024, height: 900 },
} satisfies Scene
