import { Platform, useColorScheme } from 'react-native';
import { Urgency } from './dates';

/**
 * Identité visuelle : le frigo et ce qu'on en sort. Fond givré bleuté et pétrole profond pour le « froid »,
 * rouge tomate pour l'action, jaune soleil pour les repères de date, et trois couleurs de fraîcheur
 * (vert, ambre, tomate) réservées à l'information « à consommer avant… ».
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
  bg: '#EDF3F6',
  card: '#FFFFFF',
  fill: '#E0E9EE',
  text: '#0E2230',
  muted: '#566B78',
  border: '#D2DEE5',
  primary: '#D63A1E',
  onPrimary: '#FFFFFF',
  primarySoft: '#FDE4DD',
  danger: '#C2321A',
  dangerSoft: '#FBE3DD',
  warn: '#B45309',
  warnSoft: '#FCEBD0',
  ok: '#17805A',
  okSoft: '#D8F0E5',
  accent: '#FFC93C',
  onAccent: '#2B1E00',
  chrome: '#0F3B52',
  onChrome: '#FFFFFF',
  chromeMuted: '#A8C3CF',
  shadow: 'rgba(14, 34, 48, 0.20)',
  isDark: false,
};

const dark: Theme = {
  bg: '#0A1921',
  card: '#12262F',
  fill: '#1A3240',
  text: '#EAF3F7',
  muted: '#8FA8B5',
  border: '#22404D',
  primary: '#FF7A5C',
  onPrimary: '#2A0B03',
  primarySoft: '#3A1D15',
  danger: '#FF8068',
  dangerSoft: '#3B1D17',
  warn: '#F5AB40',
  warnSoft: '#3A2A10',
  ok: '#6FD6A6',
  okSoft: '#123326',
  accent: '#FFC93C',
  onAccent: '#2B1E00',
  chrome: '#16414F',
  onChrome: '#FFFFFF',
  chromeMuted: '#A8C3CF',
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
// Sur le web : Fraunces (titres, chiffres) et DM Sans (texte), chargées depuis Google Fonts.
// Sur mobile : police du système (même mise en page, pas de téléchargement).
const WEB_DISPLAY = "'Fraunces', Georgia, 'Times New Roman', serif";
const WEB_BODY = "'DM Sans', 'Avenir Next', 'Segoe UI', system-ui, sans-serif";

export const fonts = {
  display: Platform.OS === 'web' ? WEB_DISPLAY : undefined,
  body: Platform.OS === 'web' ? WEB_BODY : undefined,
};

/** Rayons : les grandes surfaces sont plus arrondies que les petits éléments, pour hiérarchiser. */
export const radius = { sheet: 22, control: 14, thumb: 14, pill: 999 };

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
    'https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500..800&family=DM+Sans:wght@400..700&display=swap';
  document.head.appendChild(link);

  const style = document.createElement('style');
  style.textContent = `
    html, body { background: #EDF3F6; -webkit-font-smoothing: antialiased; }
    @media (prefers-color-scheme: dark) { html, body { background: #0A1921; } }
    input, button { font-family: ${WEB_BODY}; }
    input[type="date"] { color-scheme: light dark; }
    [tabindex]:focus-visible, input:focus-visible, button:focus-visible { outline: 3px solid #FFC93C; outline-offset: 2px; }
    @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
  `;
  document.head.appendChild(style);
}
injectWebAssets();
