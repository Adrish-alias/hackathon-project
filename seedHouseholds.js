const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Household = require('./models/Household'); // Adjust path as necessary

dotenv.config();

const seedHouseholds = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB Connected for seeding...');

    await Household.deleteMany(); // Clear existing households (optional, for fresh start)

    const households = [
      { address: '123 Green Street, Cityville', citizen: null },
      { address: '456 Eco Avenue, Townburg', citizen: null },
      { address: '789 Recycle Road, Villagetown', citizen: null },
      { address: '101 Waste Lane, Metropolis', citizen: null },
      { address: '202 Clean Court, Urbania', citizen: null },
      { address: '303 Sorted Street, Hamlet', citizen: null },
      { address: '404 Bin Boulevard, District', citizen: null },
      { address: '505 Zero Waste Way, Borough', citizen: null },
      { address: '606 Compost Circle, Shire', citizen: null },
      { address: '707 Dumpster Drive, County', citizen: null },
    ];

    await Household.insertMany(households);
    console.log('10 Households seeded successfully!');
    mongoose.connection.close();
  } catch (error) {
    console.error('Error seeding households:', error);
    process.exit(1);
  }
};

seedHouseholds();
