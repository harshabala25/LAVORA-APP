import type { ReactNode } from 'react'

type Props = { error?: string; primary?: ReactNode; children?: ReactNode }

/** Keeps the main actions at the bottom of the screen, within reach of a thumb. */
export function ActionBar({ error, primary, children }: Props) {
  return (
    <div className="sticky bottom-0 space-y-2 border-t border-line bg-surface px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
