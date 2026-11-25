export interface IFaceService {
  registerFace(userId: string, imageData: string): Promise<{ templateId: string }>;
  verifyFace(userId: string, imageData: string): Promise<{ matched: boolean; score?: number }>;
  deleteFace(userId: string): Promise<void>;
}
