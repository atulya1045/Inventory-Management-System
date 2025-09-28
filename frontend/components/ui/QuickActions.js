import { useState } from 'react'
import Button from './Button'
import Badge from './Badge'
import Modal from './Modal'
import Input from './Input'

const QuickActions = ({
  actions = [],
  data = [],
  selectedItems = [],
  onAction,
  className
}) => {
  const [showBulkModal, setShowBulkModal] = useState(false)
  const [selectedAction, setSelectedAction] = useState(null)
  const [actionParams, setActionParams] = useState({})

  const handleQuickAction = (action) => {
    if (action.requiresParams) {
      setSelectedAction(action)
      setShowBulkModal(true)
    } else {
      onAction?.(action.key, selectedItems, {})
    }
  }

  const handleBulkAction = () => {
    if (selectedAction) {
      onAction?.(selectedAction.key, selectedItems, actionParams)
      setShowBulkModal(false)
      setSelectedAction(null)
      setActionParams({})
    }
  }

  const getActionIcon = (iconType) => {
    const icons = {
      edit: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      ),
      delete: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      ),
      archive: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8l6 6 6-6" />
        </svg>
      ),
      export: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      approve: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      ),
      reject: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      ),
      send: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
        </svg>
      ),
      duplicate: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
        </svg>
      ),
      tag: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
        </svg>
      ),
      move: (
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4m0 0l4-4m-4 4h18" />
        </svg>
      )
    }
    return icons[iconType] || icons.edit
  }

  const renderActionParams = () => {
    if (!selectedAction?.params) return null

    return selectedAction.params.map((param) => {
      switch (param.type) {
        case 'text':
          return (
            <Input
              key={param.key}
              label={param.label}
              placeholder={param.placeholder}
              value={actionParams[param.key] || ''}
              onChange={(e) => setActionParams(prev => ({
                ...prev,
                [param.key]: e.target.value
              }))}
              required={param.required}
            />
          )
        
        case 'select':
          return (
            <div key={param.key} className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">
                {param.label}
                {param.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              <select
                value={actionParams[param.key] || ''}
                onChange={(e) => setActionParams(prev => ({
                  ...prev,
                  [param.key]: e.target.value
                }))}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                required={param.required}
              >
                <option value="">{param.placeholder || `Select ${param.label}`}</option>
                {param.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )
        
        case 'textarea':
          return (
            <div key={param.key} className="space-y-1">
              <label className="block text-sm font-medium text-gray-700">
                {param.label}
                {param.required && <span className="text-red-500 ml-1">*</span>}
              </label>
              <textarea
                value={actionParams[param.key] || ''}
                onChange={(e) => setActionParams(prev => ({
                  ...prev,
                  [param.key]: e.target.value
                }))}
                rows={param.rows || 3}
                className="block w-full rounded-lg border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
                placeholder={param.placeholder}
                required={param.required}
              />
            </div>
          )
        
        case 'number':
          return (
            <Input
              key={param.key}
              type="number"
              label={param.label}
              placeholder={param.placeholder}
              value={actionParams[param.key] || ''}
              onChange={(e) => setActionParams(prev => ({
                ...prev,
                [param.key]: e.target.value
              }))}
              min={param.min}
              max={param.max}
              step={param.step}
              required={param.required}
            />
          )
        
        case 'date':
          return (
            <Input
              key={param.key}
              type="date"
              label={param.label}
              value={actionParams[param.key] || ''}
              onChange={(e) => setActionParams(prev => ({
                ...prev,
                [param.key]: e.target.value
              }))}
              required={param.required}
            />
          )
        
        default:
          return null
      }
    })
  }

  if (actions.length === 0) return null

  return (
    <>
      <div className={`flex flex-wrap gap-2 ${className}`}>
        {actions.map((action) => {
          const isDisabled = action.requiresSelection && selectedItems.length === 0
          const canShow = !action.condition || action.condition(selectedItems, data)
          
          if (!canShow) return null

          return (
            <Button
              key={action.key}
              size="sm"
              variant={action.variant || 'outline'}
              onClick={() => handleQuickAction(action)}
              disabled={isDisabled}
              className={action.className}
            >
              {getActionIcon(action.icon)}
              <span className="ml-2">{action.label}</span>
              {action.requiresSelection && selectedItems.length > 0 && (
                <Badge variant="primary" size="sm" className="ml-2">
                  {selectedItems.length}
                </Badge>
              )}
            </Button>
          )
        })}
      </div>

      {/* Bulk Action Modal */}
      <Modal
        isOpen={showBulkModal}
        onClose={() => {
          setShowBulkModal(false)
          setSelectedAction(null)
          setActionParams({})
        }}
        title={selectedAction?.label}
        size="md"
      >
        <Modal.Body>
          <div className="space-y-4">
            {selectedAction && (
              <>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start">
                    <div className="flex-shrink-0">
                      <svg className="h-5 w-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div className="ml-3">
                      <h3 className="text-sm font-medium text-blue-800">
                        {selectedAction.confirmTitle || `Confirm ${selectedAction.label}`}
                      </h3>
                      <div className="mt-1 text-sm text-blue-700">
                        {selectedAction.confirmMessage || 
                          `This action will be applied to ${selectedItems.length} selected item${selectedItems.length !== 1 ? 's' : ''}.`
                        }
                      </div>
                    </div>
                  </div>
                </div>

                {selectedAction.params && (
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium text-gray-900">Action Parameters</h4>
                    {renderActionParams()}
                  </div>
                )}

                {selectedAction.showPreview && selectedItems.length > 0 && (
                  <div>
                    <h4 className="text-sm font-medium text-gray-900 mb-2">Selected Items</h4>
                    <div className="max-h-32 overflow-y-auto border border-gray-200 rounded-lg">
                      <div className="divide-y divide-gray-200">
                        {selectedItems.slice(0, 10).map((item, index) => (
                          <div key={index} className="px-3 py-2 text-sm text-gray-900">
                            {selectedAction.getItemDisplay?.(item) || item.name || item.id || `Item ${index + 1}`}
                          </div>
                        ))}
                        {selectedItems.length > 10 && (
                          <div className="px-3 py-2 text-sm text-gray-500 bg-gray-50">
                            ... and {selectedItems.length - 10} more items
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </Modal.Body>
        
        <Modal.Footer>
          <Button
            variant="outline"
            onClick={() => {
              setShowBulkModal(false)
              setSelectedAction(null)
              setActionParams({})
            }}
          >
            Cancel
          </Button>
          <Button
            variant={selectedAction?.variant || 'primary'}
            onClick={handleBulkAction}
            disabled={
              selectedAction?.params?.some(param => 
                param.required && !actionParams[param.key]
              )
            }
          >
            {selectedAction?.confirmLabel || 'Apply Action'}
          </Button>
        </Modal.Footer>
      </Modal>
    </>
  )
}

export default QuickActions
