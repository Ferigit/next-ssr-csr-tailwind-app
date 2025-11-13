// lib/api/navbar.ts
import { ServerApiClient } from './server';

export interface NavbarData {
  items?: Array<{
    id: string;
    title: string;
    url?: string;
    icon?: string;
    children?: Array<{
      id: string;
      title: string;
      url: string;
    }>;
  }>;
  user?: {
    name: string;
    avatar?: string;
  };
}

export async function fetchNavbarData(): Promise<{
  data?: NavbarData;
  error?: string;
  needsAuth?: boolean;
  needsSessionManagement?: boolean;
}> {
  return await ServerApiClient.fetch<NavbarData>('/vodaod/navigationbar');
}