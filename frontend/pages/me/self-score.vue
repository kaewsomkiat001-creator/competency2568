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
const assignments = ref([])
const selectedAssignment = ref(null)
const details = ref([])
const detailLoading = ref(false)

async function fetchAssignments() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')
    const res = await fetch(`${config.public.apiBase}/api/assignments/evaluatee`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')

    const data = await res.json()
    const items = Array.isArray(data) ? data : data.items || []
    // แสดงเฉพาะ submitted/locked
    assignments.value = items.filter(a => a.status === 'submitted' || a.status === 'locked')
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

async function viewScores(assignmentId) {
  selectedAssignment.value = assignmentId
  detailLoading.value = true
  try {
    const token = localStorage.getItem('auth_token')
    const res = await fetch(
      `${config.public.apiBase}/api/evaluation-results/assignment/${assignmentId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )

    if (!res.ok) throw new Error('โหลดผลคะแนนไม่สำเร็จ')

    const data = await res.json()
    details.value = data.details || []
  } catch (err) {
    error.value = err.message
  } finally {
    detailLoading.value = false
  }
}

// Group by topic
function groupedByTopic() {
  const map = {}
  details.value.forEach(d => {
    if (!map[d.topic_id]) {
      map[d.topic_id] = {
        topic_code: d.topic_code,
        topic_title: d.topic_title,
        items: [],
      }
    }
    map[d.topic_id].items.push(d)
  })
  return Object.values(map)
}

onMounted(fetchAssignments)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-4">📋 คะแนนที่ได้รับ (อ่านอย่างเดียว)</h1>

    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <template v-if="!loading">
      <!-- Assignment List -->
      <v-card class="mb-4" v-if="!selectedAssignment">
        <v-card-title>เลือกรอบการประเมินเพื่อดูคะแนน</v-card-title>
        <v-list>
          <v-list-item
            v-for="a in assignments"
            :key="a.assignment_id"
            @click="viewScores(a.assignment_id)"
          >
            <v-list-item-title>{{ a.evaluator_name }} — {{ a.period }}</v-list-item-title>
            <v-list-item-subtitle>
              <v-chip size="x-small" :color="a.status === 'submitted' ? 'info' : 'success'">
                {{ a.status }}
              </v-chip>
            </v-list-item-subtitle>
            <template #append>
              <v-icon icon="mdi-chevron-right" />
            </template>
          </v-list-item>
          <v-list-item v-if="!assignments.length">
            <v-list-item-title class="text-grey">ยังไม่มีผลการประเมิน</v-list-item-title>
          </v-list-item>
        </v-list>
      </v-card>

      <!-- Score Detail -->
      <template v-if="selectedAssignment">
        <v-btn variant="text" prepend-icon="mdi-arrow-left" @click="selectedAssignment = null; details = []" class="mb-4">
          กลับ
        </v-btn>

        <v-progress-linear v-if="detailLoading" indeterminate color="primary" class="mb-4" />

        <v-card v-for="group in groupedByTopic()" :key="group.topic_code" class="mb-4">
          <v-card-title class="d-flex align-center">
            <v-icon icon="mdi-folder-outline" class="mr-2" />
            {{ group.topic_title }}
          </v-card-title>

          <v-table density="compact">
            <thead>
              <tr>
                <th>รหัส</th>
                <th>ตัวชี้วัด</th>
                <th>คะแนน</th>
                <th>สูงสุด</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in group.items" :key="item.id">
                <td>{{ item.indicator_code }}</td>
                <td>{{ item.indicator_name }}</td>
                <td>
                  <v-chip size="small" color="primary">{{ item.score ?? '-' }}</v-chip>
                </td>
                <td>{{ item.max_score }}</td>
              </tr>
            </tbody>
          </v-table>
        </v-card>

        <v-alert v-if="!detailLoading && !details.length" type="info" variant="tonal">
          ยังไม่มีคะแนน
        </v-alert>
      </template>
    </template>
  </div>
</template>
