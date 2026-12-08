import { definePreset } from '@primeuix/themes'
import auraBase from '@primeuix/themes/aura/base'
import badge from '@primeuix/themes/aura/badge'
import button from '@primeuix/themes/aura/button'
import drawer from '@primeuix/themes/aura/drawer'
import iconfield from '@primeuix/themes/aura/iconfield'
import inputtext from '@primeuix/themes/aura/inputtext'
import menu from '@primeuix/themes/aura/menu'
import message from '@primeuix/themes/aura/message'
import progressbar from '@primeuix/themes/aura/progressbar'
import ripple from '@primeuix/themes/aura/ripple'
import select from '@primeuix/themes/aura/select'
import skeleton from '@primeuix/themes/aura/skeleton'
import tag from '@primeuix/themes/aura/tag'
import timeline from '@primeuix/themes/aura/timeline'
import toggleswitch from '@primeuix/themes/aura/toggleswitch'
import virtualscroller from '@primeuix/themes/aura/virtualscroller'

/**
 * Design tokens for the PrimeVue components the atlas uses, keyed by component name.
 *
 * `@primeuix/themes/aura` bundles the tokens of all ~90 PrimeVue components (about 110 KiB of
 * JavaScript, most of it unused here), so the preset is built from Aura's base tokens and only
 * these components. A component that is missing here renders without styles: when you use a new
 * PrimeVue component, add its tokens (and those of any component it renders inside, such as
 * Select's InputText and VirtualScroller). tests/theme-preset.test.ts fails until you do.
 */
export const presetComponents = {
  badge,
  button,
  drawer,
  iconfield,
  inputtext,
  menu,
  message,
  progressbar,
  ripple,
  select,
  skeleton,
  tag,
  timeline,
  // Used by the map layer toggles (bases and strikes layers).
  toggleswitch,
  virtualscroller,
}

/**
 * Aura's default light-mode primary (emerald 500) is 2.5:1 on white, below the WCAG AA minimum of
 * 4.5:1 for text. Emerald 700 is 5.5:1, so links, text buttons and white-on-primary buttons pass.
 * Dark mode keeps Aura's own values (emerald 400 and lighter), which already pass.
 */
export const atlasPreset = definePreset(
  { ...auraBase, components: presetComponents },
  {
    semantic: {
      primary: {
        color: 'light-dark({primary.700}, {primary.400})',
        hoverColor: 'light-dark({primary.800}, {primary.300})',
        activeColor: 'light-dark({primary.900}, {primary.200})',
      },
    },
  },
)
