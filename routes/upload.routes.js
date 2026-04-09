// routes/upload.js
import express from "express";
const router = express.Router();
import { uploadMiddleware } from "../middlewares/uploadmiddlware.js";

/**
 * @route   POST /api/image/upload (Cloudinary)
 * @desc    Upload a single image file
 * @access  Public (or protected if needed)
 */
router.post("/singel", uploadMiddleware("image"), (req, res) => {
  res.status(200).json({
    success: true,
    imageUrl: req.cloudinaryUrl,
  });
});
/**
 * @route   POST /api/image/upload-multiple
 * @desc    Upload multiple image files
 * @access  Public (or protected if needed)
 */
router.post("/bulk", uploadMiddleware("images", true), (req, res) => {
  res.status(200).json({
    success: true,
    imageUrls: req.cloudinaryUrls,
  });
});

export default router; // ES Module style

// module.exports = router;
