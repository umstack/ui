declare module 'virtual:umstack-vue-manifest' {
  export interface UmstackVueManifestEntry {
    readonly name: string
    readonly subpath: string
  }

  export const umstackVueComponents: readonly UmstackVueManifestEntry[]
  export const umstackVueComposables: readonly UmstackVueManifestEntry[]
}
