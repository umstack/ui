export interface PackageMetadata {
  version: string
  peerDependencies: Record<string, string>
  exports: string[]
}

export interface CliCatalog {
  components: string[]
  adapters: Record<string, string[]>
  hooks: Record<string, string[]>
  interactiveControls: string[]
  customElements: Record<string, string>
  webTags: Record<string, string>
  angularTags: Record<string, string>
  packages: Record<string, PackageMetadata>
  themeTokens: string[]
  lightTokens: Record<string, string>
}

declare const __UMSTACK_CLI_CATALOG__: CliCatalog
declare const __UMSTACK_VSCODE_SNIPPETS__: string

export const cliCatalog: CliCatalog = __UMSTACK_CLI_CATALOG__
export const vsCodeSnippetsJson: string = __UMSTACK_VSCODE_SNIPPETS__
