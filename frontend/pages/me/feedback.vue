<script setup>
definePageMeta({
  layout: 'evaluatee',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluatee',
})

import { ref, onMounted } from 'vue'

const config = useRuntimeConfig()
const loading = ref(true)
const error = ref('')
const feedbackItems = ref([])

async function fetchFeedback() {
  loading.value = true
  error.value = ''
  try {
    const token = localStorage.getItem('auth_token')

    // ดึง assignments ที่ submitted/locked
    const assignRes = await fetch(`${config.public.apiBase}/api/assignments/evaluatee`, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!assignRes.ok) throw new Error('โหลดข้อมูลไม่สำเร็จ')

    const assignData = await assignRes.json()
    const assignments = (Array.isArray(assignData) ? assignData : assignData.items || [])
      .filter(a => a.status === 'submitted' || a.status === 'locked')

    // สำหรับแต่ละ assignment ดึง notes
    const feedbacks = []
    for (const a of assignments) {
      try {
        const res = await fetch(
          `${config.public.apiBase}/api/evaluation-results/assignment/${a.assignment_id}`,
          { headers: { Authorization: `Bearer ${token}` } }
        )
        if (res.ok) {
          const data = await res.json()
          const notes = (data.details || [])
            .filter(d => d.notes && d.notes.trim())
            .map(d => ({
              assignment_id: a.assignment_id,
              evaluator_name: a.evaluator_name,
              period: a.period,
              indicator_name: d.indicator_name,
              notes: d.notes,
              created_at: d.created_at,
            }))
          feedbacks.push(...notes)
        }
      } catch {
        // skip errors for individual assignments
      }
    }

    feedbackItems.value = feedbacks
  } catch (err) {
    error.value = err.message
  } finally {
    loading.value = false
  }
}

onMounted(fetchFeedback)
</script>

<template>
  <div>
    <h1 class="text-h5 mb-4">💬 ข้อเสนอแนะจากผู้ประเมิน</h1>

    <v-alert v-if="error" type="error" class="mb-4">{{ error }}</v-alert>

    <v-progress-linear v-if="loading" indeterminate color="primary" class="mb-4" />

    <template v-if="!loading">
      <v-card v-for="(item, i) in feedbackItems" :key="i" class="mb-3">
        <v-card-text>
          <div class="d-flex align-center mb-2">
            <v-icon icon="mdi-account" size="small" class="mr-1" />
            <strong>{{ item.evaluator_name }}</strong>
            <v-chip size="x-small" class="ml-2" color="primary" variant="tonal">
              {{ item.period }}
            </v-chip>
          </div>
          <div class="text-body-2 text-grey mb-1">
            ตัวชี้วัด: {{ item.indicator_name }}
          </div>
          <div class="text-body-1">
            {{ item.notes }}
          </div>
          <div class="text-caption text-grey mt-2">
            {{ item.created_at ? new Date(item.created_at).toLocaleDateString('th-TH') : '' }}
          </div>
        </v-card-text>
      </v-card>

      <v-alert v-if="!feedbackItems.length" type="info" variant="tonal">
        ยังไม่มีข้อเสนอแนะ
      </v-alert>
    </template>
  </div>
</template>
