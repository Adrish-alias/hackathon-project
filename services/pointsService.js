const Point = require('../models/Point');
const Training = require('../models/Training');
const Compliance = require('../models/Compliance');
const WasteReport = require('../models/WasteReport');
const PointHistory = require('../models/PointHistory'); // Import PointHistory model

const POINTS_CONFIG = {
  TRAINING_COMPLETION: 100,
  WASTE_REPORT_APPROVAL: 20,
  SEGREGATION_RATING: {
    0: 0, // None = 0 points
    1: 5, // Very Poor = 5 points
    2: 10, // Poor = 10 points
    3: 15, // Moderate = 15 points
    4: 20, // Good = 20 points
    5: 25, // Perfect = 25 points
  },
};

const updatePoints = async (householdId, type, value = null) => {
  try {
    let points = await Point.findOne({ household: householdId });

    if (!points) {
      points = await Point.create({ household: householdId, totalPoints: 0 });
    }

    let description = '';
    let pointsAwarded = 0;

    switch (type) {
      case 'training_completion':
        pointsAwarded = POINTS_CONFIG.TRAINING_COMPLETION;
        description = 'Completed training module';
        points.totalPoints += pointsAwarded; // Award points for training completion to household
        break;
      case 'segregation_rating':
        if (value >= 0 && value <= 5) {
          pointsAwarded = POINTS_CONFIG.SEGREGATION_RATING[value];
          description = `Waste segregation rated ${value} stars`;
          points.totalPoints += pointsAwarded;
        }
        break;
      case 'waste_report_approval':
        pointsAwarded = POINTS_CONFIG.WASTE_REPORT_APPROVAL;
        description = 'Waste report approved';
        points.totalPoints += pointsAwarded;
        break;
      case 'quiz_completion': // New type for quizzes
        pointsAwarded = value; // Value will be the points earned from quiz
        description = 'Completed quiz';
        points.totalPoints += pointsAwarded;
        break;
      default:
        console.warn(`Unknown point type: ${type}`);
        return;
    }

    await points.save();

    // Create a new PointHistory record
    if (pointsAwarded > 0) {
      await PointHistory.create({
        household: householdId,
        type: type.toUpperCase(),
        points: pointsAwarded,
        description,
      });
    }

    console.log(`Household ${householdId} points updated for ${type}. New total: ${points.totalPoints}`);
    return points;
  } catch (error) {
    console.error(`Error updating points for household ${householdId} and type ${type}:`, error);
    throw error; // Re-throw to be handled by the caller
  }
};

module.exports = { updatePoints, POINTS_CONFIG };
