import type { Area } from '../areas'
import { CarDiagram } from './CarDiagram'

export function AreaTips({ area, showDiagram }: { area: Area; showDiagram: boolean }) {
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{area.name}</h1>
      <p>{area.lookFor}</p>
      {area.warning && (
        <p className="border-l-4 border-bad pl-4 font-semibold text-bad">Warning: {area.warning}</p>
      )}
      <p className="text-sm text-muted">
        Do not photograph license plates, VINs, faces or paperwork.
      </p>
      {showDiagram && <CarDiagram current={area.id} />}
    </div>
  )
}
