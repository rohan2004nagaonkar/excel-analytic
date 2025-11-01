# Excel Analytics Platform

A powerful platform for uploading, analyzing, and visualizing Excel data with interactive 2D/3D charts.

## Features

- Upload Excel files (.xls, .xlsx)
- Interactive 2D/3D chart generation
- User authentication and dashboard
- Chart history and management
- Admin panel for user management
- AI-powered insights (optional)

## Tech Stack

### Frontend
- React.js
- Redux Toolkit
- Chart.js
- Three.js
- Tailwind CSS

### Backend
- Node.js
- Express.js
- MongoDB
- Multer (file upload)
- SheetJS/xlsx

## Getting Started

### Prerequisites
- Node.js (v16+)
- MongoDB (v5+)
- npm or yarn

### Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   # Install backend dependencies
   cd backend
   npm install
   
   # Install frontend dependencies
   cd ../frontend
   npm install
   ```

3. Set up environment variables (see .env.example files in each directory)

4. Start the development servers:
   ```bash
   # In backend directory
   npm run dev
   
   # In frontend directory (in a new terminal)
   npm start
   ```

## License
MIT
