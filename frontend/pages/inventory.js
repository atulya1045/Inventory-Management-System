import { useState, useEffect } from 'react'
import Head from 'next/head'
import Layout from '../components/Layout'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import Input from '../components/ui/Input'
import Table from '../components/ui/Table'
import Modal from '../components/ui/Modal'
import Badge from '../components/ui/Badge'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import Alert from '../components/ui/Alert'
import Tabs from '../components/ui/Tabs'
import SearchFilter from '../components/ui/SearchFilter'
import { api } from '../utils/api'

export default function Inventory() {
  const [inventory, setInventory] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [showAddStockModal, setShowAddStockModal] = useState(false)
  const [showAdjustModal, setShowAdjustModal] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  
  const [filters, setFilters] = useState({})
  const [searchTerm, setSearchTerm] = useState('')
  
  const [newStock, setNewStock] = useState({
    product_id: '',
    quantity: '',
    batch_id: '',
    expiry_date: '',
    cost_per_unit: '',
    supplier: '',
    location: ''
  })

  const [adjustment, setAdjustment] = useState({
    product_id: '',
    new_quantity: '',
    reason: ''
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Load products and inventory data
      const [productsRes, inventoryRes] = await Promise.all([
        api.getProducts(),
        api.getInventory()
      ])
      
      if (productsRes.success) {
        setProducts(productsRes.products || [])
      }
      
      if (inventoryRes.success) {
        setInventory(inventoryRes.inventory || [])
      }
      
    } catch (error) {
      setError('Error loading inventory data')
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddStock = async () => {
    try {
      const response = await api.addStock(newStock)
      
      if (response.success) {
        setShowAddStockModal(false)
        setNewStock({
          product_id: '',
          quantity: '',
          batch_id: '',
          expiry_date: '',
          cost_per_unit: '',
          supplier: '',
          location: ''
        })
        loadData()
      } else {
        setError(response.message || 'Failed to add stock')
      }
    } catch (error) {
      setError('Error adding stock')
      console.error('Error:', error)
    }
  }

  const handleStockAdjustment = async () => {
    try {
      const response = await api.adjustStock(
        adjustment.product_id,
        adjustment.new_quantity,
        adjustment.reason
      )
      
      if (response.success) {
        setShowAdjustModal(false)
        setAdjustment({
          product_id: '',
          new_quantity: '',
          reason: ''
        })
        loadData()
      } else {
        setError(response.message || 'Failed to adjust stock')
      }
    } catch (error) {
      setError('Error adjusting stock')
      console.error('Error:', error)
    }
  }

  const getStockStatus = (currentStock, reorderLevel) => {
    if (currentStock === 0) return { status: 'Out of Stock', variant: 'danger' }
    if (currentStock <= reorderLevel * 0.5) return { status: 'Critical', variant: 'danger' }
    if (currentStock <= reorderLevel) return { status: 'Low Stock', variant: 'warning' }
    return { status: 'In Stock', variant: 'success' }
  }

  const getExpiryStatus = (expiryDate) => {
    if (!expiryDate) return { status: 'No Expiry', variant: 'default' }
    
    const now = new Date()
    const expiry = new Date(expiryDate)
    const daysUntilExpiry = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24))
    
    if (daysUntilExpiry < 0) return { status: 'Expired', variant: 'danger' }
    if (daysUntilExpiry <= 3) return { status: `${daysUntilExpiry}d left`, variant: 'danger' }
    if (daysUntilExpiry <= 7) return { status: `${daysUntilExpiry}d left`, variant: 'warning' }
    return { status: `${daysUntilExpiry}d left`, variant: 'success' }
  }

  const productColumns = [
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
      header: 'Current Stock',
      sortable: true,
      render: (value, row) => {
        const stockStatus = getStockStatus(value, row.reorder_level)
        return (
          <div className="flex items-center space-x-2">
            <span className="font-medium">{value}</span>
            <Badge variant={stockStatus.variant} size="sm">
              {stockStatus.status}
            </Badge>
          </div>
        )
      }
    },
    {
      key: 'reorder_level',
      header: 'Reorder Level',
      sortable: true
    },
    {
      key: 'selling_price',
      header: 'Price',
      render: (value) => `$${(value || 0).toFixed(2)}`
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_, row) => (
        <div className="flex space-x-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSelectedProduct(row)
              setNewStock({ ...newStock, product_id: row.product_id })
              setShowAddStockModal(true)
            }}
          >
            Add Stock
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setSelectedProduct(row)
              setAdjustment({ 
                ...adjustment, 
                product_id: row.product_id,
                new_quantity: row.current_stock 
              })
              setShowAdjustModal(true)
            }}
          >
            Adjust
          </Button>
        </div>
      )
    }
  ]

  const batchColumns = [
    {
      key: 'batch_id',
      header: 'Batch ID',
      render: (value) => (
        <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
          {value}
        </span>
      )
    },
    {
      key: 'product_name',
      header: 'Product',
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">{row.product_id}</div>
        </div>
      )
    },
    {
      key: 'quantity',
      header: 'Quantity',
      sortable: true,
      render: (value) => (
        <span className="font-medium">{value}</span>
      )
    },
    {
      key: 'expiry_date',
      header: 'Expiry Date',
      sortable: true,
      render: (value) => {
        const expiryStatus = getExpiryStatus(value)
        return (
          <div className="flex items-center space-x-2">
            <span className="text-sm">
              {value ? new Date(value).toLocaleDateString() : 'N/A'}
            </span>
            <Badge variant={expiryStatus.variant} size="sm">
              {expiryStatus.status}
            </Badge>
          </div>
        )
      }
    },
    {
      key: 'supplier',
      header: 'Supplier',
      render: (value) => value || 'N/A'
    },
    {
      key: 'location',
      header: 'Location',
      render: (value) => value || 'Default'
    },
    {
      key: 'cost_per_unit',
      header: 'Cost/Unit',
      render: (value) => `$${(value || 0).toFixed(2)}`
    }
  ]

  const filterOptions = [
    {
      key: 'category',
      label: 'Category',
      type: 'select',
      placeholder: 'All Categories',
      options: [
        { value: 'dairy', label: 'Dairy' },
        { value: 'fruits', label: 'Fruits' },
        { value: 'vegetables', label: 'Vegetables' },
        { value: 'meat', label: 'Meat' },
        { value: 'bakery', label: 'Bakery' }
      ]
    },
    {
      key: 'stock_status',
      label: 'Stock Status',
      type: 'select',
      placeholder: 'All Status',
      options: [
        { value: 'in_stock', label: 'In Stock' },
        { value: 'low_stock', label: 'Low Stock' },
        { value: 'out_of_stock', label: 'Out of Stock' }
      ]
    }
  ]

  // Filter products based on search and filters
  const filteredProducts = products.filter(product => {
    const matchesSearch = !searchTerm || 
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.product_id.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesCategory = !filters.category || product.category === filters.category
    
    let matchesStockStatus = true
    if (filters.stock_status) {
      const stockStatus = getStockStatus(product.current_stock, product.reorder_level)
      matchesStockStatus = stockStatus.status.toLowerCase().replace(' ', '_') === filters.stock_status
    }
    
    return matchesSearch && matchesCategory && matchesStockStatus
  })

  return (
    <>
      <Head>
        <title>Inventory Management - Smart Inventory System</title>
        <meta name="description" content="Manage inventory levels, stock movements, and batch tracking" />
      </Head>

      <Layout>
        <div className="space-y-4 sm:space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Inventory Management</h1>
              <p className="mt-1 text-sm text-gray-600">
                Track stock levels, manage batches, and monitor inventory movements
              </p>
            </div>
            <div className="mt-4 sm:mt-0 flex space-x-3">
              <Button
                variant="outline"
                onClick={() => setShowAdjustModal(true)}
              >
                Stock Adjustment
              </Button>
              <Button
                variant="primary"
                onClick={() => setShowAddStockModal(true)}
              >
                Add Stock
              </Button>
            </div>
          </div>

          {/* Error Alert */}
          {error && (
            <Alert variant="danger" title="Error" onClose={() => setError(null)}>
              {error}
            </Alert>
          )}

          {/* Inventory Tabs */}
          <Tabs defaultTab="products" variant="pills">
            <Tabs.Item 
              id="products" 
              label="Products Overview" 
              shortLabel="Products"
              icon="📦"
            >
              <div className="space-y-4">
                {/* Search and Filters */}
                <Card>
                  <SearchFilter
                    searchPlaceholder="Search products..."
                    onSearch={setSearchTerm}
                    onFilter={setFilters}
                    filters={filterOptions}
                  />
                </Card>

                {/* Products Table */}
                <Table
                  columns={productColumns}
                  data={filteredProducts}
                  loading={loading}
                  sortable={true}
                />
              </div>
            </Tabs.Item>

            <Tabs.Item 
              id="batches" 
              label="Batch Tracking" 
              shortLabel="Batches"
              icon="🏷️"
            >
              <div className="space-y-4">
                <Card>
                  <SearchFilter
                    searchPlaceholder="Search batches..."
                    onSearch={setSearchTerm}
                    filters={[
                      {
                        key: 'expiry_status',
                        label: 'Expiry Status',
                        type: 'select',
                        options: [
                          { value: 'expired', label: 'Expired' },
                          { value: 'expiring_soon', label: 'Expiring Soon' },
                          { value: 'fresh', label: 'Fresh' }
                        ]
                      }
                    ]}
                  />
                </Card>

                <Table
                  columns={batchColumns}
                  data={inventory}
                  loading={loading}
                  sortable={true}
                />
              </div>
            </Tabs.Item>

            <Tabs.Item 
              id="movements" 
              label="Stock Movements" 
              shortLabel="Movements"
              icon="📊"
            >
              <div className="space-y-4">
                <Card>
                  <div className="text-center py-12">
                    <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    <h3 className="mt-2 text-sm font-medium text-gray-900">Stock Movements</h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Track all inventory movements and transactions
                    </p>
                    <div className="mt-6">
                      <Button variant="primary">
                        View Movement History
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            </Tabs.Item>
          </Tabs>
        </div>

        {/* Add Stock Modal */}
        <Modal
          isOpen={showAddStockModal}
          onClose={() => setShowAddStockModal(false)}
          title="Add Stock"
          size="lg"
        >
          <Modal.Body>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product
                </label>
                <select
                  value={newStock.product_id}
                  onChange={(e) => setNewStock({...newStock, product_id: e.target.value})}
                  className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                >
                  <option value="">Select a product</option>
                  {products.map((product) => (
                    <option key={product.product_id} value={product.product_id}>
                      {product.name} ({product.product_id})
                    </option>
                  ))}
                </select>
              </div>
              
              <Input
                label="Quantity"
                type="number"
                value={newStock.quantity}
                onChange={(e) => setNewStock({...newStock, quantity: e.target.value})}
                placeholder="Enter quantity"
              />
              
              <Input
                label="Batch ID"
                value={newStock.batch_id}
                onChange={(e) => setNewStock({...newStock, batch_id: e.target.value})}
                placeholder="Enter batch ID"
              />
              
              <Input
                label="Expiry Date"
                type="date"
                value={newStock.expiry_date}
                onChange={(e) => setNewStock({...newStock, expiry_date: e.target.value})}
              />
              
              <Input
                label="Cost per Unit"
                type="number"
                step="0.01"
                value={newStock.cost_per_unit}
                onChange={(e) => setNewStock({...newStock, cost_per_unit: e.target.value})}
                placeholder="0.00"
              />
              
              <Input
                label="Supplier"
                value={newStock.supplier}
                onChange={(e) => setNewStock({...newStock, supplier: e.target.value})}
                placeholder="Enter supplier name"
              />
              
              <Input
                label="Location"
                value={newStock.location}
                onChange={(e) => setNewStock({...newStock, location: e.target.value})}
                placeholder="Storage location"
              />
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline"
              onClick={() => setShowAddStockModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleAddStock}
            >
              Add Stock
            </Button>
          </Modal.Footer>
        </Modal>

        {/* Stock Adjustment Modal */}
        <Modal
          isOpen={showAdjustModal}
          onClose={() => setShowAdjustModal(false)}
          title="Stock Adjustment"
        >
          <Modal.Body>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Product
                </label>
                <select
                  value={adjustment.product_id}
                  onChange={(e) => setAdjustment({...adjustment, product_id: e.target.value})}
                  className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                >
                  <option value="">Select a product</option>
                  {products.map((product) => (
                    <option key={product.product_id} value={product.product_id}>
                      {product.name} (Current: {product.current_stock})
                    </option>
                  ))}
                </select>
              </div>
              
              <Input
                label="New Quantity"
                type="number"
                value={adjustment.new_quantity}
                onChange={(e) => setAdjustment({...adjustment, new_quantity: e.target.value})}
                placeholder="Enter new quantity"
              />
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reason for Adjustment
                </label>
                <textarea
                  value={adjustment.reason}
                  onChange={(e) => setAdjustment({...adjustment, reason: e.target.value})}
                  rows={3}
                  className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                  placeholder="Explain the reason for this adjustment..."
                />
              </div>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline"
              onClick={() => setShowAdjustModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="warning"
              onClick={handleStockAdjustment}
            >
              Adjust Stock
            </Button>
          </Modal.Footer>
        </Modal>
      </Layout>
    </>
  )
}
