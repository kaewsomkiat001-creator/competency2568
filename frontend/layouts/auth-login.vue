<template>
  <v-app>
    <v-main class="login-bg">
      <!-- Animated floating shapes -->
      <div class="floating-shapes">
        <div class="shape shape-1"></div>
        <div class="shape shape-2"></div>
        <div class="shape shape-3"></div>
        <div class="shape shape-4"></div>
        <div class="shape shape-5"></div>
      </div>

      <v-container class="d-flex align-center justify-center" style="min-height: 100vh; position: relative; z-index: 1">
        <slot />
      </v-container>
    </v-main>
  </v-app>
</template>

<style scoped>
.login-bg {
  background: linear-gradient(135deg, #fff7ed 0%, #ffedd5 50%, #fff7ed 100%);
  min-height: 100vh;
  overflow: hidden;
  position: relative;
}

/* ---------- floating animated blobs ---------- */
.floating-shapes {
  position: fixed;
  inset: 0;
  overflow: hidden;
  pointer-events: none;
  z-index: 0;
}

.shape {
  position: absolute;
  border-radius: 50%;
  filter: blur(100px);
  opacity: 0.25;
  animation: float 18s ease-in-out infinite;
}

.shape-1 {
  width: 400px; height: 400px;
  background: #fdba74;
  top: -10%; left: -5%;
  animation-delay: 0s;
}
.shape-2 {
  width: 350px; height: 350px;
  background: #fed7aa;
  top: 50%; right: -8%;
  animation-delay: -4s;
}
.shape-3 {
  width: 300px; height: 300px;
  background: #ffedd5;
  bottom: -5%; left: 30%;
  animation-delay: -8s;
}
.shape-4 {
  width: 250px; height: 250px;
  background: #fb923c;
  top: 20%; right: 25%;
  animation-delay: -12s;
}
.shape-5 {
  width: 200px; height: 200px;
  background: #ffedd5;
  bottom: 20%; left: 10%;
  animation-delay: -6s;
}

@keyframes float {
  0%, 100% { transform: translateY(0) translateX(0) scale(1); }
  25%      { transform: translateY(-30px) translateX(15px) scale(1.05); }
  50%      { transform: translateY(20px) translateX(-20px) scale(0.95); }
  75%      { transform: translateY(-15px) translateX(10px) scale(1.02); }
}
</style>
