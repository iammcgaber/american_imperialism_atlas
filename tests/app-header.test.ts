import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import Button from 'primevue/button'
import Menu from 'primevue/menu'
import Select from 'primevue/select'
import App from '@/App.vue'
import { createAtlasRouter } from '@/router'

async function mountApp() {
  const router = createAtlasRouter()
  router.push('/about')
  await router.isReady()
  const wrapper = mount(App, {
    attachTo: document.body,
    global: { plugins: [createPinia(), router, PrimeVue], components: { Button, Menu, Select } },
  })
  return { wrapper, router }
}

describe('App header', () => {
  it('names the home link even when only the logo shows', async () => {
    const { wrapper } = await mountApp()
    const home = wrapper.get('header a')
    expect(home.find('svg').attributes('aria-hidden')).toBe('true')
    expect(home.text()).toBe('Atlas of American Imperialism')
    wrapper.unmount()
  })

  it('has a phone menu with About and the theme switch', async () => {
    const { wrapper } = await mountApp()
    const toggle = wrapper.get('button[aria-label="Menu"]')
    expect(toggle.attributes('aria-haspopup')).toBe('true')
    const items = wrapper.getComponent(Menu).props('model') as { label: string; command: () => void }[]
    expect(items.map((i) => i.label)).toEqual(['About', 'Dark mode'])
    items[1]!.command()
    await wrapper.vm.$nextTick()
    expect((wrapper.getComponent(Menu).props('model') as { label: string }[])[1]!.label).toBe('Light mode')
    wrapper.unmount()
  })
})
