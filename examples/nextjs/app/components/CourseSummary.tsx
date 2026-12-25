import { Card, CardBody, CardHeader } from '@umstack/react/card'
import { Chip } from '@umstack/react/chip'

export interface CourseSummaryProps {
  semester: string
  openSeats: number
}

// A Server Component: these parts of @umstack/react use no hooks and no event handlers, so React renders
// them on the server and the browser downloads no code for them.
export function CourseSummary({ semester, openSeats }: CourseSummaryProps) {
  return (
    <Card>
      <CardHeader>
        <h1 style={{ margin: 0, fontSize: '1.25rem' }}>Course enrollment</h1>
      </CardHeader>
      <CardBody>
        <p style={{ margin: 0 }}>
          <Chip color="primary">{semester}</Chip> {openSeats} seats are still open.
        </p>
      </CardBody>
    </Card>
  )
}
