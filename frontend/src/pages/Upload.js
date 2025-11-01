import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDropzone } from 'react-dropzone';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { CloudArrowUpIcon, DocumentTextIcon } from '@heroicons/react/24/outline';

const Upload = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadedFile, setUploadedFile] = useState(null);
  const navigate = useNavigate();
  const { userInfo } = useSelector((state) => state.auth);

  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0];
    
    if (!file) {
      toast.error('Please select a file');
      return;
    }

    // Check file type
    const validTypes = [
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    ];
    
    if (!validTypes.includes(file.type) && !file.name.match(/\.(xls|xlsx)$/i)) {
      toast.error('Please upload a valid Excel file (.xls or .xlsx)');
      return;
    }

    // Check file size (10MB)
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File size must be less than 10MB');
      return;
    }

    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await fetch('http://localhost:5000/api/upload', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${userInfo.token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Upload failed');
      }

      setUploadedFile(data);
      toast.success('File uploaded successfully!');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Failed to upload file');
    } finally {
      setUploading(false);
    }
  }, [userInfo]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
    },
    maxFiles: 1,
    multiple: false,
  });

  const handleCreateChart = () => {
    if (uploadedFile) {
      navigate('/charts', { state: { fileId: uploadedFile._id } });
    }
  };

  return (
    <div className="px-4 py-6 sm:px-0">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Upload Excel File</h1>

      {/* Upload Area */}
      <div className="card p-6 mb-6">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-colors ${
            isDragActive
              ? 'border-primary-500 bg-primary-50'
              : 'border-gray-300 hover:border-primary-400'
          }`}
        >
          <input {...getInputProps()} />
          <CloudArrowUpIcon className="mx-auto h-12 w-12 text-gray-400" />
          <p className="mt-2 text-sm text-gray-600">
            {isDragActive ? (
              <span className="text-primary-600 font-medium">Drop the file here</span>
            ) : (
              <>
                <span className="text-primary-600 font-medium">Click to upload</span> or drag and
                drop
              </>
            )}
          </p>
          <p className="mt-1 text-xs text-gray-500">Excel files (.xls, .xlsx) up to 10MB</p>
        </div>

        {uploading && (
          <div className="mt-4 text-center">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
            <p className="mt-2 text-sm text-gray-600">Uploading file...</p>
          </div>
        )}
      </div>

      {/* Uploaded File Info */}
      {uploadedFile && (
        <div className="card p-6">
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3">
              <DocumentTextIcon className="h-8 w-8 text-green-500 flex-shrink-0" />
              <div>
                <h3 className="text-lg font-medium text-gray-900">
                  {uploadedFile.originalname}
                </h3>
                <div className="mt-2 space-y-1">
                  <p className="text-sm text-gray-500">
                    <span className="font-medium">Rows:</span> {uploadedFile.rowCount}
                  </p>
                  <p className="text-sm text-gray-500">
                    <span className="font-medium">Columns:</span> {uploadedFile.headers.length}
                  </p>
                  <p className="text-sm text-gray-500">
                    <span className="font-medium">Headers:</span>{' '}
                    {uploadedFile.headers.join(', ')}
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={handleCreateChart}
              className="btn btn-primary"
            >
              Create Chart
            </button>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="mt-8 card p-6">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Instructions</h2>
        <ul className="space-y-2 text-sm text-gray-600">
          <li className="flex items-start">
            <span className="text-primary-600 mr-2">•</span>
            Upload Excel files in .xls or .xlsx format
          </li>
          <li className="flex items-start">
            <span className="text-primary-600 mr-2">•</span>
            Maximum file size is 10MB
          </li>
          <li className="flex items-start">
            <span className="text-primary-600 mr-2">•</span>
            First row should contain column headers
          </li>
          <li className="flex items-start">
            <span className="text-primary-600 mr-2">•</span>
            After upload, you can create 2D and 3D charts from your data
          </li>
        </ul>
      </div>
    </div>
  );
};

export default Upload;
