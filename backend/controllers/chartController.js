const asyncHandler = require('express-async-handler');
const XLSX = require('xlsx');
const fs = require('fs');
const File = require('../models/fileModel');
const Chart = require('../models/chartModel');

// @desc    Create a new chart
// @route   POST /api/charts
// @access  Private
const createChart = asyncHandler(async (req, res) => {
  const { fileId, title, chartType, xAxis, yAxis, zAxis, options = {} } = req.body;

  // Validate required fields
  if (!fileId || !title || !chartType || !xAxis || !yAxis || !Array.isArray(yAxis) || yAxis.length === 0) {
    res.status(400);
    throw new Error('Please provide all required fields');
  }

  // Check if file exists and belongs to user
  const file = await File.findOne({ _id: fileId, user: req.user._id });
  if (!file) {
    res.status(404);
    throw new Error('File not found or access denied');
  }

  // Check if file exists on disk
  if (!fs.existsSync(file.path)) {
    res.status(404);
    throw new Error('File data not found');
  }

  try {
    // Read the Excel file
    const workbook = XLSX.readFile(file.path);
    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    // Get headers and data rows
    const headers = data[0];
    const rows = data.slice(1);
    
    // Validate that the specified columns exist
    if (!headers.includes(xAxis)) {
      throw new Error(`X-axis column '${xAxis}' not found in the file`);
    }
    
    for (const y of yAxis) {
      if (!headers.includes(y)) {
        throw new Error(`Y-axis column '${y}' not found in the file`);
      }
    }
    
    // Process data for chart
    const xIndex = headers.indexOf(xAxis);
    const yIndices = yAxis.map(y => headers.indexOf(y));
    let zIndex = -1;
    
    if (zAxis && headers.includes(zAxis)) {
      zIndex = headers.indexOf(zAxis);
    }
    
    // Prepare chart data based on chart type
    let chartData = {
      labels: [],
      datasets: [],
    };
    
    // For 3D charts
    if (['scatter3d', 'surface', 'bubble'].includes(chartType)) {
      if (zIndex === -1) {
        throw new Error('Z-axis is required for 3D charts');
      }
      
      const dataset = {
        label: `${yAxis[0]} vs ${xAxis} (${zAxis})`,
        data: [],
      };
      
      rows.forEach(row => {
        if (row[xIndex] !== undefined && row[yIndices[0]] !== undefined && row[zIndex] !== undefined) {
          dataset.data.push({
            x: row[xIndex],
            y: row[yIndices[0]],
            z: row[zIndex],
          });
        }
      });
      
      chartData.datasets.push(dataset);
    } 
    // For 2D charts
    else {
      yIndices.forEach((yIdx, i) => {
        const dataset = {
          label: yAxis[i],
          data: [],
          backgroundColor: getRandomColor(),
          borderColor: getRandomColor(),
          borderWidth: 1,
        };
        
        rows.forEach(row => {
          if (row[xIndex] !== undefined && row[yIdx] !== undefined) {
            // For pie/doughnut charts, we need to aggregate data
            if (['pie', 'doughnut', 'polarArea'].includes(chartType)) {
              const existingLabel = chartData.labels.findIndex(label => label === row[xIndex].toString());
              if (existingLabel === -1) {
                chartData.labels.push(row[xIndex].toString());
                dataset.data.push(parseFloat(row[yIdx]) || 0);
              } else {
                dataset.data[existingLabel] = (parseFloat(dataset.data[existingLabel]) || 0) + (parseFloat(row[yIdx]) || 0);
              }
            } else {
              // For other chart types, add data points
              if (i === 0) {
                chartData.labels.push(row[xIndex].toString());
              }
              dataset.data.push(parseFloat(row[yIdx]) || 0);
            }
          }
        });
        
        chartData.datasets.push(dataset);
      });
    }
    
    // Format the data for storage and frontend
    const formattedData = {
      labels: chartData.labels,
      datasets: chartData.datasets.map(dataset => ({
        label: dataset.label,
        data: dataset.data,
        backgroundColor: dataset.backgroundColor,
        borderColor: dataset.borderColor,
        borderWidth: dataset.borderWidth
      }))
    };

    // Create and save the chart
    const chart = await Chart.create({
      user: req.user._id,
      file: fileId,
      title,
      chartType,
      xAxis,
      yAxis,
      zAxis: zAxis || undefined,
      data: formattedData,
      options,
      is3D: ['scatter3d', 'surface', 'bubble', 'bar3d'].includes(chartType)
    });

    // Format the response for the frontend
    const responseChart = {
      ...chart.toObject(),
      data: chartData.labels.map((label, index) => {
        const dataPoint = { [xAxis]: label };
        formattedData.datasets.forEach((dataset, i) => {
          const yAxisKey = Array.isArray(yAxis) ? yAxis[i] : yAxis;
          dataPoint[yAxisKey] = dataset.data[index];
        });
        return dataPoint;
      }),
      yAxis: Array.isArray(yAxis) ? yAxis[0] : yAxis,
      xAxis: xAxis
    };

    res.status(201).json(responseChart);
  } catch (error) {
    console.error('Error creating chart:', error);
    res.status(400);
    throw new Error(`Error creating chart: ${error.message}`);
  }
});

// @desc    Get all charts for a user
// @route   GET /api/charts
// @access  Private
const getCharts = asyncHandler(async (req, res) => {
  const charts = await Chart.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .select('-data');
  res.json(charts);
});

// @desc    Get a single chart
// @route   GET /api/charts/:id
// @access  Private
const getChart = asyncHandler(async (req, res) => {
  const chart = await Chart.findById(req.params.id);
  
  if (!chart) {
    res.status(404);
    throw new Error('Chart not found');
  }
  
  // Check if user is authorized to access this chart
  if (chart.user.toString() !== req.user._id.toString() && !req.user.isAdmin) {
    res.status(401);
    throw new Error('Not authorized to access this chart');
  }

  // Format the chart data for the frontend
  const chartObj = chart.toObject();
  
  // If we have dataset data, format it for the frontend
  let chartData = [];
  if (chartObj.data && chartObj.data.datasets && chartObj.data.datasets.length > 0) {
    // For chart types that need labels
    if (['pie', 'doughnut', 'polarArea'].includes(chartObj.chartType)) {
      chartData = chartObj.data.labels.map((label, index) => ({
        [chartObj.xAxis]: label,
        [chartObj.yAxis[0]]: chartObj.data.datasets[0].data[index]
      }));
    } 
    // For other chart types
    else if (chartObj.data.labels && chartObj.data.labels.length > 0) {
      chartData = chartObj.data.labels.map((label, index) => {
        const dataPoint = { [chartObj.xAxis]: label };
        chartObj.data.datasets.forEach((dataset, i) => {
          const yAxisKey = Array.isArray(chartObj.yAxis) ? chartObj.yAxis[i] : chartObj.yAxis;
          dataPoint[yAxisKey] = dataset.data[index];
        });
        return dataPoint;
      });
    }
  }

  const formattedChart = {
    ...chartObj,
    data: chartData,
    yAxis: Array.isArray(chartObj.yAxis) ? chartObj.yAxis[0] : chartObj.yAxis,
    xAxis: chartObj.xAxis
  };
  
  console.log('Sending chart data:', JSON.stringify(formattedChart, null, 2));
  res.json(formattedChart);
});

// @desc    Update a chart
// @route   PUT /api/charts/:id
// @access  Private
const updateChart = asyncHandler(async (req, res) => {
  const { title, options } = req.body;
  
  const chart = await Chart.findById(req.params.id);
  
  if (!chart) {
    res.status(404);
    throw new Error('Chart not found');
  }
  
  // Check if user is authorized to update this chart
  if (chart.user.toString() !== req.user._id.toString() && !req.user.isAdmin) {
    res.status(401);
    throw new Error('Not authorized to update this chart');
  }
  
  // Update chart
  chart.title = title || chart.title;
  chart.options = { ...chart.options, ...options };
  
  const updatedChart = await chart.save();
  
  res.json(updatedChart);
});

// @desc    Delete a chart
// @route   DELETE /api/charts/:id
// @access  Private
const deleteChart = asyncHandler(async (req, res) => {
  const chart = await Chart.findById(req.params.id);
  
  if (!chart) {
    res.status(404);
    throw new Error('Chart not found');
  }
  
  // Check if user is authorized to delete this chart
  if (chart.user.toString() !== req.user._id.toString() && !req.user.isAdmin) {
    res.status(401);
    throw new Error('Not authorized to delete this chart');
  }
  
  await chart.remove();
  
  res.json({ message: 'Chart removed' });
});

// Helper function to generate random colors
function getRandomColor() {
  const letters = '0123456789ABCDEF';
  let color = '#';
  for (let i = 0; i < 6; i++) {
    color += letters[Math.floor(Math.random() * 16)];
  }
  return color + '80'; // Add some transparency
}

module.exports = {
  createChart,
  getCharts,
  getChart,
  updateChart,
  deleteChart,
};
