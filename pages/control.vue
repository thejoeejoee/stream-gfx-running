<script setup lang="ts">
import type { Command } from '~/types/protocol'

const route = useRoute()
const roomId = (route.query.room as string) || ''
const hasRoom = !!route.query.room

let connectionState = ref<'idle' | 'connecting' | 'connected' | 'disconnected'>('idle')
let sendCommand: (cmd: Command) => string = () => ''
let onPeerJoin: (handler: (peerId: string) => void) => void = () => {}

if (hasRoom) {
  const room = useRoom(roomId)
  connectionState = room.connectionState
  sendCommand = room.sendCommand
  onPeerJoin = room.onPeerJoin
}

const runner = reactive({
  name: '',
  nationality: '',
  age: '',
  pictureUrl: '',
})

const ticker = reactive({
  text: '',
  visible: false,
})

const timer = reactive({
  running: false,
})

const runnerVisible = ref(false)

// Timer tracking
const timerStartedAt = ref<number | null>(null)
const timerText = ref('0:00:00')

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

let tickInterval: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  tickInterval = setInterval(() => {
    if (timer.running && timerStartedAt.value !== null) {
      timerText.value = formatTime(Date.now() - timerStartedAt.value)
    }
  }, 100)
})
onUnmounted(() => {
  if (tickInterval) clearInterval(tickInterval)
})

// Debounce helper
function makeDebounced(fn: () => void, delay: number) {
  let handle: ReturnType<typeof setTimeout> | null = null
  return () => {
    if (handle) clearTimeout(handle)
    handle = setTimeout(fn, delay)
  }
}

// Watchers — runner (deep, 300ms debounce)
const sendRunnerUpdate = makeDebounced(() => {
  sendCommand({
    action: 'runner:update',
    name: runner.name,
    nationality: runner.nationality,
    age: runner.age ? Number(runner.age) : undefined,
    pictureUrl: runner.pictureUrl,
  })
}, 300)
watch(runner, sendRunnerUpdate, { deep: true })

// runnerVisible — immediate (no debounce)
watch(runnerVisible, (visible) => {
  sendCommand({ action: 'runner:visible', visible })
})

// timer.running — immediate with skipNextTimerWatch flag
const skipNextTimerWatch = ref(false)
watch(() => timer.running, (running) => {
  if (skipNextTimerWatch.value) {
    skipNextTimerWatch.value = false
    return
  }
  if (running) {
    timerStartedAt.value = Date.now()
    sendCommand({ action: 'timer:start', startedAt: timerStartedAt.value })
  } else {
    const elapsed = timerStartedAt.value ? Date.now() - timerStartedAt.value : 0
    sendCommand({ action: 'timer:stop', elapsed })
    timerStartedAt.value = null
  }
})

// ticker.text — 300ms debounce
const sendTickerUpdate = makeDebounced(() => {
  sendCommand({ action: 'ticker:update', text: ticker.text })
}, 300)
watch(() => ticker.text, sendTickerUpdate)

// ticker.visible — immediate (no debounce)
watch(() => ticker.visible, (visible) => {
  sendCommand({ action: 'ticker:visible', visible })
})

// Reset timer
function resetTimer() {
  skipNextTimerWatch.value = true
  timer.running = false
  timerStartedAt.value = null
  timerText.value = '0:00:00'
  sendCommand({ action: 'timer:reset' })
}

// Initial sync on peer join
onPeerJoin(() => {
  sendCommand({
    action: 'state:full',
    runner: {
      name: runner.name,
      nationality: runner.nationality,
      age: Number(runner.age),
      pictureUrl: runner.pictureUrl,
    },
    runnerVisible: runnerVisible.value,
    timer: {
      running: timer.running,
      startedAt: timerStartedAt.value,
      frozenElapsed: 0,
    },
    ticker: {
      text: ticker.text,
      visible: ticker.visible,
    },
  })
})
</script>

<template>
  <div class="min-h-screen bg-gray-950 text-white p-8">
    <h1 class="text-2xl font-bold mb-8">GFX Control</h1>

    <!-- Missing room param error -->
    <div v-if="!hasRoom" class="mb-4 px-3 py-2 rounded bg-red-900 text-red-200 text-sm">
      Add ?room=xyz to URL to connect
    </div>

    <!-- Connection badge -->
    <div v-else class="mb-4 flex items-center gap-2 text-sm">
      <span
        class="w-2.5 h-2.5 rounded-full"
        :class="{
          'bg-yellow-400': connectionState === 'connecting' || connectionState === 'idle',
          'bg-green-400': connectionState === 'connected',
          'bg-red-500': connectionState === 'disconnected',
        }"
      />
      <span class="text-gray-300">
        {{ connectionState === 'connected' ? 'Connected' : connectionState === 'disconnected' ? 'Disconnected' : 'Connecting…' }}
      </span>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl">
      <!-- Runner Info -->
      <section class="bg-gray-900 rounded-xl p-6 space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">Runner</h2>
          <button
            class="px-3 py-1 rounded text-sm font-medium"
            :class="runnerVisible ? 'bg-green-600' : 'bg-gray-700'"
            @click="runnerVisible = !runnerVisible"
          >
            {{ runnerVisible ? 'Visible' : 'Hidden' }}
          </button>
        </div>

        <div class="space-y-3">
          <div>
            <label class="block text-sm text-gray-400 mb-1">Name</label>
            <input
              v-model="runner.name"
              type="text"
              placeholder="Josef Kolář"
              class="w-full bg-gray-800 rounded px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label class="block text-sm text-gray-400 mb-1">Nationality</label>
            <input
              v-model="runner.nationality"
              type="text"
              placeholder="🇨🇿 Czech Republic"
              class="w-full bg-gray-800 rounded px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-sm text-gray-400 mb-1">Age</label>
              <input
                v-model="runner.age"
                type="number"
                placeholder="28"
                class="w-full bg-gray-800 rounded px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label class="block text-sm text-gray-400 mb-1">Picture URL</label>
              <input
                v-model="runner.pictureUrl"
                type="text"
                placeholder="https://..."
                class="w-full bg-gray-800 rounded px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- Timer -->
      <section class="bg-gray-900 rounded-xl p-6 space-y-4">
        <h2 class="text-lg font-semibold">Timer</h2>
        <div class="text-5xl font-mono font-bold text-center py-4 text-gray-400">
          {{ timerText }}
        </div>
        <div class="flex gap-3 justify-center">
          <button
            class="px-6 py-2 rounded font-medium"
            :class="timer.running ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'"
            @click="timer.running = !timer.running"
          >
            {{ timer.running ? 'Stop' : 'Start' }}
          </button>
          <button
            class="px-6 py-2 rounded font-medium bg-gray-700 hover:bg-gray-600"
            @click="resetTimer()"
          >
            Reset
          </button>
        </div>
      </section>

      <!-- Ticker / Lower Third -->
      <section class="bg-gray-900 rounded-xl p-6 space-y-4 md:col-span-2">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold">Lower Third</h2>
          <button
            class="px-3 py-1 rounded text-sm font-medium"
            :class="ticker.visible ? 'bg-green-600' : 'bg-gray-700'"
            @click="ticker.visible = !ticker.visible"
          >
            {{ ticker.visible ? 'Visible' : 'Hidden' }}
          </button>
        </div>
        <textarea
          v-model="ticker.text"
          rows="2"
          placeholder="KM 32 — On pace for sub-3:00 marathon — Current split 4:15/km"
          class="w-full bg-gray-800 rounded px-3 py-2 text-white placeholder-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
        />
      </section>
    </div>
  </div>
</template>
