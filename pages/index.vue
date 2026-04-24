<template>
  <div class="min-h-screen bg-gray-950 text-white flex flex-col items-center justify-center gap-6">
    <h1 class="text-3xl font-bold">GFX Running</h1>
    <div class="flex gap-4">
      <NuxtLink to="/gfx" class="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium">
        GFX Overlay
      </NuxtLink>
      <NuxtLink to="/control" class="px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg font-medium">
        Control Panel
      </NuxtLink>
    </div>
  </div>
</template>
