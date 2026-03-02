<script setup>
definePageMeta({ layout: 'admin', middleware: ['auth', 'role'], requiredRole: 'admin' })
import { ref, computed, onMounted } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const successMsg = ref('')
const assignments = ref([])
const users = ref([])
const periods = ref([])
const filterPeriod = ref(null)
const search = ref('')

// Dialog
const dialog = ref(false)
const deleteDialog = ref(false)
const deleteTarget = ref(null)
const form = ref({ evaluator_id: null, evaluatee_id: null, period_id: null })

// Bulk assign dialog
const bulkDialog = ref(false)
const bulkForm = ref({ evaluator_id: null, period_id: null })
const bulkLoading = ref(false)

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
}

const filteredAssignments = computed(() => {
  let list = assignments.value
  if (filterPeriod.value) list = list.filter(a => a.period_id === filterPeriod.value)
  if (search.value) {
    const s = search.value.toLowerCase()
    list = list.filter(a =>
      a.evaluator_name?.toLowerCase().includes(s) || a.evaluatee_name?.toLowerCase().includes(s)
    )
  }
  return list
})

const evaluators = computed(() => users.value.filter(u => u.role === 'evaluator' || u.role === 'admin'))
const evaluatees = computed(() => users.value.filter(u => u.role === 'evaluatee'))

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const headers = authHeaders()
    const [aRes, uRes, pRes] = await Promise.all([
      fetch(`${config.public.apiBase}/api/assignments`, { headers }),
      fetch(`${config.public.apiBase}/api/users`, { headers }),
      fetch(`${config.public.apiBase}/api/periods`, { headers }),
    ])
    if (!aRes.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')
    const aData = await aRes.json()
    assignments.value = aData.items || aData || []
    if (uRes.ok) { const u = await uRes.json(); users.value = u.data || u.items || u || [] }
    if (pRes.ok) periods.value = (await pRes.json()).items || []
  } catch (err) { error.value = err.message }
  finally { loading.value = false }
}

function openCreate() {
  form.value = { evaluator_id: null, evaluatee_id: null, period_id: null }
  dialog.value = true
}

function openDelete(a) {
  deleteTarget.value = a
  deleteDialog.value = true
}

async function createAssignment() {
  error.value = ''
  try {
    const res = await fetch(`${config.public.apiBase}/api/assignments`, {
      method: 'POST',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(form.value),
    })
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || 'สร้างไม่สำเร็จ') }
    dialog.value = false
    successMsg.value = 'สร้าง Assignment เรียบร้อย'
    await fetchData()
  } catch (err) { error.value = err.message }
}

async function confirmDelete() {
  try {
    const id = deleteTarget.value.assignment_id || deleteTarget.value.id
    const res = await fetch(`${config.public.apiBase}/api/assignments/${id}`, {
      method: 'DELETE', headers: authHeaders(),
    })
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || 'ลบไม่สำเร็จ') }
    deleteDialog.value = false
    successMsg.value = 'ลบ Assignment เรียบร้อย'
    await fetchData()
  } catch (err) { error.value = err.message }
}

function statusColor(status) {
  if (status === 'draft') return 'warning'
  if (status === 'submitted') return 'info'
  if (status === 'locked') return 'success'
  return 'grey'
}

function formatDate(d) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('th-TH')
}

onMounted(fetchData)
</script>

<template>
  <div>
    <div class="d-flex align-center justify-space-between mb-4">
      <h1 class="text-h5">
        <v-icon icon="mdi-link-variant" class="mr-2" />การมอบหมาย (Assignments)
      </h1>
      <div class="d-flex ga-2">
        <v-btn color="success" prepend-icon="mdi-account-multiple-plus" @click="bulkDialog = true">มอบหมายทุกคน</v-btn>
        <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreate">มอบหมายใหม่</v-btn>
      </div>
    </div>

    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="successMsg" type="success" class="mb-4" closable @click:close="successMsg = ''">{{ successMsg }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <!-- Filters -->
    <v-card class="mb-4 pa-4" v-if="!loading">
      <v-row>
        <v-col cols="12" md="4">
          <v-select v-model="filterPeriod" :items="[{id: null, name_th: 'ทุกรอบ'}, ...periods]"
            item-title="name_th" item-value="id" label="รอบการประเมิน" variant="outlined"
            density="compact" hide-details />
        </v-col>
        <v-col cols="12" md="4">
          <v-text-field v-model="search" prepend-inner-icon="mdi-magnify" placeholder="ค้นหาชื่อ..."
            variant="outlined" density="compact" hide-details clearable />
        </v-col>
        <v-col cols="12" md="4" class="d-flex align-center">
          <v-chip color="primary" variant="tonal">{{ filteredAssignments.length }} รายการ</v-chip>
        </v-col>
      </v-row>
    </v-card>

    <v-card v-if="!loading">
      <v-table hover>
        <thead>
          <tr>
            <th>ID</th><th>ผู้ประเมิน</th><th>ผู้ถูกประเมิน</th><th>รอบ</th>
            <th>สถานะ</th><th>สร้างเมื่อ</th><th class="text-center">จัดการ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="a in filteredAssignments" :key="a.assignment_id || a.id">
            <td>{{ a.assignment_id || a.id }}</td>
            <td class="font-weight-medium">{{ a.evaluator_name }}</td>
            <td>{{ a.evaluatee_name }}</td>
            <td>{{ a.period || a.period_name || '-' }}</td>
            <td>
              <v-chip size="small" :color="statusColor(a.status)">{{ a.status || 'draft' }}</v-chip>
            </td>
            <td>{{ formatDate(a.created_at) }}</td>
            <td class="text-center">
              <v-btn icon size="small" variant="text" color="error" @click="openDelete(a)">
                <v-icon icon="mdi-delete" />
              </v-btn>
            </td>
          </tr>
          <tr v-if="!filteredAssignments.length">
            <td colspan="7" class="text-center text-grey py-6">ไม่มีข้อมูล</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <!-- Create Dialog -->
    <v-dialog v-model="dialog" max-width="500" persistent>
      <v-card>
        <v-card-title>มอบหมายการประเมินใหม่</v-card-title>
        <v-card-text>
          <v-select v-model="form.period_id" :items="periods" item-title="name_th" item-value="id"
            label="รอบการประเมิน" variant="outlined" class="mb-3" />
          <v-select v-model="form.evaluator_id" :items="evaluators" item-title="name_th" item-value="id"
            label="ผู้ประเมิน" variant="outlined" class="mb-3" />
          <v-select v-model="form.evaluatee_id" :items="evaluatees" item-title="name_th" item-value="id"
            label="ผู้ถูกประเมิน" variant="outlined" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">ยกเลิก</v-btn>
          <v-btn color="primary" variant="flat" @click="createAssignment"
            :disabled="!form.period_id || !form.evaluator_id || !form.evaluatee_id">สร้าง</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Delete Dialog -->
    <v-dialog v-model="deleteDialog" max-width="400">
      <v-card>
        <v-card-title class="text-error">ยืนยันลบ Assignment</v-card-title>
        <v-card-text>
          ลบการมอบหมาย <strong>{{ deleteTarget?.evaluator_name }}</strong> → <strong>{{ deleteTarget?.evaluatee_name }}</strong> ใช่หรือไม่?
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="deleteDialog = false">ยกเลิก</v-btn>
          <v-btn color="error" variant="flat" @click="confirmDelete">ลบ</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Bulk Assign Dialog -->
    <v-dialog v-model="bulkDialog" max-width="500" persistent>
      <v-card>
        <v-card-title>
          <v-icon icon="mdi-account-multiple-plus" class="mr-2" />มอบหมายผู้ถูกประเมินทุกคน
        </v-card-title>
        <v-card-text>
          <v-alert type="info" variant="tonal" class="mb-4" density="compact">
            ระบบจะสร้าง assignment สำหรับ evaluatee ทุกคนโดยอัตโนมัติ (ข้ามรายการที่มีอยู่แล้ว)
          </v-alert>
          <v-select v-model="bulkForm.period_id" :items="periods" item-title="name_th" item-value="id"
            label="รอบการประเมิน" variant="outlined" class="mb-3" />
          <v-select v-model="bulkForm.evaluator_id" :items="evaluators" item-title="name_th" item-value="id"
            label="ผู้ประเมิน" variant="outlined" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="bulkDialog = false" :disabled="bulkLoading">ยกเลิก</v-btn>
          <v-btn color="success" variant="flat" @click="bulkAssign"
            :disabled="!bulkForm.period_id || !bulkForm.evaluator_id" :loading="bulkLoading">มอบหมายทุกคน</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
