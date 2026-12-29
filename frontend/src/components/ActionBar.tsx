import type { ReactNode } from 'react'

type Props = { error?: string; primary?: ReactNode; floating?: boolean; children?: ReactNode }

/**
 * Keeps the main actions at the bottom of the screen, within reach of a thumb.
 * With floating off, the bar stays at the end of the content instead of over it.
 */
export function ActionBar({ error, primary, floating = true, children }: Props) {
  return (
    <div
      className={`space-y-2 border-t border-line bg-surface px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] ${floating ? 'sticky bottom-0' : ''}`}
    >
      {error && (
        <p role="alert" className="pb-2 font-semibold text-bad">
          {error}
        </p>
      )}
      {primary}
      {children && <div className="flex gap-2">{children}</div>}
    </div>
  )
}
