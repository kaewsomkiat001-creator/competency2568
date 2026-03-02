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
const topics = ref([])
const indicators = ref([])
const uploadedFiles = ref([])

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
}

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const headers = authHeaders()
    const [aRes, tRes, iRes, fRes] = await Promise.all([
      fetch(`${config.public.apiBase}/api/assignments/evaluatee`, { headers }),
      fetch(`${config.public.apiBase}/api/topics`, { headers }),
      fetch(`${config.public.apiBase}/api/indicators`, { headers }),
      fetch(`${config.public.apiBase}/api/attachments`, { headers }).catch(() => ({ ok: false })),
    ])

    if (aRes.ok) {
      const aData = await aRes.json()
      assignments.value = Array.isArray(aData) ? aData : aData.items || []
    }
    if (tRes.ok) {
      const tData = await tRes.json()
      topics.value = (tData.items || []).filter(t => t.active)
    }
    if (iRes.ok) {
      const iData = await iRes.json()
      indicators.value = iData.items || []
    }
    if (fRes.ok) {
      const fData = await fRes.json()
      uploadedFiles.value = fData.items || []
    }
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

function indicatorsOf(topicId) {
  return indicators.value.filter(i => i.topic_id == topicId)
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

function typeLabel(t) {
  return t === 'score_1_4' ? 'คะแนน 1-4' : t === 'yes_no' ? 'ผ่าน/ไม่ผ่าน' : t
}

/* expand */
const expandedTopicId = ref(null)
function toggleExpand(topicId) {
  expandedTopicId.value = expandedTopicId.value === topicId ? null : topicId
}

function fileStatusColor(s) {
  if (s === 'pending') return 'warning'
  if (s === 'approved') return 'success'
  if (s === 'rejected') return 'error'
  return 'grey'
}
function fileStatusLabel(s) {
  if (s === 'pending') return 'รอตรวจ'
  if (s === 'approved') return 'อนุมัติ'
  if (s === 'rejected') return 'ปฏิเสธ'
  return s
}
function formatSize(bytes) {
  if (!bytes) return '-'
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1048576).toFixed(1) + ' MB'
}
function downloadFile(id, fileName) {
  fetch(`${config.public.apiBase}/api/attachments/${id}/download`, { headers: authHeaders() })
    .then(r => r.blob())
    .then(blob => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = fileName
      a.click()
      URL.revokeObjectURL(a.href)
    })
}

onMounted(fetchData)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-4">🏠 หน้าแรก — ภาพรวมการประเมิน</h1>

    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <template v-if="!loading">
      <!-- ============ หัวข้อการประเมินของคุณ ============ -->
      <v-card class="mb-6">
        <v-card-title class="d-flex align-center">
          <v-icon icon="mdi-clipboard-list" class="mr-2" color="primary" />
          หัวข้อการประเมินของคุณ
          <v-chip size="small" class="ml-2" color="primary" variant="tonal">
            {{ topics.length }} หัวข้อ
          </v-chip>
        </v-card-title>

        <v-card-text v-if="!topics.length" class="text-center text-grey py-6">
          <v-icon icon="mdi-information-outline" size="40" class="mb-2" />
          <div>ยังไม่มีหัวข้อที่ได้รับมอบหมาย</div>
        </v-card-text>

        <template v-else>
          <v-card
            v-for="t in topics" :key="t.id"
            variant="outlined"
            class="mx-4 mb-3"
            :class="{ 'border-primary': expandedTopicId === t.id }"
          >
            <v-card-title
              class="d-flex align-center justify-space-between py-2 cursor-pointer"
              style="min-height: 48px"
              @click="toggleExpand(t.id)"
            >
              <div class="d-flex align-center flex-wrap ga-2">
                <v-icon
                  :icon="expandedTopicId === t.id ? 'mdi-chevron-down' : 'mdi-chevron-right'"
                  size="20"
                />
                <v-chip size="x-small" color="primary" variant="flat">{{ t.code }}</v-chip>
                <span class="text-body-1 font-weight-medium">{{ t.title_th }}</span>
                <v-chip size="x-small" color="info" variant="tonal">
                  น้ำหนัก: {{ t.weight }}
                </v-chip>
                <v-chip size="x-small" color="secondary" variant="tonal">
                  <v-icon icon="mdi-format-list-checks" size="12" class="mr-1" />
                  {{ indicatorsOf(t.id).length }} ตัวชี้วัด
                </v-chip>
              </div>
            </v-card-title>

            <!-- Expanded indicators -->
            <template v-if="expandedTopicId === t.id">
              <v-divider />
              <v-card-text class="pa-0">
                <v-table v-if="indicatorsOf(t.id).length" density="compact">
                  <thead>
                    <tr class="bg-grey-lighten-4">
                      <th style="width: 100px">รหัส</th>
                      <th>ตัวชี้วัด</th>
                      <th style="width: 100px">ประเภท</th>
                      <th style="width: 80px">น้ำหนัก</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="ind in indicatorsOf(t.id)" :key="ind.id">
                      <td><v-chip size="x-small" variant="outlined">{{ ind.code }}</v-chip></td>
                      <td>
                        <div class="font-weight-medium">{{ ind.name_th }}</div>
                        <div v-if="ind.description" class="text-caption text-grey">{{ ind.description }}</div>
                      </td>
                      <td><v-chip size="x-small" variant="tonal" color="info">{{ typeLabel(ind.type) }}</v-chip></td>
                      <td>{{ ind.weight }}</td>
                    </tr>
                  </tbody>
                </v-table>
                <div v-else class="text-center text-grey pa-4">
                  ยังไม่มีตัวชี้วัดในหัวข้อนี้
                </div>
              </v-card-text>
            </template>

            <!-- Description -->
            <v-card-text v-if="t.description && expandedTopicId !== t.id" class="pt-0 pb-2">
              <div class="text-caption text-grey">{{ t.description }}</div>
            </v-card-text>
          </v-card>
        </template>
      </v-card>

      <!-- ============ รอบการประเมินของคุณ ============ -->
      <v-card>
        <v-card-title class="d-flex align-center">
          <v-icon icon="mdi-calendar-check" class="mr-2" color="primary" />
          รอบการประเมินของคุณ
        </v-card-title>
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
            <tr v-for="item in assignments" :key="item.assignment_id">
              <td>{{ item.evaluator_name }}</td>
              <td>{{ item.period }}</td>
              <td>
                <v-chip size="small" :color="statusColor(item.status)">
                  {{ statusLabel(item.status) }}
                </v-chip>
              </td>
              <td>{{ item.created_at ? new Date(item.created_at).toLocaleDateString('th-TH') : '-' }}</td>
            </tr>
            <tr v-if="!assignments.length">
              <td colspan="4" class="text-center text-grey">ยังไม่มีรอบการประเมิน</td>
            </tr>
          </tbody>
        </v-table>
      </v-card>

      <!-- ============ ไฟล์หลักฐานที่อัปโหลด ============ -->
      <v-card class="mt-6">
        <v-card-title class="d-flex align-center">
          <v-icon icon="mdi-file-upload-outline" class="mr-2" color="primary" />
          ไฟล์หลักฐานที่อัปโหลด
          <v-chip size="small" class="ml-2" color="primary" variant="tonal">
            {{ uploadedFiles.length }} ไฟล์
          </v-chip>
        </v-card-title>
        <v-table v-if="uploadedFiles.length" density="comfortable">
          <thead>
            <tr>
              <th>ตัวชี้วัด</th>
              <th>ชนิดหลักฐาน</th>
              <th>ชื่อไฟล์</th>
              <th>ขนาด</th>
              <th>วันที่</th>
              <th>สถานะ</th>
              <th class="text-center">ดาวน์โหลด</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in uploadedFiles" :key="f.id">
              <td class="text-body-2">{{ f.indicator_name || '-' }}</td>
              <td class="text-body-2">{{ f.evidence_type || '-' }}</td>
              <td class="text-body-2">{{ f.file_name }}</td>
              <td class="text-body-2">{{ formatSize(f.size_bytes) }}</td>
              <td class="text-body-2">{{ f.created_at ? new Date(f.created_at).toLocaleDateString('th-TH') : '-' }}</td>
              <td>
                <v-chip size="small" :color="fileStatusColor(f.status)" variant="tonal">
                  {{ fileStatusLabel(f.status) }}
                </v-chip>
              </td>
              <td class="text-center">
                <v-btn icon size="small" variant="tonal" color="primary" @click="downloadFile(f.id, f.file_name)">
                  <v-icon icon="mdi-download" />
                </v-btn>
              </td>
            </tr>
          </tbody>
        </v-table>
        <v-card-text v-else class="text-center text-grey py-6">
          <v-icon icon="mdi-file-upload-outline" size="40" class="mb-2" />
          <div>ยังไม่มีไฟล์ที่อัปโหลด</div>
          <v-btn class="mt-2" variant="tonal" color="primary" to="/me/evidence" size="small">
            ไปหน้าอัปโหลดหลักฐาน
          </v-btn>
        </v-card-text>
      </v-card>
    </template>
  </div>
</template>
