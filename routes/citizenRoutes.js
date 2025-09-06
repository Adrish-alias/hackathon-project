const express = require('express');
const Household = require('../models/Household');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   POST /api/citizen/link-household
// @desc    Link a citizen to a household
// @access  Private
router.post('/link-household', protect, async (req, res) => {
  const { householdId } = req.body;

  try {
    const household = await Household.findById(householdId);

    if (!household) {
      return res.status(404).json({ message: 'Household not found' });
    }

    // Check if the citizen is already linked to this household
    if (household.citizen.includes(req.user._id)) {
      return res.status(400).json({ message: 'Citizen is already linked to this household' });
    }

    household.citizen.push(req.user._id);
    await household.save();

    // Update the user's household ID in their localStorage on the frontend
    // (This part is not done on the backend, but a reminder for frontend)
    res.status(200).json({ message: 'Household linked successfully', household: { _id: household._id, address: household.address } });

  } catch (error) {
    console.error('Error linking household:', error);
    res.status(500).json({ message: 'Server error during household linking' });
  }
});

// @route   GET /api/citizen/my-household (New route for citizen to fetch their linked household)
// @desc    Get the household linked to the current citizen
// @access  Private
router.get('/my-household', protect, async (req, res) => {
  try {
    const household = await Household.findOne({ citizen: req.user._id });

    if (!household) {
      return res.status(404).json({ message: 'No household linked to this citizen' });
    }

    res.status(200).json({ household });
  } catch (error) {
    console.error("Error fetching citizen's household:", error);
    res.status(500).json({ message: 'Server error fetching household' });
  }
});

module.exports = router;
