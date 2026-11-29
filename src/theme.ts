import { Platform, useColorScheme } from 'react-native';
import { Urgency } from './dates';

/**
 * Identité visuelle : une cuisine moderne. Vert forêt très sombre pour les grandes surfaces (carte « ce soir »,
 * barre de navigation), vert pomme acidulé pour ce qui est important, fond clair neutre pour le reste,
 * et trois couleurs de fraîcheur (vert, ambre, tomate) réservées à l'information « à consommer avant… ».
 */
export interface Theme {
  bg: string;
  card: string;
  /** Fond des champs et des boutons secondaires. */
  fill: string;
  text: string;
  muted: string;
  border: string;
  primary: string;
  onPrimary: string;
  primarySoft: string;
  danger: string;
  dangerSoft: string;
  warn: string;
  warnSoft: string;
  ok: string;
  okSoft: string;
  /** Vert pomme : pastilles, repères actifs. */
  accent: string;
  onAccent: string;
  /** Surfaces vert forêt (carte principale, barre de navigation), identiques en clair et en sombre. */
  chrome: string;
  onChrome: string;
  chromeMuted: string;
  /** Ombre portée de la barre de navigation (iOS/web). */
  shadow: string;
  isDark: boolean;
}

const light: Theme = {
  bg: '#F3F4EE',
  card: '#FFFFFF',
  fill: '#E8EBDF',
  text: '#0F2118',
  muted: '#5D6E63',
  border: '#DFE4D6',
  primary: '#143525',
  onPrimary: '#FFFFFF',
  primarySoft: '#E1EDD3',
  danger: '#C23B22',
  dangerSoft: '#FBE5DF',
  warn: '#B45309',
  warnSoft: '#FCEBD0',
  ok: '#1F7A4D',
  okSoft: '#DDF0DD',
  accent: '#C6F26B',
  onAccent: '#10231B',
  chrome: '#13281E',
  onChrome: '#FFFFFF',
  chromeMuted: '#A9BDB0',
  shadow: 'rgba(15, 33, 24, 0.22)',
  isDark: false,
};

const dark: Theme = {
  bg: '#0B1510',
  card: '#14231B',
  fill: '#1D3025',
  text: '#ECF3E8',
  muted: '#97AB9F',
  border: '#243A2E',
  primary: '#C6F26B',
  onPrimary: '#10231B',
  primarySoft: '#243B21',
  danger: '#FF8068',
  dangerSoft: '#3B1D17',
  warn: '#F5AB40',
  warnSoft: '#3A2A10',
  ok: '#7FD99B',
  okSoft: '#17331F',
  accent: '#C6F26B',
  onAccent: '#10231B',
  chrome: '#1A3025',
  onChrome: '#FFFFFF',
  chromeMuted: '#A9BDB0',
  shadow: 'rgba(0, 0, 0, 0.55)',
  isDark: true,
};

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

export function urgencyColor(theme: Theme, urgency: Urgency): string {
  if (urgency === 'expired') return theme.danger;
  if (urgency === 'soon') return theme.warn;
  return theme.ok;
}

export function urgencySoft(theme: Theme, urgency: Urgency): string {
  if (urgency === 'expired') return theme.dangerSoft;
  if (urgency === 'soon') return theme.warnSoft;
  return theme.okSoft;
}

// --- Typographie ---------------------------------------------------------------------------
// Sur le web : Outfit (titres, chiffres) et Plus Jakarta Sans (texte), chargées depuis Google Fonts.
// Sur mobile : police du système (même mise en page, pas de téléchargement).
const WEB_DISPLAY = "'Outfit', 'Avenir Next', 'Segoe UI', system-ui, sans-serif";
const WEB_BODY = "'Plus Jakarta Sans', 'Avenir Next', 'Segoe UI', system-ui, sans-serif";

export const fonts = {
  display: Platform.OS === 'web' ? WEB_DISPLAY : undefined,
  body: Platform.OS === 'web' ? WEB_BODY : undefined,
};

/** Rayons : les grandes surfaces sont plus arrondies que les petits éléments, pour hiérarchiser. */
export const radius = { sheet: 28, control: 16, thumb: 16, pill: 999 };

/** Largeur maximale du contenu sur grand écran (ordinateur, tablette). */
export const MAX_WIDTH = 680;
/** Largeur de la liste principale sur tablette et ordinateur (deux colonnes). */
export const WIDE_MAX_WIDTH = 1040;
/** Seuil à partir duquel on passe en mode tablette. */
export const WIDE_BREAKPOINT = 840;

function injectWebAssets() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  if (document.getElementById('croquvite-fonts')) return;
  const link = document.createElement('link');
  link.id = 'croquvite-fonts';
  link.rel = 'stylesheet';
  link.href =
    'https://fonts.googleapis.com/css2?family=Outfit:wght@500..800&family=Plus+Jakarta+Sans:wght@400..700&display=swap';
  document.head.appendChild(link);

  const style = document.createElement('style');
  style.textContent = `
    html, body { background: #F3F4EE; -webkit-font-smoothing: antialiased; }
    @media (prefers-color-scheme: dark) { html, body { background: #0B1510; } }
    input, button { font-family: ${WEB_BODY}; }
    input[type="date"] { color-scheme: light dark; }
    [tabindex]:focus-visible, input:focus-visible, button:focus-visible { outline: 3px solid #C6F26B; outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
  `;
  document.head.appendChild(style);
}
injectWebAssets();
