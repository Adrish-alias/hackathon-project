const express = require('express');
const WasteReport = require('../models/WasteReport');
const Compliance = require('../models/Compliance');
const User = require('../models/User');
const Household = require('../models/Household');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/search/reports
// @desc    Search garbage reports
// @access  Private (Admin)
router.get('/reports', protect, authorize('admin'), async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    // Search by report ID, location, or description
    const reports = await WasteReport.find({
      $or: [
        { _id: { $regex: q, $options: 'i' } },
        { location: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } }
      ]
    })
    .populate('user', 'username email')
    .populate('approvedBy', 'username email')
    .sort({ createdAt: -1 });

    res.status(200).json({ reports });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/search/collections
// @desc    Search collection records
// @access  Private (Admin)
router.get('/collections', protect, authorize('admin'), async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    // Search by household ID or collector name
    const collections = await Compliance.find({
      $or: [
        { household: { $regex: q, $options: 'i' } }
      ]
    })
    .populate('household', 'address')
    .populate('collector', 'username email')
    .sort({ verifiedAt: -1 });

    // Also search by collector name
    const collectorCollections = await Compliance.find()
      .populate({
        path: 'collector',
        match: { 
          $or: [
            { username: { $regex: q, $options: 'i' } },
            { email: { $regex: q, $options: 'i' } }
          ]
        }
      })
      .populate('household', 'address')
      .sort({ verifiedAt: -1 });

    // Filter out null collectors and combine results
    const validCollectorCollections = collectorCollections.filter(c => c.collector);
    const allCollections = [...collections, ...validCollectorCollections];
    
    // Remove duplicates
    const uniqueCollections = allCollections.filter((collection, index, self) => 
      index === self.findIndex(c => c._id.toString() === collection._id.toString())
    );

    res.status(200).json({ collections: uniqueCollections });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @route   GET /api/search/collectors
// @desc    Search collectors
// @access  Private (Admin)
router.get('/collectors', protect, authorize('admin'), async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q) {
      return res.status(400).json({ message: 'Search query is required' });
    }

    // Search by collector name or email
    const collectors = await User.find({
      role: 'collector',
      $or: [
        { username: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } }
      ]
    });

    // Get additional data for each collector
    const collectorsWithData = await Promise.all(collectors.map(async (collector) => {
      const assignedHouseholds = await Household.find({ collector: collector._id })
        .populate('citizen', 'username email');
      
      const collectionRecords = await Compliance.find({ collector: collector._id })
        .populate('household', 'address')
        .sort({ verifiedAt: -1 });

      const totalCollections = collectionRecords.length;
      const successfulCollections = collectionRecords.filter(c => c.collected).length;
      const averageRating = collectionRecords.length > 0 
        ? collectionRecords.reduce((sum, c) => sum + (c.rating || 0), 0) / collectionRecords.length 
        : 0;

      return {
        ...collector.toObject(),
        assignedHouseholds,
        collectionRecords,
        totalCollections,
        successfulCollections,
        averageRating: Math.round(averageRating * 100) / 100
      };
    }));

    res.status(200).json({ collectors: collectorsWithData });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
