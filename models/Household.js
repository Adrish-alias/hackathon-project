const mongoose = require('mongoose');

const HouseholdSchema = new mongoose.Schema({
  address: {
    type: String,
    required: true,
    unique: true,
  },
  citizen: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  }],
  collector: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Household', HouseholdSchema);
