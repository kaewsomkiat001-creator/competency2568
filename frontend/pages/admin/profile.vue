<script setup>
definePageMeta({
  layout: 'admin',
  middleware: ['auth', 'role'],
  requiredRole: 'admin',
  ssr: false,
})

import { useAuthStore } from '~/stores/auth'

const auth = useAuthStore()
const user = auth.user
</script>

<template>
  <v-card>
    <v-card-title class="text-h6">
      <v-icon icon="mdi-account" class="mr-2" />
      โปรไฟล์ของคุณ
    </v-card-title>

    <v-divider />

    <v-card-text v-if="user">
      <v-list>
        <v-list-item prepend-icon="mdi-account-outline">
          <v-list-item-title class="font-weight-bold">ชื่อ</v-list-item-title>
          <v-list-item-subtitle>{{ user.name || '-' }}</v-list-item-subtitle>
        </v-list-item>

        <v-list-item prepend-icon="mdi-email-outline">
          <v-list-item-title class="font-weight-bold">อีเมล</v-list-item-title>
          <v-list-item-subtitle>{{ user.email || '-' }}</v-list-item-subtitle>
        </v-list-item>

        <v-list-item prepend-icon="mdi-badge-account-outline">
          <v-list-item-title class="font-weight-bold">บทบาท</v-list-item-title>
          <v-list-item-subtitle>
            <v-chip size="small" color="primary" variant="flat">
              {{ user.role || '-' }}
            </v-chip>
          </v-list-item-subtitle>
        </v-list-item>
      </v-list>
    </v-card-text>

    <v-card-text v-else class="text-center text-grey">
      ไม่พบข้อมูลผู้ใช้งาน กรุณาเข้าสู่ระบบใหม่
    </v-card-text>
  </v-card>
</template>
