<script lang="ts">
  import { uk } from '../../core/src/locales/uk.js'
  import { Alert } from '../src/alert.js'
  import { AlertDialog } from '../src/alert-dialog.js'
  import { DatePicker } from '../src/date-picker.js'
  import { Drawer } from '../src/drawer.js'
  import { Dropdown } from '../src/dropdown.js'
  import { I18nProvider } from '../src/i18n.js'
  import { InputOTP } from '../src/input-otp.js'
  import { Modal } from '../src/modal.js'
  import { MoneyField } from '../src/money-field.js'
  import { NumberInput } from '../src/number-input.js'
  import { Pagination } from '../src/pagination.js'
  import { Popover } from '../src/popover.js'
  import { ToastRegion } from '../src/toast.js'
  import { Tooltip } from '../src/tooltip.js'

  let {
    mode,
    onNumberChange,
  }: {
    mode: 'uk' | 'ar-number' | 'ar-overlays'
    onNumberChange?: (value: string) => void
  } = $props()
</script>

{#if mode === 'uk'}
  <I18nProvider locale="uk" locales={[uk]}>
    <Modal aria-label="Вікно"><p>Вміст</p></Modal>
    <Alert dismissible title="Увага">Деталі</Alert>
    <DatePicker defaultValue="2026-03-15" clearable />
    <Pagination total={5} showControls />
    <InputOTP length={4} />
    <NumberInput value="1 234,5" step={1} onvaluechange={onNumberChange} />
    <MoneyField currency="UAH" defaultValue="1234.50" />
  </I18nProvider>
{:else if mode === 'ar-number'}
  <I18nProvider locale="ar">
    <NumberInput value="١٢٫٥" step={1} onvaluechange={onNumberChange} />
  </I18nProvider>
{:else}
  <I18nProvider locale="ar">
    <Modal aria-label="RTL modal"><p>مرحبا</p></Modal>
    <Modal dir="ltr" aria-label="LTR modal"><p>Hello</p></Modal>
    <Drawer aria-label="RTL drawer"><p>مرحبا</p></Drawer>
    <AlertDialog aria-label="RTL alert"><p>مرحبا</p></AlertDialog>
    <Popover><p>مرحبا</p></Popover>
    <Tooltip content="مرحبا"><span>Trigger</span></Tooltip>
    <Dropdown><p>مرحبا</p></Dropdown>
    <ToastRegion />
    <DatePicker />
  </I18nProvider>
{/if}
