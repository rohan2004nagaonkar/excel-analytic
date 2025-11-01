const express = require('express');
const multer = require('multer');
const path = require('path');
const { protect } = require('../middleware/authMiddleware');
const { uploadFile, getFile } = require('../controllers/uploadController');

const router = express.Router();

// Set up multer storage
const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, 'uploads/');
  },
  filename(req, file, cb) {
    const extension = path.extname(file.originalname);
    cb(null, `${file.fieldname}-${Date.now()}${extension}`);
  },
});

// Check file type
function checkFileType(file, cb) {
  const allowedExtensions = ['.xlsx', '.xls'];
  const allowedMimes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
  ];

  const extensionValid = allowedExtensions.includes(
    path.extname(file.originalname).toLowerCase()
  );
  const mimeValid = allowedMimes.includes(file.mimetype);

  if (extensionValid && mimeValid) {
    cb(null, true);
  } else {
    cb(new Error('Please upload Excel files only!'));
  }
}

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB
  },
  fileFilter: function (req, file, cb) {
    checkFileType(file, cb);
  },
});

// Upload route
router.post('/', protect, upload.single('file'), uploadFile);

// Get file route
router.get('/:id', protect, getFile);

module.exports = router;
