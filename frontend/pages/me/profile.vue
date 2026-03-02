<script setup>
definePageMeta({
  layout: 'evaluatee',
  middleware: ['auth', 'role'],
  requiredRole: 'evaluatee',
})

import { useAuthStore } from '~/stores/auth'

const auth = useAuthStore()
const user = auth.user || {}
</script>

<template>
  <v-card>
    <v-card-title class="text-h6">👤 ข้อมูลส่วนตัว</v-card-title>
    <v-divider />
    <v-card-text>
      <v-list>
        <v-list-item>
          <template #prepend>
            <v-icon icon="mdi-account" />
          </template>
          <v-list-item-title>ชื่อ</v-list-item-title>
          <v-list-item-subtitle>{{ user.name_th || user.name || '-' }}</v-list-item-subtitle>
        </v-list-item>

        <v-list-item>
          <template #prepend>
            <v-icon icon="mdi-email" />
          </template>
          <v-list-item-title>อีเมล</v-list-item-title>
          <v-list-item-subtitle>{{ user.email || '-' }}</v-list-item-subtitle>
        </v-list-item>

        <v-list-item>
          <template #prepend>
            <v-icon icon="mdi-shield-account" />
          </template>
          <v-list-item-title>บทบาท</v-list-item-title>
          <v-list-item-subtitle>{{ user.role || '-' }}</v-list-item-subtitle>
        </v-list-item>
      </v-list>
    </v-card-text>
  </v-card>
</template>
