<!-- ~/pages/login/evaluatee.vue -->
<template>
  <div class="login-wrapper">
    <div class="glass-card fade-in">
      <!-- Brand -->
      <div class="brand-section">
        <div class="logo-circle">
          <v-icon size="40" color="white">mdi-account</v-icon>
        </div>
        <h1 class="brand-title">Evaluatee Login</h1>
        <p class="brand-subtitle">เข้าสู่ระบบสำหรับผู้รับการประเมิน</p>
      </div>

      <div class="divider-glow"></div>

      <!-- Form -->
      <form class="login-form" @submit.prevent="onSubmit">
        <div class="input-group">
          <v-text-field
            v-model="email"
            label="อีเมล"
            type="email"
            variant="outlined"
            density="comfortable"
            :rules="[r => !!r || 'กรอกอีเมล', r => /.+@.+\..+/.test(r) || 'อีเมลไม่ถูกต้อง']"
            prepend-inner-icon="mdi-email-outline"
            bg-color="white"
            color="#f97316"
            base-color="#6b7280"
            class="custom-field"
            required
          />
        </div>

        <div class="input-group">
          <v-text-field
            v-model="password"
            label="รหัสผ่าน"
            :type="showPw ? 'text' : 'password'"
            variant="outlined"
            density="comfortable"
            :append-inner-icon="showPw ? 'mdi-eye-off' : 'mdi-eye'"
            @click:append-inner="showPw = !showPw"
            prepend-inner-icon="mdi-lock-outline"
            :rules="[r => !!r || 'กรอกรหัสผ่าน']"
            bg-color="white"
            color="#f97316"
            base-color="#6b7280"
            class="custom-field"
            required
          />
        </div>

        <div class="options-row">
          <v-checkbox
            v-model="rememberMe"
            label="จดจำฉัน"
            density="compact"
            color="#f97316"
            hide-details
            class="remember-check"
          />
          <NuxtLink to="/login" class="back-link">
            <v-icon size="16" class="mr-1">mdi-arrow-left</v-icon>
            เลือก role อื่น
          </NuxtLink>
        </div>

        <!-- Error alert -->
        <v-expand-transition>
          <v-alert
            v-if="errorMsg"
            type="error"
            density="comfortable"
            variant="tonal"
            class="mb-4 error-alert"
            closable
            @click:close="errorMsg = ''"
          >
            {{ errorMsg }}
          </v-alert>
        </v-expand-transition>

        <!-- Submit -->
        <v-btn
          :loading="loading"
          type="submit"
          block
          size="large"
          class="submit-btn"
          rounded="lg"
        >
          <v-icon start>mdi-login</v-icon>
          เข้าสู่ระบบ
        </v-btn>
      </form>

      <p class="footer-text">© 2026 Personnel Evaluation System</p>
    </div>
  </div>
</template>

<script setup>
definePageMeta({ layout: 'auth-login', ssr: false })
import { ref } from 'vue'
import { useAuthStore } from '~/stores/auth'

const config = useRuntimeConfig()
const router = useRouter()
const auth = useAuthStore()

const email = ref('')
const password = ref('')
const errorMsg = ref('')
const showPw = ref(false)
const rememberMe = ref(false)
const loading = ref(false)

const onSubmit = async () => {
  if (!email.value || !password.value) {
    errorMsg.value = 'กรุณากรอกอีเมลและรหัสผ่าน'
    return
  }

  errorMsg.value = ''
  loading.value = true
  try {
    const data = await $fetch(`${config.public.apiBase}/api/auth/login`, {
      method: 'POST',
      body: {
        email: email.value,
        password: password.value,
        remember: rememberMe.value
      }
    })

    if (data?.accessToken) {
      const role = (data.user?.role || '').toLowerCase()
      if (role !== 'evaluatee' && role !== 'user') {
        errorMsg.value = 'บัญชีนี้ไม่ใช่ Evaluatee — กรุณาใช้หน้า login ที่ถูกต้อง'
        return
      }

      auth.setAuth(data.accessToken, data.user)
      await router.push('/me')
    } else {
      errorMsg.value = data?.message || 'Invalid response from server'
    }
  } catch (e) {
    console.error('LOGIN ERROR:', e)
    errorMsg.value = e?.data?.message || e?.message || 'Login error'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  padding: 1rem;
}

.glass-card {
  width: 100%;
  max-width: 440px;
  background: #ffffff;
  border: 1px solid #ffedd5;
  border-radius: 24px;
  padding: 2.5rem 2rem 2rem;
  box-shadow:
    0 8px 32px rgba(249, 115, 22, 0.1),
    0 2px 8px rgba(0, 0, 0, 0.05);
}

.brand-section { text-align: center; margin-bottom: 1.5rem; }

.logo-circle {
  width: 72px;
  height: 72px;
  margin: 0 auto 1rem;
  border-radius: 50%;
  background: linear-gradient(135deg, #f97316, #ea580c);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 24px rgba(249, 115, 22, 0.45);
  animation: pulse-glow 3s ease-in-out infinite;
}

.brand-title {
  font-family: 'Inter', 'Segoe UI', sans-serif;
  font-size: 1.6rem;
  font-weight: 700;
  color: #1e1b4b;
  letter-spacing: -0.02em;
  margin-bottom: 0.3rem;
}

.brand-subtitle {
  font-size: 0.88rem;
  color: #6b7280;
  font-weight: 400;
}

.divider-glow {
  height: 1px;
  margin: 0 auto 1.5rem;
  width: 60%;
  background: linear-gradient(90deg, transparent, rgba(251, 146, 60, 0.5), transparent);
}

.login-form { display: flex; flex-direction: column; gap: 0.25rem; }
.input-group { margin-bottom: 0.1rem; }

.custom-field :deep(.v-field) { border-radius: 12px !important; transition: all 0.3s ease; }
.custom-field :deep(.v-field:hover) { background: #fff7ed !important; }
.custom-field :deep(.v-field--focused) { background: #fff7ed !important; box-shadow: 0 0 0 2px rgba(249, 115, 22, 0.2); }
.custom-field :deep(.v-label) { color: #6b7280 !important; }
.custom-field :deep(.v-field__input) { color: #1e1b4b !important; }
.custom-field :deep(.v-icon) { color: #fb923c !important; }

.options-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 1rem;
  margin-top: -0.25rem;
}

.remember-check :deep(.v-label) { color: #6b7280 !important; font-size: 0.85rem; }

.back-link {
  font-size: 0.83rem;
  color: #f97316;
  text-decoration: none;
  display: flex;
  align-items: center;
  transition: color 0.2s;
}
.back-link:hover { color: #fb923c; }

.error-alert { border-radius: 12px !important; }

.submit-btn {
  background: linear-gradient(135deg, #f97316, #ea580c) !important;
  color: #fff !important;
  font-weight: 600;
  font-size: 1rem;
  letter-spacing: 0.04em;
  text-transform: none;
  height: 50px !important;
  box-shadow: 0 4px 20px rgba(249, 115, 22, 0.4);
  transition: all 0.3s ease;
}
.submit-btn:hover { box-shadow: 0 6px 28px rgba(249, 115, 22, 0.55); transform: translateY(-1px); }
.submit-btn:active { transform: translateY(0); }

.footer-text { text-align: center; margin-top: 1.5rem; font-size: 0.75rem; color: #9ca3af; }

.fade-in { animation: fadeSlideUp 0.7s ease-out; }

@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(30px); }
  to   { opacity: 1; transform: translateY(0); }
}

@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 4px 24px rgba(249, 115, 22, 0.45); }
  50%      { box-shadow: 0 4px 36px rgba(249, 115, 22, 0.7); }
}
</style>
