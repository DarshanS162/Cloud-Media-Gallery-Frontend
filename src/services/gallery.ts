import { api } from '../api/client';
import { MediaItem } from '../types';

// const SEED_TOTAL = 150;
// const PAGE_SIZE = 24;



export async function fetchGalleryPage(userId:number,mediaType:string,page: number): Promise<{items: MediaItem[]; hasMore: boolean }> {
  const res = await api.get(`/media/get-all-media/${userId}?mediaType=${mediaType}`, { 
    params: { page },
  });
  const { data, pagination } = res.data;

  return {  
    items: data,
    hasMore: pagination.currentPage < pagination.totalPages
  }
};