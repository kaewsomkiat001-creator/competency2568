// ~/composables/useAuthUser.js
// Thin wrapper → delegate ทุกอย่างไปที่ Pinia useAuthStore
import { useAuthStore } from '~/stores/auth'
import { storeToRefs } from 'pinia'

export function useAuthUser() {
  const auth = useAuthStore()
  const { user } = storeToRefs(auth)

  return {
    user,                                 // reactive ref sync กับ Pinia
    loadUser: () => auth.hydrateFromStorage(),
    logout:   () => auth.logout(),
  }
}
