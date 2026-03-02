<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter, useRuntimeConfig } from '#imports'

definePageMeta({ layout: 'evaluator', middleware: ['auth', 'role'], requiredRole: 'evaluator' })

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()
const assignmentId = route.params.assignmentId

const loading = ref(true)
const saving = ref(false)
const error = ref('')
const successMsg = ref('')

/* ---- state ---- */
const task = ref(null)
const indicators = ref([])
const formData = ref({})       // { [indicator_id]: { score, value_yes_no, notes } }
const uploadFiles = ref({})    // { [indicator_id]: File }
const uploadStatus = ref({})   // { [indicator_id]: 'uploading' | 'done' | 'error' }
const attachments = ref([])    // approved attachments for this evaluatee

/* ---- computed ---- */
const isSubmitted = computed(() => task.value?.status === 'submitted')
const isLocked = computed(() => task.value?.status === 'locked')
const isReadonly = computed(() => isLocked.value)

/* ---- fetch assignment ---- */
async function fetchAssignment() {
  const token = localStorage.getItem('auth_token')
  const res = await fetch(
    `${config.public.apiBase}/api/assignments/${assignmentId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  )
  if (!res.ok) throw new Error('ไม่สามารถโหลดข้อมูลงานประเมินได้')
  const data = await res.json()
  task.value = data.data ?? data
}

/* ---- fetch indicators ---- */
async function fetchIndicators() {
  const token = localStorage.getItem('auth_token')
  const res = await fetch(
    `${config.public.apiBase}/api/assignments/${assignmentId}/indicators`,
    { headers: { Authorization: `Bearer ${token}` } }
  )
  if (!res.ok) throw new Error('ไม่สามารถโหลดตัวชี้วัดได้')
  const data = await res.json()
  indicators.value = Array.isArray(data) ? data : (data.data || [])

  // init form data
  indicators.value.forEach(i => {
    if (!formData.value[i.id]) {
      formData.value[i.id] = { score: 0, value_yes_no: null, notes: '' }
    }
  })
}

/* ---- fetch saved scores ---- */
async function fetchSavedScores() {
  const token = localStorage.getItem('auth_token')
  const res = await fetch(
    `${config.public.apiBase}/api/evaluation-results/assignment/${assignmentId}`,
    { headers: { Authorization: `Bearer ${token}` } }
  )
  if (!res.ok) return
  const data = await res.json()
  if (data.success && data.details) {
    data.details.forEach(d => {
      formData.value[d.indicator_id] = {
        score: d.score ?? 0,
        value_yes_no: d.value_yes_no,
        notes: d.notes || '',
      }
    })
  } else if (data.success && data.scores) {
    Object.entries(data.scores).forEach(([id, val]) => {
      if (formData.value[id]) formData.value[id].score = val
    })
  }
}

/* ---- group indicators by topic ---- */
const groupedIndicators = computed(() => {
  const map = {}
  indicators.value.forEach(i => {
    const topicId = i.topic_id || 'other'
    if (!map[topicId]) {
      map[topicId] = { topic_id: topicId, topic_name: i.topic_title || i.topic_code || 'ทั่วไป', items: [] }
    }
    map[topicId].items.push(i)
  })
  return Object.values(map)
})

/* ---- upload evidence ---- */
async function uploadEvidence(indicator) {
  const file = uploadFiles.value[indicator.id]
  if (!file) return

  uploadStatus.value[indicator.id] = 'uploading'
  try {
    const token = localStorage.getItem('auth_token')
    const fd = new FormData()
    fd.append('file', file)
    fd.append('period_id', task.value.period_id || '')
    fd.append('indicator_id', indicator.id)
    fd.append('evidence_type_id', 1) // default
    fd.append('evaluatee_id', task.value.evaluatee_id || '')

    const res = await fetch(`${config.public.apiBase}/api/attachments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    })

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}))
      throw new Error(errData.message || 'อัปโหลดไม่สำเร็จ')
    }

    uploadStatus.value[indicator.id] = 'done'
    uploadFiles.value[indicator.id] = null
  } catch (e) {
    uploadStatus.value[indicator.id] = 'error'
    error.value = e.message
  }
}

function onFileChange(indicatorId, event) {
  const files = event.target?.files || event
  if (files && files.length) {
    uploadFiles.value[indicatorId] = files[0]
  }
}

/* ---- fetch approved attachments for this evaluatee ---- */
async function fetchAttachments() {
  if (!task.value) return
  try {
    const token = localStorage.getItem('auth_token')
    const params = new URLSearchParams()
    if (task.value.period_id) params.set('period_id', task.value.period_id)
    if (task.value.evaluatee_id) params.set('evaluatee_id', task.value.evaluatee_id)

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

/* helper: get attachments for a specific indicator */
function attachmentsForIndicator(indicatorId) {
  return attachments.value.filter(a => a.indicator_id === indicatorId || a.indicator_code === indicatorId)
}

/* ---- submit ---- */
async function submitEvaluation(submitStatus = 'submitted') {
  saving.value = true
  error.value = ''
  successMsg.value = ''

  try {
    const token = localStorage.getItem('auth_token')

    const items = indicators.value.map(i => ({
      indicator_id: i.id,
      score: formData.value[i.id]?.score ?? null,
      value_yes_no: formData.value[i.id]?.value_yes_no ?? null,
      notes: formData.value[i.id]?.notes || null,
    }))

    const res = await fetch(
      `${config.public.apiBase}/api/evaluation-results`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          assignment_id: assignmentId,
          submit_status: submitStatus,
          items,
        }),
      }
    )

    const data = await res.json()
    if (!data.success) throw new Error(data.message || 'บันทึกไม่สำเร็จ')

    successMsg.value = data.message

    if (submitStatus === 'submitted') {
      setTimeout(() => router.push('/eval/results'), 1200)
    } else {
      // refresh
      await fetchAssignment()
    }
  } catch (e) {
    error.value = e.message
  } finally {
    saving.value = false
  }
}

/* ---- mounted ---- */
onMounted(async () => {
  try {
    loading.value = true
    error.value = ''
    await fetchAssignment()
    await fetchIndicators()
    // load saved if already has results
    if (task.value?.status === 'submitted' || task.value?.status === 'draft') {
      await fetchSavedScores()
    }
    await fetchAttachments()
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div>
    <v-btn variant="text" prepend-icon="mdi-arrow-left" to="/eval/tasks" class="mb-4">
      กลับ
    </v-btn>

    <v-card>
      <v-card-title class="text-h6">
        <v-icon icon="mdi-clipboard-edit-outline" class="mr-2" />
        แบบประเมิน
      </v-card-title>
      <v-divider />

      <v-card-text>
        <!-- error / success -->
        <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">
          {{ error }}
        </v-alert>
        <v-alert v-if="successMsg" type="success" class="mb-4">
          {{ successMsg }}
        </v-alert>

        <!-- loading -->
        <v-progress-linear v-if="loading" indeterminate color="purple" class="mb-4" />

        <!-- assignment info -->
        <div v-if="!loading && task">
          <v-row dense class="mb-4">
            <v-col cols="12" sm="4">
              <p><b>ผู้ถูกประเมิน:</b> {{ task.evaluatee_name }}</p>
            </v-col>
            <v-col cols="12" sm="4">
              <p><b>รอบ:</b> {{ task.period }}</p>
            </v-col>
            <v-col cols="12" sm="4">
              <v-chip size="small" :color="isLocked ? 'success' : isSubmitted ? 'info' : 'warning'">
                {{ task.status }}
              </v-chip>
            </v-col>
          </v-row>
        </div>

        <v-divider class="mb-4" />

        <!-- indicators grouped by topic -->
        <template v-if="!loading && groupedIndicators.length">
          <v-card
            v-for="group in groupedIndicators"
            :key="group.topic_id"
            class="mb-4"
            variant="outlined"
          >
            <v-card-title class="text-subtitle-1 d-flex align-center">
              <v-icon icon="mdi-folder-outline" class="mr-2" />
              {{ group.topic_name }}
            </v-card-title>

            <v-table density="compact">
              <thead>
                <tr>
                  <th style="min-width: 200px">ตัวชี้วัด</th>
                  <th width="130">คะแนน / ใช่-ไม่ใช่</th>
                  <th width="200">หมายเหตุ</th>
                  <th width="200">อัปโหลดหลักฐาน</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="i in group.items" :key="i.id">
                  <td>
                    <div class="font-weight-medium">{{ i.name_th }}</div>
                    <div class="text-caption text-grey">{{ i.code }} · Max {{ i.max_score }}</div>
                  </td>

                  <td>
                    <!-- yes-no type -->
                    <template v-if="i.type === 'yes_no'">
                      <v-switch
                        v-model="formData[i.id].value_yes_no"
                        :true-value="1"
                        :false-value="0"
                        :label="formData[i.id].value_yes_no ? 'ใช่' : 'ไม่ใช่'"
                        color="purple"
                        hide-details
                        density="compact"
                        :disabled="isReadonly"
                      />
                    </template>
                    <!-- score type (default) -->
                    <template v-else>
                      <v-text-field
                        type="number"
                        min="0"
                        :max="i.max_score"
                        v-model.number="formData[i.id].score"
                        :disabled="isReadonly"
                        hide-details
                        density="compact"
                        variant="outlined"
                      />
                    </template>
                  </td>

                  <td>
                    <v-text-field
                      v-model="formData[i.id].notes"
                      placeholder="หมายเหตุ..."
                      hide-details
                      density="compact"
                      variant="outlined"
                      :disabled="isReadonly"
                    />
                  </td>

                  <td>
                    <div class="d-flex align-center ga-2">
                      <v-file-input
                        density="compact"
                        hide-details
                        variant="outlined"
                        accept=".pdf,.png,.jpg,.jpeg,.webp"
                        :disabled="isReadonly"
                        prepend-icon=""
                        prepend-inner-icon="mdi-paperclip"
                        @update:model-value="(f) => onFileChange(i.id, f)"
                        style="max-width: 140px"
                      />
                      <v-btn
                        v-if="uploadFiles[i.id]"
                        size="small"
                        color="purple"
                        variant="flat"
                        :loading="uploadStatus[i.id] === 'uploading'"
                        @click="uploadEvidence(i)"
                      >
                        <v-icon icon="mdi-upload" />
                      </v-btn>
                      <v-icon
                        v-if="uploadStatus[i.id] === 'done'"
                        icon="mdi-check-circle"
                        color="success"
                        size="20"
                      />
                    </div>
                  </td>
                </tr>
              </tbody>
            </v-table>
          </v-card>
        </template>

        <!-- approved attachments -->
        <v-card v-if="!loading && attachments.length" class="mt-6" variant="outlined">
          <v-card-title class="text-subtitle-1 d-flex align-center">
            <v-icon icon="mdi-file-document-check-outline" class="mr-2" color="purple" />
            ไฟล์หลักฐานของผู้ถูกประเมิน ({{ attachments.length }} ไฟล์)
          </v-card-title>
          <v-table density="compact">
            <thead>
              <tr>
                <th>ตัวชี้วัด</th>
                <th>ชนิดหลักฐาน</th>
                <th>ชื่อไฟล์</th>
                <th>ขนาด</th>
                <th>วันที่อัปโหลด</th>
                <th>สถานะ</th>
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
                <td>
                  <v-chip size="small" :color="a.status === 'approved' ? 'success' : a.status === 'pending' ? 'warning' : 'error'" variant="tonal">
                    {{ a.status === 'approved' ? 'อนุมัติ' : a.status === 'pending' ? 'รอตรวจ' : 'ปฏิเสธ' }}
                  </v-chip>
                </td>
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

        <!-- buttons -->
        <div v-if="!isReadonly && !loading && indicators.length" class="d-flex ga-3 mt-4">
          <v-btn
            color="grey"
            variant="outlined"
            :loading="saving"
            @click="submitEvaluation('draft')"
          >
            <v-icon icon="mdi-content-save-outline" class="mr-1" />
            บันทึกแบบร่าง
          </v-btn>
          <v-btn
            color="purple"
            variant="flat"
            :loading="saving"
            @click="submitEvaluation('submitted')"
          >
            <v-icon icon="mdi-check-circle-outline" class="mr-1" />
            ยืนยันผลการประเมิน
          </v-btn>
        </div>

        <v-alert v-if="isLocked" type="info" class="mt-4" variant="tonal">
          งานนี้ถูกล็อกแล้ว ไม่สามารถแก้ไขได้
        </v-alert>
      </v-card-text>
    </v-card>
  </div>
</template>
