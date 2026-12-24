import type { ComputedRef, InjectionKey } from 'vue'

export const tabsBaseIdKey: InjectionKey<ComputedRef<string>> = Symbol('um-tabs-base-id')
