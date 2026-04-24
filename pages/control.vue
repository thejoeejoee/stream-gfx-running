<script setup lang="ts">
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
</script>

<template>
  <div class="min-h-screen bg-gray-950 text-white p-8">
    <h1 class="text-2xl font-bold mb-8">GFX Control</h1>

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
          00:00:00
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
            @click="timer.running = false"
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
