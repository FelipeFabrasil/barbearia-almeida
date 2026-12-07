import { useState, type ChangeEventHandler } from 'react'
import { IconEye, IconEyeOff, IconLock } from './Icons'

type PasswordFieldProps = {
  value: string
  onChange: ChangeEventHandler<HTMLInputElement>
  placeholder?: string
  autoComplete?: string
  required?: boolean
  minLength?: number
}

export function PasswordField({
  value,
  onChange,
  placeholder = 'Senha',
  autoComplete = 'current-password',
  required = true,
  minLength,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false)

  return (
    <label className="field-with-icon field-with-toggle">
      <IconLock />
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        placeholder={placeholder}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
        aria-pressed={visible}
      >
        {visible ? <IconEyeOff /> : <IconEye />}
      </button>
    </label>
  )
}
