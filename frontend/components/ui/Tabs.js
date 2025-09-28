import { useState } from 'react'
import clsx from 'clsx'

const Tabs = ({ 
  defaultTab, 
  children, 
  variant = 'default',
  className,
  onChange
}) => {
  const [activeTab, setActiveTab] = useState(defaultTab)

  const handleTabChange = (tabId) => {
    setActiveTab(tabId)
    onChange?.(tabId)
  }

  const variants = {
    default: {
      container: 'border-b border-gray-200',
      nav: 'flex space-x-8',
      tab: 'py-2 px-1 border-b-2 font-medium text-sm whitespace-nowrap',
      active: 'border-primary-500 text-primary-600',
      inactive: 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
    },
    pills: {
      container: 'bg-gray-100 p-1 rounded-lg',
      nav: 'flex space-x-1',
      tab: 'px-3 py-2 text-sm font-medium rounded-md whitespace-nowrap transition-all duration-200',
      active: 'bg-white text-gray-900 shadow-sm',
      inactive: 'text-gray-600 hover:text-gray-900 hover:bg-white hover:bg-opacity-50'
    },
    underline: {
      container: '',
      nav: 'flex space-x-6',
      tab: 'pb-2 border-b-2 font-medium text-sm whitespace-nowrap',
      active: 'border-primary-500 text-primary-600',
      inactive: 'border-transparent text-gray-500 hover:text-gray-700'
    }
  }

  const config = variants[variant]

  return (
    <div className={clsx(className)}>
      <div className={config.container}>
        <nav className={clsx(config.nav, 'overflow-x-auto')}>
          {children.map((child) => {
            if (child.type !== TabItem) return null
            
            const isActive = activeTab === child.props.id
            
            return (
              <button
                key={child.props.id}
                onClick={() => handleTabChange(child.props.id)}
                className={clsx(
                  config.tab,
                  isActive ? config.active : config.inactive
                )}
              >
                {child.props.icon && (
                  <span className="mr-2">{child.props.icon}</span>
                )}
                <span className="hidden sm:inline">{child.props.label}</span>
                <span className="sm:hidden">{child.props.shortLabel || child.props.label}</span>
                {child.props.badge && (
                  <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                    {child.props.badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>
      </div>
      
      <div className="mt-4">
        {children.find(child => child.props.id === activeTab)?.props.children}
      </div>
    </div>
  )
}

const TabItem = ({ id, label, shortLabel, icon, badge, children }) => {
  return <div>{children}</div>
}

Tabs.Item = TabItem

export default Tabs
