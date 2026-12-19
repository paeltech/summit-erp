<template>
  <div class="site-shell">
    <header class="site-header">
      <NuxtLink to="/" class="brand-mark">Summit Wine</NuxtLink>
      <nav class="site-nav">
        <NuxtLink to="/">Wines</NuxtLink>
        <NuxtLink to="/enquire">Enquire</NuxtLink>
      </nav>
    </header>
    <main class="site-main">
      <NuxtPage />
    </main>
    <footer class="site-footer">
      <span>Summit Reserve Wine · Tanzania</span>
      <NuxtLink to="/enquire">Wholesale enquiry</NuxtLink>
    </footer>
  </div>
</template>
