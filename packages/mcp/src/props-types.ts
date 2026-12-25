import type { FrameworkId } from './catalog-types.js'

export interface PropInfo {
  name: string
  type: string
  required: boolean
  values?: string[]
  defaultValue?: string
  stage?: 'setup' | 'render' | 'both'
  bindable?: boolean
  /** An HTML attribute that the component picks from its framework's element types. */
  native?: boolean
  /** Web Components only: a JavaScript property that has no HTML attribute. */
  property?: boolean
}

/** Whole HTML attribute interfaces a component accepts; their names are in `PropsManifest.nativeAttributes`. */
export interface NativeAttributesInfo {
  from: string[]
  /** Names of those interfaces that this component does not accept. */
  without?: string[]
}

export interface FrameworkPropsInfo {
  exportName: string
  importPath: string
  sourceFile: string
  tagName?: string
  native?: NativeAttributesInfo
  props: PropInfo[]
  events?: string[]
  slots?: string[]
}

export interface ComponentPropsEntry {
  slug: string
  name: string
  category: string
  description: string
  /** The Ukrainian description from the playground catalog; `find_component` searches it. */
  descriptionUk?: string
  frameworks: Partial<Record<FrameworkId, FrameworkPropsInfo>>
}

export interface PropsManifest {
  schemaVersion: number
  version: string
  stats: {
    componentCount: number
    frameworkCount: number
    propCount: number
    sharedTypeCount: number
  }
  frameworks: Partial<Record<FrameworkId, { packageName: string; version: string }>>
  types: Record<string, string[]>
  nativeAttributes: Partial<Record<FrameworkId, Record<string, string[]>>>
  components: ComponentPropsEntry[]
}
