"use client"

import { useId, useState, type InputHTMLAttributes } from "react"
import { Eye, EyeOff } from "lucide-react"

type PasswordFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label: string
}

export function PasswordField({ label, className, id, ...props }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const generatedId = useId()
  const fieldId = id ?? (typeof props.name === "string" ? props.name : generatedId)

  return (
    <div className={className}>
      <label className="block text-sm text-white/70" htmlFor={fieldId}>
        {label}
      </label>
      <div className="password-field mt-2">
        <input
          {...props}
          id={fieldId}
          className="field password-field-input"
          type={visible ? "text" : "password"}
          autoCapitalize={props.autoCapitalize ?? "none"}
          autoCorrect={props.autoCorrect ?? "off"}
          spellCheck={props.spellCheck ?? false}
        />
        <button
          type="button"
          className="password-field-toggle"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
    </div>
  )
}
