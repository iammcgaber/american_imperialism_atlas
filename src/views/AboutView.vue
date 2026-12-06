<template>
  <div class="h-full overflow-y-auto">
    <article class="mx-auto max-w-2xl px-6 py-10 leading-relaxed">
      <h1 class="text-3xl font-bold">About this atlas</h1>
      <p class="mt-4">
        This atlas documents American military interventions and political interference around the
        world. Select a country on the map to see a timeline of documented events, with sources for
        every claim and links to further reading and video.
      </p>
      <h2 class="mt-8 text-xl font-semibold">How entries are sourced</h2>
      <p class="mt-2">
        Every entry cites its sources. Entries are added and reviewed through pull requests in the
        project's public repository, so the full history of each change is visible.
      </p>
      <h2 class="mt-8 text-xl font-semibold">Map data</h2>
      <p class="mt-2">
        Country boundaries come from
        <a href="https://www.naturalearthdata.com/" class="text-primary underline hover:no-underline" target="_blank" rel="noopener noreferrer">Natural Earth</a>,
        which is in the public domain. Borders shown are for reference and do not imply any position on
        disputed territory.
      </p>
      <h2 class="mt-8 text-xl font-semibold">Reusing this content</h2>
      <p class="mt-2">
        The text of the entries is licensed under
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" class="text-primary underline hover:no-underline" target="_blank" rel="noopener noreferrer">Creative Commons Attribution-ShareAlike 4.0</a>.
        You may share and adapt it if you credit "Atlas of American Imperialism contributors" and share
        your version under the same license. The sources cited belong to their authors and publishers;
        follow the links to read them.
      </p>
      <RouterLink :to="{ name: 'home' }" class="mt-8 inline-block text-primary underline hover:no-underline">
        ← Back to the map
      </RouterLink>
    </article>
  </div>
</template>
