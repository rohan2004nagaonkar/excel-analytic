import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { PlusIcon, ChartBarIcon, TrashIcon } from '@heroicons/react/24/outline';
import { useGetChartsQuery, useDeleteChartMutation } from '../app/api/apiSlice';

const Charts = () => {
  const [charts, setCharts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { userInfo } = useSelector((state) => state.auth);
  const fileId = location.state?.fileId;

  useEffect(() => {
    fetchCharts();
    if (fileId) {
      setShowCreateModal(true);
    }
  }, [fileId]);

  const fetchCharts = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/charts', {
        headers: {
          Authorization: `Bearer ${userInfo.token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch charts');
      }

      setCharts(data);
    } catch (error) {
      console.error('Fetch charts error:', error);
      toast.error(error.message || 'Failed to load charts');
    } finally {
      setLoading(false);
    }
  };

  // Get the delete chart mutation
  const [deleteChart, { isLoading: isDeleting }] = useDeleteChartMutation();

  const handleDeleteChart = async (chartId) => {
    if (!window.confirm('Are you sure you want to delete this chart?')) {
      return;
    }

    try {
      await deleteChart(chartId).unwrap();
      toast.success('Chart deleted successfully');
      fetchCharts(); // Refresh the charts list
    } catch (error) {
      console.error('Delete chart error:', error);
      toast.error(error.data?.message || error.message || 'Failed to delete chart');
    }
  };

  if (loading) {
    return (
      <div className="px-4 py-6 sm:px-0">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My Charts</h1>
        <button
          onClick={() => navigate('/upload')}
          className="btn btn-primary inline-flex items-center"
        >
          <PlusIcon className="h-5 w-5 mr-2" />
          Create New Chart
        </button>
      </div>

      {charts.length === 0 ? (
        <div className="card p-12 text-center">
          <ChartBarIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No charts</h3>
          <p className="mt-1 text-sm text-gray-500">
            Get started by uploading an Excel file and creating your first chart.
          </p>
          <div className="mt-6">
            <Link to="/upload" className="btn btn-primary inline-flex items-center">
              <PlusIcon className="h-5 w-5 mr-2" />
              Upload File
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {charts.map((chart) => (
            <div key={chart._id} className="card overflow-hidden hover:shadow-lg transition-shadow">
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-medium text-gray-900 truncate">
                    {chart.title}
                  </h3>
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      chart.is3D
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}
                  >
                    {chart.is3D ? '3D' : '2D'}
                  </span>
                </div>
                <div className="space-y-2 text-sm text-gray-500">
                  <p>
                    <span className="font-medium">Type:</span> {chart.chartType}
                  </p>
                  <p>
                    <span className="font-medium">X-Axis:</span> {chart.xAxis}
                  </p>
                  <p>
                    <span className="font-medium">Y-Axis:</span> {chart.yAxis.join(', ')}
                  </p>
                  {chart.zAxis && (
                    <p>
                      <span className="font-medium">Z-Axis:</span> {chart.zAxis}
                    </p>
                  )}
                  <p className="text-xs text-gray-400">
                    Created: {new Date(chart.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <div className="bg-gray-50 px-6 py-3 flex justify-between items-center">
                <Link
                  to={`/charts/${chart._id}`}
                  className="text-sm font-medium text-primary-600 hover:text-primary-500"
                >
                  View Chart
                </Link>
                <button
                  onClick={() => handleDeleteChart(chart._id)}
                  className="text-sm font-medium text-red-600 hover:text-red-500 inline-flex items-center"
                >
                  <TrashIcon className="h-4 w-4 mr-1" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Chart Modal */}
      {showCreateModal && fileId && (
        <CreateChartModal
          fileId={fileId}
          onClose={() => {
            setShowCreateModal(false);
            navigate('/charts', { replace: true });
          }}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchCharts();
            navigate('/charts', { replace: true });
          }}
        />
      )}
    </div>
  );
};

// Create Chart Modal Component
const CreateChartModal = ({ fileId, onClose, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [fileData, setFileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState({
    title: '',
    chartType: 'bar',
    xAxis: '',
    yAxis: [],
    zAxis: '',
  });
  const [creating, setCreating] = useState(false);
  const { userInfo } = useSelector((state) => state.auth);

  const chartTypes = [
    { value: 'bar', label: 'Bar Chart' },
    { value: 'line', label: 'Line Chart' },
    { value: 'pie', label: 'Pie Chart' },
    { value: 'doughnut', label: 'Doughnut Chart' },
    { value: 'scatter', label: 'Scatter Plot' },
    { value: 'radar', label: 'Radar Chart' },
    { value: 'polarArea', label: 'Polar Area' },
  ];

  useEffect(() => {
    fetchFileData();
  }, [fileId]);

  const fetchFileData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:5000/api/upload/${fileId}`, {
        headers: {
          Authorization: `Bearer ${userInfo.token}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to fetch file data');
      }

      if (!data.headers || !Array.isArray(data.headers) || data.headers.length === 0) {
        throw new Error('No valid columns found in the Excel file');
      }

      setFileData(data);
    } catch (error) {
      console.error('Fetch file data error:', error);
      toast.error(error.message || 'Failed to load file data');
      onClose(); // Close modal on error
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Basic validation
    if (!formData.title.trim()) {
      toast.error('Please enter a chart title');
      return;
    }

    if (!formData.xAxis) {
      toast.error('Please select a column for the X-axis');
      return;
    }

    if (formData.yAxis.length === 0) {
      toast.error('Please select at least one column for the Y-axis');
      return;
    }
    
    // Validation for required fields

    setCreating(true);

    try {
      const response = await fetch('http://localhost:5000/api/charts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${userInfo.token}`,
        },
        body: JSON.stringify({
          fileId,
          ...formData,
          title: formData.title.trim(),
          yAxis: formData.yAxis,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to create chart');
      }

      toast.success('Chart created successfully!');
      onSuccess();
    } catch (error) {
      console.error('Create chart error:', error);
      toast.error(error.message || 'Failed to create chart');
    } finally {
      setCreating(false);
    }
  };


  if (loading) {
    return (
      <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6">
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!fileData) {
    return (
      <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-6">
          <div className="text-center py-8">
            <p className="text-red-500 mb-4">Failed to load file data</p>
            <button
              onClick={onClose}
              className="btn btn-primary"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-500 bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-xl font-semibold text-gray-900">Create New Chart</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500"
          >
            <span className="sr-only">Close</span>
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Chart Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Chart Title *
            </label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="input w-full"
              placeholder="Enter chart title"
              required
            />
          </div>

          {/* Chart Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Chart Type *
            </label>
            <div className="grid grid-cols-2 gap-2">
              {chartTypes.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, chartType: type.value })}
                  className={`p-3 border rounded-lg text-sm font-medium transition-colors ${
                    formData.chartType === type.value
                      ? 'border-primary-500 bg-primary-50 text-primary-700'
                      : 'border-gray-300 hover:border-gray-400'
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>
          </div>

          {/* Axis Selection */}
          {fileData && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  X-axis (Category) *
                </label>
                <select
                  value={formData.xAxis}
                  onChange={(e) => setFormData({ ...formData, xAxis: e.target.value })}
                  className="input w-full"
                  required
                >
                  <option value="">Select X-axis</option>
                  {fileData.headers.map((header) => (
                    <option key={`x-${header}`} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Y-axis (Values) *
                </label>
                <div className="space-y-2 max-h-40 overflow-y-auto p-2 border rounded">
                  {fileData.headers.map((header) => (
                    <div key={`y-${header}`} className="flex items-center">
                      <input
                        type="checkbox"
                        id={`y-${header}`}
                        checked={formData.yAxis.includes(header)}
                        onChange={(e) => {
                          const newYAxis = e.target.checked
                            ? [...formData.yAxis, header]
                            : formData.yAxis.filter((h) => h !== header);
                          setFormData({ ...formData, yAxis: newYAxis });
                        }}
                        className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
                      />
                      <label htmlFor={`y-${header}`} className="ml-2 block text-sm text-gray-900">
                        {header}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
          {/* Actions */}
          <div className="flex justify-end space-x-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="btn btn-outline"
              disabled={creating}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={creating}
            >
              {creating ? 'Creating...' : 'Create Chart'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Charts;
