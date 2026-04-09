import { createClient } from "redis";
import dotenv from "dotenv";
import colors from "colors"; // Enables colored console logs

colors.enable(); // Enables ANSI color support in console

dotenv.config(); // Load environment variables from .env file

/**
 * @description Create and configure a Redis client using environment variables.
 * @type {import("redis").RedisClientType}
 */
const client = createClient({
  socket: {
    host: process.env.REDIS_HOST, // Redis server hostname
    port: Number(process.env.REDIS_PORT), // Redis server port (converted to number)
  },
  password: process.env.REDIS_PASSWORD, // Redis password (if set)
});

/**
 * @event error
 * @description Logs errors from the Redis client.
 */
client.on("error", (err) => {
  console.error("❌ Redis Client Error:", err);
});

/**
 * @event connect
 * @description Logs a successful Redis connection.
 */
client.on("connect", () => {
  console.log("✅ Redis connected".cyan);
});

await client.connect(); // Establish connection to Redis server

export default client;
