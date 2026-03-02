<script setup>
definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'role'],
  requiredRole: 'admin',
})

import { ref, onMounted, computed } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const assignments = ref([])

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')
    const res = await fetch(`${config.public.apiBase}/api/assignments`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')

    const data = await res.json()
    assignments.value = data.items || []
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

const stats = computed(() => {
  const all = assignments.value.length
  const draft = assignments.value.filter(a => a.status === 'draft' || !a.status).length
  const submitted = assignments.value.filter(a => a.status === 'submitted').length
  const locked = assignments.value.filter(a => a.status === 'locked').length
  return { all, draft, submitted, locked }
})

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
    <h1 class="text-h5 mb-4">📊 ติดตามการประเมิน (Monitor)</h1>

    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <template v-if="!loading">
      <!-- Stats Cards -->
      <v-row class="mb-4">
        <v-col cols="6" md="3">
          <v-card class="pa-4 text-center">
            <div class="text-h4 font-weight-bold">{{ stats.all }}</div>
            <div class="text-caption text-grey">ทั้งหมด</div>
          </v-card>
        </v-col>
        <v-col cols="6" md="3">
          <v-card class="pa-4 text-center" color="warning" variant="tonal">
            <div class="text-h4 font-weight-bold">{{ stats.draft }}</div>
            <div class="text-caption">Draft</div>
          </v-card>
        </v-col>
        <v-col cols="6" md="3">
          <v-card class="pa-4 text-center" color="info" variant="tonal">
            <div class="text-h4 font-weight-bold">{{ stats.submitted }}</div>
            <div class="text-caption">Submitted</div>
          </v-card>
        </v-col>
        <v-col cols="6" md="3">
          <v-card class="pa-4 text-center" color="success" variant="tonal">
            <div class="text-h4 font-weight-bold">{{ stats.locked }}</div>
            <div class="text-caption">Locked</div>
          </v-card>
        </v-col>
      </v-row>

      <!-- Assignment Table -->
      <v-card>
        <v-card-title>รายการการประเมินทั้งหมด</v-card-title>
        <v-table>
          <thead>
            <tr>
              <th>ID</th>
              <th>ผู้ประเมิน</th>
              <th>ผู้ถูกประเมิน</th>
              <th>รอบ</th>
              <th>สถานะ</th>
              <th>สร้างเมื่อ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in assignments" :key="a.assignment_id">
              <td>{{ a.assignment_id }}</td>
              <td>{{ a.evaluator_name }}</td>
              <td>{{ a.evaluatee_name }}</td>
              <td>{{ a.period }}</td>
              <td>
                <v-chip size="small" :color="statusColor(a.status)">
                  {{ a.status || 'draft' }}
                </v-chip>
              </td>
              <td>{{ a.created_at ? new Date(a.created_at).toLocaleDateString('th-TH') : '-' }}</td>
            </tr>
            <tr v-if="!assignments.length">
              <td colspan="6" class="text-center text-grey">ไม่มีข้อมูล</td>
            </tr>
          </tbody>
        </v-table>
      </v-card>
    </template>
  </div>
</template>
