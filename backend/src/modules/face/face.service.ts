import { IFaceService } from './face.service.interface';

/**
 * Stub face service. Replace with a real implementation when face recognition is enabled.
 */
export class FaceService implements IFaceService {
  async registerFace(_userId: string, _imageData: string): Promise<{ templateId: string }> {
    throw new Error('Not implemented');
  }

  async verifyFace(
    _userId: string,
    _imageData: string,
  ): Promise<{ matched: boolean; score?: number }> {
    throw new Error('Not implemented');
  }

  async deleteFace(_userId: string): Promise<void> {
    throw new Error('Not implemented');
  }
}

export const faceService = new FaceService();
