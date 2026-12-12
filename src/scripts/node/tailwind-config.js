// Apply dark mode — default to dark (neon) on first visit
(function() {
  const saved = localStorage.getItem('site-dark-mode');
  if (saved === null) localStorage.setItem('site-dark-mode', 'true');
  if (localStorage.getItem('site-dark-mode') !== 'false') {
    document.documentElement.classList.add('dark');
  }
})();

tailwind.config = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        neon:    { DEFAULT: '#B200FF', dark: '#8A00CC', light: '#C55AFF' },
        crimson: { DEFAULT: '#B200FF', dark: '#8A00CC', light: '#C55AFF' },
        cyan:    { DEFAULT: '#00E5FF', dark: '#00A8CC', text: '#66F0FF' },
        magenta: { DEFAULT: '#D5008F', dim: '#A80070' },
        signal:  { DEFAULT: '#FF3A3A', dark: '#CC0000' },
        graphite: { DEFAULT: '#05050A', surface: '#0B0C12', card: '#12131C', elev: '#191B26' },
        ivory:   '#0B0C12',
        slate:   { subtle: '#12131C', mid: '#1F2030' }
      },
      fontFamily: {
        display: ['Space Grotesk', 'Inter', 'sans-serif'],
        body:    ['Inter', 'system-ui', 'sans-serif'],
        mono:    ['JetBrains Mono', 'Fira Code', 'monospace']
      }
    }
  }
}
