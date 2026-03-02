<script setup>
definePageMeta({
  layout: 'evaluatee',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluatee',
})

import { ref, computed, watch, onMounted } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const successMsg = ref('')

/* ---------- master data ---------- */
const periods = ref([])
const indicators = ref([])
const evidenceTypes = ref([])

/* ---------- form state ---------- */
const form = ref({
  period_id: null,
  indicator_id: null,
  evidence_type_id: null,
  note: '',
})
const files = ref([])
const uploading = ref(false)
const uploadProgress = ref(0)

/* ---------- uploaded list ---------- */
const uploadedFiles = ref([])
const loadingUploads = ref(false)

function authHeaders() {
  const token = localStorage.getItem('auth_token')
  return { Authorization: `Bearer ${token}` }
}

/* ---------- load periods (primary dropdown) ---------- */
async function fetchPeriods() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetch(`${config.public.apiBase}/api/periods`, {
      headers: authHeaders(),
    })
    if (!res.ok) throw new Error('โหลดรอบการประเมินไม่สำเร็จ')
    const data = await res.json()
    const items = data.items || (Array.isArray(data) ? data : [])
    // แสดงเฉพาะรอบที่ active
    periods.value = items.filter(p => p.is_active)
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

/* ---------- load indicators ---------- */
async function fetchIndicators() {
  indicators.value = []
  evidenceTypes.value = []
  form.value.indicator_id = null
  form.value.evidence_type_id = null
  if (!form.value.period_id) return

  try {
    const res = await fetch(
      `${config.public.apiBase}/api/indicators?period_id=${form.value.period_id}`,
      { headers: authHeaders() }
    )
    if (!res.ok) throw new Error('โหลดตัวชี้วัดไม่สำเร็จ')
    const data = await res.json()
    const items = data.items || (Array.isArray(data) ? data : [])
    indicators.value = items.map(i => ({
      ...i,
      display: i.code ? `${i.code} — ${i.name_th}` : i.name_th,
    }))
  } catch (err) {
    error.value = err.message
  }
}

/* ---------- load evidence types ---------- */
async function fetchEvidenceTypes() {
  evidenceTypes.value = []
  form.value.evidence_type_id = null
  if (!form.value.indicator_id) return

  try {
    const res = await fetch(
      `${config.public.apiBase}/api/indicators/${form.value.indicator_id}/evidence-types`,
      { headers: authHeaders() }
    )
    if (!res.ok) throw new Error('โหลดชนิดหลักฐานไม่สำเร็จ')
    const data = await res.json()
    evidenceTypes.value = Array.isArray(data) ? data : []
  } catch (err) {
    error.value = err.message
  }
}

/* ---------- load uploaded files ---------- */
async function fetchUploads() {
  if (!form.value.period_id) {
    uploadedFiles.value = [] // Clear if no period selected
    return
  }
  loadingUploads.value = true
  try {
    const params = new URLSearchParams({ period_id: form.value.period_id })
    if (form.value.indicator_id) params.append('indicator_id', form.value.indicator_id)
    const res = await fetch(
      `${config.public.apiBase}/api/attachments?${params}`,
      { headers: authHeaders() }
    )
    if (!res.ok) throw new Error('โหลดรายการไม่สำเร็จ')
    const data = await res.json()
    uploadedFiles.value = data.items || []
  } catch (err) {
    // silent — non-critical
    uploadedFiles.value = []
  } finally {
    loadingUploads.value = false
  }
}

/* ---------- computed ---------- */
const currentEvType = computed(() =>
  evidenceTypes.value.find(x => x.id === form.value.evidence_type_id) || null
)
const maxMb = computed(() => currentEvType.value?.max_mb ?? 10)
const allowMimes = computed(() =>
  currentEvType.value?.mime_list ?? ['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
const canSubmit = computed(() =>
  form.value.period_id && form.value.indicator_id && form.value.evidence_type_id && files.value.length > 0 && !uploading.value
)

/* ---------- file handling ---------- */
function onFileChange(event) {
  const selected = event.target?.files
  if (selected) {
    files.value = [...files.value, ...Array.from(selected)]
  }
  // reset input so same file can be re-selected
  if (event.target) event.target.value = ''
}

function removeFile(index) {
  files.value.splice(index, 1)
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / 1048576).toFixed(1) + ' MB'
}

function fileIcon(name) {
  const ext = (name || '').split('.').pop().toLowerCase()
  if (['pdf'].includes(ext)) return 'mdi-file-pdf-box'
  if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) return 'mdi-file-image'
  if (['doc', 'docx'].includes(ext)) return 'mdi-file-word'
  if (['xls', 'xlsx'].includes(ext)) return 'mdi-file-excel'
  return 'mdi-file-outline'
}

function fileIconColor(name) {
  const ext = (name || '').split('.').pop().toLowerCase()
  if (['pdf'].includes(ext)) return 'red'
  if (['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) return 'purple'
  if (['doc', 'docx'].includes(ext)) return 'deep-purple'
  if (['xls', 'xlsx'].includes(ext)) return 'green-darken-3'
  return 'grey'
}

/* ---------- upload ---------- */
async function uploadEvidence() {
  if (!canSubmit.value) return

  error.value = ''
  successMsg.value = ''
  uploading.value = true
  uploadProgress.value = 0

  let successCount = 0
  let failCount = 0

  for (let i = 0; i < files.value.length; i++) {
    const f = files.value[i]

    // validate size
    if (f.size > maxMb.value * 1024 * 1024) {
      error.value = `ไฟล์ "${f.name}" เกินขนาด ${maxMb.value}MB`
      failCount++
      continue
    }

    const fd = new FormData()
    fd.append('period_id', form.value.period_id)
    fd.append('indicator_id', form.value.indicator_id)
    fd.append('evidence_type_id', form.value.evidence_type_id)
    if (form.value.note) fd.append('note', form.value.note)
    fd.append('file', f)

    try {
      const res = await fetch(`${config.public.apiBase}/api/attachments`, {
        method: 'POST',
        headers: authHeaders(),
        body: fd,
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.message || 'อัปโหลดไม่สำเร็จ')
      }
      successCount++
    } catch (err) {
      error.value = err.message
      failCount++
    }

    uploadProgress.value = Math.round(((i + 1) / files.value.length) * 100)
  }

  if (successCount > 0) {
    successMsg.value = `อัปโหลดสำเร็จ ${successCount} ไฟล์${failCount > 0 ? ` (ล้มเหลว ${failCount} ไฟล์)` : ''}`
    successMsg.value += ' — ไฟล์อยู่ระหว่างรอ Admin ตรวจสอบ'
    files.value = []
    form.value.note = ''
    fetchUploads()
  }

  uploading.value = false
  setTimeout(() => { uploadProgress.value = 0 }, 1000)
}

function downloadFile(id, fileName) {
  const token = localStorage.getItem('auth_token')
  const url = `${config.public.apiBase}/api/attachments/${id}/download`
  fetch(url, { headers: { Authorization: `Bearer ${token}` } })
    .then(r => r.blob())
    .then(blob => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = fileName
      a.click()
      URL.revokeObjectURL(a.href)
    })
}

function statusColor(s) {
  if (s === 'pending') return 'warning'
  if (s === 'approved') return 'success'
  if (s === 'rejected') return 'error'
  return 'grey'
}

function statusLabel(s) {
  if (s === 'pending') return 'รอตรวจ'
  if (s === 'approved') return 'อนุมัติ'
  if (s === 'rejected') return 'ปฏิเสธ'
  return s
}

/* ---------- watchers ---------- */
watch(() => form.value.period_id, () => {
  fetchIndicators()
  fetchUploads()
})
watch(() => form.value.indicator_id, () => {
  fetchEvidenceTypes()
  fetchUploads()
})

onMounted(async () => {
  await fetchPeriods()
})
</script>

<template>
  <div>
    <h1 class="text-h5 font-weight-bold mb-1">
      <v-icon icon="mdi-cloud-upload-outline" class="mr-1" />
      อัปโหลดหลักฐาน
    </h1>
    <p class="text-body-2 text-grey mb-5">อัปโหลดไฟล์หลักฐานประกอบการประเมินตามตัวชี้วัดที่กำหนด</p>

    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="successMsg" type="success" class="mb-4" closable @click:close="successMsg = ''">{{ successMsg }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-6" />

    <!-- Upload Form -->
    <v-card v-if="!loading" class="mb-6">
      <v-card-title class="d-flex align-center">
        <v-icon icon="mdi-file-upload-outline" class="mr-2" />
        เลือกรายการและอัปโหลดไฟล์
      </v-card-title>
      <v-divider />

      <v-card-text>
        <v-row>
          <!-- Left: Selectors -->
          <v-col cols="12" md="6">
            <v-select
              v-model="form.period_id"
              :items="periods"
              item-title="name_th"
              item-value="id"
              label="รอบการประเมิน"
              variant="outlined"
              density="comfortable"
              class="mb-3"
              clearable
              prepend-inner-icon="mdi-calendar-range"
              :disabled="!periods.length"
              :hint="!periods.length ? 'ไม่พบรอบการประเมิน' : ''"
              persistent-hint
            />

            <v-select
              v-model="form.indicator_id"
              :items="indicators"
              item-title="display"
              item-value="id"
              label="ตัวชี้วัด"
              variant="outlined"
              density="comfortable"
              class="mb-3"
              clearable
              prepend-inner-icon="mdi-format-list-bulleted-square"
              :disabled="!form.period_id || !indicators.length"
              :hint="form.period_id && !indicators.length ? 'ไม่พบตัวชี้วัดในรอบนี้' : ''"
              persistent-hint
            />

            <v-select
              v-model="form.evidence_type_id"
              :items="evidenceTypes"
              item-title="name_th"
              item-value="id"
              label="ชนิดหลักฐาน"
              variant="outlined"
              density="comfortable"
              class="mb-3"
              clearable
              prepend-inner-icon="mdi-tag-outline"
              :disabled="!form.indicator_id || !evidenceTypes.length"
              :hint="form.indicator_id && !evidenceTypes.length ? 'ไม่พบชนิดหลักฐานสำหรับตัวชี้วัดนี้' : ''"
              persistent-hint
            />

            <v-textarea
              v-model="form.note"
              label="หมายเหตุ / คำอธิบาย (ไม่บังคับ)"
              variant="outlined"
              rows="3"
              auto-grow
              density="comfortable"
              prepend-inner-icon="mdi-text"
            />
          </v-col>

          <!-- Right: File Upload -->
          <v-col cols="12" md="6">
            <!-- Info box -->
            <v-alert variant="tonal" type="info" class="mb-4" density="compact">
              <div class="text-body-2">
                <div><strong>ชนิดไฟล์ที่อนุญาต:</strong> {{ allowMimes.length ? allowMimes.join(', ') : 'เลือกชนิดหลักฐานก่อน' }}</div>
                <div><strong>ขนาดสูงสุด:</strong> {{ maxMb }} MB ต่อไฟล์</div>
              </div>
            </v-alert>

            <!-- Drop zone -->
            <div
              class="upload-zone mb-4"
              :class="{ 'upload-zone-disabled': !form.evidence_type_id }"
              @click="form.evidence_type_id && $refs.fileInput.click()"
            >
              <input
                ref="fileInput"
                type="file"
                multiple
                :accept="allowMimes.join(',')"
                style="display: none"
                @change="onFileChange"
              />
              <v-icon icon="mdi-cloud-upload-outline" size="48" color="primary" class="mb-2" />
              <p class="text-body-1 font-weight-medium">
                {{ form.evidence_type_id ? 'คลิกเพื่อเลือกไฟล์' : 'กรุณาเลือกรอบ/ตัวชี้วัด/ชนิดหลักฐานก่อน' }}
              </p>
              <p class="text-caption text-grey">รองรับหลายไฟล์ — PDF, รูปภาพ (PNG, JPG, WebP)</p>
            </div>

            <!-- File list -->
            <v-list v-if="files.length" density="compact" class="mb-4 rounded-lg" variant="tonal">
              <v-list-subheader>ไฟล์ที่เลือก ({{ files.length }} ไฟล์)</v-list-subheader>
              <v-list-item v-for="(f, i) in files" :key="i">
                <template #prepend>
                  <v-icon :icon="fileIcon(f.name)" :color="fileIconColor(f.name)" />
                </template>
                <v-list-item-title class="text-body-2">{{ f.name }}</v-list-item-title>
                <v-list-item-subtitle>{{ formatSize(f.size) }}</v-list-item-subtitle>
                <template #append>
                  <v-btn icon size="small" variant="text" color="error" @click="removeFile(i)">
                    <v-icon icon="mdi-close-circle" />
                  </v-btn>
                </template>
              </v-list-item>
            </v-list>

            <!-- Upload progress -->
            <v-progress-linear
              v-if="uploading"
              :model-value="uploadProgress"
              color="primary"
              height="8"
              striped
              class="mb-3 rounded"
            />

            <!-- Submit button -->
            <v-btn
              block
              color="primary"
              size="large"
              :loading="uploading"
              :disabled="!canSubmit"
              prepend-icon="mdi-upload"
              @click="uploadEvidence"
              class="rounded-lg"
            >
              อัปโหลดหลักฐาน{{ files.length ? ` (${files.length} ไฟล์)` : '' }}
            </v-btn>
          </v-col>
        </v-row>
      </v-card-text>
    </v-card>

    <!-- Uploaded Files List -->
    <v-card v-if="!loading && form.period_id">
      <v-card-title class="d-flex align-center">
        <v-icon icon="mdi-folder-open-outline" class="mr-2" />
        ไฟล์ที่อัปโหลดแล้ว
        <v-chip size="small" color="primary" variant="tonal" class="ml-2">
          {{ uploadedFiles.length }} ไฟล์
        </v-chip>
      </v-card-title>
      <v-divider />

      <v-progress-linear v-if="loadingUploads" indeterminate color="primary" />

      <v-table v-if="uploadedFiles.length" density="comfortable">
        <thead>
          <tr>
            <th>ชื่อไฟล์</th>
            <th>ตัวชี้วัด</th>
            <th>ชนิดหลักฐาน</th>
            <th>ขนาด</th>
            <th>วันที่อัปโหลด</th>
            <th>สถานะ</th>
            <th class="text-center">ดาวน์โหลด</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="f in uploadedFiles" :key="f.id">
            <td>
              <div class="d-flex align-center gap-2">
                <v-icon :icon="fileIcon(f.file_name)" :color="fileIconColor(f.file_name)" size="20" />
                <span class="text-body-2">{{ f.file_name }}</span>
              </div>
            </td>
            <td class="text-body-2">{{ f.indicator_name || '-' }}</td>
            <td class="text-body-2">{{ f.evidence_type || '-' }}</td>
            <td class="text-body-2">{{ formatSize(f.size_bytes) }}</td>
            <td class="text-body-2">{{ f.created_at ? new Date(f.created_at).toLocaleDateString('th-TH') : '-' }}</td>
            <td>
              <v-chip size="small" :color="statusColor(f.status)" variant="tonal">
                {{ statusLabel(f.status) }}
              </v-chip>
              <v-tooltip v-if="f.admin_note" :text="f.admin_note" location="top">
                <template #activator="{ props }">
                  <v-icon v-bind="props" icon="mdi-information-outline" size="16" class="ml-1 text-grey cursor-pointer" />
                </template>
              </v-tooltip>
            </td>
            <td class="text-center">
              <v-btn
                icon
                size="small"
                variant="tonal"
                color="primary"
                @click="downloadFile(f.id, f.file_name)"
              >
                <v-icon icon="mdi-download" />
              </v-btn>
            </td>
          </tr>
        </tbody>
      </v-table>

      <v-card-text v-else-if="!loadingUploads" class="text-center text-grey py-8">
        <v-icon icon="mdi-folder-open-outline" size="48" class="mb-2 text-grey-lighten-1" />
        <p>ยังไม่มีไฟล์หลักฐานในรอบนี้</p>
      </v-card-text>
    </v-card>
  </div>
</template>

<style scoped>
.upload-zone {
  border: 2px dashed rgba(var(--v-theme-primary), 0.4);
  border-radius: 16px;
  padding: 2rem;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
  background: rgba(var(--v-theme-primary), 0.03);
}
.upload-zone:hover:not(.upload-zone-disabled) {
  border-color: rgba(var(--v-theme-primary), 0.7);
  background: rgba(var(--v-theme-primary), 0.06);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}
.upload-zone-disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
