import { useState } from 'react'
import Button from './Button'
import Modal from './Modal'
import Badge from './Badge'
import LoadingSpinner from './LoadingSpinner'

const DataExport = ({
  data = [],
  filename = 'export',
  columns = [],
  onExport,
  className,
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false)
  const [exportFormat, setExportFormat] = useState('csv')
  const [selectedColumns, setSelectedColumns] = useState(columns.map(col => col.key))
  const [exportOptions, setExportOptions] = useState({
    includeHeaders: true,
    dateFormat: 'YYYY-MM-DD',
    includeFilters: true,
    includeTimestamp: true
  })
  const [exporting, setExporting] = useState(false)

  const formatOptions = [
    {
      value: 'csv',
      label: 'CSV',
      description: 'Comma-separated values, compatible with Excel',
      icon: '📊'
    },
    {
      value: 'json',
      label: 'JSON',
      description: 'JavaScript Object Notation, for developers',
      icon: '🔧'
    },
    {
      value: 'xlsx',
      label: 'Excel',
      description: 'Microsoft Excel format with formatting',
      icon: '📈'
    },
    {
      value: 'pdf',
      label: 'PDF',
      description: 'Portable Document Format for reports',
      icon: '📄'
    }
  ]

  const handleColumnToggle = (columnKey) => {
    setSelectedColumns(prev => 
      prev.includes(columnKey)
        ? prev.filter(key => key !== columnKey)
        : [...prev, columnKey]
    )
  }

  const handleSelectAllColumns = () => {
    setSelectedColumns(
      selectedColumns.length === columns.length 
        ? [] 
        : columns.map(col => col.key)
    )
  }

  const handleExport = async () => {
    try {
      setExporting(true)
      
      const exportData = {
        data,
        format: exportFormat,
        columns: selectedColumns,
        options: exportOptions,
        filename
      }

      if (onExport) {
        await onExport(exportData)
      } else {
        // Default export logic
        await performExport(exportData)
      }
      
      setIsOpen(false)
    } catch (error) {
      console.error('Export failed:', error)
    } finally {
      setExporting(false)
    }
  }

  const performExport = async (exportData) => {
    const { data, format, columns: selectedCols, options } = exportData
    
    // Filter data to selected columns
    const filteredColumns = columns.filter(col => selectedCols.includes(col.key))
    const processedData = data.map(row => {
      const processedRow = {}
      filteredColumns.forEach(col => {
        let value = row[col.key]
        
        // Apply formatting based on column type
        if (col.type === 'date' && value) {
          value = new Date(value).toLocaleDateString()
        } else if (col.type === 'currency' && typeof value === 'number') {
          value = `$${value.toFixed(2)}`
        } else if (col.type === 'percentage' && typeof value === 'number') {
          value = `${(value * 100).toFixed(1)}%`
        }
        
        processedRow[col.header || col.key] = value
      })
      return processedRow
    })

    switch (format) {
      case 'csv':
        exportToCSV(processedData, `${filename}.csv`, options)
        break
      case 'json':
        exportToJSON(processedData, `${filename}.json`, options)
        break
      case 'xlsx':
        // Would require a library like xlsx or exceljs
        console.log('Excel export would require additional library')
        break
      case 'pdf':
        // Would require a library like jsPDF
        console.log('PDF export would require additional library')
        break
      default:
        exportToCSV(processedData, `${filename}.csv`, options)
    }
  }

  const exportToCSV = (data, filename, options) => {
    if (data.length === 0) return

    const headers = Object.keys(data[0])
    let csvContent = ''

    // Add timestamp if requested
    if (options.includeTimestamp) {
      csvContent += `# Exported on ${new Date().toLocaleString()}\n`
    }

    // Add headers if requested
    if (options.includeHeaders) {
      csvContent += headers.join(',') + '\n'
    }

    // Add data rows
    data.forEach(row => {
      const values = headers.map(header => {
        let value = row[header]
        // Escape commas and quotes in CSV
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          value = `"${value.replace(/"/g, '""')}"`
        }
        return value || ''
      })
      csvContent += values.join(',') + '\n'
    })

    downloadFile(csvContent, filename, 'text/csv')
  }

  const exportToJSON = (data, filename, options) => {
    const exportObject = {
      ...(options.includeTimestamp && { exportedAt: new Date().toISOString() }),
      ...(options.includeFilters && { appliedFilters: 'Would include filter state' }),
      data
    }

    const jsonContent = JSON.stringify(exportObject, null, 2)
    downloadFile(jsonContent, filename, 'application/json')
  }

  const downloadFile = (content, filename, mimeType) => {
    const blob = new Blob([content], { type: mimeType })
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  }

  const getPreviewData = () => {
    return data.slice(0, 3).map(row => {
      const previewRow = {}
      columns
        .filter(col => selectedColumns.includes(col.key))
        .forEach(col => {
          previewRow[col.header || col.key] = row[col.key]
        })
      return previewRow
    })
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setIsOpen(true)}
        disabled={disabled || data.length === 0}
        className={className}
      >
        <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        Export Data
        {data.length > 0 && (
          <Badge variant="default" size="sm" className="ml-2">
            {data.length}
          </Badge>
        )}
      </Button>

      <Modal
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        title="Export Data"
        size="lg"
      >
        <Modal.Body>
          <div className="space-y-6">
            {/* Format Selection */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-3">Export Format</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {formatOptions.map((format) => (
                  <label
                    key={format.value}
                    className={`relative flex cursor-pointer rounded-lg border p-4 focus:outline-none ${
                      exportFormat === format.value
                        ? 'border-primary-600 ring-2 ring-primary-600'
                        : 'border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="format"
                      value={format.value}
                      checked={exportFormat === format.value}
                      onChange={(e) => setExportFormat(e.target.value)}
                      className="sr-only"
                    />
                    <div className="flex items-center">
                      <span className="text-2xl mr-3">{format.icon}</span>
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {format.label}
                        </div>
                        <div className="text-sm text-gray-500">
                          {format.description}
                        </div>
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Column Selection */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-lg font-medium text-gray-900">Select Columns</h3>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleSelectAllColumns}
                >
                  {selectedColumns.length === columns.length ? 'Deselect All' : 'Select All'}
                </Button>
              </div>
              
              <div className="max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
                <div className="space-y-2">
                  {columns.map((column) => (
                    <label
                      key={column.key}
                      className="flex items-center space-x-3 cursor-pointer hover:bg-gray-50 p-2 rounded"
                    >
                      <input
                        type="checkbox"
                        checked={selectedColumns.includes(column.key)}
                        onChange={() => handleColumnToggle(column.key)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {column.header || column.key}
                        </div>
                        {column.description && (
                          <div className="text-xs text-gray-500">
                            {column.description}
                          </div>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </div>
              
              <div className="mt-2 text-sm text-gray-600">
                {selectedColumns.length} of {columns.length} columns selected
              </div>
            </div>

            {/* Export Options */}
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-3">Export Options</h3>
              <div className="space-y-3">
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={exportOptions.includeHeaders}
                    onChange={(e) => setExportOptions(prev => ({
                      ...prev,
                      includeHeaders: e.target.checked
                    }))}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-900">Include column headers</span>
                </label>
                
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={exportOptions.includeTimestamp}
                    onChange={(e) => setExportOptions(prev => ({
                      ...prev,
                      includeTimestamp: e.target.checked
                    }))}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-900">Include export timestamp</span>
                </label>
                
                <label className="flex items-center space-x-3">
                  <input
                    type="checkbox"
                    checked={exportOptions.includeFilters}
                    onChange={(e) => setExportOptions(prev => ({
                      ...prev,
                      includeFilters: e.target.checked
                    }))}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <span className="text-sm text-gray-900">Include applied filters info</span>
                </label>
              </div>
            </div>

            {/* Preview */}
            {selectedColumns.length > 0 && data.length > 0 && (
              <div>
                <h3 className="text-lg font-medium text-gray-900 mb-3">Preview</h3>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          {columns
                            .filter(col => selectedColumns.includes(col.key))
                            .map((column) => (
                              <th
                                key={column.key}
                                className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                              >
                                {column.header || column.key}
                              </th>
                            ))}
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {getPreviewData().map((row, index) => (
                          <tr key={index}>
                            {Object.entries(row).map(([key, value]) => (
                              <td key={key} className="px-4 py-2 text-sm text-gray-900">
                                {String(value || '')}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  {data.length > 3 && (
                    <div className="bg-gray-50 px-4 py-2 text-sm text-gray-500 text-center">
                      ... and {data.length - 3} more rows
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </Modal.Body>
        
        <Modal.Footer>
          <Button
            variant="outline"
            onClick={() => setIsOpen(false)}
            disabled={exporting}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleExport}
            disabled={selectedColumns.length === 0 || exporting}
            loading={exporting}
          >
            {exporting ? 'Exporting...' : `Export ${data.length} Records`}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}

export default DataExport
