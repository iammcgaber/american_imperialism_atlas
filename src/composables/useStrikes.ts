import { computed, ref, shallowRef } from 'vue'
import { loadStrikes, strikesBetween, type StrikeData } from '@/data/strikes'

/**
 * Shared state of the US strikes layer: the data (fetched the first time the layer is switched
 * on) and the year range the map key filters it to. Module-level, so the map and the key's
 * controls see the same values. Nothing is saved between visits.
 */
const data = shallowRef<StrikeData | null>(null)
const status = ref<'idle' | 'loading' | 'loaded' | 'error'>('idle')
const years = ref<[number, number] | null>(null)
/** Bumped by "Try again" after a failed load; the map watches it and loads again. */
const attempt = ref(0)

function retry() {
  status.value = 'idle'
  attempt.value++
}

/** Every year from the first strike to the last. */
const yearOptions = computed(() => {
  const strikes = data.value?.strikes
  if (!strikes?.length) return []
  const first = Number(strikes[0]!.date.slice(0, 4))
  const last = Number(strikes[strikes.length - 1]!.date.slice(0, 4))
  return Array.from({ length: last - first + 1 }, (_, i) => first + i)
})

const visible = computed(() => {
  if (!data.value) return []
  return years.value ? strikesBetween(data.value.strikes, years.value[0], years.value[1]) : data.value.strikes
})

async function ensure(): Promise<StrikeData> {
  if (data.value) return data.value
  status.value = 'loading'
  try {
    data.value = await loadStrikes()
    status.value = 'loaded'
    const options = yearOptions.value
    years.value ??= [options[0]!, options[options.length - 1]!]
    return data.value
  } catch (error) {
    status.value = 'error'
    throw error
  }
}

export function useStrikes() {
  return { data, status, years, yearOptions, visible, ensure, retry, attempt }
}
