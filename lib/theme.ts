// ─── Tokens de cor compartilhados (tema claro/escuro) ─────────────────────────
// Hoje cada tela do app define seu próprio `const COLORS = {...}` com os mesmos
// valores copiados. Este arquivo centraliza isso para permitir alternar entre
// tema claro e escuro. Outras telas ainda usam o COLORS local delas — só
// Configurações e a Política de Privacidade consomem isto por enquanto.
// Para migrar uma tela: trocar `const COLORS = {...}` por
// `const { colors: COLORS } = useTheme();` (ver lib/ThemeContext.tsx).

export type ThemeColors = {
  primary: string;
  onPrimary: string;
  secondary: string;
  amber: string;
  danger: string;
  success: string;
  background: string;
  surface: string;
  surfaceVariant: string;
  onSurface: string;
  onSurfaceVariant: string;
  border: string;
};

export const TEMA_CLARO: ThemeColors = {
  primary: '#1E3A8A',
  onPrimary: '#FFFFFF',
  secondary: '#10B981',
  amber: '#F59E0B',
  danger: '#EF4444',
  success: '#10B981',
  background: '#F8F9FB',
  surface: '#FFFFFF',
  surfaceVariant: '#F3F4F6',
  onSurface: '#1C1B1F',
  onSurfaceVariant: '#49454F',
  border: '#E5E7EB',
};

export const TEMA_ESCURO: ThemeColors = {
  primary: '#5B82E8',
  onPrimary: '#0B1120',
  secondary: '#34D399',
  amber: '#FBBF24',
  danger: '#F87171',
  success: '#34D399',
  background: '#0F1115',
  surface: '#1A1D23',
  surfaceVariant: '#23262E',
  onSurface: '#F3F4F6',
  onSurfaceVariant: '#A1A6B3',
  border: '#2E3138',
};