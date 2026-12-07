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

  it('has a phone menu with Quiz, About and the theme switch', async () => {
    const { wrapper } = await mountApp()
    const toggle = wrapper.get('button[aria-label="Menu"]')
    expect(toggle.attributes('aria-haspopup')).toBe('true')
    const items = wrapper.getComponent(Menu).props('model') as { label: string; command: () => void }[]
    expect(items.map((i) => i.label)).toEqual(['Quiz', 'About', 'Dark mode'])
    items[2]!.command()
    await wrapper.vm.$nextTick()
    expect((wrapper.getComponent(Menu).props('model') as { label: string }[])[2]!.label).toBe('Light mode')
    wrapper.unmount()
  })

  it('opens the quiz from the phone menu', async () => {
    const { wrapper, router } = await mountApp()
    const items = wrapper.getComponent(Menu).props('model') as { label: string; command: () => unknown }[]
    await items.find((i) => i.label === 'Quiz')!.command()
    expect(router.currentRoute.value.name).toBe('quiz')
    wrapper.unmount()
  })
})
