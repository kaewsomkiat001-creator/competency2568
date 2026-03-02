import type { ComputedRef, MaybeRef } from 'vue'
export type LayoutKey = "admin" | "auth-daisy" | "auth-login" | "auth-vuetify" | "daisy" | "dashboard" | "default" | "evaluatee" | "evaluator"
declare module 'nuxt/app' {
  interface PageMeta {
    layout?: MaybeRef<LayoutKey | false> | ComputedRef<LayoutKey | false>
  }
}