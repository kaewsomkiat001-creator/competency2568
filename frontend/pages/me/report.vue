<script setup>
definePageMeta({
  layout: 'evaluatee',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluatee',
})

import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'

const config = useRuntimeConfig()
const auth = useAuthStore()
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
    // แสดงเฉพาะ submitted/locked สำหรับรายงาน
    assignments.value = items.filter(a => a.status === 'submitted' || a.status === 'locked')
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

async function selectReport(a) {
  selectedAssignment.value = a
  detailLoading.value = true
  try {
    const token = localStorage.getItem('auth_token')
    const res = await fetch(
      `${config.public.apiBase}/api/evaluation-results/assignment/${a.assignment_id}`,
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

function goBack() {
  selectedAssignment.value = null
  details.value = []
}

function groupedByTopic() {
  const map = {}
  details.value.forEach(d => {
    if (!map[d.topic_id]) {
      map[d.topic_id] = { topic_code: d.topic_code, topic_title: d.topic_title, items: [] }
    }
    map[d.topic_id].items.push(d)
  })
  return Object.values(map)
}

const totalScore = computed(() => {
  return details.value.reduce((sum, d) => sum + (d.score || 0), 0)
})

const maxScore = computed(() => {
  return details.value.reduce((sum, d) => sum + (d.max_score || 0), 0)
})

const percentage = computed(() => {
  if (!maxScore.value) return 0
  return ((totalScore.value / maxScore.value) * 100).toFixed(1)
})

function printReport() {
  window.print()
}

const today = new Date().toLocaleDateString('th-TH', {
  year: 'numeric',
  month: 'long',
  day: 'numeric',
})

onMounted(fetchAssignments)
</script>

<template>
  <div>
    <!-- Screen header (hidden on print) -->
    <div class="no-print">
      <h1 class="text-h5 font-weight-bold mb-1">
        <v-icon icon="mdi-file-chart-outline" class="mr-1" />
        รายงานผลส่วนบุคคล
      </h1>
      <p class="text-body-2 text-grey mb-5">เลือกรอบการประเมินเพื่อพิมพ์รายงาน PDF</p>

      <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
      <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-6" />
    </div>

    <!-- Assignment Selector (hidden on print) -->
    <template v-if="!loading && !selectedAssignment">
      <v-card class="no-print">
        <v-card-title class="d-flex align-center">
          <v-icon icon="mdi-format-list-bulleted" class="mr-2" />
          เลือกรอบการประเมินเพื่อดูรายงาน
        </v-card-title>
        <v-divider />
        <v-list>
          <v-list-item
            v-for="a in assignments"
            :key="a.assignment_id"
            @click="selectReport(a)"
            prepend-icon="mdi-file-chart-outline"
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
            <v-list-item-title class="text-grey text-center">ยังไม่มีผลการประเมินที่พร้อมพิมพ์</v-list-item-title>
          </v-list-item>
        </v-list>
      </v-card>
    </template>

    <!-- Report Content -->
    <template v-if="selectedAssignment">
      <!-- Action bar (hidden on print) -->
      <div class="d-flex align-center gap-2 mb-4 no-print">
        <v-btn variant="text" prepend-icon="mdi-arrow-left" @click="goBack">
          กลับไปรายการ
        </v-btn>
        <v-spacer />
        <v-btn
          color="primary"
          prepend-icon="mdi-printer"
          @click="printReport"
          :disabled="detailLoading"
        >
          พิมพ์ / บันทึก PDF
        </v-btn>
      </div>

      <v-progress-linear v-if="detailLoading" indeterminate color="primary" class="mb-4 no-print" />

      <!-- Printable report -->
      <div class="report-container" v-if="!detailLoading">
        <div class="report-header">
          <h2 class="report-title">รายงานผลการประเมินบุคลากร</h2>
          <p class="report-subtitle">Personnel Evaluation Report</p>
        </div>

        <v-divider class="mb-4" />

        <v-row class="mb-4">
          <v-col cols="6">
            <div class="text-caption text-grey">ชื่อ-สกุล</div>
            <div class="font-weight-bold">{{ auth.user?.name || '-' }}</div>
          </v-col>
          <v-col cols="6">
            <div class="text-caption text-grey">อีเมล</div>
            <div class="font-weight-bold">{{ auth.user?.email || '-' }}</div>
          </v-col>
          <v-col cols="6">
            <div class="text-caption text-grey">ผู้ประเมิน</div>
            <div class="font-weight-bold">{{ selectedAssignment.evaluator_name }}</div>
          </v-col>
          <v-col cols="6">
            <div class="text-caption text-grey">รอบการประเมิน</div>
            <div class="font-weight-bold">{{ selectedAssignment.period }}</div>
          </v-col>
          <v-col cols="6">
            <div class="text-caption text-grey">วันที่ออกรายงาน</div>
            <div class="font-weight-bold">{{ today }}</div>
          </v-col>
          <v-col cols="6">
            <div class="text-caption text-grey">สถานะ</div>
            <div class="font-weight-bold">{{ selectedAssignment.status }}</div>
          </v-col>
        </v-row>

        <v-divider class="mb-4" />

        <!-- Score groups -->
        <v-card v-for="group in groupedByTopic()" :key="group.topic_code" class="mb-4" variant="outlined">
          <v-card-title class="text-body-1 font-weight-bold d-flex align-center">
            {{ group.topic_title }}
            <v-chip size="small" class="ml-2" variant="tonal">{{ group.topic_code }}</v-chip>
          </v-card-title>

          <v-table density="compact">
            <thead>
              <tr>
                <th>รหัส</th>
                <th>ตัวชี้วัด</th>
                <th class="text-center">คะแนน</th>
                <th class="text-center">คะแนนเต็ม</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in group.items" :key="item.id">
                <td>{{ item.indicator_code }}</td>
                <td>{{ item.indicator_name }}</td>
                <td class="text-center font-weight-bold">{{ item.score ?? '-' }}</td>
                <td class="text-center">{{ item.max_score }}</td>
              </tr>
            </tbody>
          </v-table>
        </v-card>

        <!-- Summary -->
        <v-card class="pa-4" color="primary" variant="tonal">
          <div class="d-flex justify-space-between align-center flex-wrap gap-4">
            <div>
              <div class="text-caption">คะแนนรวม</div>
              <div class="text-h5 font-weight-bold">{{ totalScore }} / {{ maxScore }}</div>
            </div>
            <div>
              <div class="text-caption">คิดเป็นร้อยละ</div>
              <div class="text-h5 font-weight-bold">{{ percentage }}%</div>
            </div>
          </div>
        </v-card>

        <v-alert v-if="!details.length" type="info" variant="tonal" class="mt-4">
          ยังไม่มีคะแนนสำหรับรอบนี้
        </v-alert>
      </div>
    </template>
  </div>
</template>

<style scoped>
.report-container {
  background: white;
  padding: 2rem;
  border-radius: 12px;
  border: 1px solid #e0e0e0;
}

.report-header {
  text-align: center;
  margin-bottom: 1.5rem;
}

.report-title {
  font-size: 1.4rem;
  font-weight: 700;
  color: #1a1a2e;
}

.report-subtitle {
  font-size: 0.9rem;
  color: #666;
  margin-top: 0.25rem;
}

/* Print styles */
@media print {
  .no-print {
    display: none !important;
  }

  .report-container {
    border: none;
    padding: 0;
    box-shadow: none;
  }

  .v-card {
    box-shadow: none !important;
    break-inside: avoid;
  }
}
</style>
