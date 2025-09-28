import { useState, useEffect } from 'react'
import Head from 'next/head'
import Layout from '../components/Layout'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Table from '../components/ui/Table'
import Modal from '../components/ui/Modal'
import Badge from '../components/ui/Badge'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import Alert from '../components/ui/Alert'
import AdvancedFilter from '../components/ui/AdvancedFilter'
import DateRangePicker from '../components/ui/DateRangePicker'
import MultiSelect from '../components/ui/MultiSelect'
import { useFilters, useFilteredPagination } from '../hooks/useFilters'
import { api } from '../utils/api'

export default function PurchaseOrders() {
  const [purchaseOrders, setPurchaseOrders] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [selectedPO, setSelectedPO] = useState(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)

  const [newPO, setNewPO] = useState({
    supplier_id: '',
    items: [{ product_id: '', quantity: '', unit_price: '', notes: '' }],
    expected_delivery_date: '',
    notes: '',
    priority: 'medium'
  })

  // Filter configurations
  const filterConfig = [
    {
      key: 'status',
      label: 'Status',
      type: 'multiselect',
      options: [
        { value: 'draft', label: 'Draft', count: 0 },
        { value: 'pending_approval', label: 'Pending Approval', count: 0 },
        { value: 'approved', label: 'Approved', count: 0 },
        { value: 'sent', label: 'Sent', count: 0 },
        { value: 'received', label: 'Received', count: 0 },
        { value: 'completed', label: 'Completed', count: 0 },
        { value: 'cancelled', label: 'Cancelled', count: 0 }
      ]
    },
    {
      key: 'supplier_id',
      label: 'Supplier',
      type: 'multiselect',
      options: suppliers.map(supplier => ({
        value: supplier._id,
        label: supplier.name,
        description: supplier.supplier_code
      }))
    },
    {
      key: 'priority',
      label: 'Priority',
      type: 'select',
      options: [
        { value: 'low', label: 'Low' },
        { value: 'medium', label: 'Medium' },
        { value: 'high', label: 'High' },
        { value: 'urgent', label: 'Urgent' }
      ]
    },
    {
      key: 'date_range',
      label: 'Created Date Range',
      type: 'daterange'
    },
    {
      key: 'delivery_date_range',
      label: 'Expected Delivery Range',
      type: 'daterange'
    },
    {
      key: 'amount_range',
      label: 'Order Amount',
      type: 'range',
      min: 0,
      step: 100
    },
    {
      key: 'has_overdue_delivery',
      label: 'Overdue Delivery',
      type: 'boolean'
    }
  ]

  // Use filters hook
  const {
    data: filteredPOs,
    filters,
    stats,
    applyFilters,
    clearFilters,
    presetFilters
  } = useFilters(purchaseOrders)

  // Use pagination
  const pagination = useFilteredPagination(filteredPOs, 20)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const [posRes, suppliersRes, productsRes] = await Promise.all([
        api.getPurchaseOrders(),
        api.getSuppliers(),
        api.getProducts()
      ])
      
      if (posRes.success) {
        setPurchaseOrders(posRes.purchase_orders || [])
      }
      
      if (suppliersRes.success) {
        setSuppliers(suppliersRes.suppliers || [])
      }
      
      if (productsRes.success) {
        setProducts(productsRes.products || [])
      }
      
    } catch (error) {
      setError('Error loading purchase orders')
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreatePO = async () => {
    try {
      const response = await api.createPurchaseOrder(newPO)
      
      if (response.success) {
        setShowCreateModal(false)
        setNewPO({
          supplier_id: '',
          items: [{ product_id: '', quantity: '', unit_price: '', notes: '' }],
          expected_delivery_date: '',
          notes: '',
          priority: 'medium'
        })
        loadData()
      } else {
        setError(response.message || 'Failed to create purchase order')
      }
    } catch (error) {
      setError('Error creating purchase order')
      console.error('Error:', error)
    }
  }

  const handleStatusChange = async (poId, newStatus) => {
    try {
      const response = await api.updatePOStatus(poId, newStatus)
      
      if (response.success) {
        loadData()
      } else {
        setError(response.message || 'Failed to update status')
      }
    } catch (error) {
      setError('Error updating status')
      console.error('Error:', error)
    }
  }

  const addPOItem = () => {
    setNewPO(prev => ({
      ...prev,
      items: [...prev.items, { product_id: '', quantity: '', unit_price: '', notes: '' }]
    }))
  }

  const removePOItem = (index) => {
    setNewPO(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }))
  }

  const updatePOItem = (index, field, value) => {
    setNewPO(prev => ({
      ...prev,
      items: prev.items.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }))
  }

  const getStatusBadge = (status) => {
    const statusConfig = {
      draft: { variant: 'default', label: 'Draft' },
      pending_approval: { variant: 'warning', label: 'Pending Approval' },
      approved: { variant: 'info', label: 'Approved' },
      sent: { variant: 'primary', label: 'Sent' },
      received: { variant: 'success', label: 'Received' },
      completed: { variant: 'success', label: 'Completed' },
      cancelled: { variant: 'danger', label: 'Cancelled' }
    }
    
    const config = statusConfig[status] || statusConfig.draft
    return <Badge variant={config.variant} size="sm">{config.label}</Badge>
  }

  const getPriorityBadge = (priority) => {
    const priorityConfig = {
      low: { variant: 'default', label: 'Low' },
      medium: { variant: 'info', label: 'Medium' },
      high: { variant: 'warning', label: 'High' },
      urgent: { variant: 'danger', label: 'Urgent' }
    }
    
    const config = priorityConfig[priority] || priorityConfig.medium
    return <Badge variant={config.variant} size="sm">{config.label}</Badge>
  }

  const columns = [
    {
      key: 'po_number',
      header: 'PO Number',
      sortable: true,
      render: (value, row) => (
        <div>
          <button
            onClick={() => {
              setSelectedPO(row)
              setShowDetailsModal(true)
            }}
            className="font-mono text-sm bg-gray-100 px-2 py-1 rounded hover:bg-gray-200 transition-colors"
          >
            {value}
          </button>
          <div className="text-xs text-gray-500 mt-1">
            {new Date(row.created_at).toLocaleDateString()}
          </div>
        </div>
      )
    },
    {
      key: 'supplier_name',
      header: 'Supplier',
      sortable: true,
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">{row.supplier_contact}</div>
        </div>
      )
    },
    {
      key: 'total_amount',
      header: 'Amount',
      sortable: true,
      render: (value) => (
        <div className="font-medium">
          ${(value || 0).toFixed(2)}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => getStatusBadge(value)
    },
    {
      key: 'priority',
      header: 'Priority',
      render: (value) => getPriorityBadge(value)
    },
    {
      key: 'expected_delivery_date',
      header: 'Expected Delivery',
      sortable: true,
      render: (value) => {
        if (!value) return 'Not set'
        
        const deliveryDate = new Date(value)
        const today = new Date()
        const isOverdue = deliveryDate < today
        
        return (
          <div className={isOverdue ? 'text-red-600' : 'text-gray-900'}>
            {deliveryDate.toLocaleDateString()}
            {isOverdue && (
              <div className="text-xs text-red-500">Overdue</div>
            )}
          </div>
        )
      }
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_, row) => (
        <div className="flex space-x-2">
          {row.status === 'draft' && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleStatusChange(row._id, 'pending_approval')}
            >
              Submit
            </Button>
          )}
          {row.status === 'pending_approval' && (
            <Button
              size="sm"
              variant="primary"
              onClick={() => handleStatusChange(row._id, 'approved')}
            >
              Approve
            </Button>
          )}
          {row.status === 'approved' && (
            <Button
              size="sm"
              variant="success"
              onClick={() => handleStatusChange(row._id, 'sent')}
            >
              Send
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSelectedPO(row)
              setShowDetailsModal(true)
            }}
          >
            View
          </Button>
        </div>
      )
    }
  ]

  return (
    <>
      <Head>
        <title>Purchase Orders - Smart Inventory System</title>
        <meta name="description" content="Manage purchase orders and supplier relationships" />
      </Head>

      <Layout>
        <div className="space-y-4 sm:space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Purchase Orders</h1>
              <p className="mt-1 text-sm text-gray-600">
                Create and manage purchase orders with suppliers
              </p>
            </div>
            <div className="mt-4 sm:mt-0">
              <Button
                variant="primary"
                onClick={() => setShowCreateModal(true)}
              >
                Create Purchase Order
              </Button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {purchaseOrders.filter(po => po.status === 'pending_approval').length}
                </div>
                <div className="text-sm text-gray-500">Pending Approval</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {purchaseOrders.filter(po => po.status === 'approved').length}
                </div>
                <div className="text-sm text-gray-500">Approved</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-900">
                  {purchaseOrders.filter(po => po.status === 'sent').length}
                </div>
                <div className="text-sm text-gray-500">Sent to Suppliers</div>
              </div>
            </Card>
            <Card>
              <div className="text-center">
                <div className="text-2xl font-bold text-primary-600">
                  ${purchaseOrders.reduce((sum, po) => sum + (po.total_amount || 0), 0).toFixed(0)}
                </div>
                <div className="text-sm text-gray-500">Total Value</div>
              </div>
            </Card>
          </div>

          {/* Error Alert */}
          {error && (
            <Alert variant="danger" title="Error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          {/* Filters */}
          <AdvancedFilter
            filters={filterConfig}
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
                onClick={() => applyFilters({ status: ['pending_approval'] })}
              >
                Pending Approval
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => applyFilters({ status: ['approved'] })}
              >
                Approved
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => applyFilters({ has_overdue_delivery: 'true' })}
              >
                Overdue
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => applyFilters({ priority: ['high', 'urgent'] })}
              >
                High Priority
              </Button>
            </div>
          </Card>

          {/* Results Summary */}
          <Card>
            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>
                Showing {pagination.startIndex}-{pagination.endIndex} of {stats.filtered} orders
                {stats.filtered !== stats.total && ` (filtered from ${stats.total} total)`}
              </span>
              <span>
                {stats.activeFilters > 0 && `${stats.activeFilters} filters active`}
              </span>
            </div>
          </Card>

          {/* Purchase Orders Table */}
          <Table
            columns={columns}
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

        {/* Create PO Modal */}
        <Modal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          title="Create Purchase Order"
          size="xl"
        >
          <Modal.Body>
            <div className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Supplier *
                  </label>
                  <select
                    value={newPO.supplier_id}
                    onChange={(e) => setNewPO({...newPO, supplier_id: e.target.value})}
                    className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  >
                    <option value="">Select a supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier._id} value={supplier._id}>
                        {supplier.name} ({supplier.supplier_code})
                      </option>
                    ))}
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={newPO.priority}
                    onChange={(e) => setNewPO({...newPO, priority: e.target.value})}
                    className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Expected Delivery Date
                  </label>
                  <input
                    type="date"
                    value={newPO.expected_delivery_date}
                    onChange={(e) => setNewPO({...newPO, expected_delivery_date: e.target.value})}
                    className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  />
                </div>
              </div>

              {/* Items */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900">Items</h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={addPOItem}
                  >
                    Add Item
                  </Button>
                </div>
                
                <div className="space-y-4">
                  {newPO.items.map((item, index) => (
                    <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 border border-gray-200 rounded-lg">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Product
                        </label>
                        <select
                          value={item.product_id}
                          onChange={(e) => updatePOItem(index, 'product_id', e.target.value)}
                          className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                        >
                          <option value="">Select product</option>
                          {products.map((product) => (
                            <option key={product.product_id} value={product.product_id}>
                              {product.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Quantity
                        </label>
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updatePOItem(index, 'quantity', e.target.value)}
                          className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                          placeholder="0"
                        />
                      </div>
                      
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Unit Price
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          value={item.unit_price}
                          onChange={(e) => updatePOItem(index, 'unit_price', e.target.value)}
                          className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                          placeholder="0.00"
                        />
                      </div>
                      
                      <div className="flex items-end">
                        {newPO.items.length > 1 && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => removePOItem(index)}
                            className="w-full"
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={newPO.notes}
                  onChange={(e) => setNewPO({...newPO, notes: e.target.value})}
                  rows={3}
                  className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  placeholder="Additional notes or instructions..."
                />
              </div>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline"
              onClick={() => setShowCreateModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleCreatePO}
            >
              Create Purchase Order
            </Button>
          </Modal.Footer>
        </Modal>

        {/* PO Details Modal */}
        <Modal
          isOpen={showDetailsModal}
          onClose={() => setShowDetailsModal(false)}
          title={`Purchase Order ${selectedPO?.po_number}`}
          size="lg"
        >
          {selectedPO && (
            <Modal.Body>
              <div className="space-y-6">
                {/* Header Info */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-medium text-gray-900">Supplier</h4>
                    <p className="text-gray-600">{selectedPO.supplier_name}</p>
                    <p className="text-sm text-gray-500">{selectedPO.supplier_contact}</p>
                  </div>
                  <div>
                    <h4 className="font-medium text-gray-900">Status</h4>
                    <div className="mt-1">
                      {getStatusBadge(selectedPO.status)}
                      {getPriorityBadge(selectedPO.priority)}
                    </div>
                  </div>
                </div>

                {/* Items */}
                <div>
                  <h4 className="font-medium text-gray-900 mb-3">Items</h4>
                  <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Unit Price</th>
                          <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Total</th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {selectedPO.items?.map((item, index) => (
                          <tr key={index}>
                            <td className="px-4 py-2 text-sm text-gray-900">{item.product_name}</td>
                            <td className="px-4 py-2 text-sm text-gray-900">{item.quantity}</td>
                            <td className="px-4 py-2 text-sm text-gray-900">${item.unit_price?.toFixed(2)}</td>
                            <td className="px-4 py-2 text-sm text-gray-900">${item.line_total?.toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Totals */}
                <div className="border-t pt-4">
                  <div className="flex justify-end">
                    <div className="w-64">
                      <div className="flex justify-between py-1">
                        <span className="text-gray-600">Subtotal:</span>
                        <span className="font-medium">${selectedPO.subtotal?.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-gray-600">Tax:</span>
                        <span className="font-medium">${selectedPO.tax_amount?.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between py-1 border-t font-bold">
                        <span>Total:</span>
                        <span>${selectedPO.total_amount?.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Modal.Body>
          )}
        </Modal>
      </Layout>
    </>
  )
}
