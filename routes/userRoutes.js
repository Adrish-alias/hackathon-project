const express = require('express');
const User = require('../models/User');
const Point = require('../models/Point');
const { protect, authorize } = require('../middleware/authMiddleware');
const router = express.Router();

router.get('/leaderboard', protect, async (req, res) => {
  try {
    const leaderboard = await Point.find().sort({ totalPoints: -1 }).populate('household', 'address');
    console.log('Backend Leaderboard Data before sending:', leaderboard); // Add this log
    res.status(200).json({ leaderboard });
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ message: 'Error loading leaderboard' });
  }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    // Ensure only the user themselves or an admin can view full account details
    const isAuthorized = (req.user._id.toString() === req.params.id.toString()) || req.user.role === 'admin';
    if (!isAuthorized) {
      return res.status(403).json({ message: 'Not authorized to view this user\'s details' });
    }
    res.status(200).json(user);
  } catch (error) {
    console.error('Error fetching user details:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
