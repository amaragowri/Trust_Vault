/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        vault: {
          bg: 'var(--vault-bg)',
          sidebar: 'var(--vault-sidebar)',
          card: 'var(--vault-card)',
          'card-hover': 'var(--vault-card-hover)',
          border: 'var(--vault-border)',
          text: 'var(--vault-text)',
          muted: 'var(--vault-muted)',
          primary: '#3B82F6',
          secondary: '#8B5CF6',
          success: '#22C55E',
          warning: '#F59E0B',
          danger: '#EF4444',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
    },
  },
  plugins: [],
};
