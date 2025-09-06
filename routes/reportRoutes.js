const express = require('express');
const multer = require('multer');
const path = require('path');
const WasteReport = require('../models/WasteReport');
const { protect, authorize } = require('../middleware/authMiddleware');
const { updatePoints } = require('../services/pointsService');

const router = express.Router();

// Set up Multer storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // Directory to store uploaded images
  },
  filename: function (req, file, cb) {
    cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({ storage: storage });

// @route   POST /api/report/upload
// @desc    Upload waste report with geo-tagged photo
// @access  Private (Citizen)
router.post('/upload', protect, authorize('citizen'), upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No photo uploaded' });
    }

    const { latitude, longitude, description } = req.body;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Location (latitude, longitude) is required' });
    }

    const report = await WasteReport.create({
      user: req.user._id,
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)],
      },
      photo: `/uploads/${req.file.filename}`, // Store the path to the uploaded file
      description,
    });

    res.status(201).json({ message: 'Waste report uploaded successfully', report });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   PUT /api/report/:id/approve
// @desc    Approve a waste report and award points
// @access  Private (Green Champion, Admin)
router.put('/:id/approve', protect, authorize('green_champion', 'admin'), async (req, res) => {
  try {
    const report = await WasteReport.findById(req.params.id);

    if (!report) {
      return res.status(404).json({ message: 'Waste report not found' });
    }

    if (report.status === 'approved') {
      return res.status(200).json({ message: 'Report already approved' });
    }

    report.status = 'approved';
    report.approvedBy = req.user._id;
    report.approvedAt = Date.now();
    await report.save();

    // Award points to the user who submitted the report
    await updatePoints(report.user, 'waste_report_approval');

    res.status(200).json({ message: 'Waste report approved successfully', report });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
