// server.js

const express = require('express');
const app = express();

const userRoutes = require('./routes/userRoutes');
const authRoutes = require('./routes/authRoutes');
const tutorRoutes = require('./routes/tutorRoutes');
const businessRoutes = require('./routes/businessRoutes');
const organizationRoutes = require('./routes/organizationRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const multer = require('multer');
const path = require('path');
// Set storage engine for multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Files will be uploaded to 'uploads' directory
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    // Generate a unique name for the file
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100 // limit each IP to 100 requests per windowMs
});

const helmet = require('helmet');
app.use(helmet());

const cors = require('cors');
const certificateModel = require('./models/certificateModel');
require('dotenv').config();
app.use(limiter);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Use routes
app.use('/api', userRoutes);
app.use('/api', tutorRoutes);
app.use('/api', organizationRoutes);
app.use('/api', businessRoutes);
app.use('/api', authRoutes);
app.use('/api', paymentRoutes);
app.use('/api', certificateRoutes);

// File Uploads
// Initialize upload with storage and file filter
const upload = multer({ storage: storage });

// Route for handling file uploads
app.post('/upload', upload.single('certificate_file'), (req, res) => {
  try {
    // After successful upload, return the path to the uploaded file
    const filePath = `/uploads/${req.file.filename}`;
    res.status(200).json({
      message: 'File uploaded successfully',
      filePath: filePath,
    });
  } catch (error) {
    res.status(500).json({ message: 'File upload failed', error });
  }
});

// Serve static files from the 'uploads' directory
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


const PORT = process.env.PORT ;
app.listen(PORT, () => {
  console.log(`Server running on port http://localhost:${PORT}/api       `);
});