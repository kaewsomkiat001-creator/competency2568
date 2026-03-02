<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRuntimeConfig, useRouter } from '#imports'
import { useAuthStore } from '~/stores/auth'

definePageMeta({
  layout: 'evaluator',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluator',
})

const router = useRouter()
const config = useRuntimeConfig()
const auth = useAuthStore()

const loading = ref(true)
const error = ref('')
const evaluatees = ref([])
const searchText = ref('')

/* ---------- computed stats ---------- */
const totalCount = computed(() => evaluatees.value.length)
const assignedCount = computed(() => evaluatees.value.filter(e => e.assignment_id).length)
const unassignedCount = computed(() => evaluatees.value.filter(e => !e.assignment_id).length)

const statCards = computed(() => [
  { title: 'ผู้ถูกประเมินทั้งหมด', value: totalCount.value, icon: 'mdi-account-group', color: 'purple' },
  { title: 'มอบหมายแล้ว', value: assignedCount.value, icon: 'mdi-account-check', color: 'success' },
  { title: 'ยังไม่ได้มอบหมาย', value: unassignedCount.value, icon: 'mdi-account-clock', color: 'warning' },
])

/* ---------- filtered list ---------- */
const filteredEvaluatees = computed(() => {
  if (!searchText.value) return evaluatees.value
  const q = searchText.value.toLowerCase()
  return evaluatees.value.filter(e =>
    (e.evaluatee_name || '').toLowerCase().includes(q) ||
    (e.department || '').toLowerCase().includes(q) ||
    (e.email || '').toLowerCase().includes(q)
  )
})

/* ---------- fetch all evaluatees ---------- */
async function fetchAllEvaluatees() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')
    const res = await fetch(
      `${config.public.apiBase}/api/assignments/evaluator/all-evaluatees`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    if (!res.ok) throw new Error('ไม่สามารถโหลดข้อมูลได้')
    evaluatees.value = await res.json()
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

function goToScoring(item) {
  if (item.assignment_id) {
    router.push(`/eval/scoring/${item.assignment_id}`)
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
  if (item.assignment_status === 'draft') return 'รอประเมิน'
  if (item.assignment_status === 'submitted') return 'ส่งแล้ว'
  if (item.assignment_status === 'locked') return 'ล็อกแล้ว'
  return item.assignment_status
}

onMounted(fetchAllEvaluatees)
</script>

<template>
  <div>
    <!-- Page Header -->
    <h1 class="text-h5 font-weight-bold mb-1">
      <v-icon icon="mdi-account-group" class="mr-2" />
      รายชื่อผู้ถูกประเมินทั้งหมด
    </h1>
    <p class="text-body-2 text-grey mb-6">
      ผู้ประเมิน: {{ auth.user?.name || '-' }}
    </p>

    <v-alert v-if="error" type="error" class="mb-4" closable @click:close="error = ''">
      {{ error }}
    </v-alert>

    <v-progress-linear v-if="loading" indeterminate color="purple" class="mb-6" />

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

    <!-- Evaluatees Cards -->
    <v-row v-if="!loading && filteredEvaluatees.length">
      <v-col
        v-for="item in filteredEvaluatees"
        :key="item.user_id"
        cols="12"
        sm="6"
        md="4"
      >
        <v-card
          class="rounded-lg"
          :hover="!!item.assignment_id"
          @click="goToScoring(item)"
        >
          <v-card-text class="d-flex align-center pa-4">
            <!-- Avatar -->
            <v-avatar
              size="56"
              :color="item.assignment_id ? 'purple' : 'grey-lighten-1'"
              class="mr-4"
            >
              <span class="text-h6 text-white font-weight-bold">
                {{ (item.evaluatee_name || '?')[0] }}
              </span>
            </v-avatar>

            <!-- Info -->
            <div class="flex-grow-1">
              <div class="text-subtitle-1 font-weight-bold">
                {{ item.evaluatee_name }}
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

          <v-divider />

          <v-card-actions class="pa-3">
            <v-spacer />
            <v-btn
              v-if="item.assignment_id"
              size="small"
              color="purple"
              variant="flat"
              prepend-icon="mdi-pencil"
              @click.stop="goToScoring(item)"
            >
              ไปประเมิน
            </v-btn>
            <v-chip v-else size="small" color="grey" variant="tonal">
              <v-icon icon="mdi-information-outline" size="14" class="mr-1" />
              ยังไม่ถูกมอบหมาย
            </v-chip>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>

    <!-- Empty State -->
    <v-card
      v-if="!loading && !filteredEvaluatees.length"
      class="pa-8 text-center"
      variant="tonal"
      color="grey-lighten-3"
    >
      <v-icon icon="mdi-account-search" size="64" color="grey" class="mb-4" />
      <p class="text-h6 text-grey-darken-1">ไม่พบรายชื่อผู้ถูกประเมิน</p>
      <p class="text-body-2 text-grey">ลองเปลี่ยนคำค้นหาหรือรอการเพิ่มผู้ถูกประเมินจากผู้ดูแลระบบ</p>
    </v-card>
  </div>
</template>
