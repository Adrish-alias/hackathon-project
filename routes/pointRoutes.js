const express = require('express');
const Point = require('../models/Point');
const PointHistory = require('../models/PointHistory'); // Import PointHistory model
const Household = require('../models/Household'); // Import Household model
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/points/:householdId
// @desc    Get total points for a household
// @access  Private (Citizen can view their household's points, Admin/Green Champion can view others)
router.get('/:householdId', protect, async (req, res) => {
  try {
    const { householdId } = req.params;

    // Check if the requesting user is part of this household or is an admin/green_champion
    const household = await Household.findById(householdId);
    if (!household) {
      return res.status(404).json({ message: 'Household not found' });
    }

    const isAuthorized = req.user.role === 'admin' || req.user.role === 'green_champion' || household.citizen.includes(req.user._id);

    if (!isAuthorized) {
      return res.status(403).json({ message: 'Not authorized to view these points' });
    }

    const points = await Point.findOne({ household: householdId });

    if (points) {
      res.status(200).json(points);
    } else {
      // If no points record exists, return 0 points
      res.status(200).json({ household: householdId, totalPoints: 0 });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/points/history/:householdId
// @desc    Get points history for a household
// @access  Private (Citizen can view their household's history, Admin/Green Champion can view others)
router.get('/history/:householdId', protect, async (req, res) => {
  try {
    const { householdId } = req.params;

    // Check if the requesting user is part of this household or is an admin/green_champion
    const household = await Household.findById(householdId);
    if (!household) {
      return res.status(404).json({ message: 'Household not found' });
    }

    const isAuthorized = req.user.role === 'admin' || req.user.role === 'green_champion' || household.citizen.includes(req.user._id);

    if (!isAuthorized) {
      return res.status(403).json({ message: 'Not authorized to view this points history' });
    }

    const history = await PointHistory.find({ household: householdId }).sort({ date: -1 });
    res.status(200).json({ history });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
