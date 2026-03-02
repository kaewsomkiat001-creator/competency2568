<!-- layouts/admin.vue -->
<template>
  <v-app>
    <!-- Drawer -->
    <v-navigation-drawer
      v-model="drawer"
      :permanent="!smAndDown"
      :temporary="smAndDown"
      app
    >
      <!-- Role Badge -->
      <div class="pa-4 text-center">
        <v-chip color="primary" variant="flat" size="small" prepend-icon="mdi-shield-crown-outline">
          Admin
        </v-chip>
      </div>
      <v-divider />

      <v-list density="compact" nav>
        <template v-for="sec in menu" :key="sec.label">
          <v-list-subheader class="text-uppercase text-caption">{{ sec.label }}</v-list-subheader>

          <template v-for="it in sec.items" :key="it.to || it.href">
            <NuxtLink
              v-if="it.to"
              :to="it.to"
              class="no-underline"
              exact-active-class="bg-primary text-white rounded-lg"
            >
              <v-list-item :title="it.label" :active="isActive(it.to)">
                <template #prepend>
                  <v-icon :icon="it.icon || 'mdi-circle-small'" />
                </template>
              </v-list-item>
            </NuxtLink>

            <a v-else :href="it.href" :target="it.target || '_blank'" class="no-underline">
              <v-list-item :title="it.label">
                <template #prepend>
                  <v-icon :icon="it.icon || 'mdi-circle-small'" />
                </template>
              </v-list-item>
            </a>
          </template>

          <v-divider class="my-2" />
        </template>
      </v-list>
    </v-navigation-drawer>

    <!-- App Bar -->
    <v-app-bar app flat color="primary" density="comfortable">
      <v-app-bar-nav-icon @click="drawer = !drawer" aria-label="Toggle menu" />
      <v-toolbar-title class="font-weight-bold">
        <v-icon icon="mdi-shield-crown-outline" class="mr-1" />
        Personnel Evaluation — Admin
      </v-toolbar-title>

      <v-spacer />

      <v-btn icon @click="toggleTheme" :aria-label="`Switch to ${themeName === 'dark' ? 'light':'dark'} theme`">
        <v-icon>mdi-theme-light-dark</v-icon>
      </v-btn>

      <!-- Profile Menu -->
      <v-menu>
        <template #activator="{ props }">
          <v-btn v-bind="props" icon>
            <v-avatar size="36" color="white">
              <v-img v-if="auth.user?.avatar_url" :src="auth.user.avatar_url" alt="avatar" cover />
              <span v-else class="font-weight-bold text-primary">{{ initials }}</span>
            </v-avatar>
          </v-btn>
        </template>

        <v-list>
          <v-list-item
            :title="auth.user?.name || 'ไม่ระบุชื่อ'"
            :subtitle="auth.user?.email || '-'"
            prepend-icon="mdi-account"
          />
          <v-divider class="my-2" />
          <v-list-item title="Profile" prepend-icon="mdi-account-cog-outline" to="/admin/profile" />
          <v-list-item title="Logout" prepend-icon="mdi-logout" @click="logout" />
        </v-list>
      </v-menu>
    </v-app-bar>

    <!-- Content -->
    <v-main style="background: #FFFAF5;">
      <div class="pa-4 pa-lg-6">
        <slot />
      </div>
    </v-main>

    <v-footer app class="text-caption justify-center">
      © {{ year }} VEC Skills — Admin Panel
    </v-footer>
  </v-app>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useDisplay, useTheme } from 'vuetify'
import { useAuthStore } from '~/stores/auth'
import { useMenu } from '~/composables/useMenu'

const route = useRoute()
const { smAndDown } = useDisplay()
const theme = useTheme()

const drawer = ref(!smAndDown.value)
watch(smAndDown, v => { drawer.value = !v })

const auth = useAuthStore()

// ✅ Force role = admin สำหรับ sidebar menu
const { menu } = useMenu('admin')

// Active state: handle both plain paths and query-param paths
function isActive(to) {
  if (!to) return false
  const [toPath, toQuery] = to.split('?')
  // If link has query params, match both path and query
  if (toQuery) {
    const params = new URLSearchParams(toQuery)
    const matches = route.path === toPath && [...params.entries()].every(([k, v]) => route.query[k] === v)
    return matches
  }
  // Plain path: exact match only for /admin, startsWith for others
  if (toPath === '/admin') return route.path === '/admin' && !route.query.role
  return route.path.startsWith(toPath) && !route.query.role
}

// Initials
const initials = computed(() => {
  if (!auth?.user?.name) return '?'
  const parts = auth.user.name.trim().split(' ')
  if (parts.length === 1) return parts[0][0]?.toUpperCase() || '?'
  return (parts[0][0] + parts[1][0]).toUpperCase()
})

// Theme
const themeName = useState('theme', () => 'light')
function applyTheme(name) {
  theme.global.name.value = name
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', name)
    try { localStorage.setItem('theme', name) } catch {}
  }
}
onMounted(() => {
  let saved = null
  try { saved = localStorage.getItem('theme') } catch {}
  themeName.value = saved || themeName.value
  applyTheme(themeName.value)
})
function toggleTheme() {
  themeName.value = themeName.value === 'dark' ? 'light' : 'dark'
  applyTheme(themeName.value)
}

const year = new Date().getFullYear()

function logout() {
  try { auth.logout() } catch {}
  navigateTo('/login/admin')
}
</script>

<style scoped>
.no-underline { text-decoration: none; color: inherit; }
</style>
