import * as React from 'react'
import { cn } from '@/lib/utils'

export interface RadioGroupProps {
  value: string
  onValueChange: (value: string) => void
  children: React.ReactNode
  className?: string
}

export function RadioGroup({ value, onValueChange, children, className }: RadioGroupProps) {
  return (
    <div className={cn('space-y-2', className)} role="radiogroup">
      {React.Children.map(children, (child) => {
        if (React.isValidElement(child)) {
          return React.cloneElement(child as React.ReactElement<any>, {
            checked: child.props.value === value,
            onChange: () => onValueChange(child.props.value),
          })
        }
        return child
      })}
    </div>
  )
}

export interface RadioGroupItemProps extends React.InputHTMLAttributes<HTMLInputElement> {
  value: string
  label: string
}

export function RadioGroupItem({ value, label, className, ...props }: RadioGroupItemProps) {
  return (
    <div className="flex items-center space-x-2">
      <input
        type="radio"
        value={value}
        id={value}
        className={cn(
          'h-4 w-4 border-gray-300 text-primary focus:ring-2 focus:ring-primary',
          className
        )}
        {...props}
      />
      <label htmlFor={value} className="text-sm font-medium leading-none cursor-pointer">
        {label}
      </label>
    </div>
  )
}
