import { ref, onMounted, onUnmounted } from 'vue'

// Nuxt auto-imports these; make them available in vitest
Object.assign(globalThis, { ref, onMounted, onUnmounted })
