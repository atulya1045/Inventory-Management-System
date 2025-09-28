import { useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import Button from './Button'
import Input from './Input'
import Badge from './Badge'
import Card from './Card'
import clsx from 'clsx'

const AdvancedFilter = ({
  filters = [],
  onApplyFilters,
  onClearFilters,
  className,
  defaultOpen = false
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const [filterValues, setFilterValues] = useState({})
  const [tempValues, setTempValues] = useState({})

  useEffect(() => {
    setTempValues(filterValues)
  }, [filterValues, isOpen])

  const handleFilterChange = (filterKey, value) => {
    setTempValues(prev => ({
      ...prev,
      [filterKey]: value
    }))
  }

  const handleApply = () => {
    setFilterValues(tempValues)
    onApplyFilters?.(tempValues)
    setIsOpen(false)
  }

  const handleClear = () => {
    const clearedValues = {}
    setFilterValues(clearedValues)
    setTempValues(clearedValues)
    onClearFilters?.()
  }

  const handleReset = () => {
    setTempValues(filterValues)
  }

  const activeFilterCount = Object.keys(filterValues).filter(key => 
    filterValues[key] && filterValues[key] !== ''
  ).length

  const renderFilterInput = (filter) => {
    const value = tempValues[filter.key] || ''

    switch (filter.type) {
      case 'text':
        return (
          <Input
            placeholder={filter.placeholder}
            value={value}
            onChange={(e) => handleFilterChange(filter.key, e.target.value)}
          />
        )

      case 'select':
        return (
          <select
            value={value}
            onChange={(e) => handleFilterChange(filter.key, e.target.value)}
            className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
          >
            <option value="">{filter.placeholder || `All ${filter.label}`}</option>
            {filter.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        )

      case 'multiselect':
        const selectedValues = Array.isArray(value) ? value : []
        return (
          <div className="space-y-2">
            <div className="max-h-32 overflow-y-auto border border-gray-300 rounded-lg p-2">
              {filter.options?.map((option) => (
                <label key={option.value} className="flex items-center space-x-2 py-1">
                  <input
                    type="checkbox"
                    checked={selectedValues.includes(option.value)}
                    onChange={(e) => {
                      const newValues = e.target.checked
                        ? [...selectedValues, option.value]
                        : selectedValues.filter(v => v !== option.value)
                      handleFilterChange(filter.key, newValues)
                    }}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm">{option.label}</span>
                </label>
              ))}
            </div>
            {selectedValues.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {selectedValues.map(val => {
                  const option = filter.options?.find(opt => opt.value === val)
                  return (
                    <Badge
                      key={val}
                      variant="primary"
                      size="sm"
                      className="cursor-pointer"
                      onClick={() => {
                        const newValues = selectedValues.filter(v => v !== val)
                        handleFilterChange(filter.key, newValues)
                      }}
                    >
                      {option?.label || val}
                      <svg className="ml-1 h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </Badge>
                  )
                })}
              </div>
            )}
          </div>
        )

      case 'date':
        return (
          <Input
            type="date"
            value={value}
            onChange={(e) => handleFilterChange(filter.key, e.target.value)}
          />
        )

      case 'daterange':
        const [startDate, endDate] = Array.isArray(value) ? value : ['', '']
        return (
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="date"
              placeholder="Start date"
              value={startDate}
              onChange={(e) => handleFilterChange(filter.key, [e.target.value, endDate])}
            />
            <Input
              type="date"
              placeholder="End date"
              value={endDate}
              onChange={(e) => handleFilterChange(filter.key, [startDate, e.target.value])}
            />
          </div>
        )

      case 'number':
        return (
          <Input
            type="number"
            placeholder={filter.placeholder}
            value={value}
            onChange={(e) => handleFilterChange(filter.key, e.target.value)}
            min={filter.min}
            max={filter.max}
            step={filter.step}
          />
        )

      case 'range':
        const [minVal, maxVal] = Array.isArray(value) ? value : ['', '']
        return (
          <div className="grid grid-cols-2 gap-2">
            <Input
              type="number"
              placeholder={`Min ${filter.label.toLowerCase()}`}
              value={minVal}
              onChange={(e) => handleFilterChange(filter.key, [e.target.value, maxVal])}
              min={filter.min}
              max={filter.max}
              step={filter.step}
            />
            <Input
              type="number"
              placeholder={`Max ${filter.label.toLowerCase()}`}
              value={maxVal}
              onChange={(e) => handleFilterChange(filter.key, [minVal, e.target.value])}
              min={filter.min}
              max={filter.max}
              step={filter.step}
            />
          </div>
        )

      case 'boolean':
        return (
          <div className="flex items-center space-x-4">
            <label className="flex items-center space-x-2">
              <input
                type="radio"
                name={filter.key}
                value=""
                checked={value === ''}
                onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                className="text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm">All</span>
            </label>
            <label className="flex items-center space-x-2">
              <input
                type="radio"
                name={filter.key}
                value="true"
                checked={value === 'true'}
                onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                className="text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm">Yes</span>
            </label>
            <label className="flex items-center space-x-2">
              <input
                type="radio"
                name={filter.key}
                value="false"
                checked={value === 'false'}
                onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                className="text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm">No</span>
            </label>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className={className}>
      {/* Filter Toggle Button */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setIsOpen(!isOpen)}
          className="relative"
        >
          <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          Advanced Filters
          {activeFilterCount > 0 && (
            <Badge variant="primary" size="sm" className="ml-2">
              {activeFilterCount}
            </Badge>
          )}
        </Button>

        {activeFilterCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleClear}
          >
            Clear All
          </Button>
        )}
      </div>

      {/* Active Filters Display */}
      {activeFilterCount > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          <span className="text-sm text-gray-500 self-center">Active:</span>
          {Object.entries(filterValues).map(([key, value]) => {
            if (!value || value === '') return null
            
            const filter = filters.find(f => f.key === key)
            let displayValue = value

            if (filter?.type === 'select') {
              const option = filter.options?.find(opt => opt.value === value)
              displayValue = option?.label || value
            } else if (filter?.type === 'multiselect' && Array.isArray(value)) {
              displayValue = `${value.length} selected`
            } else if (filter?.type === 'daterange' && Array.isArray(value)) {
              displayValue = `${value[0]} - ${value[1]}`
            } else if (filter?.type === 'range' && Array.isArray(value)) {
              displayValue = `${value[0]} - ${value[1]}`
            }

            return (
              <Badge
                key={key}
                variant="primary"
                size="sm"
                className="cursor-pointer hover:bg-primary-200"
                onClick={() => {
                  const newValues = { ...filterValues }
                  delete newValues[key]
                  setFilterValues(newValues)
                  onApplyFilters?.(newValues)
                }}
              >
                {filter?.label}: {displayValue}
                <svg className="ml-1 h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Badge>
            )
          })}
        </div>
      )}

      {/* Filter Panel */}
      {isOpen && (
        <div className="mt-4">
          <Card>
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium text-gray-900">Filter Options</h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filters.map((filter) => (
                  <div key={filter.key} className="space-y-2">
                    <label className="block text-sm font-medium text-gray-700">
                      {filter.label}
                      {filter.required && <span className="text-red-500 ml-1">*</span>}
                    </label>
                    {renderFilterInput(filter)}
                    {filter.description && (
                      <p className="text-xs text-gray-500">{filter.description}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-gray-200">
                <Button
                  variant="outline"
                  onClick={handleReset}
                >
                  Reset
                </Button>
                <Button
                  variant="outline"
                  onClick={handleClear}
                >
                  Clear All
                </Button>
                <Button
                  variant="primary"
                  onClick={handleApply}
                >
                  Apply Filters
                </Button>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}

export default AdvancedFilter
