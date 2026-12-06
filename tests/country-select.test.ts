import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import Select from 'primevue/select'
import Button from 'primevue/button'
import CountrySelect from '@/components/CountrySelect.vue'

function mountSelect(counts = new Map([['IR', 2]]), modelValue: string | null = null) {
  return mount(CountrySelect, {
    props: { counts, modelValue },
    attachTo: document.body,
    global: { plugins: [PrimeVue], components: { Select, Button } },
  })
}

describe('CountrySelect', () => {
  it('has a label tied to the focusable control', () => {
    const wrapper = mountSelect()
    const label = wrapper.get('label')
    expect(label.text()).toBe('Find a country')
    const target = document.getElementById(label.attributes('for')!)
    expect(target).not.toBeNull()
    expect(target!.tabIndex).toBe(0)
    wrapper.unmount()
  })

  it('offers every supported country, including ones missing from the map, with counts', () => {
    const wrapper = mountSelect()
    const options = wrapper.getComponent(Select).props('options') as { code: string; label: string }[]
    expect(options).toHaveLength(250)
    expect(options.find((o) => o.code === 'GD')?.label).toBe('Grenada')
    expect(options.find((o) => o.code === 'IR')?.label).toBe('Iran (2 documented)')
    wrapper.unmount()
  })

  it('keeps a name on the Random button when its label is hidden on phones', () => {
    const wrapper = mountSelect()
    const random = wrapper.getComponent(Button)
    expect(random.attributes('aria-label')).toBe('Random country')
    wrapper.unmount()
  })

  it('emits the chosen country code', async () => {
    const wrapper = mountSelect()
    wrapper.getComponent(Select).vm.$emit('update:modelValue', 'SG')
    expect(wrapper.emitted('select')).toEqual([['SG']])
    wrapper.unmount()
  })

  it('selects the first match when the visitor types and presses Enter', async () => {
    const wrapper = mountSelect()
    await wrapper.get('[role="combobox"]').trigger('click')
    const filter = document.querySelector<HTMLInputElement>('input[role="searchbox"]')!
    filter.value = 'grenad'
    filter.dispatchEvent(new Event('input'))
    await new Promise((resolve) => setTimeout(resolve))
    filter.dispatchEvent(new KeyboardEvent('keydown', { code: 'Enter', key: 'Enter' }))
    expect(wrapper.emitted('select')).toEqual([['GD']])
    wrapper.unmount()
  })

  it('Random button opens a documented country other than the current one', async () => {
    const wrapper = mountSelect(
      new Map([
        ['IR', 2],
        ['GT', 1],
      ]),
      'IR',
    )
    await wrapper.get('button[title="Open a random documented country"]').trigger('click')
    expect(wrapper.emitted('select')).toEqual([['GT']])
    wrapper.unmount()
  })
})
