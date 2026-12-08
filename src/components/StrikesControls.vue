<template>
  <div class="mt-2 flex flex-col gap-1">
    <p v-if="status === 'loading'" aria-live="polite">Loading strikes…</p>
    <p v-else-if="status === 'error'" class="text-red-700 dark:text-red-300" role="alert">
      Could not load the strikes. Try again.
    </p>
    <template v-else-if="data && years">
      <p class="flex items-center gap-2">
        <span class="atlas-strike atlas-strike--legend" aria-hidden="true"><span /></span>
        Larger dots: more reported deaths
      </p>
      <div role="group" :aria-labelledby="`${id}-years`" class="flex flex-wrap items-center gap-1">
        <span :id="`${id}-years`" class="mr-1">Years</span>
        <Select
          :model-value="years[0]"
          :options="yearOptions.filter((y) => y <= years![1])"
          size="small"
          aria-label="From year"
          @update:model-value="(y: number) => (years = [y, years![1]])"
        />
        <span aria-hidden="true">to</span>
        <Select
          :model-value="years[1]"
          :options="yearOptions.filter((y) => y >= years![0])"
          size="small"
          aria-label="To year"
          @update:model-value="(y: number) => (years = [years![0], y])"
        />
      </div>
      <p aria-live="polite">{{ visible.length.toLocaleString('en-US') }} strikes shown</p>
      <p class="mt-1 text-muted-color">
        Reported U.S. drone, air and helicopter strikes in Pakistan, Yemen, Somalia and Libya, from
        <a :href="SOURCE_URL" target="_blank" rel="noopener noreferrer" class="text-primary underline hover:no-underline">New America</a>
        (CC BY 4.0). Afghanistan, Iraq and Syria are not included.
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import { useStrikes } from '@/composables/useStrikes'

const SOURCE_URL = 'https://www.newamerica.org/future-security/reports/americas-counterterrorism-wars/'
const id = `strike-years-${useId()}`
const { data, status, years, yearOptions, visible } = useStrikes()
</script>
