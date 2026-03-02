<script setup>
definePageMeta({
  layout: 'evaluator',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluator',
})

import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '~/stores/auth'

const config = useRuntimeConfig()
const auth = useAuthStore()

const loading = ref(true)
const error = ref('')
const tasks = ref([])

/* ---------- computed stats ---------- */
const totalTasks   = computed(() => tasks.value.length)
const draftCount   = computed(() => tasks.value.filter(t => t.status === 'draft').length)
const submittedCount = computed(() => tasks.value.filter(t => t.status === 'submitted').length)
const lockedCount  = computed(() => tasks.value.filter(t => t.status === 'locked').length)

const cards = computed(() => [
  { title: 'งานทั้งหมด',      value: totalTasks.value,     icon: 'mdi-clipboard-list-outline',  color: 'purple' },
  { title: 'รอประเมิน',       value: draftCount.value,     icon: 'mdi-pencil-outline',          color: 'warning' },
  { title: 'ส่งแล้ว',          value: submittedCount.value, icon: 'mdi-check-circle-outline',    color: 'info' },
  { title: 'ล็อกแล้ว',         value: lockedCount.value,    icon: 'mdi-lock-outline',            color: 'success' },
])

/* ---------- recent pending ---------- */
const pendingTasks = computed(() =>
  tasks.value
    .filter(t => t.status === 'draft')
    .slice(0, 5)
)

/* ---------- fetch ---------- */
async function fetchTasks() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')
    const res = await fetch(`${config.public.apiBase}/api/assignments/evaluator`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) throw new Error('ไม่สามารถโหลดข้อมูลได้')
    tasks.value = await res.json()
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

onMounted(fetchTasks)
</script>

<template>
  <div>
    <!-- greeting -->
    <h1 class="text-h5 font-weight-bold mb-1">
      <v-icon icon="mdi-hand-wave" class="mr-1" />
      สวัสดี, {{ auth.user?.name || 'ผู้ประเมิน' }}
    </h1>
    <p class="text-body-2 text-grey mb-6">ภาพรวมงานประเมินของคุณ</p>

    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>
    <v-progress-linear v-if="loading" indeterminate color="purple" class="mb-6" />

    <!-- stat cards -->
    <v-row v-if="!loading">
      <v-col
        v-for="c in cards"
        :key="c.title"
        cols="6"
        md="3"
      >
        <v-card :color="c.color" variant="tonal" class="pa-4 text-center rounded-lg">
          <v-icon :icon="c.icon" size="36" class="mb-2" />
          <div class="text-h5 font-weight-bold">{{ c.value }}</div>
          <div class="text-caption">{{ c.title }}</div>
        </v-card>
      </v-col>
    </v-row>

    <!-- pending tasks -->
    <v-card class="mt-6" v-if="!loading && pendingTasks.length">
      <v-card-title class="d-flex align-center">
        <v-icon icon="mdi-clock-outline" class="mr-2" />
        งานที่รอประเมิน
        <v-spacer />
        <v-btn size="small" variant="text" color="purple" to="/eval/tasks">
          ดูทั้งหมด
        </v-btn>
      </v-card-title>

      <v-divider />

      <v-list>
        <v-list-item
          v-for="t in pendingTasks"
          :key="t.assignment_id"
          :to="`/eval/scoring/${t.assignment_id}`"
          prepend-icon="mdi-account-outline"
        >
          <v-list-item-title>{{ t.evaluatee_name }}</v-list-item-title>
          <v-list-item-subtitle>{{ t.period }}</v-list-item-subtitle>

          <template #append>
            <v-chip size="small" color="warning">{{ t.status }}</v-chip>
          </template>
        </v-list-item>
      </v-list>
    </v-card>

    <!-- no pending -->
    <v-card class="mt-6 pa-6 text-center" v-if="!loading && !pendingTasks.length && !error" variant="tonal" color="grey-lighten-3">
      <v-icon icon="mdi-check-all" size="48" color="success" class="mb-2" />
      <p class="text-body-1 font-weight-medium">ไม่มีงานที่รอประเมิน 🎉</p>
      <p class="text-caption text-grey">คุณประเมินครบทุกรายการแล้ว</p>
    </v-card>

    <!-- quick links -->
    <v-row class="mt-6" v-if="!loading">
      <v-col cols="12" sm="3">
        <v-btn block color="purple" variant="outlined" prepend-icon="mdi-clipboard-check-outline" to="/eval/tasks">
          งานที่ต้องประเมิน
        </v-btn>
      </v-col>
      <v-col cols="12" sm="3">
        <v-btn block color="purple" variant="outlined" prepend-icon="mdi-file-check-outline" to="/eval/results">
          ผลการประเมิน
        </v-btn>
      </v-col>
      <v-col cols="12" sm="3">
        <v-btn block color="purple" variant="outlined" prepend-icon="mdi-history" to="/eval/history">
          ประวัติ
        </v-btn>
      </v-col>
      <v-col cols="12" sm="3">
        <v-btn block color="purple" variant="outlined" prepend-icon="mdi-account" to="/eval/profile">
          โปรไฟล์
        </v-btn>
      </v-col>
    </v-row>
  </div>
</template>
