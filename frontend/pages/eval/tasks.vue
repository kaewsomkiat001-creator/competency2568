<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRuntimeConfig, useRouter } from '#imports'

definePageMeta({
  layout: 'evaluator',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluator',
})

const router = useRouter()
const config = useRuntimeConfig()

const loading = ref(true)
const error = ref('')
const tasks = ref([])

/* ---------- filter refs ---------- */
const periods = ref([])
const departments = ref([])
const filterPeriod = ref(null)
const filterDept = ref(null)
const filterStatus = ref(null)

const statusOptions = [
  { title: 'ทั้งหมด', value: null },
  { title: 'รอประเมิน (draft)', value: 'draft' },
  { title: 'ส่งแล้ว (submitted)', value: 'submitted' },
  { title: 'ล็อก (locked)', value: 'locked' },
]

/* ---------- fetch lookup data ---------- */
async function fetchLookups() {
  const token = localStorage.getItem('auth_token')
  const headers = { Authorization: `Bearer ${token}` }

  const [pRes, dRes] = await Promise.all([
    fetch(`${config.public.apiBase}/api/periods`, { headers }),
    fetch(`${config.public.apiBase}/api/departments`, { headers }),
  ])

  if (pRes.ok) {
    const pData = await pRes.json()
    periods.value = (pData.items || pData).map(p => ({ title: p.name_th, value: p.id }))
    periods.value.unshift({ title: 'ทุกรอบ', value: null })
  }
  if (dRes.ok) {
    const dData = await dRes.json()
    departments.value = (dData.items || dData).map(d => ({ title: d.name_th, value: d.id }))
    departments.value.unshift({ title: 'ทุกแผนก', value: null })
  }
}

/* ---------- fetch tasks with filters ---------- */
async function fetchTasks() {
  loading.value = true
  error.value = ''

  try {
    const token = localStorage.getItem('auth_token')
    const params = new URLSearchParams()
    if (filterPeriod.value) params.set('period_id', filterPeriod.value)
    if (filterDept.value) params.set('dept_id', filterDept.value)
    if (filterStatus.value) params.set('status', filterStatus.value)

    const qs = params.toString() ? `?${params}` : ''
    const res = await fetch(
      `${config.public.apiBase}/api/assignments/evaluator${qs}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    if (!res.ok) throw new Error('ไม่สามารถโหลดงานประเมินได้')
    tasks.value = await res.json()
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

function applyFilter() {
  fetchTasks()
}

function goToScoring(task) {
  router.push(`/eval/scoring/${task.assignment_id}`)
}

function statusColor(status) {
  if (status === 'draft') return 'warning'
  if (status === 'submitted') return 'info'
  if (status === 'locked') return 'success'
  return 'grey'
}

onMounted(async () => {
  await fetchLookups()
  await fetchTasks()
})
</script>

<template>
  <v-card>
    <v-card-title class="text-h6">
      <v-icon icon="mdi-clipboard-check-outline" class="mr-2" />
      งานที่ต้องประเมิน (My Assignments)
    </v-card-title>

    <v-divider />

    <!-- Filter Bar -->
    <v-card-text class="pb-0">
      <v-row dense>
        <v-col cols="12" sm="4">
          <v-select
            v-model="filterPeriod"
            :items="periods"
            label="รอบการประเมิน"
            density="compact"
            variant="outlined"
            hide-details
            clearable
            @update:model-value="applyFilter"
          />
        </v-col>
        <v-col cols="12" sm="4">
          <v-select
            v-model="filterDept"
            :items="departments"
            label="แผนก"
            density="compact"
            variant="outlined"
            hide-details
            clearable
            @update:model-value="applyFilter"
          />
        </v-col>
        <v-col cols="12" sm="4">
          <v-select
            v-model="filterStatus"
            :items="statusOptions"
            label="สถานะ"
            density="compact"
            variant="outlined"
            hide-details
            clearable
            @update:model-value="applyFilter"
          />
        </v-col>
      </v-row>
    </v-card-text>

    <v-divider class="mt-3" />

    <v-card-text>
      <v-alert v-if="error" type="error" class="mb-4">
        {{ error }}
      </v-alert>

      <v-progress-linear
        v-if="loading"
        indeterminate
        color="purple"
        class="mb-4"
      />

      <v-table v-if="!loading && tasks.length">
        <thead>
          <tr>
            <th>ผู้ถูกประเมิน</th>
            <th>รอบ</th>
            <th>แผนก</th>
            <th>หลักฐาน</th>
            <th>สถานะ</th>
            <th>การกระทำ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="task in tasks" :key="task.assignment_id">
            <td>{{ task.evaluatee_name }}</td>
            <td>{{ task.period }}</td>
            <td>{{ task.department || '-' }}</td>
            <td>
              <v-chip
                size="small"
                :color="task.approved_files > 0 ? 'purple' : 'grey'"
                variant="tonal"
              >
                <v-icon icon="mdi-file-check-outline" size="14" class="mr-1" />
                {{ task.approved_files || 0 }} ไฟล์
              </v-chip>
            </td>
            <td>
              <v-chip size="small" :color="statusColor(task.status)">
                {{ task.status }}
              </v-chip>
            </td>
            <td>
              <v-btn
                size="small"
                color="purple"
                variant="flat"
                @click="goToScoring(task)"
              >
                <v-icon icon="mdi-pencil" class="mr-1" />
                ประเมิน
              </v-btn>
            </td>
          </tr>
        </tbody>
      </v-table>

      <div
        v-if="!loading && !tasks.length"
        class="text-center text-grey py-6"
      >
        <v-icon icon="mdi-clipboard-check" size="48" class="mb-2" />
        <p>ไม่มีงานที่ตรงตามเงื่อนไข</p>
      </div>
    </v-card-text>
  </v-card>
</template>
