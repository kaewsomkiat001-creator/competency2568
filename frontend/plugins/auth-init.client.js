// ~/plugins/auth-init.client.js
import { useAuthStore } from '~/stores/auth'

export default defineNuxtPlugin(() => {
  const auth = useAuthStore()
  auth.hydrateFromStorage()

  // ถ้ามี user แต่ไม่มี token → force clear (state ไม่ consistent)
  if (auth.user && !auth.token) {
    auth.logout()
  }
})
