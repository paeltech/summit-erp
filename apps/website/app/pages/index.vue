<script setup lang="ts">
const { data: products, pending, error } = await useAsyncData('published-wines', () => listPublishedProducts())
</script>

<template>
  <section class="hero">
    <p class="brand-mark">Published cellar</p>
    <h1>Wines from the estate</h1>
    <p class="lede">Only published bottles appear here. Each listing comes from the public catalogue, with brand, vintage, origin, and ABV.</p>
    <p v-if="pending">Loading published wines…</p>
    <p v-else-if="error">The catalogue is unavailable right now.</p>
    <div v-else class="wine-grid">
      <article v-for="wine in products || []" :key="wine.id" class="wine-card">
        <NuxtLink :to="`/products/${wine.id}`">
          <img
            v-if="wine.photography[0]"
            :src="wine.photography[0].url"
            :alt="wine.photography[0].alt || wine.name"
          >
          <h2>{{ wine.name }}</h2>
        </NuxtLink>
        <p class="meta">
          <span>{{ wine.brand }}</span>
          <span>{{ wine.vintage }}</span>
          <span>{{ wine.origin }}</span>
          <span>{{ wine.abv }}% ABV</span>
        </p>
      </article>
    </div>
  </section>
</template>
