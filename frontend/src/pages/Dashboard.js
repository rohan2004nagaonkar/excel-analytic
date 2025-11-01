import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { 
  CloudArrowUpIcon, 
  ChartBarIcon, 
  DocumentTextIcon 
} from '@heroicons/react/24/outline';
import { useSelector } from 'react-redux';
import { useGetChartsQuery, useGetFilesQuery } from '../app/api/apiSlice';

const Dashboard = () => {
  const { userInfo } = useSelector((state) => state.auth);
  const [stats, setStats] = useState({
    totalUploads: 0,
    totalCharts: 0,
    twoDCharts: 0,
    threeDCharts: 0,
  });

  // Fetch files and charts data
  const { data: files = [], isLoading: isLoadingFiles } = useGetFilesQuery(undefined, {
    skip: !userInfo,
  });

  const { data: charts = [], isLoading: isLoadingCharts } = useGetChartsQuery(undefined, {
    skip: !userInfo,
  });

  // Update stats when data is loaded
  useEffect(() => {
    if (!isLoadingFiles && !isLoadingCharts) {
      const twoDCharts = charts.filter(chart => 
        ['bar', 'line', 'pie', 'doughnut', 'scatter', 'radar', 'polarArea'].includes(chart.chartType)
      ).length;
      
      const threeDCharts = charts.filter(chart => 
        ['scatter3d', 'surface', 'bubble', '3d'].some(type => chart.chartType.includes(type))
      ).length;

      setStats({
        totalUploads: files.length,
        totalCharts: charts.length,
        twoDCharts,
        threeDCharts,
      });
    }
  }, [files, charts, isLoadingFiles, isLoadingCharts]);

  if (isLoadingFiles || isLoadingCharts) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }
  return (
    <div className="px-4 py-6 sm:px-0">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Dashboard</h1>
      
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {/* Upload Card */}
        <Link
          to="/upload"
          className="card hover:shadow-md transition-shadow duration-200"
        >
          <div className="p-6">
            <div className="flex items-center justify-center h-12 w-12 rounded-md bg-primary-500 text-white mb-4">
              <CloudArrowUpIcon className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-medium text-gray-900">Upload Excel File</h3>
            <p className="mt-2 text-sm text-gray-500">
              Upload your Excel files (.xls, .xlsx) to start analyzing data
            </p>
          </div>
        </Link>

        {/* Charts Card */}
        <Link
          to="/charts"
          className="card hover:shadow-md transition-shadow duration-200"
        >
          <div className="p-6">
            <div className="flex items-center justify-center h-12 w-12 rounded-md bg-secondary-500 text-white mb-4">
              <ChartBarIcon className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-medium text-gray-900">View Charts</h3>
            <p className="mt-2 text-sm text-gray-500">
              Browse and manage your generated charts and visualizations
            </p>
          </div>
        </Link>

        {/* History Card */}
        <div className="card">
          <div className="p-6">
            <div className="flex items-center justify-center h-12 w-12 rounded-md bg-green-500 text-white mb-4">
              <DocumentTextIcon className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
            <p className="mt-2 text-sm text-gray-500">
              View your recent uploads and chart generation history
            </p>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="mt-8">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Stats</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="card">
            <div className="p-5">
              <dt className="text-sm font-medium text-gray-500 truncate">
                Total Uploads
              </dt>
              <dd className="mt-1 text-3xl font-semibold text-gray-900">
                {stats.totalUploads}
              </dd>
            </div>
          </div>
          <div className="card">
            <div className="p-5">
              <dt className="text-sm font-medium text-gray-500 truncate">
                Total Charts
              </dt>
              <dd className="mt-1 text-3xl font-semibold text-gray-900">
                {stats.totalCharts}
              </dd>
            </div>
          </div>
          <div className="card">
            <div className="p-5">
              <dt className="text-sm font-medium text-gray-500 truncate">
                2D Charts
              </dt>
              <dd className="mt-1 text-3xl font-semibold text-gray-900">
                {stats.twoDCharts}
              </dd>
            </div>
          </div>
          <div className="card">
            <div className="p-5">
              <dt className="text-sm font-medium text-gray-500 truncate">
                3D Charts
              </dt>
              <dd className="mt-1 text-3xl font-semibold text-gray-900">
                {stats.threeDCharts}
              </dd>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
