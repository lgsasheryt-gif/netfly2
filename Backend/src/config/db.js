const mongoose = require("mongoose");
const env = require("./env");
const logger = require("./logger");

mongoose.set("strictQuery", true);
// Expose the virtual "id" alongside "_id" in every JSON response.
mongoose.set("toJSON", { virtuals: true });

async function connectDB() {
  await mongoose.connect(env.MONGO_URI);
  logger.info("MongoDB connected");
  return mongoose.connection;
}

module.exports = connectDB;
