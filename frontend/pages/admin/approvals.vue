<script setup>
definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'role'],
  requiredRole: 'admin',
})

import { ref, computed, onMounted, watch } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const successMsg = ref('')

const attachments = ref([])
const activeTab = ref('pending') // pending | approved | rejected | all

/* ---------- reject dialog ---------- */
const rejectDialog = ref(false)
const rejectTarget = ref(null)
const rejectNote = ref('')
const actionLoading = ref(false)

function authHeaders() {
  const token = localStorage.getItem('auth_token')
  return { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
}

/* ---------- fetch attachments ---------- */
async function fetchAttachments() {
  loading.value = true
  error.value = ''
  try {
    const params = new URLSearchParams()
    if (activeTab.value !== 'all') params.append('status', activeTab.value)

    const res = await fetch(
      `${config.public.apiBase}/api/attachments?${params}`,
      { headers: authHeaders() }
    )
    if (!res.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')
    const data = await res.json()
    attachments.value = data.items || []
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

/* ---------- approve ---------- */
async function approve(item) {
  actionLoading.value = true
  error.value = ''
  try {
    const res = await fetch(
      `${config.public.apiBase}/api/attachments/${item.id}/approve`,
      { method: 'PATCH', headers: authHeaders(), body: JSON.stringify({}) }
    )
    if (!res.ok) {
      const d = await res.json().catch(() => ({}))
      throw new Error(d.message || 'ไม่สามารถอนุมัติได้')
    }
    successMsg.value = `อนุมัติ "${item.file_name}" เรียบร้อย`
    fetchAttachments()
  } catch (err) {
    error.value = err.message
  } finally {
    actionLoading.value = false
  }
}

/* ---------- reject dialog ---------- */
function openRejectDialog(item) {
  rejectTarget.value = item
  rejectNote.value = ''
  rejectDialog.value = true
}

async function confirmReject() {
  if (!rejectTarget.value) return
  actionLoading.value = true
  error.value = ''
  try {
    const res = await fetch(
      `${config.public.apiBase}/api/attachments/${rejectTarget.value.id}/reject`,
      {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ note: rejectNote.value }),
      }
    )
    if (!res.ok) {
      const d = await res.json().catch(() => ({}))
      throw new Error(d.message || 'ไม่สามารถปฏิเสธได้')
    }
    successMsg.value = `ปฏิเสธ "${rejectTarget.value.file_name}" เรียบร้อย`
    rejectDialog.value = false
    fetchAttachments()
  } catch (err) {
    error.value = err.message
  } finally {
    actionLoading.value = false
  }
}

/* ---------- download ---------- */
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

/* ---------- helpers ---------- */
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

const counts = computed(() => {
  const all = attachments.value
  return {
    pending: all.filter(x => x.status === 'pending').length,
    approved: all.filter(x => x.status === 'approved').length,
    rejected: all.filter(x => x.status === 'rejected').length,
  }
})

/* ---------- lifecycle ---------- */
watch(activeTab, fetchAttachments)
onMounted(fetchAttachments)
</script>

<template>
  <div>
    <h1 class="text-h5 font-weight-bold mb-1">
      <v-icon icon="mdi-file-check-outline" class="mr-1" />
      ตรวจสอบไฟล์หลักฐาน
    </h1>
    <p class="text-body-2 text-grey mb-5">ตรวจสอบและอนุมัติไฟล์ที่ผู้ถูกประเมินอัปโหลดเข้ามา ก่อนส่งให้ผู้ประเมิน</p>

    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="successMsg" type="success" class="mb-4" closable @click:close="successMsg = ''">{{ successMsg }}</v-alert>

    <!-- Status Tabs -->
    <v-tabs v-model="activeTab" color="primary" class="mb-4">
      <v-tab value="pending">
        <v-icon icon="mdi-clock-outline" class="mr-1" />
        รอตรวจ
        <v-badge v-if="activeTab === 'all' && counts.pending" :content="counts.pending" color="warning" inline class="ml-1" />
      </v-tab>
      <v-tab value="approved">
        <v-icon icon="mdi-check-circle-outline" class="mr-1" />
        อนุมัติแล้ว
      </v-tab>
      <v-tab value="rejected">
        <v-icon icon="mdi-close-circle-outline" class="mr-1" />
        ปฏิเสธ
      </v-tab>
      <v-tab value="all">
        <v-icon icon="mdi-format-list-bulleted" class="mr-1" />
        ทั้งหมด
      </v-tab>
    </v-tabs>

    <!-- Loading -->
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <!-- Table -->
    <v-card v-if="!loading">
      <v-table density="comfortable">
        <thead>
          <tr>
            <th>ID</th>
            <th>ผู้ถูกประเมิน</th>
            <th>ตัวชี้วัด</th>
            <th>ชนิดหลักฐาน</th>
            <th>ชื่อไฟล์</th>
            <th>ขนาด</th>
            <th>วันที่อัปโหลด</th>
            <th>สถานะ</th>
            <th class="text-center">การกระทำ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in attachments" :key="a.id">
            <td class="text-body-2">{{ a.id }}</td>
            <td class="text-body-2">{{ a.evaluatee_name || '-' }}</td>
            <td class="text-body-2">
              <span v-if="a.indicator_code" class="text-caption text-grey mr-1">{{ a.indicator_code }}</span>
              {{ a.indicator_name || '-' }}
            </td>
            <td class="text-body-2">{{ a.evidence_type || '-' }}</td>
            <td class="text-body-2">
              <a href="#" @click.prevent="downloadFile(a.id, a.file_name)" class="text-primary">
                {{ a.file_name }}
              </a>
            </td>
            <td class="text-body-2">{{ formatSize(a.size_bytes) }}</td>
            <td class="text-body-2">{{ formatDate(a.created_at) }}</td>
            <td>
              <v-chip size="small" :color="statusColor(a.status)">
                {{ statusLabel(a.status) }}
              </v-chip>
              <v-tooltip v-if="a.admin_note" :text="a.admin_note" location="top">
                <template #activator="{ props }">
                  <v-icon v-bind="props" icon="mdi-information-outline" size="16" class="ml-1 text-grey" />
                </template>
              </v-tooltip>
            </td>
            <td class="text-center">
              <div class="d-flex justify-center gap-1">
                <!-- Download -->
                <v-btn icon size="small" variant="tonal" color="info" @click="downloadFile(a.id, a.file_name)">
                  <v-icon icon="mdi-download" />
                  <v-tooltip activator="parent" location="top">ดาวน์โหลด</v-tooltip>
                </v-btn>

                <!-- Approve (only if pending) -->
                <v-btn
                  v-if="a.status === 'pending'"
                  icon size="small" variant="tonal" color="success"
                  :loading="actionLoading"
                  @click="approve(a)"
                >
                  <v-icon icon="mdi-check" />
                  <v-tooltip activator="parent" location="top">อนุมัติ</v-tooltip>
                </v-btn>

                <!-- Reject (only if pending) -->
                <v-btn
                  v-if="a.status === 'pending'"
                  icon size="small" variant="tonal" color="error"
                  @click="openRejectDialog(a)"
                >
                  <v-icon icon="mdi-close" />
                  <v-tooltip activator="parent" location="top">ปฏิเสธ</v-tooltip>
                </v-btn>
              </div>
            </td>
          </tr>

          <tr v-if="!attachments.length">
            <td colspan="9" class="text-center text-grey py-8">
              <v-icon icon="mdi-folder-open-outline" size="48" class="d-block mx-auto mb-2 text-grey-lighten-1" />
              ไม่มีไฟล์ในสถานะนี้
            </td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <!-- Reject Dialog -->
    <v-dialog v-model="rejectDialog" max-width="500">
      <v-card>
        <v-card-title class="text-error">
          <v-icon icon="mdi-close-circle" class="mr-1" />
          ปฏิเสธไฟล์
        </v-card-title>
        <v-card-text>
          <p class="mb-3">
            ไฟล์: <strong>{{ rejectTarget?.file_name }}</strong>
          </p>
          <v-textarea
            v-model="rejectNote"
            label="เหตุผลที่ปฏิเสธ (จะแสดงให้ผู้ถูกประเมินเห็น)"
            variant="outlined"
            rows="3"
            auto-grow
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="rejectDialog = false">ยกเลิก</v-btn>
          <v-btn color="error" variant="flat" :loading="actionLoading" @click="confirmReject">
            ยืนยันปฏิเสธ
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
