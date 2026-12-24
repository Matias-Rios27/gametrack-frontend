"use client"

import { Check } from "lucide-react"
import { PageHeader } from "@/components/ui/PageHeader"
import { ACCENT_COLORS, useSettings } from "@/context/SettingsContext"

function Toggle({ id, label, hint, checked, onChange }: { id: string; label: string; hint: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 p-5">
      <div>
        <p id={`${id}-label`} className="font-medium">
          {label}
        </p>
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-hint`}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${checked ? "border-primary bg-primary" : "border-muted bg-surface-2"}`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-1/2 h-4 w-4 -translate-y-1/2 rounded-full transition-[left] ${checked ? "left-[calc(100%-1.25rem)] bg-primary-ink" : "left-1 bg-muted"}`}
        />
      </button>
    </div>
  )
}

export default function SettingsPage() {
  const { theme, setTheme, accentColor, setAccentColor, backgroundMotion, setBackgroundMotion } = useSettings()

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-8">
      <PageHeader title="Configuración" description="Tus ajustes se guardan en este navegador." back={{ href: "/", label: "Volver al inicio" }} />

      <div className="divide-y divide-border rounded-2xl border border-border bg-surface">
        <Toggle
          id="theme"
          label="Modo oscuro"
          hint="Alterna entre tema oscuro y claro."
          checked={theme === "dark"}
          onChange={(dark) => setTheme(dark ? "dark" : "light")}
        />
        <Toggle
          id="motion"
          label="Animar fondo"
          hint="Mueve el muro de portadas detrás del contenido."
          checked={backgroundMotion}
          onChange={setBackgroundMotion}
        />
        <fieldset className="p-5">
          <legend className="float-left w-full font-medium">Color de acento</legend>
          <div className="clear-both flex flex-wrap gap-3 pt-4">
            {ACCENT_COLORS.map((color) => (
              <label
                key={color.value}
                className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-md has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary"
                style={{ backgroundColor: color.value }}
              >
                <input
                  type="radio"
                  name="accent"
                  checked={accentColor === color.value}
                  onChange={() => setAccentColor(color.value)}
                  className="sr-only"
                />
                <span className="sr-only">{color.name}</span>
                {accentColor === color.value && <Check aria-hidden="true" className="h-6 w-6 text-primary-ink" />}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <p className="text-center text-xs text-muted">GameTrack 0.2.5-beta</p>
    </div>
  )
}
