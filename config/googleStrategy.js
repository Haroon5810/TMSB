import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import bcrypt from "bcrypt";

import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import {
  generateAccessToken,
  generateRefreshToken,
  generateTempToken,
} from "../utils/token.js";
import generateUniqueUsername from "../utils/unique-username.js";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_REDIRECT_URL,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        console.log(profile);
        const email = profile.emails[0].value;
        const googleId = profile.id;
        const username = profile.displayName;
        let user = await User.findOne({ googleId });
        if (!user) {
          // If not found by Google ID, check if user exists by email
          user = await User.findOne({ email });

          if (user) {
            // Link existing user to Google account
            user.googleId = googleId;
            await user.save();
          } else {
            const hashedPassword = await bcrypt.hash(
              process.env.SECURE_PASSWORD ||
                "1234567890QWERTYUI!@#$%^&*@#$%^@#$%^T",
              10
            );
            const uniqueUsername = await generateUniqueUsername(
              profile.displayName
            );

            // Create new user
            user = await User.create({
              email,
              username: uniqueUsername,
              googleId,
              isVerified: true,
              password: hashedPassword, // Replace with a secure value or auth-only strategy
            });
          }
        }
        if (!user.onBoarding) {
          const payload = {
            userid: user._id,
            email: user.email,
            countryCode: user.countryCode,
            phoneNumber: user.phoneNumber,
          };
          const newtempToken = await generateTempToken(payload, true);
          return done(null, { user, newtempToken, onBoarding: true });
        }
        // Generate token
        const accessToken = await generateAccessToken(user);
        const refreshToken = await generateRefreshToken(user);

        return done(null, { user, accessToken, refreshToken });
      } catch (error) {
        console.error("Google Strategy Error:", error);
        return done(error, null);
      }
    }
  )
);
passport.serializeUser((user, done) => {
  console.log(user);
  done(null, user.user._id); // save user ID in session
});

passport.deserializeUser(async (id, done) => {
  // console.log)
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (err) {
    done(err, null);
  }
});
export default passport;
