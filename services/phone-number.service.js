import twilio from "twilio";
import dotenv from "dotenv";
dotenv.config();

// Twilio Credentials
const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

/**
 * Send an SMS using the Twilio client
 * @param {string} message - Text message to be sent
 * @returns {Promise<void>}
 */
export const SendSms = async (message, phoneNumber = "+923174303225") => {
  try {
    const sms = await client.messages.create({
      to: phoneNumber, // You can modify this to accept a dynamic 'to' parameter if needed
      from: process.env.TWILIO_PHONE_NUMBER,
      body: message,
    });

    console.log("SMS sent: %s", sms.sid);
  } catch (error) {
    console.error("Error sending SMS:", error);
    throw new Error("Failed to send SMS");
  }
};
