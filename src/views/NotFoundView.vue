<template>
  <div class="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
    <h1 class="text-2xl font-bold">Page not found</h1>
    <p class="text-muted-color">There is nothing at this address.</p>
    <RouterLink :to="{ name: 'home' }" class="text-primary underline hover:no-underline">Back to the map</RouterLink>
  </div>
</template>
