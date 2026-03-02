<script setup>
definePageMeta({ layout: 'admin', middleware: ['auth', 'role'], requiredRole: 'admin' })
import { ref, onMounted } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const successMsg = ref('')
const periods = ref([])
const topics = ref([])

// Dialogs
const dialog = ref(false)
const editMode = ref(false)
const deleteDialog = ref(false)
const deleteTarget = ref(null)

const form = ref(emptyForm())
function emptyForm() {
  return { id: null, name: '', start_date: '', end_date: '' }
}

/* ---------- Evaluator assignment ---------- */
const evalDialog = ref(false)
const evalTarget = ref(null)
const evalSelected = ref([])
const allEvaluators = ref([])
const periodEvalCounts = ref({})
const periodAssignCounts = ref({})

/* ---------- Evaluatee assignment ---------- */
const assignDialog = ref(false)
const assignTarget = ref(null)           // period object
const allEvaluatees = ref([])
const assignMap = ref({})                // { evaluator_id: [evaluatee_id, ...] }
const assignSaving = ref(false)

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
}

async function fetchPeriods() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetch(`${config.public.apiBase}/api/periods`, { headers: authHeaders() })
    if (!res.ok) throw new Error('โหลดข้อมูลรอบประเมินไม่สำเร็จ')
    periods.value = (await res.json()).items || []
    // load evaluator counts + assignment counts per period
    const evalCounts = {}
    const assignCounts = {}
    for (const p of periods.value) {
      try {
        const r = await fetch(`${config.public.apiBase}/api/periods/${p.id}/evaluators`, { headers: authHeaders() })
        if (r.ok) { const d = await r.json(); evalCounts[p.id] = d.items ? d.items.length : 0 }
      } catch (e) { /* ignore */ }
      try {
        const r2 = await fetch(`${config.public.apiBase}/api/periods/${p.id}/assignments`, { headers: authHeaders() })
        if (r2.ok) {
          const d2 = await r2.json()
          // นับจำนวน evaluatee ที่ไม่ซ้ำ
          const uniqueEvaluatees = new Set((d2.items || []).map(a => a.evaluatee_id))
          assignCounts[p.id] = uniqueEvaluatees.size
        }
      } catch (e) { /* ignore */ }
    }
    periodEvalCounts.value = evalCounts
    periodAssignCounts.value = assignCounts
  } catch (err) { error.value = err.message }
  finally { loading.value = false }
}

async function fetchTopics() {
  try {
    const res = await fetch(`${config.public.apiBase}/api/topics`, { headers: authHeaders() })
    if (res.ok) topics.value = (await res.json()).items || []
  } catch (e) { /* ignore */ }
}

async function fetchEvaluators() {
  try {
    const res = await fetch(`${config.public.apiBase}/api/users`, { headers: authHeaders() })
    if (res.ok) {
      const data = await res.json()
      const users = data.data || data.items || data || []
      allEvaluators.value = users.filter(u => u.role === 'evaluator')
    }
  } catch (e) { /* ignore */ }
}

async function fetchEvaluatees() {
  try {
    const res = await fetch(`${config.public.apiBase}/api/users`, { headers: authHeaders() })
    if (res.ok) {
      const data = await res.json()
      const users = data.data || data.items || data || []
      allEvaluatees.value = users.filter(u => u.role === 'evaluatee')
    }
  } catch (e) { /* ignore */ }
}

function openCreate() {
  editMode.value = false
  form.value = emptyForm()
  dialog.value = true
}

function openEdit(p) {
  editMode.value = true
  form.value = { id: p.id, name: p.name_th, start_date: p.start_date?.slice(0, 10), end_date: p.end_date?.slice(0, 10) }
  dialog.value = true
}

function openDelete(p) {
  deleteTarget.value = p
  deleteDialog.value = true
}

async function savePeriod() {
  error.value = ''
  try {
    const url = editMode.value
      ? `${config.public.apiBase}/api/periods/${form.value.id}`
      : `${config.public.apiBase}/api/periods`
    const method = editMode.value ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method, headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(form.value),
    })
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || 'บันทึกไม่สำเร็จ') }
    dialog.value = false
    successMsg.value = editMode.value ? 'อัปเดตเรียบร้อย' : 'สร้างรอบประเมินเรียบร้อย'
    await fetchPeriods()
  } catch (err) { error.value = err.message }
}

async function confirmDelete() {
  try {
    const res = await fetch(`${config.public.apiBase}/api/periods/${deleteTarget.value.id}`, {
      method: 'DELETE', headers: authHeaders(),
    })
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || 'ลบไม่สำเร็จ') }
    deleteDialog.value = false
    successMsg.value = 'ลบรอบประเมินเรียบร้อย'
    await fetchPeriods()
  } catch (err) { error.value = err.message }
}

async function toggleActive(p) {
  try {
    const res = await fetch(`${config.public.apiBase}/api/periods/${p.id}/toggle`, {
      method: 'PATCH', headers: authHeaders(),
    })
    if (!res.ok) throw new Error('เปลี่ยนสถานะไม่สำเร็จ')
    await fetchPeriods()
  } catch (err) { error.value = err.message }
}

function formatDate(d) {
  if (!d) return '-'
  return new Date(d).toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' })
}

/* ---------- Evaluator management ---------- */
async function openEvaluators(period) {
  evalTarget.value = period
  evalSelected.value = []
  try {
    const res = await fetch(`${config.public.apiBase}/api/periods/${period.id}/evaluators`, { headers: authHeaders() })
    if (res.ok) {
      const data = await res.json()
      evalSelected.value = (data.items || []).map(e => e.id)
    }
  } catch (e) { /* ignore */ }
  evalDialog.value = true
}

async function saveEvaluators() {
  try {
    const res = await fetch(`${config.public.apiBase}/api/periods/${evalTarget.value.id}/evaluators`, {
      method: 'PUT',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_ids: evalSelected.value }),
    })
    if (!res.ok) throw new Error('บันทึกไม่สำเร็จ')
    evalDialog.value = false
    successMsg.value = 'อัปเดตกรรมการเรียบร้อย'
    periodEvalCounts.value[evalTarget.value.id] = evalSelected.value.length

    // หลังบันทึกกรรมการ → เปิด dialog เลือกผู้ถูกประเมิน
    if (evalSelected.value.length) {
      openAssignEvaluatees(evalTarget.value)
    }
  } catch (err) { error.value = err.message }
}

function evaluatorLabel(periodId) {
  const count = periodEvalCounts.value[periodId]
  if (count === undefined || count === 0) return 'ยังไม่กำหนด'
  return `${count} คน`
}

function evaluateeLabel(periodId) {
  const count = periodAssignCounts.value[periodId]
  if (count === undefined || count === 0) return 'ยังไม่กำหนด'
  return `${count} คน`
}

/* ---------- Evaluatee assignment management ---------- */
async function openAssignEvaluatees(period) {
  assignTarget.value = period
  assignMap.value = {}

  // โหลด evaluatees ถ้ายังไม่โหลด
  if (!allEvaluatees.value.length) {
    await fetchEvaluatees()
  }

  // โหลด evaluators ที่ผูกรอบนี้
  let periodEvaluators = []
  try {
    const res = await fetch(`${config.public.apiBase}/api/periods/${period.id}/evaluators`, { headers: authHeaders() })
    if (res.ok) {
      const data = await res.json()
      periodEvaluators = data.items || []
    }
  } catch (e) { /* ignore */ }

  // โหลด assignments ที่มีอยู่แล้ว
  let existingAssignments = []
  try {
    const res = await fetch(`${config.public.apiBase}/api/periods/${period.id}/assignments`, { headers: authHeaders() })
    if (res.ok) {
      const data = await res.json()
      existingAssignments = data.items || []
    }
  } catch (e) { /* ignore */ }

  // สร้าง map: evaluator_id → [evaluatee_ids]
  const map = {}
  for (const ev of periodEvaluators) {
    map[ev.id] = existingAssignments
      .filter(a => a.evaluator_id === ev.id)
      .map(a => a.evaluatee_id)
  }
  assignMap.value = map

  assignDialog.value = true
}

function getEvaluatorName(id) {
  const ev = allEvaluators.value.find(e => e.id === id)
  return ev ? (ev.name_th + (ev.email ? ` (${ev.email})` : '')) : `Evaluator #${id}`
}

function selectAllEvaluatees(evaluatorId) {
  assignMap.value[evaluatorId] = allEvaluatees.value.map(e => e.id)
}

function deselectAllEvaluatees(evaluatorId) {
  assignMap.value[evaluatorId] = []
}

async function saveAssignments() {
  assignSaving.value = true
  try {
    const assignments = Object.entries(assignMap.value).map(([evaluator_id, evaluatee_ids]) => ({
      evaluator_id: Number(evaluator_id),
      evaluatee_ids,
    }))

    const res = await fetch(`${config.public.apiBase}/api/periods/${assignTarget.value.id}/assignments`, {
      method: 'PUT',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ assignments }),
    })

    if (!res.ok) throw new Error('บันทึกไม่สำเร็จ')
    const data = await res.json()
    assignDialog.value = false
    successMsg.value = `บันทึกผู้ถูกประเมินเรียบร้อย (สร้างใหม่ ${data.created || 0}, ลบ ${data.deleted || 0})`
  } catch (err) {
    error.value = err.message
  } finally {
    assignSaving.value = false
  }
}

onMounted(() => {
  fetchPeriods()
  fetchTopics()
  fetchEvaluators()
  fetchEvaluatees()
})
</script>

<template>
  <div>
    <div class="d-flex align-center justify-space-between mb-4">
      <h1 class="text-h5">
        <v-icon icon="mdi-calendar-range" class="mr-2" />รอบการประเมิน (Periods)
      </h1>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreate">สร้างรอบใหม่</v-btn>
    </div>

    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="successMsg" type="success" class="mb-4" closable @click:close="successMsg = ''">{{ successMsg }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <v-card v-if="!loading">
      <v-table hover>
        <thead>
          <tr>
            <th>ID</th><th>ชื่อรอบ</th><th>ปี พ.ศ.</th>
            <th>เริ่มต้น</th><th>สิ้นสุด</th><th>กรรมการ</th><th>ผู้ถูกประเมิน</th><th>สถานะ</th><th class="text-center">จัดการ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in periods" :key="p.id">
            <td>{{ p.id }}</td>
            <td>{{ p.name_th }}</td>
            <td>{{ p.buddhist_year }}</td>
            <td>{{ formatDate(p.start_date) }}</td>
            <td>{{ formatDate(p.end_date) }}</td>
            <td>
              <v-chip size="small" :color="periodEvalCounts[p.id] ? 'deep-purple' : 'grey'" variant="tonal"
                style="cursor: pointer" @click="openEvaluators(p)">
                <v-icon icon="mdi-account-tie" size="14" class="mr-1" />
                {{ evaluatorLabel(p.id) }}
              </v-chip>
            </td>
            <td>
              <v-chip size="small" :color="periodAssignCounts[p.id] ? 'purple' : 'grey'" variant="tonal"
                style="cursor: pointer" @click="openAssignEvaluatees(p)">
                <v-icon icon="mdi-account-group" size="14" class="mr-1" />
                {{ evaluateeLabel(p.id) }}
              </v-chip>
            </td>
            <td>
              <v-btn size="small" :color="p.is_active ? 'success' : 'grey'" variant="tonal" @click="toggleActive(p)">
                {{ p.is_active ? 'Active' : 'Inactive' }}
              </v-btn>
            </td>
            <td class="text-center">
              <v-btn icon size="small" variant="text" color="deep-purple" @click="openEvaluators(p)">
                <v-icon icon="mdi-account-tie" />
                <v-tooltip activator="parent">จัดการกรรมการ</v-tooltip>
              </v-btn>
              <v-btn icon size="small" variant="text" color="purple" @click="openAssignEvaluatees(p)">
                <v-icon icon="mdi-account-group" />
                <v-tooltip activator="parent">จัดการผู้ถูกประเมิน</v-tooltip>
              </v-btn>
              <v-btn icon size="small" variant="text" color="primary" @click="openEdit(p)"><v-icon icon="mdi-pencil" /></v-btn>
              <v-btn icon size="small" variant="text" color="error" @click="openDelete(p)"><v-icon icon="mdi-delete" /></v-btn>
            </td>
          </tr>
          <tr v-if="!periods.length">
            <td colspan="10" class="text-center text-grey py-6">ไม่มีข้อมูลรอบประเมิน</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <!-- Create/Edit Dialog -->
    <v-dialog v-model="dialog" max-width="500" persistent>
      <v-card>
        <v-card-title>{{ editMode ? 'แก้ไขรอบประเมิน' : 'สร้างรอบประเมินใหม่' }}</v-card-title>
        <v-card-text>
          <v-select v-model="form.name" :items="topics" item-title="title_th" item-value="title_th"
            label="ชื่อรอบประเมิน (เลือกจากหัวข้อ)" variant="outlined" class="mb-3" />
          <v-text-field v-model="form.start_date" label="วันเริ่มต้น" type="date" variant="outlined" class="mb-3" />
          <v-text-field v-model="form.end_date" label="วันสิ้นสุด" type="date" variant="outlined" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">ยกเลิก</v-btn>
          <v-btn color="primary" variant="flat" @click="savePeriod"
            :disabled="!form.name || !form.start_date || !form.end_date">
            {{ editMode ? 'บันทึก' : 'สร้าง' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Delete Dialog -->
    <v-dialog v-model="deleteDialog" max-width="400">
      <v-card>
        <v-card-title class="text-error">ยืนยันลบรอบประเมิน</v-card-title>
        <v-card-text>ลบ <strong>{{ deleteTarget?.name_th }}</strong> ใช่หรือไม่?</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="deleteDialog = false">ยกเลิก</v-btn>
          <v-btn color="error" variant="flat" @click="confirmDelete">ลบ</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Evaluator Assignment Dialog -->
    <v-dialog v-model="evalDialog" max-width="500">
      <v-card>
        <v-card-title>
          <v-icon icon="mdi-account-tie" class="mr-2" />จัดการกรรมการ — {{ evalTarget?.name_th }}
        </v-card-title>
        <v-card-subtitle class="px-4 pb-2">
          เลือกกรรมการที่จะประเมินในรอบนี้
        </v-card-subtitle>
        <v-card-text style="max-height: 400px; overflow-y: auto">
          <div v-for="ev in allEvaluators" :key="ev.id" class="d-flex align-center mb-1">
            <v-checkbox
              v-model="evalSelected" :value="ev.id" hide-details density="compact"
              :label="ev.name_th + (ev.email ? ' (' + ev.email + ')' : '')"
            />
          </div>
          <div v-if="!allEvaluators.length" class="text-center text-grey py-4">
            ไม่มีกรรมการในระบบ
          </div>
        </v-card-text>
        <v-card-actions>
          <v-chip v-if="evalSelected.length" size="small" color="deep-purple" variant="tonal">
            เลือกแล้ว {{ evalSelected.length }} คน
          </v-chip>
          <v-chip v-else size="small" color="grey" variant="tonal">ยังไม่เลือก</v-chip>
          <v-spacer />
          <v-btn variant="text" @click="evalDialog = false">ยกเลิก</v-btn>
          <v-btn color="deep-purple" variant="flat" @click="saveEvaluators">บันทึก</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Evaluatee Assignment Dialog -->
    <v-dialog v-model="assignDialog" max-width="700" persistent>
      <v-card>
        <v-card-title class="d-flex align-center">
          <v-icon icon="mdi-account-group" class="mr-2" />
          กำหนดผู้ถูกประเมิน — {{ assignTarget?.name_th }}
        </v-card-title>
        <v-card-subtitle class="px-4 pb-2">
          เลือกผู้ถูกประเมินให้กรรมการแต่ละคน
        </v-card-subtitle>

        <v-card-text style="max-height: 500px; overflow-y: auto">
          <div v-if="!Object.keys(assignMap).length" class="text-center text-grey py-6">
            <v-icon icon="mdi-alert-circle-outline" size="48" class="mb-2" /><br>
            ยังไม่ได้กำหนดกรรมการในรอบนี้
          </div>

          <v-expansion-panels v-else variant="accordion">
            <v-expansion-panel
              v-for="(evaluateeIds, evaluatorId) in assignMap"
              :key="evaluatorId"
            >
              <v-expansion-panel-title>
                <div class="d-flex align-center" style="width: 100%">
                  <v-icon icon="mdi-account-tie" class="mr-2" color="deep-purple" />
                  <span class="font-weight-medium">{{ getEvaluatorName(Number(evaluatorId)) }}</span>
                  <v-spacer />
                  <v-chip size="small" :color="assignMap[evaluatorId]?.length ? 'purple' : 'grey'" variant="tonal" class="mr-2">
                    {{ assignMap[evaluatorId]?.length || 0 }} / {{ allEvaluatees.length }}
                  </v-chip>
                </div>
              </v-expansion-panel-title>
              <v-expansion-panel-text>
                <div class="d-flex mb-2 ga-2">
                  <v-btn size="x-small" variant="tonal" color="purple" @click="selectAllEvaluatees(evaluatorId)">
                    <v-icon icon="mdi-checkbox-multiple-marked" class="mr-1" />เลือกทั้งหมด
                  </v-btn>
                  <v-btn size="x-small" variant="tonal" color="grey" @click="deselectAllEvaluatees(evaluatorId)">
                    <v-icon icon="mdi-checkbox-multiple-blank-outline" class="mr-1" />ยกเลิกทั้งหมด
                  </v-btn>
                </div>
                <div v-for="ee in allEvaluatees" :key="ee.id" class="d-flex align-center">
                  <v-checkbox
                    v-model="assignMap[evaluatorId]"
                    :value="ee.id"
                    hide-details
                    density="compact"
                    :label="ee.name_th + (ee.email ? ' (' + ee.email + ')' : '')"
                  />
                </div>
                <div v-if="!allEvaluatees.length" class="text-center text-grey py-2">
                  ไม่มีผู้ถูกประเมินในระบบ
                </div>
              </v-expansion-panel-text>
            </v-expansion-panel>
          </v-expansion-panels>
        </v-card-text>

        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="assignDialog = false" :disabled="assignSaving">ยกเลิก</v-btn>
          <v-btn color="purple" variant="flat" @click="saveAssignments" :loading="assignSaving"
            :disabled="!Object.keys(assignMap).length">
            <v-icon icon="mdi-content-save" class="mr-1" />บันทึก
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
