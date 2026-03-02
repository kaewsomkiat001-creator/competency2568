<script setup>
definePageMeta({
  layout: 'evaluator',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluator',
})

import { ref, onMounted } from 'vue'

const route = useRoute()
const config = useRuntimeConfig()
const assignmentId = route.params.assignmentId

const loading = ref(true)
const error = ref('')
const assignment = ref(null)
const details = ref([])
const attachments = ref([])

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')
    const headers = { Authorization: `Bearer ${token}` }

    // ดึง assignment info
    const assignRes = await fetch(`${config.public.apiBase}/api/assignments/${assignmentId}`, { headers })
    if (!assignRes.ok) throw new Error('โหลดข้อมูล assignment ไม่สำเร็จ')
    assignment.value = await assignRes.json()

    // ดึงผลการประเมิน
    const resultRes = await fetch(`${config.public.apiBase}/api/evaluation-results/assignment/${assignmentId}`, { headers })
    if (!resultRes.ok) throw new Error('โหลดผลการประเมินไม่สำเร็จ')
    const resultData = await resultRes.json()
    details.value = resultData.details || []
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
  // fetch attachments after assignment is loaded
  await fetchAttachments()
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

onMounted(fetchData)

/* ---- fetch approved attachments ---- */
async function fetchAttachments() {
  if (!assignment.value) return
  try {
    const token = localStorage.getItem('auth_token')
    const params = new URLSearchParams()
    const a = assignment.value.data ?? assignment.value
    if (a.period_id) params.set('period_id', a.period_id)
    if (a.evaluatee_id) params.set('evaluatee_id', a.evaluatee_id)

    const res = await fetch(
      `${config.public.apiBase}/api/attachments?${params}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    if (!res.ok) return
    const data = await res.json()
    attachments.value = data.items || []
  } catch (e) {
    console.error('fetchAttachments error', e)
  }
}

function downloadFile(id, fileName) {
  const token = localStorage.getItem('auth_token')
  fetch(`${config.public.apiBase}/api/attachments/${id}/download`, {
    headers: { Authorization: `Bearer ${token}` },
  })
    .then(r => r.blob())
    .then(blob => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = fileName
      a.click()
      URL.revokeObjectURL(a.href)
    })
}

function formatSize(bytes) {
  if (!bytes) return '-'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1048576).toFixed(1) + ' MB'
}

function formatDate(d) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('th-TH', {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  })
}
</script>

<template>
  <div>
    <v-btn variant="text" prepend-icon="mdi-arrow-left" to="/eval/results" class="mb-4">
      กลับ
    </v-btn>

    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <v-progress-linear v-if="loading" indeterminate color="purple" class="mb-4" />

    <template v-if="!loading && assignment">
      <v-card class="mb-4">
        <v-card-title class="text-h6">ผลการประเมิน (อ่านอย่างเดียว)</v-card-title>
        <v-card-text>
          <p><b>ผู้ถูกประเมิน:</b> {{ assignment.evaluatee_name }}</p>
          <p><b>รอบ:</b> {{ assignment.period }}</p>
          <v-chip size="small" :color="assignment.status === 'submitted' ? 'info' : 'success'">
            {{ assignment.status }}
          </v-chip>
        </v-card-text>
      </v-card>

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
              <th>คะแนน</th>
              <th>หมายเหตุ</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in group.items" :key="item.id">
              <td>{{ item.indicator_code }}</td>
              <td>{{ item.indicator_name }}</td>
              <td>
                <v-chip size="small" color="primary">
                  {{ item.score ?? '-' }} / {{ item.max_score }}
                </v-chip>
              </td>
              <td>{{ item.notes || '-' }}</td>
            </tr>
          </tbody>
        </v-table>
      </v-card>

      <v-alert v-if="!details.length" type="info" variant="tonal">
        ยังไม่มีผลการประเมิน
      </v-alert>

      <!-- approved attachments -->
      <v-card v-if="attachments.length" class="mt-4" variant="outlined">
        <v-card-title class="text-subtitle-1 d-flex align-center">
          <v-icon icon="mdi-file-document-check-outline" class="mr-2" color="purple" />
          ไฟล์หลักฐานที่อนุมัติแล้ว ({{ attachments.length }} ไฟล์)
        </v-card-title>
        <v-table density="compact">
          <thead>
            <tr>
              <th>ตัวชี้วัด</th>
              <th>ชนิดหลักฐาน</th>
              <th>ชื่อไฟล์</th>
              <th>ขนาด</th>
              <th>วันที่อัปโหลด</th>
              <th class="text-center">ดาวน์โหลด</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in attachments" :key="a.id">
              <td>
                <span v-if="a.indicator_code" class="text-caption text-grey mr-1">{{ a.indicator_code }}</span>
                {{ a.indicator_name || '-' }}
              </td>
              <td>{{ a.evidence_type || '-' }}</td>
              <td>{{ a.file_name }}</td>
              <td>{{ formatSize(a.size_bytes) }}</td>
              <td>{{ formatDate(a.created_at) }}</td>
              <td class="text-center">
                <v-btn icon size="small" variant="tonal" color="info" @click="downloadFile(a.id, a.file_name)">
                  <v-icon icon="mdi-download" />
                  <v-tooltip activator="parent" location="top">ดาวน์โหลด</v-tooltip>
                </v-btn>
              </td>
            </tr>
          </tbody>
        </v-table>
      </v-card>
    </template>
  </div>
</template>
