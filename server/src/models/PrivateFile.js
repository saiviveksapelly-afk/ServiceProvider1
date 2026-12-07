import mongoose from 'mongoose';

const privateFileSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  originalName: { type: String, required: true, maxlength: 255 },
  contentType: { type: String, required: true, maxlength: 100 },
  data: { type: Buffer, required: true },
}, { timestamps: true, versionKey: false });

const PrivateFile = mongoose.models.PrivateFile || mongoose.model('PrivateFile', privateFileSchema);
export default PrivateFile;
