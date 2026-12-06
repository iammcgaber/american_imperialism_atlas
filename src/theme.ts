import { definePreset } from '@primeuix/themes'
import Aura from '@primeuix/themes/aura'

/**
 * Aura's default light-mode primary (emerald 500) is 2.5:1 on white, below the WCAG AA minimum of
 * 4.5:1 for text. Emerald 700 is 5.5:1, so links, text buttons and white-on-primary buttons pass.
 * Dark mode keeps Aura's own values (emerald 400 and lighter), which already pass.
 */
export const atlasPreset = definePreset(Aura, {
  semantic: {
    primary: {
      color: 'light-dark({primary.700}, {primary.400})',
      hoverColor: 'light-dark({primary.800}, {primary.300})',
      activeColor: 'light-dark({primary.900}, {primary.200})',
    },
  },
})
