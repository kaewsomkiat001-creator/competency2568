import { useRuntimeConfig, navigateTo } from '#imports'
import { useAuthStore } from '~/stores/auth'

export function useApi() {
  const config = useRuntimeConfig()

  async function request(url, options = {}) {
    const token = localStorage.getItem('auth_token')

    try {
      return await $fetch(config.public.apiBase + url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      })
    } catch (error) {
      // 🔴 TOKEN หมดอายุ / ไม่มีสิทธิ์
      if (error?.status === 401 || error?.status === 403) {
        console.warn('Token expired → logout')

        // ✅ Clear ทั้ง Pinia store + localStorage
        const auth = useAuthStore()
        auth.logout()

        // ป้องกัน redirect loop
        if (process.client) {
          navigateTo('/login')
        }
      }

      throw error
    }
  }

  // helper methods
  const get = (url) => request(url)
  const post = (url, body) =>
    request(url, { method: 'POST', body })
  const put = (url, body) =>
    request(url, { method: 'PUT', body })
  const del = (url) =>
    request(url, { method: 'DELETE' })

  return {
    get,
    post,
    put,
    del,
    request,
  }
}
