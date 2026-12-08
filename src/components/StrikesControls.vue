<template>
  <div class="mt-2 flex flex-col gap-1">
    <p v-if="status === 'loading'" aria-live="polite">Loading strikes…</p>
    <div v-else-if="status === 'error'" role="alert" class="flex flex-col items-start gap-1">
      <p class="text-red-700 dark:text-red-300">Could not load the strikes.</p>
      <Button label="Try again" size="small" severity="secondary" @click="retry" />
    </div>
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
      <p aria-live="polite">{{ countStrikes(visible).toLocaleString('en-US') }} strikes shown</p>
      <p class="mt-1 text-muted-color">
        Reported U.S. counterterrorism drone and air strikes in Pakistan, Yemen, Somalia and Libya, from
        <a :href="SOURCE_URL" target="_blank" rel="noopener noreferrer" class="text-primary underline hover:no-underline">New America</a>
        (CC BY 4.0). Not included: Afghanistan, Iraq and Syria, and the 2024–25 U.S. strikes on the Houthis in Yemen.
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useId } from 'vue'
import { useStrikes } from '@/composables/useStrikes'
import { countStrikes } from '@/data/strikes'

const SOURCE_URL = 'https://www.newamerica.org/future-security/reports/americas-counterterrorism-wars/'
const id = `strike-years-${useId()}`
const { data, status, years, yearOptions, visible, retry } = useStrikes()
</script>
