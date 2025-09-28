import { useState } from 'react'
import { 
  CurrencyDollarIcon, 
  ClockIcon, 
  TrendingDownIcon,
  TrendingUpIcon 
} from '@heroicons/react/24/outline'

const urgencyColors = {
  critical: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-800',
    badge: 'bg-red-100 text-red-800',
  },
  high: {
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    text: 'text-orange-800',
    badge: 'bg-orange-100 text-orange-800',
  },
  medium: {
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    text: 'text-yellow-800',
    badge: 'bg-yellow-100 text-yellow-800',
  },
  low: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-800',
    badge: 'bg-blue-100 text-blue-800',
  },
}

export default function DynamicPricingPanel({ pricing, onRefresh }) {
  const [sortBy, setSortBy] = useState('urgency')
  const [filterBy, setFilterBy] = useState('all')

  if (!pricing || pricing.length === 0) {
    return (
      <div className="card">
        <div className="text-center py-8">
          <CurrencyDollarIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No pricing recommendations</h3>
          <p className="mt-1 text-sm text-gray-500">
            All products are optimally priced at the moment.
          </p>
        </div>
      </div>
    )
  }

  const sortedPricing = [...pricing].sort((a, b) => {
    switch (sortBy) {
      case 'urgency':
        const urgencyOrder = { critical: 4, high: 3, medium: 2, low: 1 }
        return urgencyOrder[b.urgency] - urgencyOrder[a.urgency]
      case 'discount':
        return b.discount_percentage - a.discount_percentage
      case 'expiry':
        return a.days_until_expiry - b.days_until_expiry
      default:
        return 0
    }
  })

  const filteredPricing = sortedPricing.filter(item => {
    if (filterBy === 'all') return true
    return item.urgency === filterBy
  })

  const urgencyCounts = pricing.reduce((acc, item) => {
    acc[item.urgency] = (acc[item.urgency] || 0) + 1
    return acc
  }, {})

  return (
    <div className="space-y-6">
      <div className="card">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Dynamic Pricing Recommendations</h2>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="btn btn-secondary text-sm"
            >
              Refresh
            </button>
          )}
        </div>

        {/* Filters and Sort */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="flex flex-wrap gap-2">
            <span className="text-sm font-medium text-gray-700 self-center">Filter:</span>
            <button
              onClick={() => setFilterBy('all')}
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                filterBy === 'all'
                  ? 'bg-primary-100 text-primary-800'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              All ({pricing.length})
            </button>
            {Object.entries(urgencyCounts).map(([urgency, count]) => (
              <button
                key={urgency}
                onClick={() => setFilterBy(urgency)}
                className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${
                  filterBy === urgency
                    ? `${urgencyColors[urgency].badge}`
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {urgency} ({count})
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-sm border border-gray-300 rounded-md px-3 py-1"
            >
              <option value="urgency">Urgency</option>
              <option value="discount">Discount %</option>
              <option value="expiry">Days to Expiry</option>
            </select>
          </div>
        </div>

        {/* Pricing Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredPricing.map((item) => {
            const colors = urgencyColors[item.urgency] || urgencyColors.medium
            
            return (
              <div
                key={`${item.product_id}-${item.batch_id}`}
                className={`border rounded-lg p-4 ${colors.bg} ${colors.border}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-medium text-gray-900">{item.product_name}</h3>
                    <p className="text-sm text-gray-600">Batch: {item.batch_id}</p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${colors.badge}`}>
                    {item.urgency}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <p className="text-xs text-gray-600">Current Price</p>
                    <p className="text-lg font-semibold text-gray-900">
                      ${item.original_price.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600">Recommended Price</p>
                    <p className="text-lg font-semibold text-green-600">
                      ${item.recommended_price.toFixed(2)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center text-sm text-gray-600">
                    <TrendingDownIcon className="h-4 w-4 mr-1 text-red-500" />
                    <span className="font-medium text-red-600">
                      {item.discount_percentage.toFixed(1)}% off
                    </span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <ClockIcon className="h-4 w-4 mr-1" />
                    <span>{item.days_until_expiry} days left</span>
                  </div>
                </div>

                <div className="text-xs text-gray-600 mb-3">
                  <p><strong>Quantity:</strong> {item.quantity} units</p>
                  <p><strong>Primary Reason:</strong> {item.primary_reason.replace('_', ' ')}</p>
                  {item.estimated_impact && (
                    <p><strong>Est. Revenue Impact:</strong> ${item.estimated_impact.estimated_total_revenue_impact?.toFixed(2) || 0}</p>
                  )}
                </div>

                <div className="flex gap-2">
                  <button className="flex-1 btn btn-primary text-sm">
                    Apply Pricing
                  </button>
                  <button className="btn btn-secondary text-sm">
                    Details
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card">
          <div className="flex items-center">
            <CurrencyDollarIcon className="h-8 w-8 text-green-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Potential Savings</p>
              <p className="text-xl font-semibold text-gray-900">
                ${pricing.reduce((sum, item) => sum + (item.discount_amount || 0), 0).toFixed(0)}
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <TrendingUpIcon className="h-8 w-8 text-blue-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Avg Discount</p>
              <p className="text-xl font-semibold text-gray-900">
                {(pricing.reduce((sum, item) => sum + item.discount_percentage, 0) / pricing.length).toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <ClockIcon className="h-8 w-8 text-orange-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-600">Items Expiring Soon</p>
              <p className="text-xl font-semibold text-gray-900">
                {pricing.filter(item => item.days_until_expiry <= 2).length}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
