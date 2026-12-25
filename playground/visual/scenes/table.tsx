import { Table, TableBody, TableCell, TableColumn, TableFooter, TableHeader, TableRow } from '@umstack/react'
import { each, type Scene } from '../scene'

const courses = [['Algebra', '24'], ['Physics', '18'], ['Writing', '31'], ['History', '9']] as const

export default {
  own: ['web', 'angular'],
  react: () => (
    <div>
      <Table aria-label="Enrolment" striped>
        <TableHeader>
          <TableRow>
            <TableColumn sortable sortDirection="asc" onSort={() => {}}>Course</TableColumn>
            <TableColumn>Students</TableColumn>
          </TableRow>
        </TableHeader>
        <TableBody>
          {courses.map(([name, count]) => (
            <TableRow key={name} selected={name === 'Writing'}><TableCell>{name}</TableCell><TableCell>{count}</TableCell></TableRow>
          ))}
        </TableBody>
      </Table>
      <TableFooter>4 courses</TableFooter>
    </div>
  ),
  web: `
    <um-table aria-label="Enrolment" striped>
      <um-table-header>
        <um-table-row>
          <um-table-column sortable sort-button sort-direction="asc">Course</um-table-column>
          <um-table-column>Students</um-table-column>
        </um-table-row>
      </um-table-header>
      <um-table-body>
        ${each(courses, ([name, count]) => `<um-table-row${name === 'Writing' ? ' selected' : ''}><um-table-cell>${name}</um-table-cell><um-table-cell>${count}</um-table-cell></um-table-row>`)}
      </um-table-body>
      <um-table-footer>4 courses</um-table-footer>
    </um-table>`,
  angular: async () => {
    const { UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableFooter, UmTableHeader, UmTableRow } = await import('@umstack/angular')
    return {
      imports: [UmTable, UmTableBody, UmTableCell, UmTableColumn, UmTableFooter, UmTableHeader, UmTableRow],
      template: `
        <um-table aria-label="Enrolment" [striped]="true">
          <um-table-header>
            <um-table-row>
              <um-table-column [sortable]="true" [sortButton]="true" sortDirection="asc">Course</um-table-column>
              <um-table-column>Students</um-table-column>
            </um-table-row>
          </um-table-header>
          <um-table-body>
            ${each(courses, ([name, count]) => `<um-table-row [selected]="${name === 'Writing'}"><um-table-cell>${name}</um-table-cell><um-table-cell>${count}</um-table-cell></um-table-row>`)}
          </um-table-body>
        </um-table>
        <um-table-footer>4 courses</um-table-footer>`,
    }
  },
} satisfies Scene
