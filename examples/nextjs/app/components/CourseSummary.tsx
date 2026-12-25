// Server Component: renders zero client JavaScript by styling native HTML with @umstack/core classes.
export interface CourseSummaryProps {
  semester: string
  openSeats: number
}

export function CourseSummary({ semester, openSeats }: CourseSummaryProps) {
  return (
    <section className="card" data-radius="lg" style={{ marginBlockEnd: '1.5rem' }}>
      <div className="card-header">
        <h1 style={{ margin: 0, fontSize: '1.25rem' }}>Course Enrollment · {semester}</h1>
      </div>
      <div className="card-body">
        <p style={{ margin: 0 }}>
          Rendered as a React Server Component with <strong>{openSeats}</strong> seats available.
        </p>
      </div>
    </section>
  )
}
