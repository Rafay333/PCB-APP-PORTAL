/**
 * Stub API for future face recognition integration.
 * Not used while FACE_RECOGNITION_ENABLED is false.
 */
export const faceApi = {
  register: async (_imageData: string): Promise<never> => {
    throw new Error('Face recognition is not enabled');
  },
  verify: async (_imageData: string): Promise<never> => {
    throw new Error('Face recognition is not enabled');
  },
  delete: async (_userId: string): Promise<never> => {
    throw new Error('Face recognition is not enabled');
  },
};
