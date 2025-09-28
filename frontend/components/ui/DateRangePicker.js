import { useState, useRef, useEffect } from 'react'
import { createPortal } from 'react-dom'
import clsx from 'clsx'
import Button from './Button'

const DateRangePicker = ({
  startDate,
  endDate,
  onDateChange,
  placeholder = "Select date range",
  className,
  disabled = false,
  maxDate,
  minDate
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [tempStartDate, setTempStartDate] = useState(startDate || '')
  const [tempEndDate, setTempEndDate] = useState(endDate || '')
  const containerRef = useRef(null)
  const dropdownRef = useRef(null)

  useEffect(() => {
    setTempStartDate(startDate || '')
    setTempEndDate(endDate || '')
  }, [startDate, endDate])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target) &&
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isOpen])

  const handleApply = () => {
    onDateChange?.(tempStartDate, tempEndDate)
    setIsOpen(false)
  }

  const handleClear = () => {
    setTempStartDate('')
    setTempEndDate('')
    onDateChange?.('', '')
    setIsOpen(false)
  }

  const formatDateRange = () => {
    if (!startDate && !endDate) return placeholder
    if (startDate && endDate) {
      return `${new Date(startDate).toLocaleDateString()} - ${new Date(endDate).toLocaleDateString()}`
    }
    if (startDate) return `From ${new Date(startDate).toLocaleDateString()}`
    if (endDate) return `Until ${new Date(endDate).toLocaleDateString()}`
    return placeholder
  }

  const getPresetRanges = () => {
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)
    
    const lastWeek = new Date(today)
    lastWeek.setDate(lastWeek.getDate() - 7)
    
    const lastMonth = new Date(today)
    lastMonth.setMonth(lastMonth.getMonth() - 1)
    
    const last3Months = new Date(today)
    last3Months.setMonth(last3Months.getMonth() - 3)
    
    const thisYear = new Date(today.getFullYear(), 0, 1)

    return [
      {
        label: 'Today',
        start: today.toISOString().split('T')[0],
        end: today.toISOString().split('T')[0]
      },
      {
        label: 'Yesterday',
        start: yesterday.toISOString().split('T')[0],
        end: yesterday.toISOString().split('T')[0]
      },
      {
        label: 'Last 7 days',
        start: lastWeek.toISOString().split('T')[0],
        end: today.toISOString().split('T')[0]
      },
      {
        label: 'Last 30 days',
        start: lastMonth.toISOString().split('T')[0],
        end: today.toISOString().split('T')[0]
      },
      {
        label: 'Last 3 months',
        start: last3Months.toISOString().split('T')[0],
        end: today.toISOString().split('T')[0]
      },
      {
        label: 'This year',
        start: thisYear.toISOString().split('T')[0],
        end: today.toISOString().split('T')[0]
      }
    ]
  }

  const handlePresetClick = (preset) => {
    setTempStartDate(preset.start)
    setTempEndDate(preset.end)
  }

  const dropdownContent = (
    <div
      ref={dropdownRef}
      className="absolute z-50 mt-1 w-80 bg-white border border-gray-200 rounded-lg shadow-lg p-4"
      style={{
        top: '100%',
        left: 0
      }}
    >
      {/* Preset Ranges */}
      <div className="mb-4">
        <h4 className="text-sm font-medium text-gray-700 mb-2">Quick Select</h4>
        <div className="grid grid-cols-2 gap-2">
          {getPresetRanges().map((preset) => (
            <button
              key={preset.label}
              onClick={() => handlePresetClick(preset)}
              className="text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Date Inputs */}
      <div className="border-t border-gray-200 pt-4">
        <h4 className="text-sm font-medium text-gray-700 mb-3">Custom Range</h4>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={tempStartDate}
              onChange={(e) => setTempStartDate(e.target.value)}
              min={minDate}
              max={maxDate}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={tempEndDate}
              onChange={(e) => setTempEndDate(e.target.value)}
              min={tempStartDate || minDate}
              max={maxDate}
              className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
            />
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-end space-x-2 mt-4 pt-4 border-t border-gray-200">
        <Button
          size="sm"
          variant="outline"
          onClick={handleClear}
        >
          Clear
        </Button>
        <Button
          size="sm"
          variant="primary"
          onClick={handleApply}
        >
          Apply
        </Button>
      </div>
    </div>
  )

  return (
    <div ref={containerRef} className={clsx('relative', className)}>
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className={clsx(
          'w-full px-3 py-2 text-left border border-gray-300 rounded-lg shadow-sm bg-white',
          'focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500',
          'disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed',
          (startDate || endDate) ? 'text-gray-900' : 'text-gray-500'
        )}
      >
        <div className="flex items-center justify-between">
          <span className="truncate">{formatDateRange()}</span>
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
      </button>

      {isOpen && createPortal(dropdownContent, document.body)}
    </div>
  )
}

export default DateRangePicker
