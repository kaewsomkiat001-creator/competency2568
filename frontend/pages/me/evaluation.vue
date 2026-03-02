<script setup>
definePageMeta({
  layout: 'evaluatee',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluatee',
})

import { ref, computed, onMounted } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const assignments = ref([])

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
    assignments.value = Array.isArray(data) ? data : data.items || []
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

/* ---------- computed stats ---------- */
const totalCount    = computed(() => assignments.value.length)
const draftCount    = computed(() => assignments.value.filter(a => a.status === 'draft').length)
const submittedCount = computed(() => assignments.value.filter(a => a.status === 'submitted').length)
const lockedCount   = computed(() => assignments.value.filter(a => a.status === 'locked').length)

const statCards = computed(() => [
  { title: 'ทั้งหมด',      value: totalCount.value,     icon: 'mdi-clipboard-list-outline', color: 'primary' },
  { title: 'รอประเมิน',    value: draftCount.value,     icon: 'mdi-pencil-outline',         color: 'warning' },
  { title: 'ส่งแล้ว',       value: submittedCount.value, icon: 'mdi-check-circle-outline',   color: 'info' },
  { title: 'ปิดรอบ',       value: lockedCount.value,    icon: 'mdi-lock-outline',           color: 'success' },
])

/* ---------- score detail ---------- */
const selectedAssignment = ref(null)
const details = ref([])
const detailLoading = ref(false)

async function viewDetail(a) {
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

function statusColor(s) {
  if (s === 'draft') return 'warning'
  if (s === 'submitted') return 'info'
  if (s === 'locked') return 'success'
  return 'grey'
}

function statusLabel(s) {
  if (s === 'draft') return 'รอการประเมิน'
  if (s === 'submitted') return 'ประเมินแล้ว'
  if (s === 'locked') return 'ปิดรอบ'
  return s || 'ไม่ทราบ'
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

onMounted(fetchAssignments)
</script>

<template>
  <div>
    <h1 class="text-h5 font-weight-bold mb-1">
      <v-icon icon="mdi-clipboard-text-outline" class="mr-1" />
      ผลการประเมินของฉัน
    </h1>
    <p class="text-body-2 text-grey mb-5">ดูหัวข้อ ตัวชี้วัด สถานะ และคะแนนที่ได้รับ</p>

    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-6" />

    <!-- Stat Cards -->
    <v-row v-if="!loading && !selectedAssignment" class="mb-4">
      <v-col v-for="c in statCards" :key="c.title" cols="6" sm="3">
        <v-card :color="c.color" variant="tonal" class="pa-4 text-center rounded-lg">
          <v-icon :icon="c.icon" size="32" class="mb-1" />
          <div class="text-h5 font-weight-bold">{{ c.value }}</div>
          <div class="text-caption">{{ c.title }}</div>
        </v-card>
      </v-col>
    </v-row>

    <!-- Assignment List -->
    <v-card v-if="!loading && !selectedAssignment">
      <v-card-title class="d-flex align-center">
        <v-icon icon="mdi-format-list-bulleted" class="mr-2" />
        รายการประเมินทั้งหมด
      </v-card-title>
      <v-divider />

      <v-table density="comfortable">
        <thead>
          <tr>
            <th>ผู้ประเมิน</th>
            <th>รอบ</th>
            <th>สถานะ</th>
            <th>วันที่</th>
            <th class="text-center">รายละเอียด</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in assignments" :key="a.assignment_id">
            <td>{{ a.evaluator_name }}</td>
            <td>{{ a.period }}</td>
            <td>
              <v-chip size="small" :color="statusColor(a.status)">
                {{ statusLabel(a.status) }}
              </v-chip>
            </td>
            <td>{{ a.created_at ? new Date(a.created_at).toLocaleDateString('th-TH') : '-' }}</td>
            <td class="text-center">
              <v-btn
                size="small"
                variant="tonal"
                color="primary"
                prepend-icon="mdi-eye-outline"
                @click="viewDetail(a)"
                :disabled="a.status === 'draft'"
              >
                ดูคะแนน
              </v-btn>
            </td>
          </tr>
          <tr v-if="!assignments.length">
            <td colspan="5" class="text-center text-grey py-6">ยังไม่มีรายการประเมิน</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <!-- Score Detail -->
    <template v-if="selectedAssignment">
      <v-btn variant="text" prepend-icon="mdi-arrow-left" @click="goBack" class="mb-4">
        กลับไปรายการ
      </v-btn>

      <v-card class="mb-4 pa-4" variant="tonal" color="primary">
        <div class="d-flex align-center gap-4 flex-wrap">
          <div>
            <div class="text-caption">ผู้ประเมิน</div>
            <div class="font-weight-bold">{{ selectedAssignment.evaluator_name }}</div>
          </div>
          <div>
            <div class="text-caption">รอบ</div>
            <div class="font-weight-bold">{{ selectedAssignment.period }}</div>
          </div>
          <div>
            <div class="text-caption">สถานะ</div>
            <v-chip size="small" :color="statusColor(selectedAssignment.status)">
              {{ statusLabel(selectedAssignment.status) }}
            </v-chip>
          </div>
        </div>
      </v-card>

      <v-progress-linear v-if="detailLoading" indeterminate color="primary" class="mb-4" />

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
        ยังไม่มีคะแนนสำหรับรอบนี้
      </v-alert>
    </template>
  </div>
</template>
