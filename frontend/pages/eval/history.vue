<script setup>
definePageMeta({
  layout: 'evaluator',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluator',
})

import { ref, onMounted } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const history = ref([])

/* ---------- filter ---------- */
const periods = ref([])
const filterPeriod = ref(null)

async function fetchPeriods() {
  const token = localStorage.getItem('auth_token')
  const res = await fetch(`${config.public.apiBase}/api/periods`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (res.ok) {
    const data = await res.json()
    periods.value = (data.items || data).map(p => ({ title: p.name_th, value: p.id }))
    periods.value.unshift({ title: 'ทุกรอบ', value: null })
  }
}

/* ---------- fetch history ---------- */
async function fetchHistory() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')
    const params = new URLSearchParams()
    if (filterPeriod.value) params.set('period_id', filterPeriod.value)

    const qs = params.toString() ? `?${params}` : ''
    const res = await fetch(
      `${config.public.apiBase}/api/evaluation-results/evaluator/history${qs}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')
    const data = await res.json()
    history.value = data.items || []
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

function formatDate(d) {
  if (!d) return '-'
  return new Date(d).toLocaleString('th-TH', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function applyFilter() {
  fetchHistory()
}

onMounted(async () => {
  await fetchPeriods()
  await fetchHistory()
})
</script>

<template>
  <v-card>
    <v-card-title class="text-h6">
      <v-icon icon="mdi-history" class="mr-2" />
      ประวัติการส่ง/แก้ไขผลการประเมิน (History)
    </v-card-title>

    <v-divider />

    <!-- Filter -->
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
      </v-row>
    </v-card-text>

    <v-divider class="mt-3" />

    <v-card-text>
      <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

      <v-progress-linear v-if="loading" indeterminate color="purple" class="mb-4" />

      <v-table v-if="!loading && history.length" density="compact">
        <thead>
          <tr>
            <th>ผู้ถูกประเมิน</th>
            <th>รอบ</th>
            <th>หัวข้อ</th>
            <th>ตัวชี้วัด</th>
            <th>คะแนน</th>
            <th>สถานะ</th>
            <th>วันที่ส่ง</th>
            <th>แก้ไขล่าสุด</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in history" :key="item.id">
            <td>{{ item.evaluatee_name }}</td>
            <td>{{ item.period }}</td>
            <td>{{ item.topic_title }}</td>
            <td>
              <div>{{ item.indicator_name }}</div>
              <div class="text-caption text-grey">{{ item.indicator_code }}</div>
            </td>
            <td>
              <template v-if="item.indicator_type === 'yes_no'">
                <v-chip size="small" :color="item.value_yes_no ? 'success' : 'error'">
                  {{ item.value_yes_no ? 'ใช่' : 'ไม่ใช่' }}
                </v-chip>
              </template>
              <template v-else>
                {{ item.score ?? '-' }}
              </template>
            </td>
            <td>
              <v-chip size="small" :color="statusColor(item.status)">
                {{ item.status }}
              </v-chip>
            </td>
            <td>{{ formatDate(item.created_at) }}</td>
            <td>{{ formatDate(item.updated_at) }}</td>
          </tr>
        </tbody>
      </v-table>

      <div v-if="!loading && !history.length" class="text-center text-grey py-6">
        <v-icon icon="mdi-history" size="48" class="mb-2" />
        <p>ยังไม่มีประวัติการประเมิน</p>
      </div>
    </v-card-text>
  </v-card>
</template>
