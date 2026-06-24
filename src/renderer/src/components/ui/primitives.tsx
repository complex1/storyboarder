import { useEffect, useRef, type JSX, type ReactNode } from 'react'
import { Icon } from './Icon'
import type { Option } from '@shared/constants'

export function Field({
  label,
  children,
  className = ''
}: {
  label: string
  children: ReactNode
  className?: string
}): JSX.Element {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-canvas-muted">
        {label}
      </span>
      {children}
    </label>
  )
}

const inputClass =
  'w-full rounded-md border border-canvas-border bg-canvas-bg px-2.5 py-1.5 text-sm text-canvas-text outline-none transition focus:border-canvas-accent'

export function TextInput(
  props: React.InputHTMLAttributes<HTMLInputElement>
): JSX.Element {
  const { className = '', ...rest } = props
  return <input {...rest} className={`${inputClass} ${className}`} />
}

export function TextArea(
  props: React.TextareaHTMLAttributes<HTMLTextAreaElement>
): JSX.Element {
  const { className = '', ...rest } = props
  return <textarea {...rest} className={`${inputClass} leading-snug ${className}`} />
}

export function Select({
  value,
  onChange,
  options,
  className = ''
}: {
  value: string
  onChange: (value: string) => void
  options: Option[]
  className?: string
}): JSX.Element {
  return (
    <div className={`relative ${className}`}>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} cursor-pointer appearance-none pr-8`}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Icon
        name="chevron-down"
        size={14}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-canvas-muted"
      />
    </div>
  )
}

type ButtonVariant = 'primary' | 'ghost' | 'outline' | 'danger'

export function Button({
  children,
  variant = 'outline',
  className = '',
  ...rest
}: {
  variant?: ButtonVariant
  children: ReactNode
} & React.ButtonHTMLAttributes<HTMLButtonElement>): JSX.Element {
  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-canvas-accent text-canvas-accent-fg hover:opacity-90 border border-transparent',
    ghost: 'text-canvas-text hover:bg-canvas-surface-2 border border-transparent',
    outline:
      'border border-canvas-border bg-canvas-surface text-canvas-text hover:bg-canvas-surface-2',
    danger: 'border border-transparent bg-red-500/90 text-white hover:bg-red-500'
  }
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  )
}

export function IconButton({
  icon,
  label,
  active,
  className = '',
  size = 18,
  ...rest
}: {
  icon: Parameters<typeof Icon>[0]['name']
  label: string
  active?: boolean
  size?: number
} & React.ButtonHTMLAttributes<HTMLButtonElement>): JSX.Element {
  return (
    <button
      {...rest}
      title={label}
      aria-label={label}
      className={`inline-flex items-center justify-center rounded-md p-2 transition ${
        active
          ? 'bg-canvas-accent text-canvas-accent-fg'
          : 'text-canvas-muted hover:bg-canvas-surface-2 hover:text-canvas-text'
      } ${className}`}
    >
      <Icon name={icon} size={size} />
    </button>
  )
}

export function Modal({
  open,
  onClose,
  title,
  children,
  width = 'max-w-lg'
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  width?: string
}): JSX.Element | null {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6"
      onMouseDown={onClose}
    >
      <div
        className={`w-full ${width} rounded-xl border border-canvas-border bg-canvas-surface shadow-2xl`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-canvas-border px-5 py-3.5">
          <h2 className="text-base font-semibold">{title}</h2>
          <IconButton icon="close" label="Close" onClick={onClose} size={18} />
        </div>
        <div className="px-5 py-4">{children}</div>
      </div>
    </div>
  )
}

export function Menu({
  open,
  onClose,
  children,
  className = ''
}: {
  open: boolean
  onClose: () => void
  children: ReactNode
  className?: string
}): JSX.Element | null {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onClick = (e: MouseEvent): void => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    setTimeout(() => document.addEventListener('mousedown', onClick), 0)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open, onClose])

  if (!open) return null
  return (
    <div
      ref={ref}
      className={`absolute z-40 min-w-[170px] overflow-hidden rounded-lg border border-canvas-border bg-canvas-surface py-1 shadow-xl ${className}`}
    >
      {children}
    </div>
  )
}

export function MenuItem({
  icon,
  children,
  onClick,
  danger
}: {
  icon?: Parameters<typeof Icon>[0]['name']
  children: ReactNode
  onClick: () => void
  danger?: boolean
}): JSX.Element {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition hover:bg-canvas-surface-2 ${
        danger ? 'text-red-500' : 'text-canvas-text'
      }`}
    >
      {icon && <Icon name={icon} size={15} />}
      {children}
    </button>
  )
}
