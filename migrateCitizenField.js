const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Household = require('./models/Household'); // Adjust path if necessary

dotenv.config();

const migrateCitizenField = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected for migration.');

    // Find households where 'citizen' is NOT an array (i.e., it's a single ObjectId)
    const householdsToMigrate = await Household.find({
      citizen: { $not: { $type: 'array' } }
    });

    if (householdsToMigrate.length === 0) {
      console.log('No households found requiring migration.');
      mongoose.disconnect();
      return;
    }

    console.log(`Found ${householdsToMigrate.length} households to migrate.`);

    for (const household of householdsToMigrate) {
      const oldCitizenId = household.citizen;
      // Update the document to convert the single ObjectId into an array containing that ObjectId
      await Household.updateOne(
        { _id: household._id },
        { $set: { citizen: [oldCitizenId] } }
      );
      console.log(`Migrated household ${household._id}: citizen field converted from ${oldCitizenId} to [${oldCitizenId}].`);
    }

    console.log('Migration complete.');
  } catch (error) {
    console.error('Error during migration:', error);
  } finally {
    mongoose.disconnect();
    console.log('MongoDB disconnected.');
  }
};

migrateCitizenField();
