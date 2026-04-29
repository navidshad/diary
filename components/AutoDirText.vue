<script setup lang="ts">
const props = defineProps<{ text: string; tag?: string }>()
const tag = props.tag ?? 'div'

const paragraphs = computed(() =>
  (props.text ?? '').split(/\n{2,}|\r\n{2,}/).map((p) => p.trim()).filter(Boolean),
)
</script>

<template>
  <component :is="tag" class="whitespace-pre-wrap leading-relaxed">
    <p v-for="(p, i) in paragraphs" :key="i" dir="auto">{{ p }}</p>
  </component>
</template>
