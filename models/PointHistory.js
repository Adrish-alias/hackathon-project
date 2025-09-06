const mongoose = require('mongoose');

const pointHistorySchema = new mongoose.Schema({
  household: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    required: true,
  },
  type: {
    type: String,
    enum: ['TRAINING_COMPLETION', 'WASTE_REPORT_APPROVAL', 'SEGREGATION_RATING', 'QUIZ_COMPLETION'],
    required: true,
  },
  points: {
    type: Number,
    required: true,
  },
  date: {
    type: Date,
    default: Date.now,
  },
  description: {
    type: String,
  },
});

module.exports = mongoose.model('PointHistory', pointHistorySchema);
