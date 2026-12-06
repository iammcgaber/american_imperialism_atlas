import { afterEach, describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import PrimeVue from 'primevue/config'
import Drawer from 'primevue/drawer'
import CountryDrawer from '@/components/CountryDrawer.vue'
import { COUNTRY_SEARCH_ID } from '@/a11y'

function addSearchBox() {
  const search = document.createElement('span')
  search.id = COUNTRY_SEARCH_ID
  search.tabIndex = 0
  document.body.append(search)
  return search
}

function mountDrawer() {
  return mount(CountryDrawer, {
    props: { code: 'IR' },
    attachTo: document.body,
    global: {
      plugins: [PrimeVue, createPinia()],
      components: { Drawer },
      stubs: { RouterLink: true, Skeleton: true, Message: true, Timeline: true },
    },
  })
}

function focusInsideDrawer() {
  const inside = document.querySelector<HTMLElement>('.p-drawer button, .p-drawer [tabindex="-1"]')
  expect(inside).not.toBeNull()
  inside!.focus()
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('CountryDrawer focus on close', () => {
  it('focuses the search box when the panel was opened by a direct link', async () => {
    const search = addSearchBox()
    const wrapper = mountDrawer()
    await wrapper.vm.$nextTick()
    focusInsideDrawer()

    wrapper.getComponent(Drawer).vm.$emit('after-hide')
    expect(document.activeElement).toBe(search)
    wrapper.unmount()
  })

  it('returns focus to the control that opened the panel', async () => {
    addSearchBox()
    const opener = document.createElement('button')
    document.body.append(opener)
    const wrapper = mountDrawer()
    await wrapper.vm.$nextTick()
    opener.focus()
    focusInsideDrawer()

    wrapper.getComponent(Drawer).vm.$emit('after-hide')
    expect(document.activeElement).toBe(opener)
    wrapper.unmount()
  })

  it('falls back to the search box when the opener has left the page', async () => {
    const search = addSearchBox()
    const opener = document.createElement('button')
    document.body.append(opener)
    const wrapper = mountDrawer()
    await wrapper.vm.$nextTick()
    opener.focus()
    focusInsideDrawer()
    opener.remove()

    wrapper.getComponent(Drawer).vm.$emit('after-hide')
    expect(document.activeElement).toBe(search)
    wrapper.unmount()
  })
})
