import multer from "multer";
import path from "path";

// ================= STORAGE =================
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "./public/temp"); // already existing
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

// ================= FILE FILTER =================
const fileFilter = (req, file, cb) => {
  // Allow product images
  if (file.fieldname === "productImage") {
    if (
      file.mimetype.startsWith("image/")
    ) {
      cb(null, true);
    } else {
      cb(Object.assign(new Error("Only image files allowed"), { status: 400 }), false);
    }
  }

  // Allow CSV for lead upload
  else if (file.fieldname === "file") {
    if (
      file.mimetype === "text/csv" ||
      file.originalname.endsWith(".csv")
    ) {
      cb(null, true);
    } else {
      cb(Object.assign(new Error("Only CSV files allowed"), { status: 400 }), false);
    }
  }

  // Reject everything else
  else {
    cb(Object.assign(new Error("Invalid file field"), { status: 400 }), false);
  }
};

// ================= MULTER INSTANCE =================
export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 60, fieldSize: 256 * 1024 },
  fileFilter,
});

// ================= EXISTING EXPORT (UNCHANGED) =================
export const uploadProductImage = upload.single("productImage");

// ================= NEW EXPORT FOR CSV =================
export const uploadCSV = upload.single("file");
