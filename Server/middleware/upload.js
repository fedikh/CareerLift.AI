import multer from "multer";
import path from "path";

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});

export const upload = multer({ storage });

export const uploadFields = upload.fields([
  { name: "CV", maxCount: 1 },
  { name: "lettreMotivation", maxCount: 1 },
  { name: "imageProfil", maxCount: 1 },
]);

export const uploadSingle = upload.single("imageProfil");
