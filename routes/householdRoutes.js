const express = require('express');
const Household = require('../models/Household');
const Compliance = require('../models/Compliance');
const Point = require('../models/Point'); // Correctly import Point model
console.log('Point model loaded:', Point); // Debugging line
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/household/:householdId/reports
// @desc    Get all collection reports for a specific household
// @access  Private (Citizen of household, Admin, Green Champion, Collector assigned to household)
router.get('/:householdId/reports', protect, async (req, res) => {
  try {
    const { householdId } = req.params;

    const household = await Household.findById(householdId);
    if (!household) {
      return res.status(404).json({ message: 'Household not found' });
    }

    // Authorization check
    const isAuthorized = (
      (req.user.role === 'citizen' && household.citizen.includes(req.user._id)) ||
      req.user.role === 'admin' ||
      req.user.role === 'green_champion' ||
      (req.user.role === 'collector' && household.collector && household.collector.toString() === req.user._id.toString())
    );

    if (!isAuthorized) {
      return res.status(403).json({ message: 'Not authorized to view these reports' });
    }

    const reports = await Compliance.find({ household: householdId }).sort({ verifiedAt: -1 });

    res.status(200).json(reports);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/household/:id
// @desc    Get single household details
// @access  Private (Admin, Green Champion, Citizen of household, Collector assigned to household)
router.get('/:id', protect, async (req, res) => {
  try {
    const household = await Household.findById(req.params.id)
      .populate('citizen', 'username email') // Populate all linked citizens
      .populate('collector', 'username email');

    if (!household) {
      return res.status(404).json({ message: 'Household not found' });
    }

    // Authorization check
    console.log('Backend Auth: req.user._id', req.user._id);
    console.log('Backend Auth: req.user.role', req.user.role);
    console.log('Backend Auth: household._id', household._id);
    console.log('Backend Auth: household.citizen', household.citizen);
    const isAuthorized = (
      (req.user.role === 'citizen' && household.citizen.map(c => c._id.toString()).includes(req.user._id.toString())) ||
      req.user.role === 'admin' ||
      req.user.role === 'green_champion' ||
      (req.user.role === 'collector' && household.collector && household.collector.toString() === req.user._id.toString())
    );
    console.log('Backend Auth: isAuthorized', isAuthorized);

    if (!isAuthorized) {
      return res.status(403).json({ message: 'Not authorized to view this household' });
    }

    // Fetch total points for the household
    const points = await Point.findOne({ household: req.params.id });
    const totalPoints = points ? points.totalPoints : 0;

    res.status(200).json({ ...household.toObject(), totalPoints });
  } catch (error) {
    console.error('Error fetching household details:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/household/:id
// @desc    Delete a household
// @access  Private (Admin Only)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const household = await Household.findById(req.params.id);

    if (!household) {
      return res.status(404).json({ message: 'Household not found' });
    }

    await household.deleteOne();

    // Optionally delete associated points and compliance records as well
    await Point.deleteOne({ household: req.params.id });
    await Compliance.deleteMany({ household: req.params.id });

    res.status(200).json({ message: 'Household removed' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
