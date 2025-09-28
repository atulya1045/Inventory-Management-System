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
import { api } from '../utils/api'

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [showAddModal, setShowAddModal] = useState(false)
  const [pagination, setPagination] = useState({
    current_page: 1,
    total_pages: 1,
    total_count: 0,
    has_next: false,
    has_prev: false
  })

  const [newSupplier, setNewSupplier] = useState({
    name: '',
    contact_person: '',
    email: '',
    phone: '',
    street: '',
    city: '',
    state: '',
    zip_code: '',
    country: '',
    categories: []
  })

  useEffect(() => {
    loadSuppliers()
  }, [searchTerm, statusFilter, pagination.current_page])

  const loadSuppliers = async () => {
    try {
      setLoading(true)
      setError(null)
      
      const filters = {}
      if (searchTerm) filters.search = searchTerm
      if (statusFilter !== 'all') filters.status = statusFilter
      
      const response = await api.getSuppliers(filters, pagination.current_page, 20)
      
      if (response.success) {
        setSuppliers(response.suppliers)
        setPagination(response.pagination)
      } else {
        setError(response.message || 'Failed to load suppliers')
      }
    } catch (error) {
      setError('Error loading suppliers')
      console.error('Error:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddSupplier = async () => {
    try {
      const response = await api.createSupplier(newSupplier)
      
      if (response.success) {
        setShowAddModal(false)
        setNewSupplier({
          name: '',
          contact_person: '',
          email: '',
          phone: '',
          street: '',
          city: '',
          state: '',
          zip_code: '',
          country: '',
          categories: []
        })
        loadSuppliers()
      } else {
        setError(response.message || 'Failed to create supplier')
      }
    } catch (error) {
      setError('Error creating supplier')
      console.error('Error:', error)
    }
  }

  const handlePageChange = (page) => {
    setPagination(prev => ({ ...prev, current_page: page }))
  }

  const columns = [
    {
      key: 'supplier_code',
      header: 'Code',
      sortable: true,
      render: (value) => (
        <span className="font-mono text-sm bg-gray-100 px-2 py-1 rounded">
          {value}
        </span>
      )
    },
    {
      key: 'name',
      header: 'Supplier Name',
      sortable: true,
      render: (value, row) => (
        <div>
          <div className="font-medium text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">{row.contact_person}</div>
        </div>
      )
    },
    {
      key: 'email',
      header: 'Contact',
      render: (value, row) => (
        <div>
          <div className="text-sm text-gray-900">{value}</div>
          <div className="text-sm text-gray-500">{row.phone}</div>
        </div>
      )
    },
    {
      key: 'categories',
      header: 'Categories',
      render: (value) => (
        <div className="flex flex-wrap gap-1">
          {value?.slice(0, 2).map((category, index) => (
            <Badge key={index} variant="primary" size="sm">
              {category}
            </Badge>
          ))}
          {value?.length > 2 && (
            <Badge variant="default" size="sm">
              +{value.length - 2}
            </Badge>
          )}
        </div>
      )
    },
    {
      key: 'total_orders',
      header: 'Orders',
      sortable: true,
      render: (value) => (
        <span className="text-sm font-medium">{value || 0}</span>
      )
    },
    {
      key: 'rating',
      header: 'Rating',
      render: (value) => (
        <div className="flex items-center">
          <span className="text-sm font-medium mr-1">{(value || 0).toFixed(1)}</span>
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
    },
    {
      key: 'status',
      header: 'Status',
      render: (value) => (
        <Badge 
          variant={value === 'active' ? 'success' : 'default'}
          size="sm"
        >
          {value}
        </Badge>
      )
    }
  ]

  return (
    <>
      <Head>
        <title>Suppliers - Smart Inventory System</title>
        <meta name="description" content="Manage suppliers and vendor relationships" />
      </Head>

      <Layout>
        <div className="space-y-4 sm:space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Suppliers</h1>
              <p className="mt-1 text-sm text-gray-600">
                Manage your supplier relationships and vendor information
              </p>
            </div>
            <div className="mt-4 sm:mt-0">
              <Button
                variant="primary"
                onClick={() => setShowAddModal(true)}
              >
                Add Supplier
              </Button>
            </div>
          </div>

          {/* Filters */}
          <Card>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1">
                <Input
                  placeholder="Search suppliers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  leftIcon={
                    <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  }
                />
              </div>
              <div className="sm:w-48">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                >
                  <option value="all">All Status</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
              <Button
                variant="outline"
                onClick={loadSuppliers}
                loading={loading}
              >
                Refresh
              </Button>
            </div>
          </Card>

          {/* Error Message */}
          {error && (
            <Card className="border-red-200 bg-red-50">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div className="ml-3">
                  <h3 className="text-sm font-medium text-red-800">Error</h3>
                  <p className="mt-1 text-sm text-red-700">{error}</p>
                </div>
              </div>
            </Card>
          )}

          {/* Suppliers Table */}
          <Table
            columns={columns}
            data={suppliers}
            loading={loading}
            pagination={{
              ...pagination,
              onPageChange: handlePageChange,
              per_page: 20
            }}
            sortable={true}
          />
        </div>

        {/* Add Supplier Modal */}
        <Modal
          isOpen={showAddModal}
          onClose={() => setShowAddModal(false)}
          title="Add New Supplier"
          size="lg"
        >
          <Modal.Body>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Supplier Name"
                value={newSupplier.name}
                onChange={(e) => setNewSupplier({...newSupplier, name: e.target.value})}
                placeholder="Enter supplier name"
              />
              <Input
                label="Contact Person"
                value={newSupplier.contact_person}
                onChange={(e) => setNewSupplier({...newSupplier, contact_person: e.target.value})}
                placeholder="Enter contact person"
              />
              <Input
                label="Email"
                type="email"
                value={newSupplier.email}
                onChange={(e) => setNewSupplier({...newSupplier, email: e.target.value})}
                placeholder="Enter email address"
              />
              <Input
                label="Phone"
                value={newSupplier.phone}
                onChange={(e) => setNewSupplier({...newSupplier, phone: e.target.value})}
                placeholder="Enter phone number"
              />
              <Input
                label="Street Address"
                value={newSupplier.street}
                onChange={(e) => setNewSupplier({...newSupplier, street: e.target.value})}
                placeholder="Enter street address"
              />
              <Input
                label="City"
                value={newSupplier.city}
                onChange={(e) => setNewSupplier({...newSupplier, city: e.target.value})}
                placeholder="Enter city"
              />
              <Input
                label="State"
                value={newSupplier.state}
                onChange={(e) => setNewSupplier({...newSupplier, state: e.target.value})}
                placeholder="Enter state"
              />
              <Input
                label="ZIP Code"
                value={newSupplier.zip_code}
                onChange={(e) => setNewSupplier({...newSupplier, zip_code: e.target.value})}
                placeholder="Enter ZIP code"
              />
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button
              variant="outline"
              onClick={() => setShowAddModal(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={handleAddSupplier}
            >
              Add Supplier
            </Button>
          </Modal.Footer>
        </Modal>
      </Layout>
    </>
  )
}
