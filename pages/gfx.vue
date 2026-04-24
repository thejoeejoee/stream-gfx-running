<script setup lang="ts">
const runner = reactive({
  name: '',
  nationality: '',
  age: 0,
  pictureUrl: '',
})

const ticker = reactive({
  text: '',
  visible: false,
})

const runnerVisible = ref(false)

const timerStartedAt = ref<number | null>(null)
const timerRunning = ref(false)
const timerFrozenElapsed = ref(0)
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
    if (timerRunning.value && timerStartedAt.value !== null) {
      timerText.value = formatTime(Date.now() - timerStartedAt.value)
    } else if (!timerRunning.value && timerFrozenElapsed.value > 0) {
      timerText.value = formatTime(timerFrozenElapsed.value)
    } else {
      timerText.value = formatTime(0)
    }
  }, 100)
})

onUnmounted(() => {
  if (tickInterval) clearInterval(tickInterval)
})

// === WebRTC Command Receiver ===
const route = useRoute()
const roomId = route.query.room as string | undefined

if (roomId) {
  const { onCommand, sendAck } = useRoom(roomId)

  onCommand((command, messageId, _peerId) => {
    switch (command.action) {
      case 'runner:update':
        if (command.name !== undefined) runner.name = command.name
        if (command.nationality !== undefined) runner.nationality = command.nationality
        if (command.age !== undefined) runner.age = command.age
        if (command.pictureUrl !== undefined) runner.pictureUrl = command.pictureUrl
        break
      case 'runner:visible':
        runnerVisible.value = command.visible
        break
      case 'timer:start':
        timerStartedAt.value = command.startedAt
        timerRunning.value = true
        timerFrozenElapsed.value = 0
        break
      case 'timer:stop':
        timerRunning.value = false
        timerFrozenElapsed.value = command.elapsed
        break
      case 'timer:reset':
        timerRunning.value = false
        timerStartedAt.value = null
        timerFrozenElapsed.value = 0
        timerText.value = formatTime(0)
        break
      case 'ticker:update':
        ticker.text = command.text
        break
      case 'ticker:visible':
        ticker.visible = command.visible
        break
      case 'state:full':
        runner.name = command.runner.name
        runner.nationality = command.runner.nationality
        runner.age = command.runner.age
        runner.pictureUrl = command.runner.pictureUrl
        runnerVisible.value = command.runnerVisible
        timerRunning.value = command.timer.running
        timerStartedAt.value = command.timer.startedAt
        timerFrozenElapsed.value = command.timer.frozenElapsed
        ticker.text = command.ticker.text
        ticker.visible = command.ticker.visible
        break
    }
    sendAck(messageId)
  })
} else {
  console.warn('[gfx] No room parameter — running in standalone mode')
}
</script>

<template>
  <div class="gfx-canvas">
    <!-- Timer — top-right pill -->
    <div class="timer">
      <span class="timer-dot" />
      <span class="timer-value">
        <span v-for="(ch, i) in timerText" :key="i" :class="ch === ':' ? 'timer-sep' : 'timer-digit'">{{ ch }}</span>
      </span>
    </div>

    <!-- Runner Info — bottom-left, above lower third -->
    <Transition name="slide-left">
      <div v-if="runnerVisible" class="runner-card">
        <img
          :src="runner.pictureUrl"
          alt=""
          class="runner-card-photo"
        >
        <div class="runner-card-body">
          <div class="runner-card-name">
            {{ runner.name }}
          </div>
          <div class="runner-card-detail">
            {{ runner.nationality }} · {{ runner.age }} yrs
          </div>
        </div>
      </div>
    </Transition>

    <!-- Lower Third -->
    <Transition name="slide-up">
      <div
        v-if="ticker.visible && ticker.text"
        class="lower-third"
      >
        <!-- Top row: narrow teal accent | white RACE UPDATES | logo space -->
        <div class="lt-row lt-row--top">
          <div class="lt-accent" />
          <div class="lt-label">
            RACE UPDATES
          </div>
          <div class="lt-logo" />
        </div>
        <!-- Bottom row: wide teal ticker (curved top-right) | logo space -->
        <div class="lt-row lt-row--bottom">
          <div class="lt-teal">
            <div class="ticker-scroll">
              {{ ticker.text }}
            </div>
          </div>
          <div class="lt-logo" />
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
:global(html),
:global(body) {
  margin: 0;
  padding: 0;
  overflow: hidden;
  background: #000;
}

.gfx-canvas {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 1920px;
  height: 1080px;
  overflow: hidden;
  background: url('https://images.unsplash.com/photo-1596727362302-b8d891c42ab8?w=1920&h=1080&fit=crop&crop=center&q=90') center / cover no-repeat;
  font-family: 'Roboto', 'Arial', sans-serif;
}

/* ── Timer ─────────────────────────────────────── */
.timer {
  position: absolute;
  top: 56px;
  right: 56px;
  display: flex;
  align-items: center;
  gap: 16px;
  background: #00A39B;
  border-radius: 9999px;
  padding: 14px 34px 14px 24px;
  box-shadow: inset 0 -6px 12px rgba(0, 0, 0, 0.35);
}

.timer-dot {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #E60000;
  flex-shrink: 0;
}

.timer-value {
  color: #fff;
  font-family: 'Oswald', sans-serif;
  font-size: 46px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  font-feature-settings: 'tnum' 1;
  display: inline-block;
  width: 7ch;
  text-align: center;
  letter-spacing: 1px;
  line-height: 1;
}

/* ── Runner Card ───────────────────────────────── */
.runner-card {
  position: absolute;
  bottom: 200px;
  left: 64px;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 200px;
  border-left: 6px solid #E60000;
  overflow: hidden;
}

.runner-card-photo {
  width: 100%;
  height: 200px;
  object-fit: cover;
  object-position: top;
  display: block;
}

.runner-card-body {
  background: #D4AF37;
  width: 100%;
  padding: 12px 16px;
  text-align: center;
  white-space: nowrap;
}

.runner-card-name {
  font-family: 'Oswald', sans-serif;
  font-size: 32px;
  font-weight: 700;
  color: #fff;
  line-height: 1.2;
  text-transform: uppercase;
}

.runner-card-detail {
  font-size: 22px;
  color: rgba(255, 255, 255, 0.85);
  margin-top: 4px;
}

/* ── Lower Third ───────────────────────────────── */
.lower-third {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
}

.lower-third::before,
.lower-third::after {
  content: '';
  position: absolute;
  right: 269px;
  top: 0;
  width: 5px;
  height: 100%;
  background: rgba(0, 0, 0, 0.22);
  transform: skewX(20deg);
  z-index: 10;
}

.lt-row {
  display: flex;
}

/* Top row — narrow teal accent + white label + logo */
.lt-row--top {
  height: 80px;
  background: #00A39B;
}

.lt-accent {
  width: 160px;
  flex-shrink: 0;
  background: #00A39B;
  position: relative;
}

.lt-accent::after {
  content: '';
  position: absolute;
  right: -20px;
  top: 0;
  width: 60px;
  height: 100%;
  background: #fff;
  transform: skewX(20deg);
  border-radius: 0 0 0 12px;
}

.lt-label {
  flex: 1;
  background: #fff;
  color: #000;
  font-family: 'Oswald', sans-serif;
  font-size: 46px;
  font-weight: 700;
  padding: 0 28px;
  text-transform: uppercase;
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  position: relative;
  border-bottom-left-radius: 24px;
}

.lt-logo {
  width: 220px;
  flex-shrink: 0;
  background: #fff;
}

/* Bottom row — wide teal ticker (curved top-right) + logo */
.lt-row--bottom {
  height: 68px;
  background: #fff;
}

.lt-teal {
  flex: 1;
  background: #00A39B;
  border-radius: 0 24px 0 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  position: relative;
}

.lt-teal::after {
  content: '';
  position: absolute;
  right: -20px;
  top: 0;
  width: 60px;
  height: 100%;
  background: #fff;
  transform: skewX(20deg);
}

.ticker-scroll {
  color: #fff;
  font-family: 'Oswald', sans-serif;
  font-size: 30px;
  font-weight: 500;
  text-transform: uppercase;
  white-space: nowrap;
  padding-left: 28px;
  animation: scroll-left 25s linear infinite;
}

@keyframes scroll-left {
  0% {
    transform: translateX(100%);
  }
  100% {
    transform: translateX(-100%);
  }
}

/* ── Transitions ───────────────────────────────── */
.slide-left-enter-active,
.slide-left-leave-active {
  transition: all 0.5s ease;
}
.slide-left-enter-from,
.slide-left-leave-to {
  opacity: 0;
  transform: translateX(-80px);
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.4s ease;
}
.slide-up-enter-from,
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(100%);
}
</style>
