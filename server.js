import app from "./app.js";
import { connectDB } from "./config/db.js";
import { logger } from "./utils/logger.js";

const PORT = process.env.PORT ?? 3000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  logger.error("APP", "JWT_SECRET must have at least 32 characters");
  process.exit(1);
}

await connectDB();
app.listen(PORT, () => logger.info("APP", `Server running on http://localhost:${PORT}`));
