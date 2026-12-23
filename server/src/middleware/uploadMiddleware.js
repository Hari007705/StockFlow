const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'products');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  // Random file name: the original name from the user is never used on disk.
  filename: (req, file, cb) => cb(null, `${crypto.randomUUID()}${ALLOWED[file.mimetype]}`),
});

const uploadProductImage = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (ALLOWED[file.mimetype]) cb(null, true);
    else cb(new ApiError(400, 'Only JPG, PNG or WEBP images are allowed'));
  },
}).single('image');

// Wraps multer so its errors use our normal JSON error format.
const handleImageUpload = (req, res, next) => {
  uploadProductImage(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(new ApiError(400, 'Image must be smaller than 2 MB'));
    return next(err instanceof ApiError ? err : new ApiError(400, err.message));
  });
};

// Deletes an uploaded image file; ignores files that are already gone.
const removeImageFile = (imagePath) => {
  if (!imagePath) return;
  const file = path.join(UPLOAD_DIR, path.basename(imagePath));
  fs.promises.unlink(file).catch(() => {});
};

module.exports = { handleImageUpload, removeImageFile };
