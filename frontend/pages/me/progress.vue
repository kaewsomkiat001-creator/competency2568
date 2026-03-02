<script setup>
definePageMeta({
  layout: 'evaluatee',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluatee',
})

import { ref, onMounted, computed } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const items = ref([])

async function fetchProgress() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')
    const res = await fetch(`${config.public.apiBase}/api/evaluation-results/evaluatee`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')

    const data = await res.json()
    items.value = data.items || []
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

function statusLabel(status) {
  if (status === 'draft') return 'รอการประเมิน'
  if (status === 'submitted') return 'ประเมินแล้ว'
  if (status === 'locked') return 'ปิดรอบ'
  return status || 'ไม่ทราบ'
}

const progressPercent = computed(() => {
  if (!items.value.length) return 0
  const done = items.value.filter(i => i.status === 'submitted' || i.status === 'locked').length
  return Math.round((done / items.value.length) * 100)
})

onMounted(fetchProgress)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-4">📊 ความคืบหน้าการประเมิน</h1>

    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <template v-if="!loading">
      <!-- Progress Bar -->
      <v-card class="mb-4 pa-4">
        <div class="text-body-1 mb-2">
          สำเร็จ: {{ progressPercent }}%
        </div>
        <v-progress-linear
          :model-value="progressPercent"
          height="20"
          :color="progressPercent === 100 ? 'success' : 'primary'"
          rounded
        >
          <template #default>
            <span class="text-caption font-weight-bold text-white">
              {{ progressPercent }}%
            </span>
          </template>
        </v-progress-linear>
      </v-card>

      <!-- Detail Table -->
      <v-card>
        <v-table>
          <thead>
            <tr>
              <th>ผู้ประเมิน</th>
              <th>รอบ</th>
              <th>สถานะ</th>
              <th>วันที่</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in items" :key="item.assignment_id">
              <td>{{ item.evaluator_name }}</td>
              <td>{{ item.period }}</td>
              <td>
                <v-chip size="small" :color="statusColor(item.status)">
                  {{ statusLabel(item.status) }}
                </v-chip>
              </td>
              <td>{{ item.created_at ? new Date(item.created_at).toLocaleDateString('th-TH') : '-' }}</td>
            </tr>
            <tr v-if="!items.length">
              <td colspan="4" class="text-center text-grey">ยังไม่มีข้อมูล</td>
            </tr>
          </tbody>
        </v-table>
      </v-card>
    </template>
  </div>
</template>
