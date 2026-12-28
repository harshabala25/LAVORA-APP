import type { Area } from '../areas'

export function AreaTips({ area }: { area: Area }) {
  return (
    <div className="space-y-2 text-lg">
      <p>
        <strong>Look for:</strong> {area.lookFor}
      </p>
      {area.warning && (
        <p className="rounded-xl border-2 border-red-800 p-3 font-semibold text-red-800">
          Warning: {area.warning}
        </p>
      )}
    </div>
  )
}
