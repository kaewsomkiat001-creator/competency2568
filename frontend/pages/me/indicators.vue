<script setup>
definePageMeta({
  layout: 'evaluatee',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluatee',
})

import { ref, onMounted } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const indicators = ref([])

async function fetchIndicators() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')
    const res = await fetch(`${config.public.apiBase}/api/indicators`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')

    const data = await res.json()
    indicators.value = data.items || []
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

// Group indicators by topic
function groupedByTopic() {
  const map = {}
  indicators.value.forEach(ind => {
    if (!map[ind.topic_id]) {
      map[ind.topic_id] = {
        topic_code: ind.topic_code,
        topic_title: ind.topic_title,
        items: [],
      }
    }
    map[ind.topic_id].items.push(ind)
  })
  return Object.values(map)
}

onMounted(fetchIndicators)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-4">📋 ตัวชี้วัดที่ใช้ในการประเมิน</h1>

    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <template v-if="!loading">
      <v-card v-for="group in groupedByTopic()" :key="group.topic_code" class="mb-4">
        <v-card-title class="d-flex align-center">
          <v-icon icon="mdi-folder-outline" class="mr-2" />
          {{ group.topic_title }}
          <v-chip size="small" class="ml-2" color="primary" variant="tonal">
            {{ group.topic_code }}
          </v-chip>
        </v-card-title>

        <v-table density="compact">
          <thead>
            <tr>
              <th>รหัส</th>
              <th>ตัวชี้วัด</th>
              <th>คะแนนสูงสุด</th>
              <th>น้ำหนัก</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ind in group.items" :key="ind.id">
              <td>{{ ind.code }}</td>
              <td>{{ ind.name_th }}</td>
              <td>{{ ind.max_score }}</td>
              <td>{{ ind.weight }}</td>
            </tr>
          </tbody>
        </v-table>
      </v-card>

      <v-alert v-if="!indicators.length" type="info" variant="tonal">
        ยังไม่มีตัวชี้วัด
      </v-alert>
    </template>
  </div>
</template>
