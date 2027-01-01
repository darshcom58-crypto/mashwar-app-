import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Appearance, View } from "react-native";
import { colorScheme as nativewindColorScheme, vars } from "nativewind";

import { SchemeColors, type ColorScheme } from "@/constants/theme";
import { applyThemeColors } from "@/components/mashwarak/ui";
import { withTimeout, withTimeoutFallback } from "@/lib/mashwarak/async-timeout";

type ThemeContextValue = {
  colorScheme: ColorScheme;
  setColorScheme: (scheme: ColorScheme) => void;
  isDark: boolean;
  toggleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);
const THEME_STORAGE_KEY = "mashwarak.theme.v1";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [colorScheme, setColorSchemeState] = useState<ColorScheme>("dark");

  useEffect(() => {
    let active = true;
    void withTimeoutFallback(() => AsyncStorage.getItem(THEME_STORAGE_KEY), null).then((saved) => {
      if (active && (saved === "dark" || saved === "light")) setColorSchemeState(saved);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  const applyScheme = useCallback((scheme: ColorScheme) => {
    applyThemeColors(scheme === "dark");
    nativewindColorScheme.set(scheme);
    Appearance.setColorScheme?.(scheme);
    if (typeof document !== "undefined") {
      const root = document.documentElement;
      root.dataset.theme = scheme;
      root.classList.toggle("dark", scheme === "dark");
      const palette = SchemeColors[scheme];
      Object.entries(palette).forEach(([token, value]) => {
        root.style.setProperty(`--color-${token}`, value);
      });
    }
  }, []);

  const setColorScheme = useCallback((scheme: ColorScheme) => {
    setColorSchemeState(scheme);
    applyScheme(scheme);
    void withTimeout(() => AsyncStorage.setItem(THEME_STORAGE_KEY, scheme), "تعذر حفظ تفضيل المظهر.").catch(() => undefined);
  }, [applyScheme]);

  const toggleTheme = useCallback(() => setColorScheme(colorScheme === "dark" ? "light" : "dark"), [colorScheme, setColorScheme]);

  useEffect(() => {
    applyScheme(colorScheme);
  }, [applyScheme, colorScheme]);

  const themeVariables = useMemo(
    () =>
      vars({
        "color-primary": SchemeColors[colorScheme].primary,
        "color-background": SchemeColors[colorScheme].background,
        "color-surface": SchemeColors[colorScheme].surface,
        "color-foreground": SchemeColors[colorScheme].foreground,
        "color-muted": SchemeColors[colorScheme].muted,
        "color-border": SchemeColors[colorScheme].border,
        "color-success": SchemeColors[colorScheme].success,
        "color-warning": SchemeColors[colorScheme].warning,
        "color-error": SchemeColors[colorScheme].error,
      }),
    [colorScheme],
  );

  const value = useMemo(
    () => ({
      colorScheme,
      setColorScheme,
      isDark: colorScheme === "dark",
      toggleTheme,
    }),
    [colorScheme, setColorScheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>
      <View style={[{ flex: 1 }, themeVariables]}>{children}</View>
    </ThemeContext.Provider>
  );
}

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useThemeContext must be used within ThemeProvider");
  }
  return ctx;
}

export function useAppTheme() {
  const { colorScheme, setColorScheme, isDark, toggleTheme } = useThemeContext();
  return { theme: colorScheme, setTheme: setColorScheme, isDark, toggleTheme };
}
