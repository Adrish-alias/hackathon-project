const express = require('express');
const multer = require('multer');
const path = require('path');
const Household = require('../models/Household');
const Compliance = require('../models/Compliance');
const { protect, authorize } = require('../middleware/authMiddleware');
const { updatePoints } = require('../services/pointsService');

const router = express.Router();

// Set up Multer storage for compliance photos
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/'); // Directory to store uploaded images
  },
  filename: function (req, file, cb) {
    cb(null, `${file.fieldname}-${Date.now()}${path.extname(file.originalname)}`);
  },
});

const upload = multer({ storage: storage });

// @route   POST /api/collector/verify
// @desc    Collector marks household collection and segregation rating
// @access  Private (Collector)
router.post('/verify', protect, authorize('collector'), upload.single('photo'), async (req, res) => {
  try {
    const { householdId, collected, rating } = req.body;

    if (!householdId || collected === undefined) {
      return res.status(400).json({ message: 'Household ID and collected status are required' });
    }

    if (collected === 'true' && (rating === undefined || rating === null || rating < 0 || rating > 5)) {
      return res.status(400).json({ message: 'Rating (0-5) is required if waste is collected' });
    }

    let household = await Household.findById(householdId);
    if (!household) {
      return res.status(404).json({ message: 'Household not found' });
    }

    // Assign collector to household if not already assigned (optional, for demo)
    if (!household.collector) {
      household.collector = req.user._id;
      await household.save();
    }

    const compliance = await Compliance.create({
      household: householdId,
      collector: req.user._id,
      collected: collected === 'true',
      rating: collected === 'true' ? parseInt(rating) : undefined,
      photo: req.file ? `/uploads/${req.file.filename}` : undefined,
    });

    // If collected and a rating is provided, update points for the household
    if (collected === 'true' && rating) {
      await updatePoints(householdId, 'segregation_rating', parseInt(rating));
    }

    res.status(201).json({ message: 'Compliance record created successfully', compliance });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
