let workerEnv = null;

export const setWorkerEnv = (env) => { workerEnv = env; };
export const getRuntimeEnv = () => workerEnv || process.env;
export const getRuntimeValue = (key) => getRuntimeEnv()[key];
