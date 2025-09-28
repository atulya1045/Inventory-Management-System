const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api'

class ApiClient {
  constructor() {
    this.authToken = null
  }

  setAuthToken(token) {
    this.authToken = token
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(this.authToken && { 'Authorization': `Bearer ${this.authToken}` }),
        ...options.headers,
      },
      ...options,
    }

    try {
      const response = await fetch(url, config)
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }
      
      return await response.json()
    } catch (error) {
      console.error(`API request failed: ${endpoint}`, error)
      throw error
    }
  }

  // Get dashboard stats
  async getDashboardStats() {
    return this.request('/dashboard/stats')
  }

  // Enhanced API methods with filtering support
  async getProducts(filters = {}, page = 1, limit = 20) {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...filters
    })
    return this.request(`/products?${params}`)
  }

  async getInventory(filters = {}, page = 1, limit = 20) {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...filters
    })
    return this.request(`/inventory?${params}`)
  }

  async getSuppliers(filters = {}, page = 1, limit = 20) {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...filters
    })
    return this.request(`/suppliers?${params}`)
  }

  async getPurchaseOrders(filters = {}, page = 1, limit = 20) {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...filters
    })
    return this.request(`/purchase-orders?${params}`)
  }

  async createSupplier(supplierData) {
    return this.request('/suppliers', {
      method: 'POST',
      body: JSON.stringify(supplierData)
    })
  }

  async addStock(stockData) {
    return this.request('/inventory/add-stock', {
      method: 'POST',
      body: JSON.stringify(stockData)
    })
  }

  async adjustStock(productId, newQuantity, reason) {
    return this.request('/inventory/adjust-stock', {
      method: 'POST',
      body: JSON.stringify({
        product_id: productId,
        new_quantity: newQuantity,
        reason: reason
      })
    })
  }

  async getInventoryMovements(filters = {}, page = 1, limit = 50) {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      ...filters
    })
    return this.request(`/inventory/movements?${params}`)
  }

  async getAlerts() {
    return this.request('/alerts')
  }

  async getDynamicPricing() {
    return this.request('/pricing/dynamic')
  }

  async getSustainabilityMetrics() {
    return this.request('/sustainability/metrics')
  }

  async getReplenishmentSuggestions() {
    return this.request('/replenishment/suggestions')
  }

  // Product endpoints
  async getProducts() {
    return this.request('/products')
  }

  async getForecast(productId, days = 7) {
    return this.request(`/forecast/${productId}?days=${days}`)
  }

  // Data upload
  async uploadData(file) {
    const formData = new FormData()
    formData.append('file', file)

    return this.request('/upload-data', {
      method: 'POST',
      headers: {}, // Remove Content-Type to let browser set it for FormData
      body: formData,
    })
  }

  // Authentication endpoints
  async login(emailOrUsername, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email_or_username: emailOrUsername,
        password: password
      })
    })
  }

  async register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    })
  }

  async refreshToken(refreshToken) {
    return this.request('/auth/refresh', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${refreshToken}`
      }
    })
  }

  async getProfile() {
    return this.request('/auth/profile')
  }

  async updateProfile(profileData) {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData)
    })
  }

  async changePassword(currentPassword, newPassword) {
    return this.request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        current_password: currentPassword,
        new_password: newPassword
      })
    })
  }

  // Health check
  async healthCheck() {
    return this.request('/health')
  }
}

export const api = new ApiClient()
