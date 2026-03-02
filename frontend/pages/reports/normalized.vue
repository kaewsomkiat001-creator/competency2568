<script setup>
definePageMeta({ layout: 'admin', middleware: ['auth', 'role'], requiredRole: 'admin' })
import { ref, computed, onMounted } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const data = ref([])
const periods = ref([])
const filterPeriod = ref(null)
const search = ref('')

function authHeaders() {
  return { Authorization: `Bearer ${localStorage.getItem('auth_token')}` }
}

async function fetchData() {
  loading.value = true
  error.value = ''
  try {
    const headers = authHeaders()
    const params = filterPeriod.value ? `?period_id=${filterPeriod.value}` : ''
    const [nRes, pRes] = await Promise.all([
      fetch(`${config.public.apiBase}/api/evaluation-results/normalized${params}`, { headers }),
      fetch(`${config.public.apiBase}/api/periods`, { headers }),
    ])
    if (!nRes.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')
    data.value = (await nRes.json()).items || []
    if (pRes.ok) periods.value = (await pRes.json()).items || []
  } catch (err) { error.value = err.message }
  finally { loading.value = false }
}

const filtered = computed(() => {
  if (!search.value) return data.value
  const s = search.value.toLowerCase()
  return data.value.filter(r => r.evaluatee_name?.toLowerCase().includes(s) || (r.department || '').toLowerCase().includes(s))
})

const avgNorm = computed(() => {
  if (!filtered.value.length) return 0
  return (filtered.value.reduce((s, r) => s + Number(r.normalized_60 || 0), 0) / filtered.value.length).toFixed(2)
})

function gradeColor(score) {
  if (score >= 50) return 'success'
  if (score >= 36) return 'primary'
  if (score >= 24) return 'warning'
  return 'error'
}

function gradeLabel(score) {
  if (score >= 50) return 'ดีเยี่ยม'
  if (score >= 36) return 'ดี'
  if (score >= 24) return 'พอใช้'
  return 'ต้องปรับปรุง'
}

function exportCSV() {
  const rows = [['ผู้ถูกประเมิน', 'แผนก', 'รอบ', 'คะแนนรวม', 'คะแนนเต็ม', 'จำนวนตัวชี้วัด', 'Normalized 60']]
  for (const r of filtered.value) {
    rows.push([r.evaluatee_name, r.department || '', r.period_name || '', r.total_score, r.total_max, r.indicator_count, r.normalized_60])
  }
  const csv = rows.map(r => r.join(',')).join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `normalized_60_${new Date().toISOString().slice(0,10)}.csv`
  link.click()
}

onMounted(fetchData)
</script>

<template>
  <div>
    <div class="d-flex align-center justify-space-between mb-4 flex-wrap gap-2">
      <h1 class="text-h5">
        <v-icon icon="mdi-chart-arc" class="mr-2" />Normalized 60 — รายงานคะแนนมาตรฐาน
      </h1>
      <div class="d-flex gap-2">
        <v-btn color="success" variant="tonal" prepend-icon="mdi-file-delimited-outline" @click="exportCSV">Export CSV</v-btn>
        <v-btn color="primary" variant="tonal" prepend-icon="mdi-printer" @click="window.print()">พิมพ์</v-btn>
      </div>
    </div>

    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">{{ error }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <!-- Filters -->
    <v-card class="mb-4 pa-4" v-if="!loading">
      <v-row>
        <v-col cols="12" md="4">
          <v-select v-model="filterPeriod" :items="[{id: null, name_th: 'ทุกรอบ'}, ...periods]"
            item-title="name_th" item-value="id" label="รอบการประเมิน" variant="outlined"
            density="compact" hide-details @update:model-value="fetchData" />
        </v-col>
        <v-col cols="12" md="4">
          <v-text-field v-model="search" prepend-inner-icon="mdi-magnify" placeholder="ค้นหาชื่อ/แผนก..."
            variant="outlined" density="compact" hide-details clearable />
        </v-col>
        <v-col cols="12" md="4" class="d-flex align-center">
          <v-chip color="primary" variant="tonal" class="mr-2">{{ filtered.length }} คน</v-chip>
          <v-chip color="secondary" variant="tonal">เฉลี่ย: {{ avgNorm }} / 60</v-chip>
        </v-col>
      </v-row>
    </v-card>

    <!-- Stats -->
    <v-row v-if="!loading && filtered.length" class="mb-4">
      <v-col cols="6" md="3">
        <v-card class="pa-4 text-center" color="success" variant="tonal">
          <div class="text-h4 font-weight-bold">{{ filtered.filter(r => Number(r.normalized_60) >= 50).length }}</div>
          <div class="text-caption">ดีเยี่ยม (≥50)</div>
        </v-card>
      </v-col>
      <v-col cols="6" md="3">
        <v-card class="pa-4 text-center" color="primary" variant="tonal">
          <div class="text-h4 font-weight-bold">{{ filtered.filter(r => Number(r.normalized_60) >= 36 && Number(r.normalized_60) < 50).length }}</div>
          <div class="text-caption">ดี (36-49)</div>
        </v-card>
      </v-col>
      <v-col cols="6" md="3">
        <v-card class="pa-4 text-center" color="warning" variant="tonal">
          <div class="text-h4 font-weight-bold">{{ filtered.filter(r => Number(r.normalized_60) >= 24 && Number(r.normalized_60) < 36).length }}</div>
          <div class="text-caption">พอใช้ (24-35)</div>
        </v-card>
      </v-col>
      <v-col cols="6" md="3">
        <v-card class="pa-4 text-center" color="error" variant="tonal">
          <div class="text-h4 font-weight-bold">{{ filtered.filter(r => Number(r.normalized_60) < 24).length }}</div>
          <div class="text-caption">ต้องปรับปรุง (&lt;24)</div>
        </v-card>
      </v-col>
    </v-row>

    <!-- Table -->
    <v-card v-if="!loading">
      <v-table density="comfortable" hover>
        <thead>
          <tr>
            <th>#</th><th>ผู้ถูกประเมิน</th><th>แผนก</th><th>รอบ</th>
            <th>คะแนนรวม</th><th>คะแนนเต็ม</th><th>ตัวชี้วัด</th>
            <th>Normalized 60</th><th>ระดับ</th><th>กราฟ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(r, i) in filtered" :key="r.evaluatee_id">
            <td>{{ i + 1 }}</td>
            <td class="font-weight-medium">{{ r.evaluatee_name }}</td>
            <td>{{ r.department || '-' }}</td>
            <td>{{ r.period_name || '-' }}</td>
            <td>{{ Number(r.total_score).toFixed(1) }}</td>
            <td>{{ r.total_max }}</td>
            <td>{{ r.indicator_count }}</td>
            <td class="font-weight-bold text-h6">{{ Number(r.normalized_60).toFixed(2) }}</td>
            <td>
              <v-chip size="small" :color="gradeColor(Number(r.normalized_60))">
                {{ gradeLabel(Number(r.normalized_60)) }}
              </v-chip>
            </td>
            <td style="min-width: 120px">
              <v-progress-linear
                :model-value="(Number(r.normalized_60) / 60) * 100"
                :color="gradeColor(Number(r.normalized_60))"
                height="14" rounded
              >
                <template #default>
                  <span class="text-caption font-weight-bold">{{ Number(r.normalized_60).toFixed(1) }}</span>
                </template>
              </v-progress-linear>
            </td>
          </tr>
          <tr v-if="!filtered.length">
            <td colspan="10" class="text-center text-grey py-8">ยังไม่มีข้อมูลผลการประเมิน</td>
          </tr>
        </tbody>
      </v-table>
    </v-card>
  </div>
</template>
