const mongoose = require('mongoose');

const chartSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'User',
    },
    file: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'File',
    },
    title: {
      type: String,
      required: true,
    },
    chartType: {
      type: String,
      required: true,
      enum: ['bar', 'line', 'pie', 'scatter', 'bubble', 'radar', 'doughnut', 'polarArea', 'radar', 'scatter3d', 'surface', 'bar3d'],
    },
    xAxis: {
      type: String,
      required: true,
    },
    yAxis: {
      type: [String],
      required: true,
    },
    zAxis: {
      type: String,
      required: function() {
        return ['scatter3d', 'surface', 'bubble'].includes(this.chartType);
      },
    },
    data: {
      type: Object,
      required: true,
    },
    options: {
      type: Object,
      default: {},
    },
    is3D: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

const Chart = mongoose.model('Chart', chartSchema);

module.exports = Chart;
