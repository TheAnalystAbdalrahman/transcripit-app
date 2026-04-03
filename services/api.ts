import axios from 'axios';
import { config } from '@/constants/config';
import { VideoTranscript, Language } from '@/types';

const api = axios.create({
  baseURL: config.apiUrl,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export interface FetchTranscriptParams {
  url: string;
  language?: string;
}

export interface ApiError {
  message: string;
  status?: number;
}

export const transcriptApi = {
  async fetchTranscript(
    params: FetchTranscriptParams
  ): Promise<VideoTranscript> {
    try {
      const response = await api.post<VideoTranscript>('/transcript', params);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw {
          message: error.response?.data?.message || error.message,
          status: error.response?.status,
        } as ApiError;
      }
      throw {
        message: 'An unexpected error occurred',
      } as ApiError;
    }
  },

  async getTranscript(
    videoId: string,
    language?: string
  ): Promise<VideoTranscript> {
    try {
      const response = await api.get<VideoTranscript>(
        `/transcript/${videoId}`,
        {
          params: { language },
        }
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw {
          message: error.response?.data?.message || error.message,
          status: error.response?.status,
        } as ApiError;
      }
      throw {
        message: 'An unexpected error occurred',
      } as ApiError;
    }
  },

  async getAvailableLanguages(videoId: string): Promise<Language[]> {
    try {
      const response = await api.get<{ languages: Language[] }>(
        `/languages/${videoId}`
      );
      return response.data.languages;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        throw {
          message: error.response?.data?.message || error.message,
          status: error.response?.status,
        } as ApiError;
      }
      throw {
        message: 'An unexpected error occurred',
      } as ApiError;
    }
  },
};

export default api;
