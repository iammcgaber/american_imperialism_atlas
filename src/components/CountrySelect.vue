<template>
  <div class="flex items-center gap-2">
    <label :for="inputId" class="sr-only">Find a country</label>
    <Select
      ref="select"
      :model-value="modelValue"
      :options="options"
      option-label="label"
      option-value="code"
      :input-id="inputId"
      placeholder="Find a country"
      filter
      filter-placeholder="Search countries"
      :filter-fields="['name', 'code']"
      reset-filter-on-hide
      auto-filter-focus
      auto-option-focus
      empty-filter-message="No matching country"
      size="small"
      class="min-w-0 flex-1 md:w-72 md:flex-none"
      @update:model-value="(code: string | null) => code && emit('select', code)"
      @filter="highlightFirstMatch"
    />
    <Button
      label="Random"
      icon="pi pi-sparkles"
      aria-label="Random country"
      :pt="{ label: { class: 'hidden md:inline' } }"
      title="Open a random documented country"
      severity="secondary"
      outlined
      size="small"
      @click="emit('select', pickRandomCountry(counts, modelValue))"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, useTemplateRef } from 'vue'
import { COUNTRY_SEARCH_ID } from '@/a11y'
import { COUNTRY_CODES, countryName, pickRandomCountry } from '@/data/countries'

const props = defineProps<{
  counts: Map<string, number>
  modelValue?: string | null
}>()

const emit = defineEmits<{ select: [code: string] }>()

const inputId = COUNTRY_SEARCH_ID

interface Option {
  code: string
  name: string
  label: string
}

/**
 * Every supported country, independent of the map geometry, so countries too small for the map
 * (e.g. Grenada) and keyboard or screen-reader users can still reach any country's timeline.
 */
const options = computed<Option[]>(() =>
  COUNTRY_CODES.map((code) => {
    const name = countryName(code)
    const count = props.counts.get(code) ?? 0
    return { code, name, label: count ? `${name} (${count} documented)` : name }
  }).sort((a, b) => a.name.localeCompare(b.name)),
)

/** The parts of PrimeVue's Select used below. They are internal, so each is checked before use. */
interface SelectInternals {
  focusedOptionIndex?: number
  findFirstFocusedOptionIndex?: () => number
}

const select = useTemplateRef<SelectInternals>('select')

/**
 * PrimeVue clears the highlighted option on every keystroke in the search field, so typing "Iran"
 * and pressing Enter did nothing until the visitor also pressed the down arrow. Highlight the first
 * match again after each keystroke, so Enter picks it (the usual combobox behaviour).
 */
async function highlightFirstMatch() {
  await nextTick()
  const instance = select.value
  if (instance && typeof instance.findFirstFocusedOptionIndex === 'function') {
    instance.focusedOptionIndex = instance.findFirstFocusedOptionIndex()
  }
}
</script>
