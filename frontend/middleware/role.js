// ~/middleware/role.js
// Route middleware: ตรวจ role ของ user ก่อนเข้าหน้า
// ใช้คู่กับ definePageMeta({ requiredRole: 'admin' | 'evaluator' | 'evaluatee' })
import { useAuthStore } from '~/stores/auth'

function normalizeRole(r) {
    const x = (r || '').toString().toLowerCase()
    if (x === 'evaluatee') return 'evaluatee'
    if (x === 'user') return 'evaluatee'
    return ['admin', 'evaluator'].includes(x) ? x : 'evaluatee'
}

export default defineNuxtRouteMiddleware((to) => {
    if (!import.meta.client) return

    const requiredRole = to.meta?.requiredRole
    if (!requiredRole) return // ไม่ได้กำหนด requiredRole → ข้ามไป

    const auth = useAuthStore()
    const userRole = normalizeRole(auth.user?.role)

    // admin เข้าได้ทุกหน้า
    if (userRole === 'admin') return

    if (userRole !== requiredRole) {
        console.warn(`[role-guard] ต้องเป็น ${requiredRole} แต่ user เป็น ${userRole} → redirect`)

        // redirect ไปหน้าแรกของ role นั้น ๆ
        if (userRole === 'evaluator') return navigateTo('/eval/tasks')
        if (userRole === 'evaluatee') return navigateTo('/me')
        return navigateTo('/login')
    }

    // ถ้าไม่มี token เลย → redirect ไปหน้า login ของ role ที่ต้องการ
    const auth2 = useAuthStore()
    if (!auth2.token && requiredRole) {
        const loginMap = { admin: '/login/admin', evaluator: '/login/evaluator', evaluatee: '/login/evaluatee' }
        return navigateTo(loginMap[requiredRole] || '/login')
    }
})
