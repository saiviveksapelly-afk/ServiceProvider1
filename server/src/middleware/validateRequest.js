import { deletePrivateFile } from '../utils/privateStorage.js';

const validateRequest = async (req, res, next) => {
  const errors = req.validationErrors || [];

  if (errors.length > 0) {
    const files = [...(req.file ? [req.file] : []), ...Object.values(req.files || {}).flat()];
    await Promise.all(files.map((file) => deletePrivateFile(file?.filename, req.runtimeEnv).catch((error) => {
      console.error(`Rejected upload cleanup failed: ${error.message}`);
    })));
    return res.status(400).json({
      success: false,
      message: 'Request validation failed.',
      errors,
    });
  }

  return next();
};

export default validateRequest;
