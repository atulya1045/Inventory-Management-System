import { useState, useEffect } from 'react'

export default function ForecastChart({ productId, data }) {
  const [chartData, setChartData] = useState(null)

  useEffect(() => {
    if (data && data.predictions && data.dates) {
      setChartData({
        labels: data.dates,
        predictions: data.predictions,
        modelType: data.model_type,
        confidence: data.confidence_score
      })
    }
  }, [data])

  if (!chartData) {
    return (
      <div className="card">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    )
  }

  const maxValue = Math.max(...chartData.predictions)
  const minValue = Math.min(...chartData.predictions)

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Demand Forecast</h3>
        <div className="flex items-center space-x-4 text-sm text-gray-600">
          <span>Model: {chartData.modelType}</span>
          <span>Confidence: {(chartData.confidence * 100).toFixed(1)}%</span>
        </div>
      </div>

      {/* Simple SVG Chart */}
      <div className="relative">
        <svg width="100%" height="300" className="border rounded-lg bg-gray-50">
          {/* Grid lines */}
          {[0, 25, 50, 75, 100].map((percent) => (
            <g key={percent}>
              <line
                x1="50"
                y1={50 + (250 * percent) / 100}
                x2="100%"
                y2={50 + (250 * percent) / 100}
                stroke="#e5e7eb"
                strokeWidth="1"
              />
              <text
                x="10"
                y={55 + (250 * percent) / 100}
                fontSize="12"
                fill="#6b7280"
              >
                {Math.round(maxValue - (maxValue - minValue) * (percent / 100))}
              </text>
            </g>
          ))}

          {/* Chart line */}
          <polyline
            fill="none"
            stroke="#3b82f6"
            strokeWidth="3"
            points={chartData.predictions
              .map((value, index) => {
                const x = 50 + (index * (window.innerWidth * 0.8 - 100)) / (chartData.predictions.length - 1)
                const y = 50 + (250 * (maxValue - value)) / (maxValue - minValue || 1)
                return `${x},${y}`
              })
              .join(' ')}
          />

          {/* Data points */}
          {chartData.predictions.map((value, index) => {
            const x = 50 + (index * (window.innerWidth * 0.8 - 100)) / (chartData.predictions.length - 1)
            const y = 50 + (250 * (maxValue - value)) / (maxValue - minValue || 1)
            return (
              <circle
                key={index}
                cx={x}
                cy={y}
                r="4"
                fill="#3b82f6"
                className="hover:r-6 cursor-pointer"
              >
                <title>{`${chartData.labels[index]}: ${value.toFixed(1)} units`}</title>
              </circle>
            )
          })}

          {/* X-axis labels */}
          {chartData.labels.map((label, index) => {
            if (index % Math.ceil(chartData.labels.length / 5) === 0) {
              const x = 50 + (index * (window.innerWidth * 0.8 - 100)) / (chartData.predictions.length - 1)
              return (
                <text
                  key={index}
                  x={x}
                  y="290"
                  fontSize="12"
                  fill="#6b7280"
                  textAnchor="middle"
                >
                  {new Date(label).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                </text>
              )
            }
            return null
          })}
        </svg>
      </div>

      {/* Chart Legend */}
      <div className="mt-4 flex items-center justify-between text-sm text-gray-600">
        <div className="flex items-center space-x-4">
          <div className="flex items-center">
            <div className="w-3 h-3 bg-blue-500 rounded-full mr-2"></div>
            <span>Predicted Demand</span>
          </div>
        </div>
        <div className="text-xs">
          Total Predicted: {chartData.predictions.reduce((sum, val) => sum + val, 0).toFixed(1)} units
        </div>
      </div>

      {/* Model Performance */}
      {data.performance_metrics && (
        <div className="mt-4 p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-2">Model Performance</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-600">MAPE:</span>
              <span className="ml-2 font-medium">{data.performance_metrics.mape?.toFixed(2)}%</span>
            </div>
            <div>
              <span className="text-gray-600">RMSE:</span>
              <span className="ml-2 font-medium">{data.performance_metrics.rmse?.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
