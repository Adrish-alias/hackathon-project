const mongoose = require('mongoose');

const PointSchema = new mongoose.Schema({
  household: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Household',
    required: true,
    unique: true, // Each household has one points record
  },
  totalPoints: {
    type: Number,
    default: 0,
  },
}, { timestamps: true });

module.exports = mongoose.model('Point', PointSchema);
