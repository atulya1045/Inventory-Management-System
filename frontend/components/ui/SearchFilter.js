import { useState } from 'react'
import Input from './Input'
import Button from './Button'
import Badge from './Badge'

const SearchFilter = ({ 
  onSearch, 
  onFilter, 
  filters = [], 
  searchPlaceholder = "Search...",
  className = ""
}) => {
  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilters, setActiveFilters] = useState({})

  const handleSearch = (value) => {
    setSearchTerm(value)
    onSearch?.(value)
  }

  const handleFilterChange = (filterKey, value) => {
    const newFilters = { ...activeFilters, [filterKey]: value }
    setActiveFilters(newFilters)
    onFilter?.(newFilters)
  }

  const clearFilter = (filterKey) => {
    const newFilters = { ...activeFilters }
    delete newFilters[filterKey]
    setActiveFilters(newFilters)
    onFilter?.(newFilters)
  }

  const clearAllFilters = () => {
    setActiveFilters({})
    setSearchTerm('')
    onSearch?.('')
    onFilter?.({})
  }

  const activeFilterCount = Object.keys(activeFilters).length

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Search and Quick Actions */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            placeholder={searchPlaceholder}
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            leftIcon={
              <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            }
          />
        </div>
        
        {/* Filter Controls */}
        <div className="flex gap-2">
          {filters.map((filter) => (
            <div key={filter.key} className="min-w-0">
              {filter.type === 'select' && (
                <select
                  value={activeFilters[filter.key] || ''}
                  onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                  className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500 text-sm"
                >
                  <option value="">{filter.placeholder || `All ${filter.label}`}</option>
                  {filter.options?.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              )}
              
              {filter.type === 'date' && (
                <Input
                  type="date"
                  value={activeFilters[filter.key] || ''}
                  onChange={(e) => handleFilterChange(filter.key, e.target.value)}
                  className="text-sm"
                />
              )}
            </div>
          ))}
          
          {activeFilterCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={clearAllFilters}
            >
              Clear ({activeFilterCount})
            </Button>
          )}
        </div>
      </div>

      {/* Active Filters Display */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap gap-2">
          <span className="text-sm text-gray-500 self-center">Active filters:</span>
          {Object.entries(activeFilters).map(([key, value]) => {
            const filter = filters.find(f => f.key === key)
            const displayValue = filter?.options?.find(opt => opt.value === value)?.label || value
            
            return (
              <Badge
                key={key}
                variant="primary"
                className="cursor-pointer hover:bg-primary-200 transition-colors"
                onClick={() => clearFilter(key)}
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
    </div>
  )
}

export default SearchFilter
