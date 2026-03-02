<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRuntimeConfig } from '#imports'
import { useAuthStore } from '~/stores/auth'

definePageMeta({
  layout: 'evaluatee',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluatee',
})

const config = useRuntimeConfig()
const auth = useAuthStore()

const loading = ref(true)
const error = ref('')
const evaluators = ref([])
const searchText = ref('')

/* ---------- computed stats ---------- */
const totalCount = computed(() => evaluators.value.length)
const assignedCount = computed(() => evaluators.value.filter(e => e.assignment_id).length)
const unassignedCount = computed(() => evaluators.value.filter(e => !e.assignment_id).length)

const statCards = computed(() => [
  { title: 'ผู้ประเมินทั้งหมด', value: totalCount.value, icon: 'mdi-account-tie', color: 'primary' },
  { title: 'ได้รับมอบหมาย', value: assignedCount.value, icon: 'mdi-account-check', color: 'success' },
  { title: 'ยังไม่ได้มอบหมาย', value: unassignedCount.value, icon: 'mdi-account-clock', color: 'warning' },
])

/* ---------- filtered list ---------- */
const filteredEvaluators = computed(() => {
  if (!searchText.value) return evaluators.value
  const q = searchText.value.toLowerCase()
  return evaluators.value.filter(e =>
    (e.evaluator_name || '').toLowerCase().includes(q) ||
    (e.department || '').toLowerCase().includes(q) ||
    (e.email || '').toLowerCase().includes(q)
  )
})

/* ---------- fetch all evaluators ---------- */
async function fetchAllEvaluators() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')
    const res = await fetch(
      `${config.public.apiBase}/api/assignments/evaluatee/all-evaluators`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    if (!res.ok) throw new Error('ไม่สามารถโหลดข้อมูลได้')
    evaluators.value = await res.json()
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

function statusColor(item) {
  if (!item.assignment_id) return 'grey'
  if (item.assignment_status === 'draft') return 'warning'
  if (item.assignment_status === 'submitted') return 'info'
  if (item.assignment_status === 'locked') return 'success'
  return 'grey'
}

function statusLabel(item) {
  if (!item.assignment_id) return 'ยังไม่ได้มอบหมาย'
  if (item.assignment_status === 'draft') return 'รอการประเมิน'
  if (item.assignment_status === 'submitted') return 'ประเมินแล้ว'
  if (item.assignment_status === 'locked') return 'ปิดรอบ'
  return item.assignment_status
}

onMounted(fetchAllEvaluators)
</script>

<template>
  <div>
    <!-- Page Header -->
    <h1 class="text-h5 font-weight-bold mb-1">
      <v-icon icon="mdi-account-tie" class="mr-2" />
      รายชื่อผู้ประเมินทั้งหมด
    </h1>
    <p class="text-body-2 text-grey mb-6">
      ผู้ถูกประเมิน: {{ auth.user?.name || '-' }}
    </p>

    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">
      {{ error }}
    </v-alert>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-6" />

    <!-- Stat Cards -->
    <v-row v-if="!loading" class="mb-6">
      <v-col v-for="c in statCards" :key="c.title" cols="12" sm="4">
        <v-card :color="c.color" variant="tonal" class="pa-4 text-center rounded-lg">
          <v-icon :icon="c.icon" size="36" class="mb-2" />
          <div class="text-h5 font-weight-bold">{{ c.value }}</div>
          <div class="text-caption">{{ c.title }}</div>
        </v-card>
      </v-col>
    </v-row>

    <!-- Search -->
    <v-card v-if="!loading" class="mb-6">
      <v-card-text>
        <v-text-field
          v-model="searchText"
          label="ค้นหาชื่อ / แผนก / อีเมล"
          prepend-inner-icon="mdi-magnify"
          density="compact"
          variant="outlined"
          hide-details
          clearable
        />
      </v-card-text>
    </v-card>

    <!-- Evaluators Cards -->
    <v-row v-if="!loading && filteredEvaluators.length">
      <v-col
        v-for="item in filteredEvaluators"
        :key="item.user_id"
        cols="12"
        sm="6"
      >
        <v-card class="rounded-lg">
          <v-card-text class="d-flex align-center pa-4">
            <!-- Avatar -->
            <v-avatar
              size="56"
              :color="item.assignment_id ? 'primary' : 'grey-lighten-1'"
              class="mr-4"
            >
              <span class="text-h6 text-white font-weight-bold">
                {{ (item.evaluator_name || '?')[0] }}
              </span>
            </v-avatar>

            <!-- Info -->
            <div class="flex-grow-1">
              <div class="text-subtitle-1 font-weight-bold">
                {{ item.evaluator_name }}
              </div>
              <div class="text-body-2 text-grey">
                <v-icon icon="mdi-email-outline" size="14" class="mr-1" />
                {{ item.email }}
              </div>
              <div class="text-body-2 text-grey">
                <v-icon icon="mdi-domain" size="14" class="mr-1" />
                {{ item.department || 'ไม่ระบุแผนก' }}
              </div>
              <div v-if="item.period" class="text-caption text-grey mt-1">
                <v-icon icon="mdi-calendar" size="14" class="mr-1" />
                {{ item.period }}
              </div>
            </div>

            <!-- Status -->
            <div class="text-right">
              <v-chip size="small" :color="statusColor(item)">
                {{ statusLabel(item) }}
              </v-chip>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- Empty State -->
    <v-card
      v-if="!loading && !filteredEvaluators.length"
      class="pa-8 text-center"
      variant="tonal"
      color="grey-lighten-3"
    >
      <v-icon icon="mdi-account-search" size="64" color="grey" class="mb-4" />
      <p class="text-h6 text-grey-darken-1">ไม่พบรายชื่อผู้ประเมิน</p>
      <p class="text-body-2 text-grey">ลองเปลี่ยนคำค้นหาหรือรอการเพิ่มผู้ประเมินจากผู้ดูแลระบบ</p>
    </v-card>
  </div>
</template>
