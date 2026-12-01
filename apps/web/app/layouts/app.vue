<template>
  <div class="flex min-h-screen bg-canvas text-ink">
    <ShellAppSidebar />
    <div class="flex min-w-0 flex-1 flex-col">
      <ShellTopBar />
      <main class="flex-1 overflow-auto px-4 py-4 md:px-5 md:py-5">
        <slot />
      </main>
    </div>
  </div>
</template>
