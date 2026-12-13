import { useId } from 'react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ChevronDownIcon } from './icons.tsx'

export interface FilterOption<T extends string> {
  value: T
  label: string
}

interface Props<T extends string> {
  label: string
  value: T
  options: FilterOption<T>[]
  onChange: (value: T) => void
}

/** Single-choice filter: a labelled DropdownMenu with a radio group. */
export function FilterDropdown<T extends string>({ label, value, options, onChange }: Props<T>) {
  const labelId = useId()
  const current = options.find((o) => o.value === value)?.label ?? ''

  return (
    <div>
      <span id={labelId} className="mb-1 block font-semibold">
        {label}
      </span>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="outline"
              aria-labelledby={`${labelId} ${labelId}-value`}
              className="w-full justify-between font-normal"
            />
          }
        >
          <span id={`${labelId}-value`}>{current}</span>
          <ChevronDownIcon width={16} height={16} aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuGroup>
            <DropdownMenuLabel className="text-sm">{label}</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
              {options.map((o) => (
                <DropdownMenuRadioItem key={o.value} value={o.value}>
                  {o.label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
