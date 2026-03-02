<script setup>
definePageMeta({ layout: 'admin', middleware: ['auth', 'role'], requiredRole: 'admin' })
import { ref, computed, onMounted } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const successMsg = ref('')
const topics = ref([])
const indicators = ref([])
const evidenceTypes = ref([])
const allEvaluatees = ref([])
const topicEvaluateeCounts = ref({})

/* ---------- expand ---------- */
const expandedTopicId = ref(null)
function toggleExpand(topicId) {
  expandedTopicId.value = expandedTopicId.value === topicId ? null : topicId
}
function indicatorsOf(topicId) {
  return indicators.value.filter(i => i.topic_id == topicId)
}

/* ---------- Topic Dialog ---------- */
const topicDialog = ref(false)
const topicEditMode = ref(false)
const topicForm = ref(emptyTopicForm())
function emptyTopicForm() {
  return { id: null, code: '', title_th: '', description: '', weight: 0 }
}
function openCreateTopic() {
  topicEditMode.value = false
  topicForm.value = emptyTopicForm()
  topicDialog.value = true
}
function openEditTopic(t) {
  topicEditMode.value = true
  topicForm.value = { id: t.id, code: t.code, title_th: t.title_th, description: t.description || '', weight: t.weight }
  topicDialog.value = true
}

/* ---------- Topic Delete ---------- */
const topicDeleteDialog = ref(false)
const topicDeleteTarget = ref(null)
function openDeleteTopic(t) {
  topicDeleteTarget.value = t
  topicDeleteDialog.value = true
}

/* ---------- Indicator Dialog ---------- */
const indDialog = ref(false)
const indEditMode = ref(false)
const indForm = ref(emptyIndForm())
function emptyIndForm(topicId = null) {
  return { id: null, topic_id: topicId, code: '', name_th: '', description: '', type: 'score_1_4', weight: 1, min_score: 1, max_score: 4 }
}
function openCreateIndicator(topicId) {
  indEditMode.value = false
  indForm.value = emptyIndForm(topicId)
  indDialog.value = true
}
function openEditIndicator(ind) {
  indEditMode.value = true
  indForm.value = { ...ind }
  indDialog.value = true
}

/* ---------- Indicator Delete ---------- */
const indDeleteDialog = ref(false)
const indDeleteTarget = ref(null)
function openDeleteIndicator(ind) {
  indDeleteTarget.value = ind
  indDeleteDialog.value = true
}

/* ---------- Evidence Dialog ---------- */
const evDialog = ref(false)
const evTarget = ref(null)
const evSelected = ref([])

/* ---------- Evaluatee Dialog ---------- */
const evalDialog = ref(false)
const evalTarget = ref(null)
const evalSelected = ref([])

/* ---------- auth ---------- */
function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
}

/* ---------- fetch all data ---------- */
async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    await _loadData()
  } catch (err) { error.value = err.message }
  finally { loading.value = false }
}

/* silent refresh — ไม่ set loading เพื่อไม่ให้ list unmount */
async function refreshData() {
  try {
    await _loadData()
  } catch (err) { error.value = err.message }
}

async function _loadData() {
  const headers = authHeaders()
  const [tRes, iRes, etRes, evRes] = await Promise.all([
    fetch(`${config.public.apiBase}/api/topics`, { headers }),
    fetch(`${config.public.apiBase}/api/indicators`, { headers }),
    fetch(`${config.public.apiBase}/api/evidence-types`, { headers }).catch(() => ({ ok: false })),
    fetch(`${config.public.apiBase}/api/evaluatees`, { headers }).catch(() => ({ ok: false })),
  ])
  if (!tRes.ok) throw new Error('โหลดข้อมูลหัวข้อไม่สำเร็จ')
  if (!iRes.ok) throw new Error('โหลดข้อมูลตัวชี้วัดไม่สำเร็จ')
  topics.value = (await tRes.json()).items || []
  indicators.value = (await iRes.json()).items || []
  if (etRes.ok) evidenceTypes.value = (await etRes.json()).items || []
  if (evRes.ok) allEvaluatees.value = (await evRes.json()).items || []

  // load evaluatee counts per topic
  const counts = {}
  for (const t of topics.value) {
    try {
      const r = await fetch(`${config.public.apiBase}/api/topics/${t.id}/evaluatees`, { headers })
      if (r.ok) { const d = await r.json(); counts[t.id] = d.items ? d.items.length : 0 }
    } catch (e) { /* ignore */ }
  }
  topicEvaluateeCounts.value = counts
}

/* ---------- Topic CRUD ---------- */
async function saveTopic() {
  error.value = ''
  try {
    const url = topicEditMode.value
      ? `${config.public.apiBase}/api/topics/${topicForm.value.id}`
      : `${config.public.apiBase}/api/topics`
    const method = topicEditMode.value ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method, headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(topicForm.value),
    })
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || 'บันทึกไม่สำเร็จ') }
    topicDialog.value = false
    successMsg.value = topicEditMode.value ? 'อัปเดตหัวข้อเรียบร้อย' : 'สร้างหัวข้อเรียบร้อย'
    await refreshData()
  } catch (err) { error.value = err.message }
}

async function confirmDeleteTopic() {
  try {
    const res = await fetch(`${config.public.apiBase}/api/topics/${topicDeleteTarget.value.id}`, {
      method: 'DELETE', headers: authHeaders(),
    })
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || 'ลบไม่สำเร็จ') }
    topicDeleteDialog.value = false
    successMsg.value = 'ลบหัวข้อเรียบร้อย'
    if (expandedTopicId.value === topicDeleteTarget.value.id) expandedTopicId.value = null
    await refreshData()
  } catch (err) { error.value = err.message }
}

async function toggleActive(t) {
  try {
    const res = await fetch(`${config.public.apiBase}/api/topics/${t.id}`, {
      method: 'PUT',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ active: !t.active }),
    })
    if (!res.ok) throw new Error('เปลี่ยนสถานะไม่สำเร็จ')
    await refreshData()
  } catch (err) { error.value = err.message }
}

/* ---------- Indicator CRUD ---------- */
async function saveIndicator() {
  error.value = ''
  try {
    const body = { ...indForm.value }
    const url = indEditMode.value
      ? `${config.public.apiBase}/api/indicators/${body.id}`
      : `${config.public.apiBase}/api/indicators`
    const method = indEditMode.value ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method, headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || 'บันทึกไม่สำเร็จ') }
    indDialog.value = false
    successMsg.value = indEditMode.value ? 'อัปเดตตัวชี้วัดเรียบร้อย' : 'สร้างตัวชี้วัดเรียบร้อย'
    // expand the topic that has the new indicator
    if (!indEditMode.value) expandedTopicId.value = body.topic_id
    await refreshData()
  } catch (err) { error.value = err.message }
}

async function confirmDeleteIndicator() {
  try {
    const res = await fetch(`${config.public.apiBase}/api/indicators/${indDeleteTarget.value.id}`, {
      method: 'DELETE', headers: authHeaders(),
    })
    if (!res.ok) throw new Error('ลบตัวชี้วัดไม่สำเร็จ')
    indDeleteDialog.value = false
    successMsg.value = 'ลบตัวชี้วัดเรียบร้อย'
    await refreshData()
  } catch (err) { error.value = err.message }
}

/* ---------- Evidence linking ---------- */
async function openEvidence(ind) {
  evTarget.value = ind
  evSelected.value = []
  try {
    const res = await fetch(`${config.public.apiBase}/api/indicators/${ind.id}/evidence-types`, { headers: authHeaders() })
    if (res.ok) {
      const data = await res.json()
      evSelected.value = (Array.isArray(data) ? data : data.items || []).map(e => e.id)
    }
  } catch (e) { /* ignore */ }
  evDialog.value = true
}

async function saveEvidence() {
  try {
    const res = await fetch(`${config.public.apiBase}/api/indicators/${evTarget.value.id}/evidence-types`, {
      method: 'PUT',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ evidence_type_ids: evSelected.value }),
    })
    if (!res.ok) throw new Error('บันทึกไม่สำเร็จ')
    evDialog.value = false
    successMsg.value = 'อัปเดตชนิดหลักฐานเรียบร้อย'
  } catch (err) { error.value = err.message }
}

function typeLabel(t) { return t === 'score_1_4' ? 'คะแนน 1-4' : t === 'yes_no' ? 'ผ่าน/ไม่ผ่าน' : t }

/* ---------- Evaluatee management ---------- */
async function openEvaluatees(topic) {
  evalTarget.value = topic
  evalSelected.value = []
  try {
    const res = await fetch(`${config.public.apiBase}/api/topics/${topic.id}/evaluatees`, { headers: authHeaders() })
    if (res.ok) {
      const data = await res.json()
      evalSelected.value = (data.items || []).map(e => e.id)
    }
  } catch (e) { /* ignore */ }
  evalDialog.value = true
}

async function saveEvaluatees() {
  try {
    const res = await fetch(`${config.public.apiBase}/api/topics/${evalTarget.value.id}/evaluatees`, {
      method: 'PUT',
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_ids: evalSelected.value }),
    })
    if (!res.ok) throw new Error('บันทึกไม่สำเร็จ')
    evalDialog.value = false
    successMsg.value = 'อัปเดตผู้ถูกประเมินเรียบร้อย'
    topicEvaluateeCounts.value[evalTarget.value.id] = evalSelected.value.length
  } catch (err) { error.value = err.message }
}

function evaluateeLabel(topicId) {
  const count = topicEvaluateeCounts.value[topicId]
  if (count === undefined || count === 0) return 'ทุกคน'
  return `${count} คน`
}

onMounted(fetchData)
</script>

<template>
  <div>
    <div class="d-flex align-center justify-space-between mb-4">
      <h1 class="text-h5">
        <v-icon icon="mdi-book-open-variant" class="mr-2" />หัวข้อการประเมิน (Topics)
      </h1>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreateTopic">เพิ่มหัวข้อ</v-btn>
    </div>

    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="successMsg" type="success" class="mb-4" closable @click:close="successMsg = ''">{{ successMsg }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <!-- Topics List -->
    <template v-if="!loading">
      <v-card v-for="t in topics" :key="t.id" class="mb-3" variant="outlined">
        <!-- Topic Header Row -->
        <v-card-title
          class="d-flex align-center cursor-pointer py-3"
          @click="toggleExpand(t.id)"
          style="cursor: pointer"
        >
          <v-icon
            :icon="expandedTopicId === t.id ? 'mdi-chevron-down' : 'mdi-chevron-right'"
            class="mr-3"
            size="24"
          />
          <div class="flex-grow-1">
            <div class="d-flex align-center gap-2">
              <v-chip size="x-small" color="grey" variant="tonal">{{ t.code }}</v-chip>
              <span class="font-weight-bold text-body-1">{{ t.title_th }}</span>
              <v-chip size="x-small" color="primary" variant="tonal">น้ำหนัก: {{ t.weight }}</v-chip>
              <v-chip size="x-small" :color="t.active ? 'success' : 'grey'" variant="tonal">
                {{ t.active ? 'Active' : 'Inactive' }}
              </v-chip>
              <v-chip size="x-small" color="info" variant="tonal">
                <v-icon icon="mdi-format-list-checks" size="12" class="mr-1" />
                {{ indicatorsOf(t.id).length }} ตัวชี้วัด
              </v-chip>
              <v-chip size="x-small" color="deep-purple" variant="tonal" @click.stop="openEvaluatees(t)">
                <v-icon icon="mdi-account-group" size="12" class="mr-1" />
                {{ evaluateeLabel(t.id) }}
              </v-chip>
            </div>
            <div v-if="t.description" class="text-caption text-grey mt-1" style="max-width: 600px">
              {{ t.description }}
            </div>
          </div>

          <div class="d-flex align-center" @click.stop>
            <v-btn icon size="small" variant="text" color="deep-purple" @click="openEvaluatees(t)">
              <v-icon icon="mdi-account-group" />
              <v-tooltip activator="parent">จัดการผู้ถูกประเมิน ({{ evaluateeLabel(t.id) }})</v-tooltip>
            </v-btn>
            <v-btn icon size="small" variant="text" :color="t.active ? 'success' : 'grey'" @click="toggleActive(t)">
              <v-icon :icon="t.active ? 'mdi-toggle-switch' : 'mdi-toggle-switch-off'" />
              <v-tooltip activator="parent">{{ t.active ? 'ปิดการใช้งาน' : 'เปิดการใช้งาน' }}</v-tooltip>
            </v-btn>
            <v-btn icon size="small" variant="text" color="primary" @click="openEditTopic(t)">
              <v-icon icon="mdi-pencil" />
              <v-tooltip activator="parent">แก้ไขหัวข้อ</v-tooltip>
            </v-btn>
            <v-btn icon size="small" variant="text" color="error" @click="openDeleteTopic(t)">
              <v-icon icon="mdi-delete" />
              <v-tooltip activator="parent">ลบหัวข้อ</v-tooltip>
            </v-btn>
          </div>
        </v-card-title>

        <!-- Expanded: Indicators of this Topic -->
        <template v-if="expandedTopicId === t.id">
          <v-divider />
          <v-card-text class="pa-0">
            <!-- Indicator Header -->
            <div class="d-flex align-center justify-space-between px-4 py-2 bg-grey-lighten-4">
              <span class="text-subtitle-2 font-weight-bold">
                <v-icon icon="mdi-format-list-checks" size="18" class="mr-1" />
                ตัวชี้วัดในหัวข้อนี้
              </span>
              <v-btn size="small" color="primary" variant="tonal" prepend-icon="mdi-plus" @click="openCreateIndicator(t.id)">
                เพิ่มตัวชี้วัด
              </v-btn>
            </div>

            <!-- Indicators Table -->
            <v-table v-if="indicatorsOf(t.id).length" density="compact" class="indicators-table">
              <thead>
                <tr class="bg-grey-lighten-5">
                  <th style="width: 100px">รหัส</th>
                  <th>ชื่อตัวชี้วัด</th>
                  <th style="width: 120px">ประเภท</th>
                  <th style="width: 80px">คะแนน</th>
                  <th style="width: 80px">น้ำหนัก</th>
                  <th style="width: 80px" class="text-center">หลักฐาน</th>
                  <th style="width: 100px" class="text-center">จัดการ</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="ind in indicatorsOf(t.id)" :key="ind.id">
                  <td class="font-weight-medium">{{ ind.code }}</td>
                  <td>{{ ind.name_th }}</td>
                  <td>
                    <v-chip size="x-small" :color="ind.type === 'score_1_4' ? 'purple' : 'orange'">
                      {{ typeLabel(ind.type) }}
                    </v-chip>
                  </td>
                  <td>{{ ind.min_score }}-{{ ind.max_score }}</td>
                  <td>{{ ind.weight }}</td>
                  <td class="text-center">
                    <v-btn size="x-small" variant="tonal" color="secondary" @click="openEvidence(ind)">
                      <v-icon icon="mdi-link-variant" size="14" class="mr-1" />ผูก
                    </v-btn>
                  </td>
                  <td class="text-center">
                    <v-btn icon size="x-small" variant="text" color="primary" @click="openEditIndicator(ind)">
                      <v-icon icon="mdi-pencil" size="16" />
                    </v-btn>
                    <v-btn icon size="x-small" variant="text" color="error" @click="openDeleteIndicator(ind)">
                      <v-icon icon="mdi-delete" size="16" />
                    </v-btn>
                  </td>
                </tr>
              </tbody>
            </v-table>

            <!-- Empty state -->
            <div v-else class="text-center text-grey py-6">
              <v-icon icon="mdi-format-list-bulleted" size="32" class="mb-2 text-grey-lighten-1" />
              <div class="text-body-2">ยังไม่มีตัวชี้วัดในหัวข้อนี้</div>
              <v-btn size="small" color="primary" variant="text" prepend-icon="mdi-plus" class="mt-2" @click="openCreateIndicator(t.id)">
                เพิ่มตัวชี้วัดแรก
              </v-btn>
            </div>
          </v-card-text>
        </template>
      </v-card>

      <!-- No topics -->
      <v-card v-if="!topics.length" class="text-center py-8">
        <v-icon icon="mdi-book-open-variant" size="48" class="text-grey-lighten-1 mb-2" />
        <div class="text-body-1 text-grey">ยังไม่มีหัวข้อการประเมิน</div>
        <v-btn color="primary" variant="text" prepend-icon="mdi-plus" class="mt-2" @click="openCreateTopic">
          สร้างหัวข้อแรก
        </v-btn>
      </v-card>
    </template>

    <!-- ============ Topic Create/Edit Dialog ============ -->
    <v-dialog v-model="topicDialog" max-width="500" persistent>
      <v-card>
        <v-card-title>{{ topicEditMode ? 'แก้ไขหัวข้อ' : 'สร้างหัวข้อใหม่' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="topicForm.code" label="รหัส" variant="outlined" class="mb-3" />
          <v-text-field v-model="topicForm.title_th" label="ชื่อหัวข้อ" variant="outlined" class="mb-3" />
          <v-textarea v-model="topicForm.description" label="คำอธิบาย" variant="outlined" class="mb-3" rows="3" />
          <v-text-field v-model.number="topicForm.weight" label="น้ำหนัก" type="number" step="0.1" variant="outlined" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="topicDialog = false">ยกเลิก</v-btn>
          <v-btn color="primary" variant="flat" @click="saveTopic"
            :disabled="!topicForm.code || !topicForm.title_th">{{ topicEditMode ? 'บันทึก' : 'สร้าง' }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ Topic Delete Dialog ============ -->
    <v-dialog v-model="topicDeleteDialog" max-width="400">
      <v-card>
        <v-card-title class="text-error">ยืนยันลบหัวข้อ</v-card-title>
        <v-card-text>ลบ <strong>{{ topicDeleteTarget?.title_th }}</strong> ใช่หรือไม่? (ตัวชี้วัดที่อ้างอิงจะไม่ถูกลบ)</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="topicDeleteDialog = false">ยกเลิก</v-btn>
          <v-btn color="error" variant="flat" @click="confirmDeleteTopic">ลบ</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ Indicator Create/Edit Dialog ============ -->
    <v-dialog v-model="indDialog" max-width="550" persistent>
      <v-card>
        <v-card-title>{{ indEditMode ? 'แก้ไขตัวชี้วัด' : 'สร้างตัวชี้วัดใหม่' }}</v-card-title>
        <v-card-text>
          <v-select v-model="indForm.topic_id" :items="topics" item-title="title_th" item-value="id"
            label="หัวข้อ" variant="outlined" class="mb-3" :disabled="!indEditMode && !!indForm.topic_id" />
          <v-text-field v-if="indEditMode" v-model="indForm.code" label="รหัส (อัตโนมัติ)" variant="outlined" class="mb-3" readonly />
          <v-alert v-else type="info" variant="tonal" density="compact" class="mb-3">รหัสตัวชี้วัดจะถูกกำหนดอัตโนมัติ</v-alert>
          <v-text-field v-model="indForm.name_th" label="ชื่อตัวชี้วัด" variant="outlined" class="mb-3" />
          <v-text-field v-model="indForm.description" label="คำอธิบาย" variant="outlined" class="mb-3" />
          <v-select v-model="indForm.type"
            :items="[{ title: 'คะแนน 1-4', value: 'score_1_4' }, { title: 'ผ่าน/ไม่ผ่าน', value: 'yes_no' }]"
            label="ประเภท" variant="outlined" class="mb-3" />
          <v-row>
            <v-col><v-text-field v-model.number="indForm.min_score" label="คะแนนต่ำสุด" type="number" variant="outlined" /></v-col>
            <v-col><v-text-field v-model.number="indForm.max_score" label="คะแนนสูงสุด" type="number" variant="outlined" /></v-col>
            <v-col><v-text-field v-model.number="indForm.weight" label="น้ำหนัก" type="number" step="0.1" variant="outlined" /></v-col>
          </v-row>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="indDialog = false">ยกเลิก</v-btn>
          <v-btn color="primary" variant="flat" @click="saveIndicator"
            :disabled="!indForm.topic_id || !indForm.name_th">
            {{ indEditMode ? 'บันทึก' : 'สร้าง' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ Indicator Delete Dialog ============ -->
    <v-dialog v-model="indDeleteDialog" max-width="400">
      <v-card>
        <v-card-title class="text-error">ยืนยันลบตัวชี้วัด</v-card-title>
        <v-card-text>ลบ <strong>{{ indDeleteTarget?.code }} — {{ indDeleteTarget?.name_th }}</strong> ?</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="indDeleteDialog = false">ยกเลิก</v-btn>
          <v-btn color="error" variant="flat" @click="confirmDeleteIndicator">ลบ</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ Evidence Types Dialog ============ -->
    <v-dialog v-model="evDialog" max-width="500">
      <v-card>
        <v-card-title>ผูกชนิดหลักฐาน — {{ evTarget?.code }}</v-card-title>
        <v-card-text style="max-height: 400px; overflow-y: auto">
          <div v-for="et in evidenceTypes" :key="et.id" class="d-flex align-center mb-1">
            <v-checkbox
              v-model="evSelected" :value="et.id" hide-details density="compact"
              :label="`${et.code} — ${et.name_th}`"
            />
          </div>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="evDialog = false">ยกเลิก</v-btn>
          <v-btn color="primary" variant="flat" @click="saveEvidence">บันทึก</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ Evaluatee Assignment Dialog ============ -->
    <v-dialog v-model="evalDialog" max-width="500">
      <v-card>
        <v-card-title>
          <v-icon icon="mdi-account-group" class="mr-2" />จัดการผู้ถูกประเมิน — {{ evalTarget?.title_th }}
        </v-card-title>
        <v-card-subtitle class="px-4 pb-2">
          เลือกผู้ถูกประเมินที่มีสิทธิ์ในหัวข้อนี้ (ไม่เลือกเลย = ทุกคนเข้าถึงได้)
        </v-card-subtitle>
        <v-card-text style="max-height: 400px; overflow-y: auto">
          <div v-for="ev in allEvaluatees" :key="ev.id" class="d-flex align-center mb-1">
            <v-checkbox
              v-model="evalSelected" :value="ev.id" hide-details density="compact"
              :label="ev.name_th + (ev.email ? ' (' + ev.email + ')' : '')"
            />
          </div>
          <div v-if="!allEvaluatees.length" class="text-center text-grey py-4">
            ไม่มีผู้ถูกประเมินในระบบ
          </div>
        </v-card-text>
        <v-card-actions>
          <v-chip v-if="evalSelected.length" size="small" color="deep-purple" variant="tonal">
            เลือกแล้ว {{ evalSelected.length }} คน
          </v-chip>
          <v-chip v-else size="small" color="grey" variant="tonal">ทุกคน (ค่าเริ่มต้น)</v-chip>
          <v-spacer />
          <v-btn variant="text" @click="evalDialog = false">ยกเลิก</v-btn>
          <v-btn color="deep-purple" variant="flat" @click="saveEvaluatees">บันทึก</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped>
.indicators-table {
  border-top: none;
}
.indicators-table tr:last-child td {
  border-bottom: none;
}
</style>
