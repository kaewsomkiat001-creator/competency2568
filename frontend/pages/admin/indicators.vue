<script setup>
definePageMeta({ layout: 'admin', middleware: ['auth', 'role'], requiredRole: 'admin' })
import { ref, computed, watch, onMounted } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const successMsg = ref('')
const topics = ref([])
const indicators = ref([])
const evidenceTypes = ref([])
const filterTopic = ref(null)

// Dialog
const dialog = ref(false)
const editMode = ref(false)
const deleteDialog = ref(false)
const deleteTarget = ref(null)
const evDialog = ref(false)
const evTarget = ref(null)
const evSelected = ref([])

const form = ref(emptyForm())
function emptyForm() {
  return { id: null, topic_id: null, code: '', name_th: '', description: '', type: 'score_1_4', weight: 1, min_score: 1, max_score: 4 }
}

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
}

const filteredIndicators = computed(() => {
  if (!filterTopic.value) return indicators.value
  return indicators.value.filter(i => i.topic_id === filterTopic.value)
})

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const headers = authHeaders()
    const [tRes, iRes, etRes] = await Promise.all([
      fetch(`${config.public.apiBase}/api/topics`, { headers }),
      fetch(`${config.public.apiBase}/api/indicators`, { headers }),
      fetch(`${config.public.apiBase}/api/evidence-types`, { headers }),
    ])
    if (!tRes.ok || !iRes.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')
    topics.value = (await tRes.json()).items || []
    indicators.value = (await iRes.json()).items || []
    if (etRes.ok) evidenceTypes.value = (await etRes.json()).items || []
  } catch (err) { error.value = err.message }
  finally { loading.value = false }
}

function openCreate() {
  editMode.value = false
  form.value = emptyForm()
  dialog.value = true
}
function openEdit(ind) {
  editMode.value = true
  form.value = { ...ind }
  dialog.value = true
}
function openDelete(ind) {
  deleteTarget.value = ind
  deleteDialog.value = true
}

async function saveIndicator() {
  error.value = ''
  try {
    const body = { ...form.value }
    const url = editMode.value
      ? `${config.public.apiBase}/api/indicators/${body.id}`
      : `${config.public.apiBase}/api/indicators`
    const method = editMode.value ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method, headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || 'บันทึกไม่สำเร็จ') }
    dialog.value = false
    successMsg.value = editMode.value ? 'อัปเดตเรียบร้อย' : 'สร้างตัวชี้วัดเรียบร้อย'
    await fetchData()
  } catch (err) { error.value = err.message }
}

async function confirmDelete() {
  try {
    const res = await fetch(`${config.public.apiBase}/api/indicators/${deleteTarget.value.id}`, {
      method: 'DELETE', headers: authHeaders(),
    })
    if (!res.ok) throw new Error('ลบไม่สำเร็จ')
    deleteDialog.value = false
    successMsg.value = 'ลบตัวชี้วัดเรียบร้อย'
    await fetchData()
  } catch (err) { error.value = err.message }
}

// Evidence type linking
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

onMounted(fetchData)
</script>

<template>
  <div>
    <div class="d-flex align-center justify-space-between mb-4">
      <h1 class="text-h5">
        <v-icon icon="mdi-format-list-checks" class="mr-2" />ตัวชี้วัด (Indicators)
      </h1>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreate">เพิ่มตัวชี้วัด</v-btn>
    </div>

    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="successMsg" type="success" class="mb-4" closable @click:close="successMsg = ''">{{ successMsg }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <v-card v-if="!loading">
      <v-card-title class="d-flex align-center gap-4">
        <v-select
          v-model="filterTopic" :items="[{ id: null, title_th: 'ทุกหัวข้อ' }, ...topics]"
          item-title="title_th" item-value="id" variant="outlined" density="compact"
          hide-details style="max-width: 350px" label="กรองตามหัวข้อ"
        />
        <v-chip color="primary" variant="tonal">{{ filteredIndicators.length }} ตัวชี้วัด</v-chip>
      </v-card-title>

      <v-table density="comfortable" hover>
        <thead>
          <tr>
            <th>รหัส</th><th>ตัวชี้วัด</th><th>หัวข้อ</th><th>ประเภท</th>
            <th>คะแนน</th><th>น้ำหนัก</th><th class="text-center">หลักฐาน</th><th class="text-center">จัดการ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="ind in filteredIndicators" :key="ind.id">
            <td class="font-weight-medium">{{ ind.code }}</td>
            <td>{{ ind.name_th }}</td>
            <td><v-chip size="x-small" variant="tonal">{{ ind.topic_title || ind.topic_code }}</v-chip></td>
            <td><v-chip size="x-small" :color="ind.type === 'score_1_4' ? 'purple' : 'orange'">{{ typeLabel(ind.type) }}</v-chip></td>
            <td>{{ ind.min_score }}-{{ ind.max_score }}</td>
            <td>{{ ind.weight }}</td>
            <td class="text-center">
              <v-btn size="small" variant="tonal" color="secondary" @click="openEvidence(ind)">
                <v-icon icon="mdi-link-variant" size="18" class="mr-1" />ผูก
              </v-btn>
            </td>
            <td class="text-center">
              <v-btn icon size="small" variant="text" color="primary" @click="openEdit(ind)"><v-icon icon="mdi-pencil" /></v-btn>
              <v-btn icon size="small" variant="text" color="error" @click="openDelete(ind)"><v-icon icon="mdi-delete" /></v-btn>
            </td>
          </tr>
          <tr v-if="!filteredIndicators.length">
            <td colspan="8" class="text-center text-grey py-6">ไม่มีตัวชี้วัด</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <!-- Create/Edit Dialog -->
    <v-dialog v-model="dialog" max-width="550" persistent>
      <v-card>
        <v-card-title>{{ editMode ? 'แก้ไขตัวชี้วัด' : 'สร้างตัวชี้วัดใหม่' }}</v-card-title>
        <v-card-text>
          <v-select v-model="form.topic_id" :items="topics" item-title="title_th" item-value="id" label="หัวข้อ" variant="outlined" class="mb-3" />
          <v-text-field v-if="editMode" v-model="form.code" label="รหัส (อัตโนมัติ)" variant="outlined" class="mb-3" readonly />
          <v-alert v-else type="info" variant="tonal" density="compact" class="mb-3">รหัสตัวชี้วัดจะถูกกำหนดอัตโนมัติ</v-alert>
          <v-text-field v-model="form.name_th" label="ชื่อตัวชี้วัด" variant="outlined" class="mb-3" />
          <v-text-field v-model="form.description" label="คำอธิบาย" variant="outlined" class="mb-3" />
          <v-select v-model="form.type" :items="[{ title: 'คะแนน 1-4', value: 'score_1_4' }, { title: 'ผ่าน/ไม่ผ่าน', value: 'yes_no' }]" label="ประเภท" variant="outlined" class="mb-3" />
          <v-row>
            <v-col><v-text-field v-model.number="form.min_score" label="คะแนนต่ำสุด" type="number" variant="outlined" /></v-col>
            <v-col><v-text-field v-model.number="form.max_score" label="คะแนนสูงสุด" type="number" variant="outlined" /></v-col>
            <v-col><v-text-field v-model.number="form.weight" label="น้ำหนัก" type="number" step="0.1" variant="outlined" /></v-col>
          </v-row>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">ยกเลิก</v-btn>
          <v-btn color="primary" variant="flat" @click="saveIndicator"
            :disabled="!form.topic_id || !form.name_th">{{ editMode ? 'บันทึก' : 'สร้าง' }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Delete Dialog -->
    <v-dialog v-model="deleteDialog" max-width="400">
      <v-card>
        <v-card-title class="text-error">ยืนยันลบตัวชี้วัด</v-card-title>
        <v-card-text>ลบ <strong>{{ deleteTarget?.code }} — {{ deleteTarget?.name_th }}</strong> ?</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="deleteDialog = false">ยกเลิก</v-btn>
          <v-btn color="error" variant="flat" @click="confirmDelete">ลบ</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Evidence Types Dialog -->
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
  </div>
</template>
