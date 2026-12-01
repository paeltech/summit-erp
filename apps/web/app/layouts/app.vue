<template>
  <div class="flex min-h-screen bg-canvas text-ink">
    <ShellAppSidebar />
    <div class="flex min-w-0 flex-1 flex-col">
      <ShellTopBar />
      <main class="shell-enter flex-1 overflow-auto px-3 py-3 md:px-4 md:py-4">
        <slot />
      </main>
    </div>
  </div>
</template>
