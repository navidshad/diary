<script setup lang="ts">
const { user, logout } = useAuth()
const route = useRoute()

const links = [
  { to: '/', label: 'New' },
  { to: '/blog', label: 'Diary' },
  { to: '/settings', label: 'Settings' },
]
</script>

<template>
  <div class="min-h-screen flex flex-col">
    <header class="border-b sticky top-0 z-30 bg-background/80 backdrop-blur">
      <div class="container flex h-14 items-center justify-between">
        <NuxtLink to="/" class="font-semibold tracking-tight">Diary</NuxtLink>
        <nav class="flex items-center gap-1">
          <NuxtLink
            v-for="l in links"
            :key="l.to"
            :to="l.to"
            class="px-3 py-1.5 rounded-md text-sm transition-colors hover:bg-accent"
            :class="{ 'bg-accent text-accent-foreground': route.path === l.to || (l.to === '/blog' && route.path.startsWith('/blog')) }"
          >
            {{ l.label }}
          </NuxtLink>
          <button
            v-if="user"
            class="ml-2 px-3 py-1.5 rounded-md text-sm border hover:bg-accent"
            @click="logout"
          >
            Sign out
          </button>
        </nav>
      </div>
    </header>
    <main class="flex-1 container py-8">
      <slot />
    </main>
  </div>
</template>
