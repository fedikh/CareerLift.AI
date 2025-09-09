import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the root directory
dotenv.config({ path: path.resolve(__dirname, "../.env") });

export const {
  GROQ_API_KEY,
  OPENROUTER_API_KEY,
  JWT_SECRET,
  DB_HOST,
  DB_USER,
  DB_PASSWORD,
  DB_NAME,
  EMAIL_USER,
  EMAIL_PASS,
  PORT,
  NODE_ENV,
} = process.env;

// Log for debugging
console.log("Environment variables loaded:");
console.log(
  "GROQ_API_KEY:",
  GROQ_API_KEY ? "***" + GROQ_API_KEY.slice(-4) : "NOT FOUND"
);
