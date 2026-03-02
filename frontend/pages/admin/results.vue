<script setup>
definePageMeta({ layout: 'admin', middleware: ['auth', 'role'], requiredRole: 'admin' })
import { ref, computed, onMounted } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const results = ref([])
const periods = ref([])
const filterPeriod = ref(null)
const filterDept = ref('')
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
    const [rRes, pRes] = await Promise.all([
      fetch(`${config.public.apiBase}/api/evaluation-results/summary${params}`, { headers }),
      fetch(`${config.public.apiBase}/api/periods`, { headers }),
    ])
    if (!rRes.ok) throw new Error('โหลดข้อมูลผลประเมินไม่สำเร็จ')
    results.value = (await rRes.json()).items || []
    if (pRes.ok) periods.value = (await pRes.json()).items || []
  } catch (err) { error.value = err.message }
  finally { loading.value = false }
}

// Group by evaluatee
const grouped = computed(() => {
  const map = {}
  const filtered = results.value.filter(r => {
    const matchDept = !filterDept.value || (r.department || '').includes(filterDept.value)
    const matchSearch = !search.value || r.evaluatee_name?.toLowerCase().includes(search.value.toLowerCase())
    return matchDept && matchSearch
  })
  for (const r of filtered) {
    if (!map[r.evaluatee_id]) {
      map[r.evaluatee_id] = { name: r.evaluatee_name, department: r.department, topics: {} }
    }
    if (!map[r.evaluatee_id].topics[r.topic_id]) {
      map[r.evaluatee_id].topics[r.topic_id] = { title: r.topic_title, weight: r.topic_weight, indicators: [] }
    }
    map[r.evaluatee_id].topics[r.topic_id].indicators.push(r)
  }
  return map
})

const departments = computed(() => {
  const s = new Set(results.value.map(r => r.department).filter(Boolean))
  return [...s]
})

function exportCSV() {
  const rows = [['ผู้ถูกประเมิน', 'แผนก', 'หัวข้อ', 'ตัวชี้วัด', 'คะแนนเฉลี่ย', 'คะแนนเต็ม', 'จำนวนครั้ง']]
  for (const r of results.value) {
    rows.push([r.evaluatee_name, r.department || '', r.topic_title, `${r.indicator_code} ${r.indicator_name}`,
      Number(r.avg_score).toFixed(2), r.max_score, r.eval_count])
  }
  const csv = rows.map(r => r.join(',')).join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `evaluation_results_${new Date().toISOString().slice(0,10)}.csv`
  link.click()
}

onMounted(fetchData)
</script>

<template>
  <div>
    <div class="d-flex align-center justify-space-between mb-4 flex-wrap gap-2">
      <h1 class="text-h5">
        <v-icon icon="mdi-chart-box-outline" class="mr-2" />ผลการประเมิน (Results)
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
          <v-select v-model="filterDept" :items="['', ...departments]" label="แผนก"
            variant="outlined" density="compact" hide-details clearable>
            <template #item="{ item, props }">
              <v-list-item v-bind="props" :title="item.value || 'ทุกแผนก'" />
            </template>
            <template #selection="{ item }">{{ item.value || 'ทุกแผนก' }}</template>
          </v-select>
        </v-col>
        <v-col cols="12" md="4">
          <v-text-field v-model="search" prepend-inner-icon="mdi-magnify" placeholder="ค้นหาชื่อ..."
            variant="outlined" density="compact" hide-details clearable />
        </v-col>
      </v-row>
    </v-card>

    <!-- Results by Evaluatee -->
    <template v-if="!loading">
      <v-card v-for="(data, eId) in grouped" :key="eId" class="mb-4">
        <v-card-title class="d-flex align-center">
          <v-icon icon="mdi-account" class="mr-2" />
          {{ data.name }}
          <v-chip v-if="data.department" size="small" variant="tonal" class="ml-2">{{ data.department }}</v-chip>
        </v-card-title>
        <v-divider />

        <div v-for="(topic, tId) in data.topics" :key="tId">
          <v-card-subtitle class="pt-3 pb-1 font-weight-bold">
            {{ topic.title }} (น้ำหนัก {{ topic.weight }})
          </v-card-subtitle>
          <v-table density="compact">
            <thead>
              <tr><th>รหัส</th><th>ตัวชี้วัด</th><th>ประเภท</th><th>เฉลี่ย</th><th>เต็ม</th><th>ครั้ง</th></tr>
            </thead>
            <tbody>
              <tr v-for="ind in topic.indicators" :key="ind.indicator_id">
                <td>{{ ind.indicator_code }}</td>
                <td>{{ ind.indicator_name }}</td>
                <td><v-chip size="x-small" :color="ind.indicator_type === 'score_1_4' ? 'purple' : 'orange'">{{ ind.indicator_type }}</v-chip></td>
                <td class="font-weight-bold">{{ Number(ind.avg_score).toFixed(2) }}</td>
                <td>{{ ind.max_score }}</td>
                <td>{{ ind.eval_count }}</td>
              </tr>
            </tbody>
          </v-table>
        </div>
      </v-card>

      <v-alert v-if="!Object.keys(grouped).length" type="info" variant="tonal" class="mt-4">
        ยังไม่มีผลการประเมิน
      </v-alert>
    </template>
  </div>
</template>
