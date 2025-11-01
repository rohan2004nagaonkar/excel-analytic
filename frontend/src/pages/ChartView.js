import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line, Pie, Doughnut, Scatter, Radar, PolarArea } from 'react-chartjs-2';
import { ArrowLeftIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  RadialLinearScale,
  Title,
  Tooltip,
  Legend,
  Filler
);

const ChartView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [chart, setChart] = useState(null);
  const [loading, setLoading] = useState(true);
  const { userInfo } = useSelector((state) => state.auth);

  useEffect(() => {
    fetchChart();
  }, [id]);

  const fetchChart = async () => {
    try {
      const response = await fetch(`http://localhost:5000/api/charts/${id}`, {
        headers: {
          Authorization: `Bearer ${userInfo.token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch chart');
      }

      const chartData = await response.json();
      
      // Ensure data is properly formatted as an array
      if (chartData.data && !Array.isArray(chartData.data)) {
        console.error('Chart data is not an array:', chartData.data);
        throw new Error('Invalid chart data format');
      }
      
      // If data is missing or empty, try to use chartData directly
      const processedData = {
        ...chartData,
        data: chartData.data || [],
        yAxis: Array.isArray(chartData.yAxis) ? chartData.yAxis[0] : chartData.yAxis
      };
      
      setChart(processedData);
    } catch (error) {
      console.error('Fetch chart error:', error);
      toast.error(error.message || 'Failed to load chart');
      navigate('/charts');
    } finally {
      setLoading(false);
    }
  };

  const downloadChart = () => {
    const canvas = document.querySelector('canvas');
    if (canvas) {
      const url = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `${chart.title}.png`;
      link.href = url;
      link.click();
    }
  };

  // Render chart based on type
  const renderChart = () => {
    if (!chart) {
      return (
        <div className="flex flex-col items-center justify-center h-64 space-y-2">
          <p className="text-gray-600">Loading chart data...</p>
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      );
    }

    const { chartType, xAxis, yAxis, data, title } = chart;

    // Debug information
    console.log('Chart data:', { chartType, xAxis, yAxis, data, title });

    // Check if data is valid
    if (!Array.isArray(data) || data.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center h-64 space-y-2">
          <p className="text-gray-600">No data available for the chart</p>
          <p className="text-sm text-gray-500">Data: {JSON.stringify(data)}</p>
          <p className="text-sm text-gray-500">X-Axis: {xAxis}</p>
          <p className="text-sm text-gray-500">Y-Axis: {yAxis}</p>
        </div>
      );
    }

    // Check if required axes are present
    if (!xAxis || !yAxis) {
      return (
        <div className="flex flex-col items-center justify-center h-64 space-y-2">
          <p className="text-gray-600">Missing axis configuration</p>
          <p className="text-sm text-gray-500">X-Axis: {xAxis || 'Not set'}</p>
          <p className="text-sm text-gray-500">Y-Axis: {yAxis || 'Not set'}</p>
        </div>
      );
    }

    // Handle 2D charts
    const chartData = {
      labels: data.map((item) => (item && item[xAxis] !== undefined ? String(item[xAxis]) : `Data ${data.indexOf(item) + 1}`)),
      datasets: [
        {
          label: yAxis,
          data: data.map((item) => {
            const value = item && item[yAxis] !== undefined ? item[yAxis] : 0;
            return typeof value === 'number' ? value : parseFloat(value) || 0;
          }),
          backgroundColor: 'rgba(75, 192, 192, 0.6)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 1,
        },
      ],
    };

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
        },
        title: {
          display: true,
          text: title || `${yAxis} vs ${xAxis}`,
        },
      },
      scales: {
        x: {
          title: {
            display: true,
            text: xAxis,
          },
        },
        y: {
          title: {
            display: true,
            text: yAxis,
          },
        },
      },
    };

    switch (chartType) {
      case 'bar':
        return <Bar data={chartData} options={options} />;
      case 'line':
        return <Line data={chartData} options={options} />;
      case 'pie':
        return <Pie data={chartData} options={options} />;
      case 'doughnut':
        return <Doughnut data={chartData} options={options} />;
      case 'scatter':
        return <Scatter data={chartData} options={options} />;
      case 'radar':
        return <Radar data={chartData} options={options} />;
      case 'polarArea':
        return <PolarArea data={chartData} options={options} />;
      default:
        return <p className="text-gray-600">Unsupported chart type: {chart.chartType}</p>;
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

  if (!chart) {
    return (
      <div className="px-4 py-6 sm:px-0">
        <div className="card p-6 text-center">
          <p className="text-gray-600">Chart not found</p>
          <Link to="/charts" className="btn btn-primary mt-4">
            Back to Charts
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 sm:px-0">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigate('/charts')}
            className="btn btn-outline inline-flex items-center"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Back
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{chart.title}</h1>
            <p className="text-sm text-gray-500 mt-1">
              Created on {new Date(chart.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <button
          onClick={downloadChart}
          className="btn btn-primary inline-flex items-center"
        >
          <ArrowDownTrayIcon className="h-5 w-5 mr-2" />
          Download
        </button>
      </div>

      {/* Chart Details */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
        <div className="card p-4">
          <p className="text-sm text-gray-500">Chart Type</p>
          <p className="text-lg font-semibold text-gray-900 capitalize">{chart.chartType}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">Dimension</p>
          <p className="text-lg font-semibold text-gray-900">{chart.is3D ? '3D' : '2D'}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">X-Axis</p>
          <p className="text-lg font-semibold text-gray-900">{chart.xAxis}</p>
        </div>
        <div className="card p-4">
          <p className="text-sm text-gray-500">Y-Axis</p>
          <p className="text-lg font-semibold text-gray-900">
            {Array.isArray(chart.yAxis) ? chart.yAxis.join(', ') : chart.yAxis}
          </p>
        </div>
      </div>

      {/* Chart Display */}
      <div className="card p-6">
        <div className="w-full" style={{ maxHeight: '600px' }}>
          {renderChart()}
        </div>
      </div>

      {/* Chart Info */}
      <div className="mt-6 card p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Chart Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500">X-Axis Column</p>
            <p className="font-medium text-gray-900">{chart.xAxis}</p>
          </div>
          <div>
            <p className="text-gray-500">Y-Axis Columns</p>
            <p className="font-medium text-gray-900">
              {Array.isArray(chart.yAxis) ? chart.yAxis.join(', ') : chart.yAxis}
            </p>
          </div>
          {chart.zAxis && (
            <div>
              <p className="text-gray-500">Z-Axis Column</p>
              <p className="font-medium text-gray-900">{chart.zAxis}</p>
            </div>
          )}
          <div>
            <p className="text-gray-500">Data Points</p>
            <p className="font-medium text-gray-900">
              {chart.data.labels?.length || chart.data.datasets?.[0]?.data?.length || 0}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChartView;
