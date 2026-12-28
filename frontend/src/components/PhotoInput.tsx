import type { ChangeEvent } from 'react'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type Props = { onPhoto: (photo: File) => void; disabled: boolean }

export function PhotoInput({ onPhoto, disabled }: Props) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) onPhoto(file)
    // Clear the input so choosing the same file again still fires a change.
    event.target.value = ''
  }

  return (
    <label className="block cursor-pointer rounded-xl border-2 border-slate-900 p-4 text-center text-lg font-semibold focus-within:ring-4 focus-within:ring-blue-600 has-disabled:opacity-50">
      Upload a photo
      <input
        type="file"
        accept={ACCEPTED_TYPES.join(',')}
        disabled={disabled}
        onChange={handleChange}
        className="sr-only"
      />
    </label>
  )
}
