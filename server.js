const app = require('./app'); // Import the configured app

const userRoutes = require('./routes/userRoutes');
const authRoutes = require('./routes/authRoutes');
const tutorRoutes = require('./routes/tutorRoutes');
const businessRoutes = require('./routes/businessRoutes');
const organizationRoutes = require('./routes/organizationRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const certificateRoutes = require('./routes/certificateRoutes');
const multer = require('multer');
const path = require('path');

// File upload configuration (multer)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});

const upload = multer({ storage: storage });

// Route for handling file uploads
app.post('/upload', upload.single('certificate_file'), (req, res) => {
  try {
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

// Listen on the specified port
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port http://localhost:${PORT}/api`);
});
