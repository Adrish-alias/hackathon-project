const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Household = require('./models/Household'); // Adjust path as needed

dotenv.config();

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB Connected for migration...');
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }
};

const migrateHouseholds = async () => {
  await connectDB();

  try {
    const householdsToUpdate = await Household.find({
      citizen: { $not: { $type: 'array' } } // Find documents where 'citizen' is not an array
    });

    console.log(`Found ${householdsToUpdate.length} households to update.`);

    for (const household of householdsToUpdate) {
      household.citizen = []; // Set it to an empty array
      await household.save();
      console.log(`Updated household ${household._id}: citizen field set to empty array.`);
    }

    console.log('Household migration completed successfully.');
  } catch (error) {
    console.error('Error during household migration:', error);
  } finally {
    mongoose.disconnect();
    console.log('MongoDB Disconnected.');
  }
};

migrateHouseholds();
