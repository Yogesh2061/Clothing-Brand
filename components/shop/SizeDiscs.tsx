'use client'
import { useId } from 'react'

type Props = { sizes: string[]; value?: string; missing?: boolean; onPick: (s: string) => void }

/** Sizes as the round dividers on a shop rail. Native radios, so keyboard and screen readers just work. */
export function SizeDiscs({ sizes, value, missing, onPick }: Props) {
  const name = useId()
  return (
    <fieldset className="discs" data-missing={missing || undefined}>
      <legend role={missing ? "alert" : undefined}>{missing ? 'Choose a size' : 'Size'}</legend>
      <div className="discs-rail">
        {sizes.map((s) => (
          <label key={s} className="disc">
            <input type="radio" name={name} value={s} checked={value === s} onChange={() => onPick(s)} />
            <span>{s}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
