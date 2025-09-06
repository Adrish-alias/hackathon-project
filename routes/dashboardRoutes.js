const express = require('express');
const User = require('../models/User');
const WasteReport = require('../models/WasteReport');
const Compliance = require('../models/Compliance');
const Point = require('../models/Point');
const Household = require('../models/Household');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

// @route   GET /api/dashboard/:role
// @desc    Get dashboard data based on user role
// @access  Private (Admin, Green Champion, Collector)
router.get('/:role', protect, authorize('admin', 'green_champion', 'collector'), async (req, res) => {
  try {
    const { role } = req.params;
    let data = {};

    if (role === 'admin') {
      // Admin dashboard data
      const totalUsers = await User.countDocuments();
      const usersByRole = await User.aggregate([
        { $group: { _id: '$role', count: { $sum: 1 } } },
      ]);
      const totalReports = await WasteReport.countDocuments();
      const reportsByStatus = await WasteReport.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]);
      const totalComplianceRecords = await Compliance.countDocuments();
      const complianceRate = await Compliance.aggregate([
        { $group: { _id: '$collected', count: { $sum: 1 } } },
      ]);
      const totalPoints = await Point.aggregate([
        { $group: { _id: null, total: { $sum: '$totalPoints' } } },
      ]);

      data = {
        totalUsers,
        usersByRole,
        totalReports,
        reportsByStatus,
        totalComplianceRecords,
        complianceRate,
        totalPoints: totalPoints[0] ? totalPoints[0].total : 0,
        allHouseholds: await Household.find()
          .populate('citizen', 'username email')
          .populate('collector', 'username email'),
      };

      // Fetch additional data for all households for admin view
      const allHouseholdsData = await Promise.all(data.allHouseholds.map(async (household) => {
        const latestCompliance = await Compliance.findOne({ household: household._id })
          .sort({ verifiedAt: -1 })
          .select('collected rating verifiedAt');
        const householdPoints = await Point.findOne({ household: household._id });
        const allReports = await Compliance.find({ household: household._id });

        return {
          ...household.toObject(),
          latestCompliance,
          totalPoints: householdPoints ? householdPoints.totalPoints : 0,
          allReports, // All collection reports for this household
        };
      }));

      data.allHouseholds = allHouseholdsData; // Overwrite with enriched data

    } else if (role === 'green_champion') {
      // Green Champion dashboard data
      // For now, fetch all pending reports and overall compliance
      const pendingReports = await WasteReport.find({ status: 'pending' }).populate('user', 'username email');
      const recentCompliance = await Compliance.find().sort({ verifiedAt: -1 }).limit(10).populate('household', 'address').populate('collector', 'username email');
      const topCitizens = await Point.find().sort({ totalPoints: -1 }).limit(5).populate({
        path: 'household',
        populate: {
          path: 'citizen',
          select: 'username email'
        }
      });

      data = {
        pendingReports,
        recentCompliance,
        topCitizens,
      };

    } else if (role === 'collector') {
      // Collector dashboard data
      // For now, list all households and their latest compliance
      const households = await Household.find().populate({
        path: 'citizen',
        select: 'username email'
      });
      
      const householdsWithCompliance = await Promise.all(households.map(async (household) => {
        const latestCompliance = await Compliance.findOne({ household: household._id })
          .sort({ verifiedAt: -1 })
          .select('collected rating verifiedAt');
        return { ...household.toObject(), latestCompliance };
      }));

      const recentReports = await WasteReport.find({ status: 'pending' }).sort({ createdAt: -1 }).limit(5).populate('user', 'username email location');

      data = {
        households: householdsWithCompliance,
        recentReports,
      };
    } else {
      return res.status(400).json({ message: 'Invalid dashboard role' });
    }

    res.status(200).json(data);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
