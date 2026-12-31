import { Alert, DateInput, I18nProvider, Pagination } from '@umstack/react'
import { uk } from '@umstack/core/locales/uk'
import { de } from '@umstack/core/locales/de'
import { col, Col, type Scene } from '../scene'

export default {
  react: () => (
    <Col>
      <I18nProvider locale="uk" locales={[uk]}>
        <Col>
          <Alert title="Українська локалізація" dismissible />
          <DateInput label="Дата" value="2026-03-15" clearable />
          <Pagination total={6} page={2} showControls />
        </Col>
      </I18nProvider>
      <I18nProvider locale="de" locales={[de]}>
        <Pagination total={6} page={3} showControls />
      </I18nProvider>
      <I18nProvider locale="ar">
        <Col>
          <DateInput label="التاريخ" value="2026-03-15" clearable />
          <Pagination total={6} page={2} showControls />
        </Col>
      </I18nProvider>
    </Col>
  ),
  web: col(
    `<um-locale lang="uk"><um-alert title="Українська локалізація" dismissible></um-alert><um-date-input label="Дата" value="2026-03-15" clearable></um-date-input><um-pagination total="6" page="2" show-controls></um-pagination></um-locale>`,
    `<um-locale lang="ar"><um-date-input label="التاريخ" value="2026-03-15" clearable></um-date-input><um-pagination total="6" page="2" show-controls></um-pagination></um-locale>`,
  ),
  angular: async () => {
    const { UmAlert, UmDateInput, UmI18nProvider, UmPagination } = await import('@umstack/angular')
    return {
      imports: [UmAlert, UmDateInput, UmI18nProvider, UmPagination],
      template: col(
        `<um-i18n-provider locale="uk"><um-alert title="Українська локалізація" [dismissible]="true"></um-alert><um-date-input label="Дата" value="2026-03-15" [clearable]="true"></um-date-input><um-pagination [total]="6" [page]="2" [showControls]="true"></um-pagination></um-i18n-provider>`,
        `<um-i18n-provider locale="ar"><um-date-input label="التاريخ" value="2026-03-15" [clearable]="true"></um-date-input><um-pagination [total]="6" [page]="2" [showControls]="true"></um-pagination></um-i18n-provider>`,
      ),
    }
  },
} satisfies Scene
