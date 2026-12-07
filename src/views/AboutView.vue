<template>
  <div class="h-full overflow-y-auto">
    <article class="mx-auto max-w-2xl px-6 py-10 leading-relaxed">
      <h1 class="text-3xl font-bold">About this atlas</h1>
      <p class="mt-4">
        The Atlas of American Imperialism documents U.S. military interventions, covert operations and political
        interference around the world. Select a country on the map, or find it in the search box, to see a timeline of
        documented events. Each event links to the sources behind it, with further reading and video where they exist.
      </p>
      <p class="mt-4">
        The atlas points readers to the historical record rather than replacing it. Entries are short summaries in our
        own words, and every claim in them can be checked against the cited source.
      </p>

      <h2 class="mt-8 text-xl font-semibold">How entries are sourced</h2>
      <ul class="mt-2 list-disc space-y-2 pl-6">
        <li>Every paragraph of an entry cites at least one source, and the citation links to it.</li>
        <li>
          Each entry has at least two sources, and at least one of them is a primary source, such as a government
          record, a declassified document, a treaty or a contemporary report.
        </li>
        <li>
          Where historians disagree, the entry says so and cites each side. Contested or surprising claims get two
          independent sources.
        </li>
        <li>Quotations are short, exact and cited. Nothing is copied from other works.</li>
      </ul>
      <p class="mt-4">
        New entries are marked as drafts. An entry counts as reviewed once someone other than its author has checked
        each claim against the cited pages. Sources follow one
        <a :href="`${repoUrl}/blob/main/docs/citation-style.md`" :class="linkClass" target="_blank" rel="noopener noreferrer">citation style</a>,
        and an automated check rejects entries that break these rules.
      </p>

      <h2 class="mt-8 text-xl font-semibold">How to contribute</h2>
      <p class="mt-2">
        The atlas is developed in the open on GitHub. Entries are added and corrected through pull requests, so the full
        history of every change is public.
      </p>
      <ol class="mt-2 list-decimal space-y-2 pl-6">
        <li>
          Read the
          <a :href="`${repoUrl}/blob/main/CONTRIBUTING.md`" :class="linkClass" target="_blank" rel="noopener noreferrer">contributing guide</a>
          and check that the event isn't already covered.
        </li>
        <li>Gather your sources first, including at least one primary source.</li>
        <li>
          Copy the
          <a :href="`${repoUrl}/blob/main/docs/entry-template.md`" :class="linkClass" target="_blank" rel="noopener noreferrer">entry template</a>,
          write the entry in your own words and cite every paragraph.
        </li>
        <li>Open a pull request. Another contributor checks each claim before the entry is marked as reviewed.</li>
      </ol>
      <p class="mt-4">
        Found a mistake, a missing event or material that shouldn't be here?
        <a :href="`${repoUrl}/issues`" :class="linkClass" target="_blank" rel="noopener noreferrer">Open an issue</a>
        on GitHub.
      </p>

      <h2 class="mt-8 text-xl font-semibold">Reusing this content</h2>
      <p class="mt-2">
        The text of the entries and quiz is licensed under
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" :class="linkClass" target="_blank" rel="noopener noreferrer">Creative Commons Attribution-ShareAlike 4.0</a>.
        You may share and adapt it, including commercially, if you credit "Atlas of American Imperialism contributors",
        link to the license, say whether you changed anything and share your version under the same license.
      </p>
      <p class="mt-4">
        The application code is released under the
        <a :href="`${repoUrl}/blob/main/LICENSE`" :class="linkClass" target="_blank" rel="noopener noreferrer">MIT License</a>.
        The sources cited belong to their authors and publishers. Follow the links to read them. The
        <a :href="`${repoUrl}/blob/main/LICENSING.md`" :class="linkClass" target="_blank" rel="noopener noreferrer">licensing policy</a>
        explains what may be added to the project.
      </p>

      <h2 class="mt-8 text-xl font-semibold">Map data and credits</h2>
      <p class="mt-2">
        Country boundaries come from
        <a href="https://www.naturalearthdata.com/" :class="linkClass" target="_blank" rel="noopener noreferrer">Natural Earth</a>,
        which is in the public domain. Borders shown are for reference and do not imply any position on disputed
        territory. The map is drawn with Leaflet, and other third-party software is credited in the
        <a :href="`${repoUrl}/blob/main/THIRD_PARTY_NOTICES.md`" :class="linkClass" target="_blank" rel="noopener noreferrer">third-party notices</a>.
      </p>

      <RouterLink :to="{ name: 'home' }" :class="['mt-8 inline-block', linkClass]">← Back to the map</RouterLink>
    </article>
  </div>
</template>

<script setup lang="ts">
const repoUrl = 'https://github.com/iammcgaber/american_imperialism_atlas'
const linkClass = 'text-primary underline hover:no-underline'
</script>
