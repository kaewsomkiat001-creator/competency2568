<script setup>
definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'role'],
  requiredRole: 'admin',
})

import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'

const config = useRuntimeConfig()
const auth = useAuthStore()

const loading = ref(true)
const error = ref('')

const assignments = ref([])
const periods = ref([])
const users = ref([])

/* ---------- computed stats ---------- */
const totalAssignments = computed(() => assignments.value.length)
const draftCount   = computed(() => assignments.value.filter(a => a.status === 'draft' || !a.status).length)
const submittedCount = computed(() => assignments.value.filter(a => a.status === 'submitted').length)
const lockedCount  = computed(() => assignments.value.filter(a => a.status === 'locked').length)
const totalPeriods = computed(() => periods.value.length)
const totalUsers   = computed(() => users.value.length)

const cards = computed(() => [
  { title: 'Assignments ทั้งหมด', value: totalAssignments.value, icon: 'mdi-clipboard-list-outline', color: 'primary' },
  { title: 'รอประเมิน (Draft)',   value: draftCount.value,       icon: 'mdi-pencil-outline',         color: 'secondary' },
  { title: 'ส่งแล้ว (Submitted)', value: submittedCount.value,   icon: 'mdi-check-circle-outline',   color: 'primary' },
  { title: 'ล็อกแล้ว (Locked)',   value: lockedCount.value,      icon: 'mdi-lock-outline',           color: 'secondary' },
  { title: 'รอบการประเมิน',       value: totalPeriods.value,     icon: 'mdi-calendar-range',         color: 'primary' },
  { title: 'ผู้ใช้งานทั้งหมด',     value: totalUsers.value,       icon: 'mdi-account-group',          color: 'secondary' },
])

/* ---------- recent assignments ---------- */
const recentAssignments = computed(() =>
  assignments.value.slice(0, 5)
)

/* ---------- fetch ---------- */
async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')
    const headers = { Authorization: `Bearer ${token}` }

    const [assignRes, periodRes, userRes] = await Promise.all([
      fetch(`${config.public.apiBase}/api/assignments`, { headers }),
      fetch(`${config.public.apiBase}/api/periods`, { headers }),
      fetch(`${config.public.apiBase}/api/users`, { headers }),
    ])

    if (!assignRes.ok) throw new Error('โหลด assignments ไม่สำเร็จ')

    const assignData = await assignRes.json()
    const periodData = await periodRes.json()
    const userData = await userRes.json()

    assignments.value = assignData.items || []
    periods.value = periodData.items || []
    users.value = userData.data || userData.items || userData || []
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

function statusColor(status) {
  if (status === 'draft') return 'warning'
  if (status === 'submitted') return 'info'
  if (status === 'locked') return 'success'
  return 'grey'
}

onMounted(fetchData)
</script>

<template>
  <div>
    <!-- greeting -->
    <h1 class="text-h5 font-weight-bold mb-1">
      <v-icon icon="mdi-shield-crown-outline" class="mr-1" />
      สวัสดี, {{ auth.user?.name || 'Admin' }}
    </h1>
    <p class="text-body-2 text-grey mb-6">ภาพรวมระบบประเมินบุคลากร</p>

    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-6" />

    <!-- stat cards -->
    <v-row v-if="!loading">
      <v-col
        v-for="c in cards"
        :key="c.title"
        cols="6"
        md="4"
        lg="2"
      >
        <v-card :color="c.color" variant="tonal" class="pa-4 text-center rounded-lg">
          <v-icon :icon="c.icon" size="36" class="mb-2" />
          <div class="text-h5 font-weight-bold">{{ c.value }}</div>
          <div class="text-caption">{{ c.title }}</div>
        </v-card>
      </v-col>
    </v-row>

    <!-- recent assignments -->
    <v-card class="mt-6" v-if="!loading && recentAssignments.length">
      <v-card-title class="d-flex align-center">
        <v-icon icon="mdi-history" class="mr-2" />
        การจัดผู้ประเมินล่าสุด
        <v-spacer />
        <v-btn size="small" variant="text" color="primary" to="/admin/assignments">
          ดูทั้งหมด
        </v-btn>
      </v-card-title>

      <v-divider />

      <v-table density="compact">
        <thead>
          <tr>
            <th>ID</th>
            <th>ผู้ประเมิน</th>
            <th>ผู้ถูกประเมิน</th>
            <th>รอบ</th>
            <th>สถานะ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in recentAssignments" :key="a.assignment_id">
            <td>{{ a.assignment_id }}</td>
            <td>{{ a.evaluator_name }}</td>
            <td>{{ a.evaluatee_name }}</td>
            <td>{{ a.period }}</td>
            <td>
              <v-chip size="small" :color="statusColor(a.status)">
                {{ a.status || 'draft' }}
              </v-chip>
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <!-- quick links -->
    <v-row class="mt-6" v-if="!loading">
      <v-col cols="12" sm="3">
        <v-btn block color="primary" variant="outlined" prepend-icon="mdi-calendar-range" to="/admin/periods">
          รอบการประเมิน
        </v-btn>
      </v-col>
      <v-col cols="12" sm="3">
        <v-btn block color="primary" variant="outlined" prepend-icon="mdi-format-list-bulleted" to="/admin/topics">
          หัวข้อ/ตัวชี้วัด
        </v-btn>
      </v-col>
      <v-col cols="12" sm="3">
        <v-btn block color="primary" variant="outlined" prepend-icon="mdi-account-multiple-check" to="/admin/assignments">
          การจัดผู้ประเมิน
        </v-btn>
      </v-col>
      <v-col cols="12" sm="3">
        <v-btn block color="primary" variant="outlined" prepend-icon="mdi-progress-check" to="/admin/monitor">
          ติดตามการประเมิน
        </v-btn>
      </v-col>
    </v-row>
  </div>
</template>
