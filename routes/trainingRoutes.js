const express = require('express');
const Training = require('../models/Training');
const Household = require('../models/Household'); // Import Household model
const { protect } = require('../middleware/authMiddleware');
const { updatePoints } = require('../services/pointsService');

const router = express.Router();

// @route   GET /api/training/:userId
// @desc    Get training status for a user
// @access  Private
router.get('/:userId', protect, async (req, res) => {
  try {
    const training = await Training.findOne({ user: req.params.userId });
    res.status(200).json({ completed: training ? training.completed : false });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   POST /api/training/complete
// @desc    Mark training as complete for a user and award household points
// @access  Private
router.post('/complete', protect, async (req, res) => {
  try {
    const household = await Household.findOne({ citizen: req.user._id });

    if (!household) {
      return res.status(404).json({ message: 'Household not found for this citizen.' });
    }

    let training = await Training.findOne({ user: req.user._id });

    if (training) {
      // If training record exists, update it if not already completed
      if (!training.completed) {
        training.completed = true;
        training.completedAt = Date.now();
        await training.save();
        await updatePoints(household._id, 'training_completion'); // Pass household ID
        res.status(200).json({ message: 'Training marked as complete' });
      } else {
        res.status(200).json({ message: 'Training already completed' });
      }
    } else {
      // If no training record, create a new one as completed
      training = await Training.create({
        user: req.user._id,
        completed: true,
        completedAt: Date.now(),
      });
      await updatePoints(household._id, 'training_completion'); // Pass household ID
      res.status(201).json({ message: 'Training marked as complete' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
