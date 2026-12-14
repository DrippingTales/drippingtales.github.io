import { browser } from "$app/env"

export const availableLanguages = ["en", "fr"] as const
export type Language = (typeof availableLanguages)[number]
export const defaultLanguage: Language = "en"

function isLanguage(value: unknown): value is Language {
  return availableLanguages.includes(value as Language)
}

class LanguageState {
  /**
   * The page language. Pages are prerendered in the default language, so it stays the
   * default until the app has hydrated: reading the browser language earlier would
   * render text that differs from the HTML, which hydration does not repair. Then
   * `detectLanguage()` switches it to the one set on `<html data-lang>` by app.html.
   */
  current = $state<Language>(defaultLanguage)
}

export const language = new LanguageState()

/** Switches to the browser language; call once the app has mounted. */
export function detectLanguage() {
  if (!browser) return

  const root = document.documentElement
  const detected = root.dataset.lang
  language.current = isLanguage(detected) ? detected : defaultLanguage
  root.lang = language.current
}
