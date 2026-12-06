<template>
  <!--
    The atlas mark: a star planted on the globe, the way a flag claims ground on a map. The globe uses
    the map's "none yet" stone, and the star the map's rust shade for documented interventions.
  -->
  <svg class="app-logo" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
    <defs>
      <clipPath :id="clipId"><circle cx="13.5" cy="18.5" r="11.5" /></clipPath>
    </defs>
    <circle class="app-logo__globe" cx="13.5" cy="18.5" r="11.5" />
    <g class="app-logo__lines" :clip-path="`url(#${clipId})`">
      <ellipse cx="13.5" cy="18.5" rx="5" ry="11.5" />
      <path d="M2 18.5h23M3.5 12.5h20M3.5 24.5h20" />
    </g>
    <circle class="app-logo__rim" cx="13.5" cy="18.5" r="11.5" />
    <polygon
      class="app-logo__star"
      points="21.50,1.40 23.79,7.84 30.63,8.03 25.21,12.21 27.14,18.77 21.50,14.90 15.86,18.77 17.79,12.21 12.37,8.03 19.21,7.84"
    />
  </svg>
</template>

<script setup lang="ts">
import { useId } from 'vue'

const clipId = `app-logo-clip-${useId()}`
</script>

<style>
.app-logo {
  --logo-globe: #e7e5e4;
  --logo-lines: #a8a29e;
  --logo-rim: #1c1917;
  /* The star's outline matches the page behind it, so it reads as cut out of the globe. */
  --logo-keyline: var(--p-surface-0, #ffffff);
}
.app-dark .app-logo {
  --logo-globe: #292524;
  --logo-lines: #57534e;
  --logo-rim: #d6d3d1;
  --logo-keyline: var(--p-surface-950, #0c0a09);
}
.app-logo__globe {
  fill: var(--logo-globe);
}
.app-logo__lines {
  fill: none;
  stroke: var(--logo-lines);
  stroke-width: 1.2;
}
.app-logo__rim {
  fill: none;
  stroke: var(--logo-rim);
  stroke-width: 2;
}
.app-logo__star {
  fill: #c2410c;
  stroke: var(--logo-keyline);
  stroke-width: 1.6;
  stroke-linejoin: round;
}
</style>
