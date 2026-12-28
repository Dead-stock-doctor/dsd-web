import { defineTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral'

/**
 * Fresh greens on a pale lime page. The lime highlight is `--sticker` in index.css.
 * After a change run `npm run theme`, which rewrites the generated files beside this one.
 */
export const freshTheme = defineTheme({
  name: 'fresh',
  extends: neutralTheme,
  tokens: {
    '--color-accent': '#2f7d1c',
    '--color-accent-muted': '#2f7d1c14',
    '--color-on-accent': '#ffffff',
    '--color-text-accent': '#256616',
    '--color-icon-accent': '#2f7d1c',
    '--color-text-primary': '#10231b',
    '--color-text-secondary': '#4d6158',
    '--color-background-body': '#f8fbef',
    '--color-background-muted': '#eff6de',
    '--color-border': '#10231b1a',
    '--color-info-muted': '#e8f5c8',
    '--color-on-info-muted': '#14532d',
  },
  components: {
    button: { base: { borderRadius: '9999px' } },
  },
})
