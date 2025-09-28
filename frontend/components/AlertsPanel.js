import { useState } from 'react'
import { 
  ExclamationTriangleIcon, 
  XCircleIcon, 
  ClockIcon,
  CheckCircleIcon 
} from '@heroicons/react/24/outline'

const alertIcons = {
  EXPIRY_WARNING: ClockIcon,
  EXPIRED: XCircleIcon,
  LOW_STOCK: ExclamationTriangleIcon,
  OUT_OF_STOCK: XCircleIcon,
  DEMAND_SPIKE: ExclamationTriangleIcon,
  SLOW_MOVING: ClockIcon,
}

const alertColors = {
  critical: {
    bg: 'bg-red-50',
    border: 'border-red-200',
    text: 'text-red-800',
    icon: 'text-red-600',
  },
  high: {
    bg: 'bg-orange-50',
    border: 'border-orange-200',
    text: 'text-orange-800',
    icon: 'text-orange-600',
  },
  medium: {
    bg: 'bg-yellow-50',
    border: 'border-yellow-200',
    text: 'text-yellow-800',
    icon: 'text-yellow-600',
  },
  low: {
    bg: 'bg-blue-50',
    border: 'border-blue-200',
    text: 'text-blue-800',
    icon: 'text-blue-600',
  },
}

export default function AlertsPanel({ alerts, compact = false, onRefresh }) {
  const [filter, setFilter] = useState('all')
  const [expandedAlert, setExpandedAlert] = useState(null)

  if (!alerts || alerts.length === 0) {
    return (
      <div className={compact ? '' : 'card'}>
        <div className="text-center py-8">
          <CheckCircleIcon className="mx-auto h-12 w-12 text-green-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No active alerts</h3>
          <p className="mt-1 text-sm text-gray-500">
            All systems are running smoothly!
          </p>
        </div>
      </div>
    )
  }

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'all') return true
    return alert.severity === filter
  })

  const severityCounts = alerts.reduce((acc, alert) => {
    acc[alert.severity] = (acc[alert.severity] || 0) + 1
    return acc
  }, {})

  return (
    <div className={compact ? '' : 'card'}>
      {!compact && (
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Active Alerts</h2>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="btn btn-secondary text-sm"
            >
              Refresh
            </button>
          )}
        </div>
      )}

      {!compact && (
        <div className="flex flex-wrap gap-2 mb-4">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-full text-sm font-medium ${
              filter === 'all'
                ? 'bg-primary-100 text-primary-800'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            All ({alerts.length})
          </button>
          {Object.entries(severityCounts).map(([severity, count]) => (
            <button
              key={severity}
              onClick={() => setFilter(severity)}
              className={`px-3 py-1 rounded-full text-sm font-medium capitalize ${
                filter === severity
                  ? `${alertColors[severity].bg} ${alertColors[severity].text}`
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {severity} ({count})
            </button>
          ))}
        </div>
      )}

      <div className="space-y-3">
        {filteredAlerts.map((alert) => {
          const IconComponent = alertIcons[alert.type] || ExclamationTriangleIcon
          const colors = alertColors[alert.severity] || alertColors.medium
          const isExpanded = expandedAlert === alert.id

          return (
            <div
              key={alert.id}
              className={`border rounded-lg p-4 ${colors.bg} ${colors.border}`}
            >
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <IconComponent className={`h-5 w-5 ${colors.icon}`} />
                </div>
                <div className="ml-3 flex-1">
                  <div className="flex items-center justify-between">
                    <h3 className={`text-sm font-medium ${colors.text}`}>
                      {alert.title}
                    </h3>
                    <span className={`text-xs px-2 py-1 rounded-full bg-white ${colors.text}`}>
                      {alert.severity}
                    </span>
                  </div>
                  <p className={`mt-1 text-sm ${colors.text} opacity-90`}>
                    {alert.message}
                  </p>
                  
                  {!compact && (
                    <div className="mt-2 flex items-center justify-between">
                      <div className="text-xs text-gray-500">
                        {alert.product_name && (
                          <span className="mr-4">Product: {alert.product_name}</span>
                        )}
                        {alert.created_at && (
                          <span>
                            {new Date(alert.created_at).toLocaleString()}
                          </span>
                        )}
                      </div>
                      
                      {alert.actions && alert.actions.length > 0 && (
                        <button
                          onClick={() => setExpandedAlert(isExpanded ? null : alert.id)}
                          className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                        >
                          {isExpanded ? 'Hide Actions' : 'Show Actions'}
                        </button>
                      )}
                    </div>
                  )}
                  
                  {isExpanded && alert.actions && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <p className="text-xs font-medium text-gray-700 mb-2">
                        Recommended Actions:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {alert.actions.map((action, index) => (
                          <button
                            key={index}
                            className="text-xs px-3 py-1 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                          >
                            {action}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
