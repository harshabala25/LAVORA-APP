import type { ChangeEvent } from 'react'
import { secondaryButton } from './buttonStyles'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type Props = { onPhoto: (photo: File) => void; disabled?: boolean }

export function PhotoInput({ onPhoto, disabled }: Props) {
  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) onPhoto(file)
    // Clear the input so choosing the same file again still fires a change.
    event.target.value = ''
  }

  return (
    <label className={`${secondaryButton} focus-within:outline-3 focus-within:outline-accent`}>
      Upload
      <input
        type="file"
        aria-label="Upload a photo"
        accept={ACCEPTED_TYPES.join(',')}
        disabled={disabled}
        onChange={handleChange}
        className="sr-only"
      />
    </label>
  )
}
