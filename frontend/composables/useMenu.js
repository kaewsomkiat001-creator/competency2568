// ~/composables/useMenu.js
import { ref, isRef, computed } from 'vue'

// ถ้า backend ส่ง 'evaluatee' ให้ map มาเป็น 'user'
function normalizeRole(r) {
  const x = (r || '').toString().toLowerCase()
  if (x === 'evaluatee') return 'user'
  return ['admin', 'evaluator', 'user'].includes(x) ? x : 'user'
}

const MAP = {
  admin: [
    {
      label: 'MAIN',
      items: [
        { label: 'Dashboard', to: '/admin', icon: 'mdi-view-dashboard-outline' },
      ]
    },
    {
      label: 'จัดการผู้ใช้',
      items: [
        { label: 'กรรมการ', to: '/admin/users?role=evaluator', icon: 'mdi-account-tie' },
        { label: 'บุคลากร', to: '/admin/users?role=evaluatee', icon: 'mdi-account-school' },
      ]
    },
    {
      label: 'จัดการการประเมิน',
      items: [
        { label: 'Periods', to: '/admin/periods', icon: 'mdi-calendar-range' },
        { label: 'Topics & Indicators', to: '/admin/topics', icon: 'mdi-book-open-variant' },
        { label: 'Assignments', to: '/admin/assignments', icon: 'mdi-account-multiple-check' },
        { label: 'Monitor', to: '/admin/monitor', icon: 'mdi-progress-check' },
      ]
    },
    {
      label: 'ตรวจสอบเอกสาร',
      items: [
        { label: 'ตรวจสอบไฟล์', to: '/admin/approvals', icon: 'mdi-file-check-outline' },
      ]
    },
    {
      label: 'REPORTS',
      items: [
        { label: 'Results', to: '/admin/results', icon: 'mdi-chart-box-outline' },
        { label: 'Normalized 60', to: '/reports/normalized', icon: 'mdi-chart-arc' },
      ]
    },
    {
      label: 'ACCOUNT',
      items: [
        { label: 'Profile', to: '/admin/profile', icon: 'mdi-account' },
      ]
    }
  ],

  evaluator: [
    {
      label: 'EVALUATION',
      items: [
        { label: 'Dashboard', to: '/eval', icon: 'mdi-view-dashboard-outline' },
        { label: 'รายชื่อผู้ถูกประเมิน', to: '/eval/evaluatees', icon: 'mdi-account-group' },
        { label: 'Assigned Tasks', to: '/eval/tasks', icon: 'mdi-clipboard-check-outline' },
        { label: 'Results', to: '/eval/results', icon: 'mdi-file-check-outline' },
        { label: 'History', to: '/eval/history', icon: 'mdi-history' },
        { label: 'Profile', to: '/eval/profile', icon: 'mdi-account' },
      ]
    }
  ],

  user: [
    {
      label: 'MY EVALUATION',
      items: [
        { label: 'หน้าแรก', to: '/me', icon: 'mdi-home' },
        { label: 'รายชื่อผู้ประเมิน', to: '/me/evaluators', icon: 'mdi-account-tie' },
        { label: 'ข้อมูลส่วนตัว', to: '/me/profile', icon: 'mdi-account' },
        { label: 'ตัวชี้วัด', to: '/me/indicators', icon: 'mdi-format-list-bulleted-square' },
        { label: 'ผลการประเมิน', to: '/me/evaluation', icon: 'mdi-clipboard-text-outline' },
        { label: 'คะแนน', to: '/me/self-score', icon: 'mdi-star-check-outline' },
        { label: 'อัปโหลดหลักฐาน', to: '/me/evidence', icon: 'mdi-cloud-upload-outline' },
        { label: 'ความคืบหน้า', to: '/me/progress', icon: 'mdi-progress-clock' },
        { label: 'ข้อเสนอแนะ', to: '/me/feedback', icon: 'mdi-message-draw' },
        { label: 'รายงานส่วนบุคคล', to: '/me/report', icon: 'mdi-file-chart-outline' },
      ]
    }
  ]
}

export function useMenu(roleInput = 'user') {
  const r = isRef(roleInput) ? roleInput : ref(roleInput)

  // ให้เมนูปลอดภัยแม้ role ยังไม่พร้อม (ตอน hydrate แรก ๆ)
  const menu = computed(() => {
    const key = normalizeRole(r.value)
    return MAP[key] || MAP.user
  })

  return { menu }
}
