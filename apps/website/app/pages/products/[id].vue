<script setup lang="ts">
const route = useRoute()
const id = computed(() => String(route.params.id || ''))
const { data: wine, error } = await useAsyncData(
  () => `published-wine-${id.value}`,
  () => getPublishedProduct(id.value),
)
</script>

<template>
  <article v-if="wine" class="detail">
    <p class="brand-mark">{{ wine.brand }}</p>
    <h1>{{ wine.name }}</h1>
    <img
      v-if="wine.photography[0]"
      :src="wine.photography[0].url"
      :alt="wine.photography[0].alt || wine.name"
    >
    <p class="meta">
      <span>{{ wine.vintage }}</span>
      <span>{{ wine.origin }}</span>
      <span>{{ wine.abv }}% ABV</span>
      <span>{{ wine.bottleSizeMl }} ml</span>
    </p>
    <p class="lede">{{ wine.marketingDescription }}</p>
    <p v-if="wine.tastingNotes"><strong>Tasting notes.</strong> {{ wine.tastingNotes }}</p>
    <p v-if="wine.foodPairing"><strong>Food pairing.</strong> {{ wine.foodPairing }}</p>
    <NuxtLink class="cta" to="/enquire">Enquire about this wine</NuxtLink>
  </article>
  <p v-else-if="error">This wine is not published.</p>
</template>
