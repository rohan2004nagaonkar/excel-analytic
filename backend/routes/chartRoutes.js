const express = require('express');
const { protect } = require('../middleware/authMiddleware');
const {
  createChart,
  getCharts,
  getChart,
  updateChart,
  deleteChart,
} = require('../controllers/chartController');

const router = express.Router();

// All routes are protected and require authentication
router.route('/')
  .post(protect, createChart)
  .get(protect, getCharts);

router.route('/:id')
  .get(protect, getChart)
  .put(protect, updateChart)
  .delete(protect, deleteChart);

module.exports = router;
