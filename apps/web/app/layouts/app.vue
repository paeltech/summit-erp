<template>
  <div class="flex min-h-screen bg-canvas text-ink">
    <ShellAppSidebar />
    <div class="flex min-w-0 flex-1 flex-col">
      <ShellTopBar />
      <main class="flex-1 overflow-auto p-6">
        <slot />
      </main>
    </div>
  </div>
</template>
