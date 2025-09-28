import { useState, useEffect } from 'react'
import Head from 'next/head'
import Layout from '../components/Layout'
import DashboardStats from '../components/DashboardStats'
import AlertsPanel from '../components/AlertsPanel'
import ForecastChart from '../components/ForecastChart'
import DynamicPricingPanel from '../components/DynamicPricingPanel'
import SustainabilityMetrics from '../components/SustainabilityMetrics'
import DataUpload from '../components/DataUpload'
import Card from '../components/ui/Card'
import Button from '../components/ui/Button'
import LoadingSpinner from '../components/ui/LoadingSpinner'
import { api } from '../utils/api'

export default function Dashboard() {
  const [dashboardData, setDashboardData] = useState({
    stats: null,
    alerts: [],
    pricing: [],
    sustainability: null,
    loading: true,
    error: null
  })

  const [activeTab, setActiveTab] = useState('overview')

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      setDashboardData(prev => ({ ...prev, loading: true, error: null }))
      
      const [stats, alerts, pricing, sustainability] = await Promise.all([
        api.getDashboardStats(),
        api.getAlerts(),
        api.getDynamicPricing(),
        api.getSustainabilityMetrics()
      ])

      setDashboardData({
        stats,
        alerts,
        pricing,
        sustainability,
        loading: false,
        error: null
      })
    } catch (error) {
      console.error('Error loading dashboard data:', error)
      setDashboardData(prev => ({
        ...prev,
        loading: false,
        error: 'Failed to load dashboard data'
      }))
    }
  }

  const handleDataUpload = async (file) => {
    try {
      await api.uploadData(file)
      // Reload dashboard data after upload
      await loadDashboardData()
      return { success: true }
    } catch (error) {
      console.error('Error uploading data:', error)
      return { success: false, error: error.message }
    }
  }

  const tabs = [
    { id: 'overview', name: 'Overview', icon: '📊' },
    { id: 'alerts', name: 'Alerts', icon: '🚨' },
    { id: 'pricing', name: 'Dynamic Pricing', icon: '💰' },
    { id: 'sustainability', name: 'Sustainability', icon: '🌱' },
    { id: 'data', name: 'Data Management', icon: '📁' }
  ]

  if (dashboardData.loading) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <LoadingSpinner size="xl" />
            <p className="mt-4 text-gray-600">Loading dashboard...</p>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <>
      <Head>
        <title>Smart Inventory System - Dashboard</title>
        <meta name="description" content="AI-powered inventory management for supermarkets" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <Layout>
        <div className="space-y-4 sm:space-y-6">
          {/* Header */}
          <div className="bg-white shadow-sm border-b border-gray-200">
            <div className="px-4 sm:px-6 py-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                    Smart Inventory Dashboard
                  </h1>
                  <p className="mt-1 text-sm text-gray-600">
                    AI-powered inventory management and waste reduction system
                  </p>
                </div>
                <div className="mt-4 sm:mt-0">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={loadDashboardData}
                    loading={dashboardData.loading}
                  >
                    Refresh Data
                  </Button>
                </div>
              </div>
            </div>
            
            {/* Tab Navigation */}
            <div className="px-4 sm:px-6">
              <nav className="flex space-x-4 sm:space-x-8 overflow-x-auto">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'border-primary-500 text-primary-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    <span className="mr-2">{tab.icon}</span>
                    <span className="hidden sm:inline">{tab.name}</span>
                    <span className="sm:hidden">{tab.name.split(' ')[0]}</span>
                    {tab.id === 'alerts' && dashboardData.alerts.length > 0 && (
                      <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-danger-100 text-danger-800">
                        {dashboardData.alerts.length}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Error Message */}
          {dashboardData.error && (
            <div className="mx-4 sm:mx-6">
              <Card className="border-red-200 bg-red-50">
                <div className="flex items-start">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="ml-3 flex-1">
                    <h3 className="text-sm font-medium text-red-800">Error loading dashboard</h3>
                    <p className="mt-1 text-sm text-red-700">{dashboardData.error}</p>
                    <div className="mt-3">
                      <Button 
                        variant="outline"
                        size="sm"
                        onClick={loadDashboardData}
                      >
                        Try Again
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Tab Content */}
          <div className="px-4 sm:px-6 pb-6">
            {activeTab === 'overview' && (
              <div className="space-y-4 sm:space-y-6">
                <DashboardStats stats={dashboardData.stats} />
                
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6">
                  <Card>
                    <Card.Header>
                      <Card.Title>Recent Alerts</Card.Title>
                      {dashboardData.alerts.length > 5 && (
                        <Button 
                          variant="ghost"
                          size="sm"
                          onClick={() => setActiveTab('alerts')}
                        >
                          View all →
                        </Button>
                      )}
                    </Card.Header>
                    <Card.Content>
                      <AlertsPanel 
                        alerts={dashboardData.alerts.slice(0, 5)} 
                        compact={true}
                      />
                    </Card.Content>
                  </Card>
                  
                  <Card>
                    <Card.Header>
                      <Card.Title>Sustainability Impact</Card.Title>
                    </Card.Header>
                    <Card.Content>
                      {dashboardData.sustainability && (
                        <SustainabilityMetrics 
                          data={dashboardData.sustainability} 
                          compact={true}
                        />
                      )}
                    </Card.Content>
                  </Card>
                </div>
              </div>
            )}

            {activeTab === 'alerts' && (
              <div className="space-y-4">
                <AlertsPanel 
                  alerts={dashboardData.alerts} 
                  onRefresh={loadDashboardData}
                />
              </div>
            )}

            {activeTab === 'pricing' && (
              <div className="space-y-4">
                <DynamicPricingPanel 
                  pricing={dashboardData.pricing}
                  onRefresh={loadDashboardData}
                />
              </div>
            )}

            {activeTab === 'sustainability' && dashboardData.sustainability && (
              <div className="space-y-4">
                <SustainabilityMetrics data={dashboardData.sustainability} />
              </div>
            )}

            {activeTab === 'data' && (
              <div className="space-y-4">
                <DataUpload onUpload={handleDataUpload} />
              </div>
            )}
          </div>
        </div>
      </Layout>
    </>
  )
}
