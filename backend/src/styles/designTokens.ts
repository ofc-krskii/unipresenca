/**
 * UniPresença UI Design System Tokens
 * Note: Intentionally decoupled from institutional PDF document themes (services/documentTheme.ts).
 */
export const UI_TOKENS = {
  colors: {
    deepIndigo: '#211E46',
    midnightNavy: '#292747',
    royalPurple: '#51427F',
    magenta: '#C51B83',
    turquoise: '#12AAA5',
    warmGold: '#F2B82F',
    background: '#F8F8FC',
    surface: '#FFFFFF',
    primaryText: '#24243A',
    secondaryText: '#85869A',
    border: '#ECECF2',
  },
  radii: {
    card: '1.25rem',
    hero: '1.5rem',
    pill: '9999px',
  },
} as const;

export function getGreetingPt(date = new Date()): string {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'Bom dia';
  if (hour >= 12 && hour < 19) return 'Boa tarde';
  return 'Boa noite';
}
