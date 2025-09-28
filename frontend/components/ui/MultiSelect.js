import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import Badge from './Badge'
import Input from './Input'

const MultiSelect = ({
  options = [],
  value = [],
  onChange,
  placeholder = "Select options...",
  searchable = true,
  maxDisplay = 3,
  className,
  disabled = false,
  label,
  error
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const containerRef = useRef(null)
  const dropdownRef = useRef(null)

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false)
        setSearchTerm('')
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const filteredOptions = options.filter(option =>
    !searchable || !searchTerm || 
    option.label.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const selectedOptions = options.filter(option => value.includes(option.value))

  const handleToggleOption = (optionValue) => {
    const newValue = value.includes(optionValue)
      ? value.filter(v => v !== optionValue)
      : [...value, optionValue]
    
    onChange?.(newValue)
  }

  const handleSelectAll = () => {
    const allValues = filteredOptions.map(option => option.value)
    const newValue = allValues.every(val => value.includes(val))
      ? value.filter(val => !allValues.includes(val))
      : [...new Set([...value, ...allValues])]
    
    onChange?.(newValue)
  }

  const handleClear = () => {
    onChange?.([])
  }

  const getDisplayText = () => {
    if (selectedOptions.length === 0) return placeholder
    
    if (selectedOptions.length <= maxDisplay) {
      return selectedOptions.map(option => option.label).join(', ')
    }
    
    const displayOptions = selectedOptions.slice(0, maxDisplay)
    const remaining = selectedOptions.length - maxDisplay
    
    return `${displayOptions.map(option => option.label).join(', ')} +${remaining} more`
  }

  const dropdownContent = (
    <div
      ref={dropdownRef}
      className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-hidden"
      style={{
        top: '100%',
        left: 0,
        minWidth: '200px'
      }}
    >
      {/* Search Input */}
      {searchable && (
        <div className="p-3 border-b border-gray-200">
          <Input
            placeholder="Search options..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            leftIcon={
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            }
          />
        </div>
      )}

      {/* Select All / Clear All */}
      <div className="p-2 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center justify-between">
          <button
            onClick={handleSelectAll}
            className="text-sm text-primary-600 hover:text-primary-700 font-medium"
          >
            {filteredOptions.every(option => value.includes(option.value)) ? 'Deselect All' : 'Select All'}
          </button>
          {value.length > 0 && (
            <button
              onClick={handleClear}
              className="text-sm text-gray-500 hover:text-gray-700"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Options List */}
      <div className="max-h-40 overflow-y-auto">
        {filteredOptions.length === 0 ? (
          <div className="p-3 text-sm text-gray-500 text-center">
            {searchTerm ? 'No options found' : 'No options available'}
          </div>
        ) : (
          filteredOptions.map((option) => {
            const isSelected = value.includes(option.value)
            
            return (
              <label
                key={option.value}
                className={clsx(
                  'flex items-center px-3 py-2 cursor-pointer hover:bg-gray-50 transition-colors',
                  isSelected && 'bg-primary-50'
                )}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => handleToggleOption(option.value)}
                  className="rounded border-gray-300 text-primary-600 focus:ring-primary-500 mr-3"
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">
                    {option.label}
                  </div>
                  {option.description && (
                    <div className="text-xs text-gray-500 truncate">
                      {option.description}
                    </div>
                  )}
                </div>
                {option.count !== undefined && (
                  <Badge variant="default" size="sm">
                    {option.count}
                  </Badge>
                )}
              </label>
            )
          })
        )}
      </div>

      {/* Selected Count */}
      {value.length > 0 && (
        <div className="p-2 border-t border-gray-200 bg-gray-50">
          <div className="text-xs text-gray-600 text-center">
            {value.length} of {options.length} selected
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className={clsx('space-y-1', className)}>
      {label && (
        <label className="block text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      
      <div ref={containerRef} className="relative">
        <button
          type="button"
          onClick={() => !disabled && setIsOpen(!isOpen)}
          disabled={disabled}
          className={clsx(
            'w-full px-3 py-2 text-left border rounded-lg shadow-sm bg-white',
            'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
            'disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed',
            error ? 'border-red-300' : 'border-gray-300',
            value.length > 0 ? 'text-gray-900' : 'text-gray-500'
          )}
        >
          <div className="flex items-center justify-between">
            <span className="truncate">{getDisplayText()}</span>
            <div className="flex items-center space-x-2">
              {value.length > 0 && (
                <Badge variant="primary" size="sm">
                  {value.length}
                </Badge>
              )}
              <svg
                className={clsx(
                  'h-4 w-4 text-gray-400 transition-transform',
                  isOpen && 'transform rotate-180'
                )}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>
        </button>

        {/* Selected Items Display */}
        {value.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {selectedOptions.slice(0, maxDisplay).map((option) => (
              <Badge
                key={option.value}
                variant="primary"
                size="sm"
                className="cursor-pointer hover:bg-primary-200"
                onClick={(e) => {
                  e.stopPropagation()
                  handleToggleOption(option.value)
                }}
              >
                {option.label}
                <svg className="ml-1 h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Badge>
            ))}
            {selectedOptions.length > maxDisplay && (
              <Badge variant="default" size="sm">
                +{selectedOptions.length - maxDisplay} more
              </Badge>
            )}
          </div>
        )}

        {isOpen && createPortal(dropdownContent, document.body)}
      </div>

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
    </div>
  )
}

export default MultiSelect
