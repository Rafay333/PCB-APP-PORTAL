import { apiClient } from '../../api/client';
import { ApiResponse, User } from '../../types/api';

export type FaceStatus = {
  faceRegistered: boolean;
  faceRegisteredAt: string | null;
  facePhotoPath: string | null;
  faceRecognitionEnabled: boolean;
};

export type FaceRegisterResult = {
  user: User;
  photoPath: string;
  faceRecognitionEnabled: boolean;
};

export const faceApi = {
  status: async () => {
    const { data } = await apiClient.get<ApiResponse<FaceStatus>>('/face/status');
    return data.data;
  },

  /** CDA / SmartSWM: exactly 3 local file URIs → image0..image2 */
  register: async (photoUris: [string, string, string], userId?: string) => {
    const form = new FormData();
    if (userId) form.append('userId', userId);
    for (let i = 0; i < 3; i += 1) {
      form.append(`image${i}`, {
        uri: photoUris[i],
        name: `image${i}.jpg`,
        type: 'image/jpeg',
      } as unknown as Blob);
    }
    const { data } = await apiClient.post<ApiResponse<FaceRegisterResult>>('/face/register', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    });
    return data.data;
  },

  remove: async () => {
    const { data } = await apiClient.delete<ApiResponse<{ removed: boolean }>>('/face/me');
    return data.data;
  },
};