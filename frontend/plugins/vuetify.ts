// import { createVuetify } from 'vuetify'
// import * as components from 'vuetify/components'
// import * as directives from 'vuetify/directives'

// export default defineNuxtPlugin((nuxtApp) => {
//   const vuetify = createVuetify({ components, directives })
//   nuxtApp.vueApp.use(vuetify)
// })

// plugins/vuetify.ts
import 'vuetify/styles'
import { createVuetify } from 'vuetify'
import { aliases, mdi } from 'vuetify/iconsets/mdi'
import { md3 } from 'vuetify/blueprints'

const light = {
  dark: false,
  colors: {
    background: '#FFFAF5',
    surface: '#FFFFFF',
    primary: '#f97316',
    'primary-darken-1': '#ea580c',
    secondary: '#fb923c',
    accent: '#fed7aa',
    error: '#dc2626',
    info: '#f97316',
    success: '#f97316',
    warning: '#fb923c',
  },
}
const dark = {
  dark: true,
  colors: {
    background: '#1a1008',
    surface: '#2a1a0a',
    primary: '#fb923c',
    'primary-darken-1': '#f97316',
    secondary: '#fdba74',
    accent: '#fed7aa',
    error: '#f87171',
    info: '#fb923c',
    success: '#fdba74',
    warning: '#fed7aa',
  },
}

export default defineNuxtPlugin((nuxtApp) => {
  const vuetify = createVuetify({
    blueprint: md3,
    icons: { defaultSet: 'mdi', aliases, sets: { mdi } },
    theme: {
      defaultTheme: 'light',     // 👈 ชื่อให้ตรงกับที่เราจะสลับ
      themes: { light, dark },
    },
  })
  nuxtApp.vueApp.use(vuetify)
})
