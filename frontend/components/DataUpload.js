import { useState, useRef } from 'react'
import { 
  CloudArrowUpIcon, 
  DocumentIcon, 
  CheckCircleIcon,
  ExclamationCircleIcon 
} from '@heroicons/react/24/outline'

export default function DataUpload({ onUpload }) {
  const [dragActive, setDragActive] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadResult, setUploadResult] = useState(null)
  const fileInputRef = useRef(null)

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }

  const handleChange = (e) => {
    e.preventDefault()
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }

  const handleFile = async (file) => {
    if (!file.name.endsWith('.csv')) {
      setUploadResult({
        success: false,
        error: 'Please upload a CSV file'
      })
      return
    }

    setUploading(true)
    setUploadResult(null)

    try {
      const result = await onUpload(file)
      setUploadResult(result)
    } catch (error) {
      setUploadResult({
        success: false,
        error: error.message || 'Upload failed'
      })
    } finally {
      setUploading(false)
    }
  }

  const openFileSelector = () => {
    fileInputRef.current?.click()
  }

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="text-xl font-semibold text-gray-900 mb-6">Data Management</h2>
        
        {/* Upload Area */}
        <div
          className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            dragActive
              ? 'border-primary-400 bg-primary-50'
              : 'border-gray-300 hover:border-gray-400'
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleChange}
            className="hidden"
          />
          
          {uploading ? (
            <div className="space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto"></div>
              <p className="text-sm text-gray-600">Uploading and processing data...</p>
            </div>
          ) : (
            <div className="space-y-4">
              <CloudArrowUpIcon className="mx-auto h-12 w-12 text-gray-400" />
              <div>
                <p className="text-lg font-medium text-gray-900">Upload Sales Data</p>
                <p className="text-sm text-gray-600 mt-1">
                  Drag and drop your CSV file here, or{' '}
                  <button
                    onClick={openFileSelector}
                    className="text-primary-600 hover:text-primary-700 font-medium"
                  >
                    browse
                  </button>
                </p>
              </div>
              <p className="text-xs text-gray-500">
                CSV files only. Maximum file size: 10MB
              </p>
            </div>
          )}
        </div>

        {/* Upload Result */}
        {uploadResult && (
          <div className={`mt-4 p-4 rounded-lg ${
            uploadResult.success 
              ? 'bg-green-50 border border-green-200' 
              : 'bg-red-50 border border-red-200'
          }`}>
            <div className="flex items-center">
              {uploadResult.success ? (
                <CheckCircleIcon className="h-5 w-5 text-green-600 mr-2" />
              ) : (
                <ExclamationCircleIcon className="h-5 w-5 text-red-600 mr-2" />
              )}
              <p className={`text-sm font-medium ${
                uploadResult.success ? 'text-green-800' : 'text-red-800'
              }`}>
                {uploadResult.success 
                  ? 'Data uploaded successfully!' 
                  : 'Upload failed'
                }
              </p>
            </div>
            {uploadResult.error && (
              <p className="text-sm text-red-700 mt-1">{uploadResult.error}</p>
            )}
            {uploadResult.success && uploadResult.records_processed && (
              <p className="text-sm text-green-700 mt-1">
                Processed {uploadResult.records_processed} records
              </p>
            )}
          </div>
        )}

        {/* CSV Format Guide */}
        <div className="mt-8 bg-gray-50 rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <DocumentIcon className="h-5 w-5 mr-2" />
            CSV Format Requirements
          </h3>
          
          <div className="space-y-4">
            <div>
              <h4 className="font-medium text-gray-800 mb-2">Required Columns:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• <code className="bg-gray-200 px-1 rounded">product_id</code> - Unique product identifier</li>
                <li>• <code className="bg-gray-200 px-1 rounded">product_name</code> - Product name</li>
                <li>• <code className="bg-gray-200 px-1 rounded">quantity_sold</code> - Number of units sold</li>
                <li>• <code className="bg-gray-200 px-1 rounded">price</code> - Unit price</li>
                <li>• <code className="bg-gray-200 px-1 rounded">date</code> - Sale date (YYYY-MM-DD format)</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-800 mb-2">Example CSV Format:</h4>
              <div className="bg-white border rounded p-3 text-sm font-mono">
                <div className="text-gray-600">product_id,product_name,quantity_sold,price,date</div>
                <div>P001,Fresh Milk,25,3.50,2024-01-15</div>
                <div>P002,Whole Wheat Bread,15,2.99,2024-01-15</div>
                <div>P003,Bananas,30,1.99,2024-01-15</div>
              </div>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-800 mb-2">Alternative Column Names (Auto-mapped):</h4>
              <div className="text-sm text-gray-600 grid grid-cols-2 gap-4">
                <div>
                  <p><strong>product_id:</strong> id</p>
                  <p><strong>product_name:</strong> name</p>
                  <p><strong>quantity_sold:</strong> qty, quantity</p>
                </div>
                <div>
                  <p><strong>price:</strong> sale_price, unit_price</p>
                  <p><strong>date:</strong> sale_date, transaction_date</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sample Data Generator */}
        <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <h4 className="font-medium text-blue-900 mb-2">Need Sample Data?</h4>
          <p className="text-sm text-blue-800 mb-3">
            Generate sample sales data to test the system functionality.
          </p>
          <button className="btn btn-primary text-sm">
            Generate Sample Data
          </button>
        </div>
      </div>

      {/* Data Processing Status */}
      <div className="card">
        <h3 className="text-lg font-medium text-gray-900 mb-4">Data Processing Pipeline</h3>
        
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              <span className="text-sm font-medium">CSV Validation</span>
            </div>
            <span className="text-xs text-gray-500">Active</span>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              <span className="text-sm font-medium">Data Cleaning & ETL</span>
            </div>
            <span className="text-xs text-gray-500">Active</span>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              <span className="text-sm font-medium">MongoDB Storage</span>
            </div>
            <span className="text-xs text-gray-500">Active</span>
          </div>
          
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
            <div className="flex items-center">
              <div className="w-2 h-2 bg-yellow-500 rounded-full mr-3"></div>
              <span className="text-sm font-medium">ML Model Training</span>
            </div>
            <span className="text-xs text-gray-500">On-demand</span>
          </div>
        </div>
      </div>
    </div>
  )
}
