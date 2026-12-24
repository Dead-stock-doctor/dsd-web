import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

/**
 * Evergreen and white, with the yellow of a "reduced" shelf sticker.
 * After a change run `npm run theme`, which rewrites the generated files beside this one.
 */
export const freshTheme = defineTheme({
  name: 'fresh',
  extends: neutralTheme,
  tokens: {
    '--color-accent': '#0f7a50',
    '--color-accent-muted': '#0f7a5014',
    '--color-on-accent': '#ffffff',
    '--color-text-accent': '#0b6340',
    '--color-icon-accent': '#0f7a50',
    '--color-text-primary': '#10231b',
    '--color-text-secondary': '#4d6158',
    '--color-background-body': '#f4f7f4',
    '--color-background-muted': '#edf3ee',
    '--color-border': '#10231b1a',
    '--color-info-muted': '#dcefe4',
    '--color-on-info-muted': '#0b3d2e',
  },
  components: {
    button: { base: { borderRadius: '9999px' } },
  },
})
