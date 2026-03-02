<!-- ~/pages/login/index.vue — Role Selection Landing -->
<template>
  <div class="login-wrapper">
    <div class="glass-card fade-in">
      <!-- Brand -->
      <div class="brand-section">
        <div class="logo-circle">
          <v-icon size="40" color="white">mdi-shield-check</v-icon>
        </div>
        <h1 class="brand-title">Personnel Evaluation</h1>
        <p class="brand-subtitle">เลือกประเภทผู้ใช้เพื่อเข้าสู่ระบบ</p>
      </div>

      <div class="divider-glow"></div>

      <!-- Role Cards -->
      <div class="role-cards">
        <NuxtLink to="/login/admin" class="role-card role-admin">
          <div class="role-icon-wrap role-icon-admin">
            <v-icon size="32" color="white">mdi-shield-crown</v-icon>
          </div>
          <div class="role-info">
            <span class="role-name">Admin</span>
            <span class="role-desc">ผู้ดูแลระบบ</span>
          </div>
          <v-icon class="role-arrow" size="20">mdi-chevron-right</v-icon>
        </NuxtLink>

        <NuxtLink to="/login/evaluator" class="role-card role-evaluator">
          <div class="role-icon-wrap role-icon-evaluator">
            <v-icon size="32" color="white">mdi-clipboard-check</v-icon>
          </div>
          <div class="role-info">
            <span class="role-name">Evaluator</span>
            <span class="role-desc">กรรมการ</span>
          </div>
          <v-icon class="role-arrow" size="20">mdi-chevron-right</v-icon>
        </NuxtLink>

        <NuxtLink to="/login/evaluatee" class="role-card role-evaluatee">
          <div class="role-icon-wrap role-icon-evaluatee">
            <v-icon size="32" color="white">mdi-account</v-icon>
          </div>
          <div class="role-info">
            <span class="role-name">Evaluatee</span>
            <span class="role-desc">ผู้รับการประเมิน</span>
          </div>
          <v-icon class="role-arrow" size="20">mdi-chevron-right</v-icon>
        </NuxtLink>
      </div>

      <!-- Footer -->
      <p class="footer-text">© 2026 Personnel Evaluation System</p>
    </div>
  </div>
</template>

<script setup>
definePageMeta({ layout: 'auth-login', ssr: false })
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
  max-width: 480px;
  background: #ffffff;
  border: 1px solid #ffedd5;
  border-radius: 24px;
  padding: 2.5rem 2rem 2rem;
  box-shadow:
    0 8px 32px rgba(249, 115, 22, 0.1),
    0 2px 8px rgba(0, 0, 0, 0.05);
}

/* brand */
.brand-section {
  text-align: center;
  margin-bottom: 1.5rem;
}

.logo-circle {
  width: 72px;
  height: 72px;
  margin: 0 auto 1rem;
  border-radius: 50%;
  background: linear-gradient(135deg, #f97316, #ea580c);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 24px rgba(249, 115, 22, 0.35);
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

/* role cards */
.role-cards {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.role-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.25rem;
  border-radius: 16px;
  background: #fff7ed;
  border: 1px solid #ffedd5;
  text-decoration: none;
  transition: all 0.3s ease;
  cursor: pointer;
}

.role-card:hover {
  background: #ffedd5;
  border-color: #fdba74;
  transform: translateX(4px);
  box-shadow: 0 4px 16px rgba(249, 115, 22, 0.1);
}

.role-card:hover .role-arrow {
  opacity: 1;
  transform: translateX(2px);
}

.role-icon-wrap {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.role-icon-admin {
  background: linear-gradient(135deg, #f97316, #ea580c);
  box-shadow: 0 4px 16px rgba(249, 115, 22, 0.3);
}

.role-icon-evaluator {
  background: linear-gradient(135deg, #fb923c, #f97316);
  box-shadow: 0 4px 16px rgba(251, 146, 60, 0.3);
}

.role-icon-evaluatee {
  background: linear-gradient(135deg, #fdba74, #fb923c);
  box-shadow: 0 4px 16px rgba(253, 186, 116, 0.3);
}

.role-info {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.role-name {
  font-size: 1.05rem;
  font-weight: 600;
  color: #1e1b4b;
  letter-spacing: 0.01em;
}

.role-desc {
  font-size: 0.8rem;
  color: #6b7280;
  margin-top: 0.15rem;
}

.role-arrow {
  color: #fb923c !important;
  opacity: 0.5;
  transition: all 0.3s ease;
}

/* footer */
.footer-text {
  text-align: center;
  margin-top: 1.5rem;
  font-size: 0.75rem;
  color: #9ca3af;
}

/* animations */
.fade-in {
  animation: fadeSlideUp 0.7s ease-out;
}

@keyframes fadeSlideUp {
  from { opacity: 0; transform: translateY(30px); }
  to   { opacity: 1; transform: translateY(0); }
}

@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 4px 24px rgba(249, 115, 22, 0.35); }
  50%      { box-shadow: 0 4px 36px rgba(249, 115, 22, 0.55); }
}
</style>
