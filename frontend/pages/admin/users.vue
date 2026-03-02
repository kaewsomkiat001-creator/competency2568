<script setup>
definePageMeta({ layout: 'admin', middleware: ['auth', 'role'], requiredRole: 'admin' })
import { ref, computed, onMounted, watch } from 'vue'

const config = useRuntimeConfig()
const route = useRoute()
const loading = ref(true)
const error = ref('')
const successMsg = ref('')
const users = ref([])
const departments = ref([])
const orgGroups = ref([])
const search = ref('')

/* ---------- role filter from query ---------- */
const roleFilter = computed(() => route.query.role || '')
const roleLabels = { evaluator: 'กรรมการ', evaluatee: 'ผู้รับการประเมิน', admin: 'ผู้ดูแลระบบ' }
const pageTitle = computed(() => {
  if (roleFilter.value && roleLabels[roleFilter.value]) return roleLabels[roleFilter.value]
  return 'ผู้ใช้งาน (Users)'
})

// Re-fetch when role query changes
watch(() => route.query.role, () => { search.value = '' })

// Dialog
const dialog = ref(false)
const editMode = ref(false)
const deleteDialog = ref(false)
const deleteTarget = ref(null)
const form = ref(emptyForm())

function emptyForm() {
  return { id: null, name_th: '', email: '', password: '', role: 'evaluatee', status: 'active', department_id: null, org_group_id: null }
}

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
}

const filteredUsers = computed(() => {
  let list = users.value
  // filter by role from query param
  if (roleFilter.value) {
    list = list.filter(u => u.role === roleFilter.value)
  }
  // filter by search text
  if (search.value) {
    const s = search.value.toLowerCase()
    list = list.filter(u =>
      u.name_th?.toLowerCase().includes(s) || u.email?.toLowerCase().includes(s) || u.role?.toLowerCase().includes(s)
    )
  }
  return list
})

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const headers = authHeaders()
    const [uRes, dRes, oRes] = await Promise.all([
      fetch(`${config.public.apiBase}/api/users`, { headers }),
      fetch(`${config.public.apiBase}/api/departments`, { headers }).catch(() => ({ ok: false })),
      fetch(`${config.public.apiBase}/api/org-groups`, { headers }).catch(() => ({ ok: false })),
    ])
    if (!uRes.ok) throw new Error('โหลดข้อมูลผู้ใช้ไม่สำเร็จ')
    const uData = await uRes.json()
    users.value = uData.data || uData.items || uData || []
    if (dRes.ok) { const d = await dRes.json(); departments.value = d.items || d.data || d || [] }
    if (oRes.ok) { const o = await oRes.json(); orgGroups.value = o.items || o.data || o || [] }
  } catch (err) { error.value = err.message }
  finally { loading.value = false }
}

function openCreate() {
  editMode.value = false
  form.value = emptyForm()
  dialog.value = true
}

function openEdit(user) {
  editMode.value = true
  form.value = { ...user, password: '' }
  dialog.value = true
}

function openDelete(user) {
  deleteTarget.value = user
  deleteDialog.value = true
}

async function saveUser() {
  error.value = ''
  try {
    const body = { ...form.value }
    if (!body.password) delete body.password
    const url = editMode.value ? `${config.public.apiBase}/api/users/${body.id}` : `${config.public.apiBase}/api/users`
    const method = editMode.value ? 'PUT' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { ...authHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || 'บันทึกไม่สำเร็จ') }
    dialog.value = false
    successMsg.value = editMode.value ? 'อัปเดตเรียบร้อย' : 'สร้างผู้ใช้เรียบร้อย'
    await fetchData()
  } catch (err) { error.value = err.message }
}

async function confirmDelete() {
  try {
    const res = await fetch(`${config.public.apiBase}/api/users/${deleteTarget.value.id}`, {
      method: 'DELETE', headers: authHeaders(),
    })
    if (!res.ok) { const d = await res.json().catch(() => ({})); throw new Error(d.message || 'ลบไม่สำเร็จ') }
    deleteDialog.value = false
    successMsg.value = 'ลบผู้ใช้เรียบร้อย'
    await fetchData()
  } catch (err) { error.value = err.message }
}

function roleColor(role) {
  if (role === 'admin') return 'error'
  if (role === 'evaluator') return 'primary'
  return 'success'
}

onMounted(fetchData)
</script>

<template>
  <div>
    <div class="d-flex align-center justify-space-between mb-4">
      <div class="d-flex align-center gap-3">
        <h1 class="text-h5">
          <v-icon :icon="roleFilter ? (roleFilter === 'evaluator' ? 'mdi-account-tie' : 'mdi-account-school') : 'mdi-account-group'" class="mr-2" />{{ pageTitle }}
        </h1>
        <v-chip v-if="roleFilter" color="primary" variant="tonal" size="small" closable @click:close="navigateTo('/admin/users')">
          {{ roleLabels[roleFilter] || roleFilter }}
          <template #prepend><v-icon icon="mdi-filter-variant" size="14" class="mr-1" /></template>
        </v-chip>
      </div>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreate">เพิ่มผู้ใช้</v-btn>
    </div>

    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-alert v-if="successMsg" type="success" class="mb-4" closable @click:close="successMsg = ''">{{ successMsg }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <v-card v-if="!loading">
      <v-card-title class="d-flex align-center gap-4">
        <v-text-field
          v-model="search" density="compact" variant="outlined" hide-details
          prepend-inner-icon="mdi-magnify" placeholder="ค้นหาชื่อ / อีเมล / บทบาท..."
          class="flex-grow-1" clearable style="max-width: 400px"
        />
        <v-chip color="primary" variant="tonal">{{ filteredUsers.length }} คน</v-chip>
      </v-card-title>

      <v-table density="comfortable" hover>
        <thead>
          <tr>
            <th>ID</th><th>ชื่อ</th><th>อีเมล</th><th>บทบาท</th>
            <th>ตำแหน่ง</th><th>สถานะ</th><th class="text-center">จัดการ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in filteredUsers" :key="u.id">
            <td>{{ u.id }}</td>
            <td class="font-weight-medium">{{ u.name_th }}</td>
            <td>{{ u.email }}</td>
            <td><v-chip size="small" :color="roleColor(u.role)">{{ u.role }}</v-chip></td>
            <td>{{ u.department || u.department_name || '-' }}</td>
            <td>
              <v-chip size="small" :color="u.status === 'active' ? 'success' : 'grey'">
                {{ u.status || 'active' }}
              </v-chip>
            </td>
            <td class="text-center">
              <v-btn icon size="small" variant="text" color="primary" @click="openEdit(u)">
                <v-icon icon="mdi-pencil" />
              </v-btn>
              <v-btn icon size="small" variant="text" color="error" @click="openDelete(u)">
                <v-icon icon="mdi-delete" />
              </v-btn>
            </td>
          </tr>
          <tr v-if="!filteredUsers.length">
            <td colspan="7" class="text-center text-grey py-6">ไม่พบข้อมูลผู้ใช้</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>

    <!-- Create/Edit Dialog -->
    <v-dialog v-model="dialog" max-width="550" persistent>
      <v-card>
        <v-card-title>{{ editMode ? 'แก้ไขผู้ใช้' : 'สร้างผู้ใช้ใหม่' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="form.name_th" label="ชื่อ-นามสกุล" variant="outlined" class="mb-3" />
          <v-text-field v-model="form.email" label="อีเมล" variant="outlined" class="mb-3" type="email" />
          <v-text-field v-model="form.password" :label="editMode ? 'รหัสผ่านใหม่ (ว่าง = ไม่เปลี่ยน)' : 'รหัสผ่าน'" variant="outlined" class="mb-3" type="password" />
          <v-select
            v-model="form.role" :items="['admin', 'evaluator', 'evaluatee']"
            label="บทบาท" variant="outlined" class="mb-3"
          />
          <v-select
            v-model="form.department_id" :items="departments"
            item-title="name_th" item-value="id"
            label="ตำแหน่ง" variant="outlined" class="mb-3" clearable
          />
          <v-select
            v-model="form.org_group_id" :items="orgGroups"
            item-title="name_th" item-value="id"
            label="กลุ่มงาน" variant="outlined" clearable
          />
          <v-select
            v-if="editMode"
            v-model="form.status" :items="['active', 'disabled']"
            label="สถานะ" variant="outlined" class="mt-3"
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="dialog = false">ยกเลิก</v-btn>
          <v-btn color="primary" variant="flat" @click="saveUser"
            :disabled="!form.name_th || !form.email || (!editMode && !form.password)">
            {{ editMode ? 'บันทึก' : 'สร้าง' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Delete Dialog -->
    <v-dialog v-model="deleteDialog" max-width="400">
      <v-card>
        <v-card-title class="text-error">ยืนยันลบผู้ใช้</v-card-title>
        <v-card-text>
          คุณต้องการลบ <strong>{{ deleteTarget?.name_th }}</strong> ({{ deleteTarget?.email }}) ใช่หรือไม่?
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="deleteDialog = false">ยกเลิก</v-btn>
          <v-btn color="error" variant="flat" @click="confirmDelete">ลบ</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </div>
</template>
