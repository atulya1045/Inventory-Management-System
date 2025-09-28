import { useState, useEffect } from 'react'
import Head from 'next/head'
import Layout from '../components/Layout'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Table from '../components/ui/Table'
import Badge from '../components/ui/Badge'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import Alert from '../components/ui/Alert'
import Tabs from '../components/ui/Tabs'
import AdvancedFilter from '../components/ui/AdvancedFilter'
import { useFilters, useFilteredPagination } from '../hooks/useFilters'
import { api } from '../utils/api'

export default function Reports() {
  const [activeReport, setActiveReport] = useState('inventory')
  const [reportData, setReportData] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [reportSummary, setReportSummary] = useState(null)

  // Filter configurations for different report types
  const inventoryFilters = [
    {
      key: 'category',
      label: 'Category',
      type: 'multiselect',
      options: [
        { value: 'dairy', label: 'Dairy' },
        { value: 'fruits', label: 'Fruits' },
        { value: 'vegetables', label: 'Vegetables' },
        { value: 'meat', label: 'Meat' },
        { value: 'bakery', label: 'Bakery' },
        { value: 'beverages', label: 'Beverages' },
        { value: 'snacks', label: 'Snacks' }
      ]
    },
    {
      key: 'stock_status',
      label: 'Stock Status',
      type: 'select',
      options: [
        { value: 'in_stock', label: 'In Stock' },
        { value: 'low_stock', label: 'Low Stock' },
        { value: 'out_of_stock', label: 'Out of Stock' },
        { value: 'critical', label: 'Critical' }
      ]
    },
    {
      key: 'value_range',
      label: 'Inventory Value',
      type: 'range',
      min: 0,
      step: 100
    },
    {
      key: 'expiry_status',
      label: 'Expiry Status',
      type: 'select',
      options: [
        { value: 'expired', label: 'Expired' },
        { value: 'expiring_soon', label: 'Expiring Soon (7 days)' },
        { value: 'expiring_this_month', label: 'Expiring This Month' },
        { value: 'fresh', label: 'Fresh (>30 days)' }
      ]
    },
    {
      key: 'supplier',
      label: 'Supplier',
      type: 'text',
      placeholder: 'Filter by supplier name'
    }
  ]

  const salesFilters = [
    {
      key: 'date_range',
      label: 'Date Range',
      type: 'daterange'
    },
    {
      key: 'category',
      label: 'Product Category',
      type: 'multiselect',
      options: [
        { value: 'dairy', label: 'Dairy' },
        { value: 'fruits', label: 'Fruits' },
        { value: 'vegetables', label: 'Vegetables' },
        { value: 'meat', label: 'Meat' },
        { value: 'bakery', label: 'Bakery' }
      ]
    },
    {
      key: 'revenue_range',
      label: 'Revenue Range',
      type: 'range',
      min: 0,
      step: 50
    },
    {
      key: 'quantity_range',
      label: 'Quantity Sold',
      type: 'range',
      min: 0,
      step: 10
    },
    {
      key: 'is_discounted',
      label: 'Discounted Items',
      type: 'boolean'
    }
  ]

  const supplierFilters = [
    {
      key: 'status',
      label: 'Status',
      type: 'select',
      options: [
        { value: 'active', label: 'Active' },
        { value: 'inactive', label: 'Inactive' },
        { value: 'pending', label: 'Pending' }
      ]
    },
    {
      key: 'rating_range',
      label: 'Rating',
      type: 'range',
      min: 0,
      max: 5,
      step: 0.1
    },
    {
      key: 'order_value_range',
      label: 'Total Order Value',
      type: 'range',
      min: 0,
      step: 1000
    },
    {
      key: 'categories',
      label: 'Supply Categories',
      type: 'multiselect',
      options: [
        { value: 'dairy', label: 'Dairy' },
        { value: 'fruits', label: 'Fruits' },
        { value: 'vegetables', label: 'Vegetables' },
        { value: 'meat', label: 'Meat' },
        { value: 'bakery', label: 'Bakery' }
      ]
    }
  ]

  // Use filters hook
  const {
    data: filteredData,
    filters,
    searchTerm,
    stats,
    updateSearch,
    applyFilters,
    clearFilters,
    presetFilters
  } = useFilters(reportData)

  // Use pagination
  const pagination = useFilteredPagination(filteredData, 25)

  useEffect(() => {
    loadReportData()
  }, [activeReport])

  const loadReportData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      let response
      switch (activeReport) {
        case 'inventory':
          response = await api.getInventoryReport()
          break
        case 'sales':
          response = await api.getSalesReport()
          break
        case 'suppliers':
          response = await api.getSupplierReport()
          break
        case 'financial':
          response = await api.getFinancialReport()
          break
        default:
          response = await api.getInventoryReport()
      }
      
      if (response.success) {
        setReportData(response.report?.data || response.report?.products || response.report?.suppliers || [])
        setReportSummary(response.report?.summary || null)
      } else {
        setError(response.message || 'Failed to load report data')
      }
    } catch (error) {
      setError('Error loading report data')
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const exportReport = async (format = 'csv') => {
    try {
      const response = await api.exportReport(activeReport, format, filters)
      
      if (response.success) {
        // Create download link
        const blob = new Blob([response.data], { 
          type: format === 'csv' ? 'text/csv' : 'application/json' 
        })
        const url = window.URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = response.filename || `${activeReport}_report.${format}`
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        window.URL.revokeObjectURL(url)
      }
    } catch (error) {
      setError('Error exporting report')
      console.error('Export error:', error)
    }
  }

  const getFilterConfig = () => {
    switch (activeReport) {
      case 'inventory':
        return inventoryFilters
      case 'sales':
        return salesFilters
      case 'suppliers':
        return supplierFilters
      default:
        return []
    }
  }

  const getColumns = () => {
    switch (activeReport) {
      case 'inventory':
        return [
          {
            key: 'product_id',
            header: 'Product ID',
            sortable: true,
            render: (value) => (
              <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                {value}
              </span>
            )
          },
          {
            key: 'name',
            header: 'Product Name',
            sortable: true,
            render: (value, row) => (
              <div>
                <div className="font-medium text-gray-900">{value}</div>
                <div className="text-sm text-gray-500 capitalize">{row.category}</div>
              </div>
            )
          },
          {
            key: 'current_stock',
            header: 'Stock',
            sortable: true,
            render: (value, row) => (
              <div className="flex items-center space-x-2">
                <span className="font-medium">{value}</span>
                <Badge 
                  variant={value <= (row.reorder_level || 0) ? 'danger' : 'success'} 
                  size="sm"
                >
                  {value <= (row.reorder_level || 0) ? 'Low' : 'OK'}
                </Badge>
              </div>
            )
          },
          {
            key: 'total_inventory_value',
            header: 'Value',
            sortable: true,
            render: (value) => `$${(value || 0).toFixed(2)}`
          },
          {
            key: 'batches_count',
            header: 'Batches',
            sortable: true
          },
          {
            key: 'expiring_soon',
            header: 'Expiring Soon',
            render: (value) => (
              <Badge variant={value > 0 ? 'warning' : 'success'} size="sm">
                {value || 0}
              </Badge>
            )
          }
        ]

      case 'sales':
        return [
          {
            key: 'product_name',
            header: 'Product',
            sortable: true
          },
          {
            key: 'total_quantity',
            header: 'Qty Sold',
            sortable: true,
            render: (value) => value?.toLocaleString() || 0
          },
          {
            key: 'total_revenue',
            header: 'Revenue',
            sortable: true,
            render: (value) => `$${(value || 0).toFixed(2)}`
          },
          {
            key: 'average_price',
            header: 'Avg Price',
            sortable: true,
            render: (value) => `$${(value || 0).toFixed(2)}`
          },
          {
            key: 'sales_count',
            header: 'Transactions',
            sortable: true
          }
        ]

      case 'suppliers':
        return [
          {
            key: 'supplier_code',
            header: 'Code',
            render: (value) => (
              <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
                {value}
              </span>
            )
          },
          {
            key: 'name',
            header: 'Supplier Name',
            sortable: true
          },
          {
            key: 'total_orders',
            header: 'Orders',
            sortable: true
          },
          {
            key: 'total_order_value',
            header: 'Total Value',
            sortable: true,
            render: (value) => `$${(value || 0).toFixed(2)}`
          },
          {
            key: 'completion_rate',
            header: 'Completion Rate',
            sortable: true,
            render: (value) => (
              <div className="flex items-center space-x-2">
                <span>{(value || 0).toFixed(1)}%</span>
                <Badge 
                  variant={value >= 90 ? 'success' : value >= 70 ? 'warning' : 'danger'} 
                  size="sm"
                >
                  {value >= 90 ? 'Excellent' : value >= 70 ? 'Good' : 'Poor'}
                </Badge>
              </div>
            )
          },
          {
            key: 'rating',
            header: 'Rating',
            render: (value) => (
              <div className="flex items-center">
                <span className="mr-1">{(value || 0).toFixed(1)}</span>
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <svg
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.floor(value || 0) ? 'text-yellow-400' : 'text-gray-300'
                      }`}
                      fill="currentColor"
                      viewBox="0 0 20 20"
                    >
                      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                  ))}
                </div>
              </div>
            )
          }
        ]

      default:
        return []
    }
  }

  return (
    <>
      <Head>
        <title>Reports & Analytics - Smart Inventory System</title>
        <meta name="description" content="Comprehensive business reports and analytics" />
      </Head>

      <Layout>
        <div className="space-y-4 sm:space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Reports & Analytics</h1>
              <p className="mt-1 text-sm text-gray-600">
                Generate comprehensive business reports with advanced filtering
              </p>
            </div>
            <div className="mt-4 sm:mt-0 flex space-x-3">
              <Button
                variant="outline"
                onClick={() => exportReport('csv')}
                disabled={loading || filteredData.length === 0}
              >
                Export CSV
              </Button>
              <Button
                variant="primary"
                onClick={loadReportData}
                loading={loading}
              >
                Refresh
              </Button>
            </div>
          </div>

          {/* Report Summary */}
          {reportSummary && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(reportSummary).map(([key, value]) => (
                <Card key={key} className="text-center">
                  <div className="text-2xl font-bold text-gray-900">
                    {typeof value === 'number' ? value.toLocaleString() : value}
                  </div>
                  <div className="text-sm text-gray-500 capitalize">
                    {key.replace(/_/g, ' ')}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {/* Error Alert */}
          {error && (
            <Alert variant="danger" title="Error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          {/* Report Tabs */}
          <Tabs 
            defaultTab="inventory" 
            variant="pills"
            onChange={setActiveReport}
          >
            <Tabs.Item 
              id="inventory" 
              label="Inventory Report" 
              shortLabel="Inventory"
              icon="📦"
            >
              <div className="space-y-4">
                {/* Filters */}
                <AdvancedFilter
                  filters={inventoryFilters}
                  onApplyFilters={applyFilters}
                  onClearFilters={clearFilters}
                />

                {/* Quick Filter Presets */}
                <Card>
                  <div className="flex flex-wrap gap-2">
                    <span className="text-sm text-gray-500 self-center">Quick filters:</span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={presetFilters.lowStock}
                    >
                      Low Stock
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={presetFilters.expiringSoon}
                    >
                      Expiring Soon
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={presetFilters.outOfStock}
                    >
                      Out of Stock
                    </Button>
                  </div>
                </Card>

                {/* Results Summary */}
                <Card>
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span>
                      Showing {pagination.startIndex}-{pagination.endIndex} of {stats.filtered} items
                      {stats.filtered !== stats.total && ` (filtered from ${stats.total} total)`}
                    </span>
                    <span>
                      {stats.activeFilters > 0 && `${stats.activeFilters} filters active`}
                    </span>
                  </div>
                </Card>

                {/* Data Table */}
                <Table
                  columns={getColumns()}
                  data={pagination.data}
                  loading={loading}
                  sortable={true}
                  pagination={{
                    current_page: pagination.currentPage,
                    total_pages: pagination.totalPages,
                    total_count: pagination.totalItems,
                    has_next: pagination.hasNext,
                    has_prev: pagination.hasPrev,
                    onPageChange: pagination.goToPage,
                    per_page: pagination.itemsPerPage
                  }}
                />
              </div>
            </Tabs.Item>

            <Tabs.Item 
              id="sales" 
              label="Sales Report" 
              shortLabel="Sales"
              icon="💰"
            >
              <div className="space-y-4">
                <AdvancedFilter
                  filters={salesFilters}
                  onApplyFilters={applyFilters}
                  onClearFilters={clearFilters}
                />

                <Table
                  columns={getColumns()}
                  data={pagination.data}
                  loading={loading}
                  sortable={true}
                  pagination={{
                    current_page: pagination.currentPage,
                    total_pages: pagination.totalPages,
                    total_count: pagination.totalItems,
                    has_next: pagination.hasNext,
                    has_prev: pagination.hasPrev,
                    onPageChange: pagination.goToPage,
                    per_page: pagination.itemsPerPage
                  }}
                />
              </div>
            </Tabs.Item>

            <Tabs.Item 
              id="suppliers" 
              label="Supplier Report" 
              shortLabel="Suppliers"
              icon="🏢"
            >
              <div className="space-y-4">
                <AdvancedFilter
                  filters={supplierFilters}
                  onApplyFilters={applyFilters}
                  onClearFilters={clearFilters}
                />

                <Table
                  columns={getColumns()}
                  data={pagination.data}
                  loading={loading}
                  sortable={true}
                  pagination={{
                    current_page: pagination.currentPage,
                    total_pages: pagination.totalPages,
                    total_count: pagination.totalItems,
                    has_next: pagination.hasNext,
                    has_prev: pagination.hasPrev,
                    onPageChange: pagination.goToPage,
                    per_page: pagination.itemsPerPage
                  }}
                />
              </div>
            </Tabs.Item>

            <Tabs.Item 
              id="financial" 
              label="Financial Report" 
              shortLabel="Financial"
              icon="📊"
            >
              <div className="space-y-4">
                <Card>
                  <div className="text-center py-12">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Financial Analytics</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Comprehensive financial reports with profit/loss analysis
                    </p>
                    <div className="mt-6">
                      <Button variant="primary" onClick={loadReportData}>
                        Generate Financial Report
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            </Tabs.Item>
          </Tabs>
        </div>
      </Layout>
    </>
  )
}
