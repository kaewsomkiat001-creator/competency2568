<script setup>
import { ref, computed, onMounted } from 'vue'
import { useMenu } from '~/composables/useMenu'
import { useAuthStore } from '~/stores/auth'

const drawer = ref(true)

// 👤 ดึง user จาก Pinia store (sync กันทั้งระบบ)
const auth = useAuthStore()

// 🔑 role จะเปลี่ยนตาม user.role
const role = computed(() => auth.user?.role || 'user')

// 📂 เมนูจะเปลี่ยนตาม role อัตโนมัติ
const { menu } = useMenu(role)

// 🔒 Guard: ถ้าไม่มี user → redirect login
onMounted(() => {
  if (!auth.isLogged) navigateTo('/login')
})
</script>


<template>
  <v-app>
    <v-app-bar color="surface" flat>
      <v-app-bar-nav-icon @click="drawer = !drawer" />
      <v-toolbar-title>Personnel evaluation system</v-toolbar-title>
      <v-spacer />
      <NuxtLink to="/theme" class="mr-4">Theme</NuxtLink>
      <!-- โปรไฟล์ -->
      <v-btn icon="mdi-account-circle" variant="text" />
    </v-app-bar>

    <v-navigation-drawer v-model="drawer" width="260">
      <v-list density="comfortable" nav>
        <template v-for="(section, i) in menu" :key="i">
          <v-list-subheader class="text-caption">{{ section.label }}</v-list-subheader>
          <v-list-item
            v-for="(it, j) in section.items"
            :key="j"
            :to="it.to"
            :href="it.href"
            :target="it.target"
            :prepend-icon="it.icon"
            :title="it.label"
            :value="it.to || it.href"
          />
          <v-divider class="my-2" />
        </template>
      </v-list>
    </v-navigation-drawer>

    <v-main>
      <v-container fluid class="py-6">
        <slot />
      </v-container>
      <v-footer app class="text-caption justify-center">© 2025 VEC Skills</v-footer>
    </v-main>
  </v-app>
</template>
