<script setup>
definePageMeta({ layout: 'evaluatee', middleware: ['auth', 'role'], requiredRole: 'evaluatee' })
const exportPdf = () => {
  alert('Export PDF (Mock)')
}

const exportExcel = () => {
  alert('Export Excel (Mock)')
}
</script>

<template>
  <div>
    <h1 class="text-h5 mb-4">📤 ส่งออกรายงานการประเมิน</h1>

    <v-card class="pa-6" max-width="500">
      <p class="mb-4">
        คุณสามารถดาวน์โหลดผลการประเมินในรูปแบบไฟล์ได้
      </p>

      <v-btn
        color="primary"
        class="mr-3"
        prepend-icon="mdi-file-pdf-box"
        @click="exportPdf"
      >
        ดาวน์โหลด PDF
      </v-btn>

      <v-btn
        color="success"
        prepend-icon="mdi-file-excel"
        @click="exportExcel"
      >
        ดาวน์โหลด Excel
      </v-btn>
    </v-card>
  </div>
</template>
