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
const results = ref([])

async function fetchResults() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')
    const res = await fetch(`${config.public.apiBase}/api/assignments/evaluator`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')

    const data = await res.json()
    // แสดงเฉพาะ submitted หรือ locked
    results.value = (Array.isArray(data) ? data : data.items || []).filter(
      r => r.status === 'submitted' || r.status === 'locked'
    )
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

function statusColor(status) {
  if (status === 'submitted') return 'info'
  if (status === 'locked') return 'success'
  return 'grey'
}

onMounted(fetchResults)
</script>

<template>
  <v-card>
    <v-card-title class="text-h6">
      ผลการประเมิน (Results)
    </v-card-title>

    <v-divider />

    <v-card-text>
      <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

      <v-progress-linear v-if="loading" indeterminate color="purple" class="mb-4" />

      <v-table v-if="!loading && results.length">
        <thead>
          <tr>
            <th>ผู้ถูกประเมิน</th>
            <th>รอบ</th>
            <th>สถานะ</th>
            <th>วันที่สร้าง</th>
            <th></th>
          </tr>
        </thead>

        <tbody>
          <tr v-for="item in results" :key="item.assignment_id">
            <td>{{ item.evaluatee_name }}</td>
            <td>{{ item.period }}</td>

            <td>
              <v-chip size="small" :color="statusColor(item.status)">
                {{ item.status }}
              </v-chip>
            </td>

            <td>{{ item.created_at ? new Date(item.created_at).toLocaleDateString('th-TH') : '-' }}</td>

            <td class="text-right">
              <v-btn
                size="small"
                variant="outlined"
                :to="`/eval/results/${item.assignment_id}`"
              >
                ดูรายละเอียด
              </v-btn>
            </td>
          </tr>
        </tbody>
      </v-table>

      <div v-if="!loading && !results.length" class="text-center text-grey py-4">
        ยังไม่มีผลการประเมิน
      </div>
    </v-card-text>
  </v-card>
</template>
