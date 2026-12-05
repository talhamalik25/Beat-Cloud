import { createContext, useContext, useMemo } from 'react';
import { theme } from './theme';

const ThemeContext = createContext(theme);

/**
 * Provides the base BeatCloud design tokens to descendant components.
 */
export function ThemeProvider({ children }) {
  const value = useMemo(() => theme, []);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/**
 * Returns the active BeatCloud theme object (colors, spacing, radius, typography).
 */
export function useTheme() {
  return useContext(ThemeContext);
}
