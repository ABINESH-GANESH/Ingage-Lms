import axios from 'axios';
import { dedupedFetch } from '../utils/requestCache';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

export interface CareerExploreItem {
  id: number;
  title: string;
  slug: string;
  category: string;
  trending?: boolean;
  icon?: string;
}

export interface ProjectExploreItem {
  id: number;
  title: string;
  slug: string;
  category: string;
  industry: string;
}

export interface ExploreData {
  careers: CareerExploreItem[];
  projects: ProjectExploreItem[];
}

export async function getExploreData(): Promise<ExploreData> {
  return dedupedFetch('explore', async () => {
    const res = await api.get<ExploreData>('/explore');
    return res.data;
  });
}

export async function getPublicProjects(industry?: string) {
  const params: Record<string, string> = {};
  if (industry && industry !== 'All') params.industry = industry;
  return dedupedFetch(`projects:${industry || 'All'}`, async () => {
    const res = await api.get('/projects', { params });
    return res.data;
  });
}

export async function getPublicProjectBySlug(slug: string) {
  const res = await api.get(`/projects/${slug}`);
  return res.data;
}
