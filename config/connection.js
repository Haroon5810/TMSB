import mongoose from "mongoose";

/**
 * Connect to the MongoDB database using Mongoose.
 * Uses the MONGO_URL environment variable.
 */
const ConnectDataBase = async () => {
  const mongoUrl = process.env.MONGO_URL;

  if (!mongoUrl) {
    console.error("❌ MONGO_URL not defined in environment variables.");
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(mongoUrl);

    console.log(
      `✅ MongoDB Connected: ${conn.connection.host}`.red.underline
    );

    // Drop old unique index on boardcolumns that required organizationId
    try {
      const col = conn.connection.collection("boardcolumns");
      await col.dropIndex("organizationId_1_statusKey_1");
      console.log("✅ Dropped old boardcolumns organizationId unique index");
    } catch (e) {
      // Index may not exist or already dropped — that's fine
    }
  } catch (error) {
    console.error(`❌ MongoDB connection error: ${error.message}`.red.bold);
    process.exit(1); // Exit with failure
  }
};

export default ConnectDataBase;
