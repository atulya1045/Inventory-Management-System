import { 
  LeafIcon, 
  GlobeAltIcon, 
  BeakerIcon,
  TrendingUpIcon,
  TrendingDownIcon 
} from '@heroicons/react/24/outline'

export default function SustainabilityMetrics({ data, compact = false }) {
  if (!data) {
    return (
      <div className={compact ? '' : 'card'}>
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="h-8 bg-gray-200 rounded w-1/2"></div>
        </div>
      </div>
    )
  }

  const impactMetrics = [
    {
      name: 'Waste Prevented',
      value: `${data.total_waste_prevented || 0} kg`,
      icon: LeafIcon,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      trend: data.waste_reduction_trend?.length > 1 ? 'up' : null,
    },
    {
      name: 'Revenue Saved',
      value: `$${(data.revenue_saved || 0).toFixed(0)}`,
      icon: TrendingUpIcon,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
    },
    {
      name: 'CO₂ Saved',
      value: `${(data.environmental_impact?.co2_saved_kg || 0).toFixed(1)} kg`,
      icon: GlobeAltIcon,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
    },
    {
      name: 'Water Saved',
      value: `${(data.environmental_impact?.water_saved_liters || 0).toFixed(0)} L`,
      icon: BeakerIcon,
      color: 'text-cyan-600',
      bgColor: 'bg-cyan-50',
    },
  ]

  if (compact) {
    return (
      <div className="grid grid-cols-2 gap-4">
        {impactMetrics.slice(0, 2).map((metric) => (
          <div key={metric.name} className="flex items-center">
            <div className={`flex-shrink-0 p-2 rounded-lg ${metric.bgColor}`}>
              <metric.icon className={`h-5 w-5 ${metric.color}`} />
            </div>
            <div className="ml-3">
              <p className="text-xs font-medium text-gray-600">{metric.name}</p>
              <p className="text-lg font-semibold text-gray-900">{metric.value}</p>
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Sustainability Impact</h2>
        
        {/* Impact Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {impactMetrics.map((metric) => (
            <div key={metric.name} className="card">
              <div className="flex items-center">
                <div className={`flex-shrink-0 p-3 rounded-lg ${metric.bgColor}`}>
                  <metric.icon className={`h-6 w-6 ${metric.color}`} />
                </div>
                <div className="ml-4">
                  <p className="text-sm font-medium text-gray-600">{metric.name}</p>
                  <div className="flex items-center">
                    <p className="text-2xl font-semibold text-gray-900">{metric.value}</p>
                    {metric.trend && (
                      <TrendingUpIcon className="ml-2 h-4 w-4 text-green-500" />
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Waste Reduction Trend */}
        {data.waste_reduction_trend && data.waste_reduction_trend.length > 0 && (
          <div className="mb-8">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Waste Reduction Trend (Last 30 Days)</h3>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
                <span>Daily Waste Prevented (kg)</span>
                <span>Trend: 
                  <span className="ml-1 text-green-600 font-medium">
                    ↗ Improving
                  </span>
                </span>
              </div>
              
              {/* Simple trend visualization */}
              <div className="flex items-end space-x-1 h-20">
                {data.waste_reduction_trend.slice(-14).map((point, index) => {
                  const height = Math.max(10, (point.waste_prevented / Math.max(...data.waste_reduction_trend.map(p => p.waste_prevented))) * 60)
                  return (
                    <div
                      key={index}
                      className="bg-green-400 rounded-t flex-1"
                      style={{ height: `${height}px` }}
                      title={`${point.waste_prevented} kg on ${new Date(point.date).toLocaleDateString()}`}
                    />
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* Environmental Impact Details */}
        <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <GlobeAltIcon className="h-5 w-5 mr-2 text-green-600" />
            Environmental Impact Summary
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {(data.environmental_impact?.co2_saved_kg || 0).toFixed(1)}
              </div>
              <div className="text-sm text-gray-600">kg CO₂ equivalent saved</div>
              <div className="text-xs text-gray-500 mt-1">
                Equal to {((data.environmental_impact?.co2_saved_kg || 0) / 4.6).toFixed(1)} km of car travel
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {(data.environmental_impact?.water_saved_liters || 0).toFixed(0)}
              </div>
              <div className="text-sm text-gray-600">liters of water saved</div>
              <div className="text-xs text-gray-500 mt-1">
                Equal to {((data.environmental_impact?.water_saved_liters || 0) / 150).toFixed(1)} showers
              </div>
            </div>
            
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600">
                {(data.environmental_impact?.waste_prevented_kg || 0).toFixed(1)}
              </div>
              <div className="text-sm text-gray-600">kg of food waste prevented</div>
              <div className="text-xs text-gray-500 mt-1">
                Equal to {((data.environmental_impact?.waste_prevented_kg || 0) / 0.5).toFixed(0)} meals saved
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sustainability Goals */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Sustainability Goals</h3>
        
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-gray-700">Monthly Waste Reduction Target</span>
              <span className="text-gray-600">75% of 100kg goal</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-green-600 h-2 rounded-full" style={{ width: '75%' }}></div>
            </div>
          </div>
          
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-gray-700">Carbon Footprint Reduction</span>
              <span className="text-gray-600">60% of 200kg CO₂ goal</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-blue-600 h-2 rounded-full" style={{ width: '60%' }}></div>
            </div>
          </div>
          
          <div>
            <div className="flex justify-between text-sm mb-1">
              <span className="font-medium text-gray-700">Revenue Recovery</span>
              <span className="text-gray-600">85% of $5000 goal</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-purple-600 h-2 rounded-full" style={{ width: '85%' }}></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
