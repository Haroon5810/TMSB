// utils/cloudinary.js

import { v2 as cloudinary } from 'cloudinary';

/**
 * @fileoverview Configuration and export of the Cloudinary client.
 * This module sets up Cloudinary with environment variables and exports the configured client
 * for use in uploading, deleting, and managing media assets.
 */

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/**
 * Cloudinary client instance configured with environment variables.
 * @see https://cloudinary.com/documentation/node_integration
 */
export default cloudinary;
