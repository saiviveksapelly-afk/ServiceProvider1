import mongoose from 'mongoose';

const serviceLocationSchema = new mongoose.Schema(
  {
    address: { type: String, trim: true, maxlength: 300 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    pincode: { type: String, trim: true, maxlength: 20 },
  },
  { _id: false },
);

const documentSchema = new mongoose.Schema({
  documentType: {
    type: String,
    required: [true, 'Document type is required'],
    enum: ['identity_verification', 'address_proof', 'other'],
    trim: true,
    maxlength: [100, 'Document type cannot exceed 100 characters'],
  },
  fileName: {
    type: String,
    required: [true, 'File name is required'],
    trim: true,
    maxlength: [255, 'File name cannot exceed 255 characters'],
  },
  filePath: {
    type: String,
    required: [true, 'File path is required'],
    trim: true,
    maxlength: [1000, 'File path cannot exceed 1000 characters'],
  },
  uploadedAt: { type: Date, default: Date.now, required: true },
});

const providerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      unique: true,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, 'Phone number cannot exceed 30 characters'],
    },
    profilePhoto: { type: String, trim: true, maxlength: 1000 },
    serviceCategories: {
      type: [{ type: String, trim: true, maxlength: 100 }],
      default: [],
    },
    skills: {
      type: [{ type: String, trim: true, maxlength: 100 }],
      default: [],
    },
    experience: { type: Number, min: [0, 'Experience cannot be negative'] },
    bio: { type: String, trim: true, maxlength: [2000, 'Bio cannot exceed 2000 characters'] },
    serviceLocation: { type: serviceLocationSchema, default: () => ({}) },
    documents: { type: [documentSchema], default: [] },
    applicationStatus: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'rejected'],
      default: 'draft',
      required: true,
    },
    rejectionRemarks: { type: String, trim: true, maxlength: 2000 },
    submittedAt: { type: Date },
    reviewedAt: { type: Date },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },
  { timestamps: true },
);

providerSchema.index({ applicationStatus: 1, createdAt: -1 });
providerSchema.index({ 'serviceLocation.city': 1 });
providerSchema.index({ serviceCategories: 1 });

const Provider = mongoose.model('Provider', providerSchema);

export default Provider;
