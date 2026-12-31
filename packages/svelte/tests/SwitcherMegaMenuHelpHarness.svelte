<script lang="ts">
  import type {
    AccountSwitcherContractProps,
    HelpPanelContractProps,
    MegaMenuContractProps,
  } from '../../core/test-support/switcher-megamenu-help-contracts.js'
  import { AccountSwitcher } from '../src/account-switcher.js'
  import { HelpPanel } from '../src/help-panel.js'
  import { MegaMenu } from '../src/mega-menu.js'

  let {
    mode,
    switcherInitial,
    megaInitial,
    helpInitial,
  }: {
    mode: 'switcher' | 'mega' | 'help'
    switcherInitial?: AccountSwitcherContractProps
    megaInitial?: MegaMenuContractProps
    helpInitial?: HelpPanelContractProps
  } = $props()

  let switcherProps = $state<AccountSwitcherContractProps | undefined>(undefined)
  let megaProps = $state<MegaMenuContractProps | undefined>(undefined)
  let helpProps = $state<HelpPanelContractProps | undefined>(undefined)

  $effect.pre(() => {
    if (switcherProps === undefined && switcherInitial) switcherProps = { ...switcherInitial }
    if (megaProps === undefined && megaInitial) megaProps = { ...megaInitial }
    if (helpProps === undefined && helpInitial) helpProps = { ...helpInitial }
  })

  export function updateSwitcher(next: Partial<AccountSwitcherContractProps>) {
    if (switcherProps) switcherProps = { ...switcherProps, ...next }
  }
  export function updateMega(next: Partial<MegaMenuContractProps>) {
    if (megaProps) megaProps = { ...megaProps, ...next }
  }
  export function updateHelp(next: Partial<HelpPanelContractProps>) {
    if (helpProps) helpProps = { ...helpProps, ...next }
  }
</script>

{#if mode === 'switcher' && switcherProps}
  <AccountSwitcher {...switcherProps} />
{:else if mode === 'mega' && megaProps}
  <MegaMenu {...megaProps} />
{:else if mode === 'help' && helpProps}
  <HelpPanel {...helpProps} />
{/if}
