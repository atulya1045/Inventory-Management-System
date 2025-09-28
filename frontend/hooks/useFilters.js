import { useState, useCallback, useMemo } from 'react'

export const useFilters = (data = [], initialFilters = {}) => {
  const [filters, setFilters] = useState(initialFilters)
  const [searchTerm, setSearchTerm] = useState('')
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' })

  // Apply search filter
  const searchFilteredData = useMemo(() => {
    if (!searchTerm) return data
    
    return data.filter(item => {
      const searchableFields = Object.values(item).join(' ').toLowerCase()
      return searchableFields.includes(searchTerm.toLowerCase())
    })
  }, [data, searchTerm])

  // Apply filters
  const filteredData = useMemo(() => {
    let result = searchFilteredData

    Object.entries(filters).forEach(([key, value]) => {
      if (!value || value === '') return

      result = result.filter(item => {
        const itemValue = getNestedValue(item, key)
        
        if (Array.isArray(value)) {
          // Handle array filters (multiselect, range, daterange)
          if (value.length === 0) return true
          
          // For multiselect
          if (typeof value[0] === 'string' && !value[0].match(/^\d{4}-\d{2}-\d{2}$/)) {
            return value.includes(itemValue)
          }
          
          // For range filters (numeric or date)
          const [min, max] = value
          if (min && max) {
            if (typeof itemValue === 'number') {
              return itemValue >= parseFloat(min) && itemValue <= parseFloat(max)
            } else if (itemValue instanceof Date || typeof itemValue === 'string') {
              const itemDate = new Date(itemValue)
              const minDate = new Date(min)
              const maxDate = new Date(max)
              return itemDate >= minDate && itemDate <= maxDate
            }
          } else if (min) {
            return typeof itemValue === 'number' 
              ? itemValue >= parseFloat(min)
              : new Date(itemValue) >= new Date(min)
          } else if (max) {
            return typeof itemValue === 'number'
              ? itemValue <= parseFloat(max)
              : new Date(itemValue) <= new Date(max)
          }
        } else if (typeof value === 'boolean' || value === 'true' || value === 'false') {
          // Handle boolean filters
          const boolValue = value === true || value === 'true'
          return Boolean(itemValue) === boolValue
        } else {
          // Handle string/exact match filters
          return String(itemValue).toLowerCase().includes(String(value).toLowerCase())
        }
        
        return true
      })
    })

    return result
  }, [searchFilteredData, filters])

  // Apply sorting
  const sortedData = useMemo(() => {
    if (!sortConfig.key) return filteredData

    return [...filteredData].sort((a, b) => {
      const aValue = getNestedValue(a, sortConfig.key)
      const bValue = getNestedValue(b, sortConfig.key)

      if (aValue === null || aValue === undefined) return 1
      if (bValue === null || bValue === undefined) return -1

      let comparison = 0
      
      if (typeof aValue === 'number' && typeof bValue === 'number') {
        comparison = aValue - bValue
      } else if (aValue instanceof Date && bValue instanceof Date) {
        comparison = aValue.getTime() - bValue.getTime()
      } else {
        comparison = String(aValue).localeCompare(String(bValue))
      }

      return sortConfig.direction === 'desc' ? -comparison : comparison
    })
  }, [filteredData, sortConfig])

  // Helper function to get nested object values
  const getNestedValue = (obj, path) => {
    return path.split('.').reduce((current, key) => current?.[key], obj)
  }

  // Filter management functions
  const updateFilter = useCallback((key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value
    }))
  }, [])

  const removeFilter = useCallback((key) => {
    setFilters(prev => {
      const newFilters = { ...prev }
      delete newFilters[key]
      return newFilters
    })
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({})
    setSearchTerm('')
  }, [])

  const applyFilters = useCallback((newFilters) => {
    setFilters(newFilters)
  }, [])

  // Search management
  const updateSearch = useCallback((term) => {
    setSearchTerm(term)
  }, [])

  // Sort management
  const updateSort = useCallback((key, direction) => {
    setSortConfig({ key, direction })
  }, [])

  const toggleSort = useCallback((key) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }))
  }, [])

  // Statistics
  const stats = useMemo(() => ({
    total: data.length,
    filtered: sortedData.length,
    activeFilters: Object.keys(filters).filter(key => filters[key] && filters[key] !== '').length,
    hasSearch: Boolean(searchTerm)
  }), [data.length, sortedData.length, filters, searchTerm])

  // Preset filters for common use cases
  const presetFilters = {
    // Inventory specific presets
    lowStock: () => updateFilter('stock_status', 'low'),
    outOfStock: () => updateFilter('stock_status', 'out_of_stock'),
    expiringSoon: () => updateFilter('expiry_status', 'expiring_soon'),
    expired: () => updateFilter('expiry_status', 'expired'),
    
    // Date presets
    today: () => updateFilter('date', new Date().toISOString().split('T')[0]),
    thisWeek: () => {
      const today = new Date()
      const weekStart = new Date(today.setDate(today.getDate() - today.getDay()))
      const weekEnd = new Date(today.setDate(today.getDate() - today.getDay() + 6))
      updateFilter('date_range', [
        weekStart.toISOString().split('T')[0],
        weekEnd.toISOString().split('T')[0]
      ])
    },
    thisMonth: () => {
      const today = new Date()
      const monthStart = new Date(today.getFullYear(), today.getMonth(), 1)
      const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0)
      updateFilter('date_range', [
        monthStart.toISOString().split('T')[0],
        monthEnd.toISOString().split('T')[0]
      ])
    }
  }

  return {
    // Data
    data: sortedData,
    originalData: data,
    
    // State
    filters,
    searchTerm,
    sortConfig,
    stats,
    
    // Actions
    updateFilter,
    removeFilter,
    clearFilters,
    applyFilters,
    updateSearch,
    updateSort,
    toggleSort,
    presetFilters,
    
    // Utilities
    getNestedValue
  }
}

// Custom hook for pagination with filters
export const useFilteredPagination = (data = [], itemsPerPage = 20) => {
  const [currentPage, setCurrentPage] = useState(1)
  
  const totalPages = Math.ceil(data.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const paginatedData = data.slice(startIndex, endIndex)
  
  const goToPage = useCallback((page) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }, [totalPages])
  
  const nextPage = useCallback(() => {
    goToPage(currentPage + 1)
  }, [currentPage, goToPage])
  
  const prevPage = useCallback(() => {
    goToPage(currentPage - 1)
  }, [currentPage, goToPage])
  
  // Reset to first page when data changes
  useState(() => {
    setCurrentPage(1)
  }, [data.length])
  
  return {
    data: paginatedData,
    currentPage,
    totalPages,
    totalItems: data.length,
    itemsPerPage,
    hasNext: currentPage < totalPages,
    hasPrev: currentPage > 1,
    goToPage,
    nextPage,
    prevPage,
    startIndex: startIndex + 1,
    endIndex: Math.min(endIndex, data.length)
  }
}

export default useFilters
