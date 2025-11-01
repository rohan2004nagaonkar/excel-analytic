const asyncHandler = require('express-async-handler');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');
const File = require('../models/fileModel');

// @desc    Upload a file
// @route   POST /api/upload
// @access  Private
const uploadFile = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('Please upload a file');
  }

  try {
    if (!fs.existsSync(req.file.path)) {
      throw new Error(`File not found at path: ${req.file.path}`);
    }

    // Read the uploaded Excel file
    let workbook;
    try {
      workbook = XLSX.readFile(req.file.path);
    } catch (readError) {
      console.error('Error reading Excel file:', readError);
      throw new Error('Invalid Excel file. Please upload a valid Excel file.');
    }
    
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('No sheets found in the Excel file');
    }

    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    if (!worksheet) {
      throw new Error('Could not read the first sheet of the Excel file');
    }
    
    // Convert to JSON
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
    
    if (!data || data.length === 0) {
      throw new Error('No data found in the Excel file');
    }
    
    // Get headers (first row) and ensure they are strings
    const headers = data[0].map(header => String(header || '').trim() || `Column ${data[0].indexOf(header) + 1}`);
    const rows = data.slice(1);
    
    // Create file record in database
    const file = await File.create({
      user: req.user._id,
      filename: req.file.filename,
      originalname: req.file.originalname,
      path: req.file.path, // Store the path for future reference
      size: req.file.size,
      headers,
      rowCount: rows.length,
    });

    // Don't delete the file immediately - keep it for chart generation

    res.status(201).json({
      _id: file._id,
      filename: file.filename,
      originalname: file.originalname,
      headers: file.headers,
      rowCount: file.rowCount,
      createdAt: file.createdAt,
    });
  } catch (error) {
    console.error('Error processing file:', error);
    // Clean up the uploaded file in case of error
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error('Error deleting temporary file:', err);
      });
    }
    res.status(500);
    throw new Error('Error processing file. Please try again.');
  }
});

// @desc    Get file data
// @route   GET /api/upload/:id
// @access  Private
const getFile = asyncHandler(async (req, res) => {
  const file = await File.findById(req.params.id);

  if (!file) {
    res.status(404);
    throw new Error('File not found');
  }

  // Check if user is authorized to access this file
  if (file.user.toString() !== req.user._id.toString() && !req.user.isAdmin) {
    res.status(401);
    throw new Error('Not authorized to access this file');
  }

  // Read the file and parse data
  try {
    if (!fs.existsSync(file.path)) {
      throw new Error(`File not found at path: ${file.path}`);
    }

    const workbook = XLSX.readFile(file.path);
    
    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      throw new Error('No sheets found in the Excel file');
    }

    const sheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[sheetName];
    
    if (!worksheet) {
      throw new Error('Could not read the first sheet of the Excel file');
    }
    
    const data = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });
    
    if (!data || data.length === 0) {
      throw new Error('No data found in the Excel file');
    }
    
    // Return file data with first 10 rows as preview
    const previewRows = data.slice(0, 11); // First 10 rows + header
    
    res.json({
      _id: file._id,
      filename: file.filename,
      originalname: file.originalname,
      headers: file.headers || (data[0] || []).map(h => String(h || '').trim() || `Column ${data[0].indexOf(h) + 1}`),
      rowCount: file.rowCount || data.length - 1,
      preview: previewRows,
      createdAt: file.createdAt,
    });
  } catch (error) {
    console.error('Error reading file:', error);
    res.status(500);
    throw new Error('Error reading file');
  }
});

module.exports = {
  uploadFile,
  getFile,
};
