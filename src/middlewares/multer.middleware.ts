import crypto from "crypto";
import path from "path";
import multer from 'multer';

const storage = multer.diskStorage({
  destination: function (_req,_file, cb) {
    cb(null, "./public/temp");
  },
  filename: function (_req, file, cb) {
    // crypto.randomBytes(16, function (err, raw) {
    //   if (err) return cb(err)
      const ext =  path.extname(file.originalname);
      const uniqueSuffix = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`
      cb(null, `${uniqueSuffix}${ext}`)

  }
})

export const upload = multer(
    {
        storage,
    }
)
