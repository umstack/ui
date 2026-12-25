/// <reference types="vite/client" />

declare module 'virtual:umstack-sandbox-runtime' {
  export const runtimeCss: string
  export const runtimeJs: string
}

declare module 'virtual:umstack-guides' {
  const guides: readonly { readonly path: string; readonly markdown: string }[]
  export default guides
}

declare module 'virtual:umstack-changes' {
  export const changesets: readonly string[]
  export const changelog: string
}
