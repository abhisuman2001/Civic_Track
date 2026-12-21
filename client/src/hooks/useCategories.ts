import { useState, useEffect } from 'react';
import axios from 'axios';

interface Category {
  id: number;
  name: string;
  description: string;
  color: string;
  icon?: string;
}

export const useCategories = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';
        const response = await axios.get(`${baseUrl}/issues/categories`);
        
        if ((response.data as any).status === 'success') {
          setCategories((response.data as any).data);
        } else {
          throw new Error('Failed to fetch categories');
        }
      } catch (err: any) {
        const message = err.response?.data?.message || 'Failed to fetch categories';
        setError(message);
        console.error('Categories fetch error:', err);
        
        // Fallback to hardcoded categories if API fails
        setCategories([
          { id: 1, name: 'Road Maintenance', description: 'Issues related to road conditions, potholes, and maintenance', color: '#8B5CF6', icon: '🛣️' },
          { id: 2, name: 'Street Lighting', description: 'Street lights, lighting issues, and illumination problems', color: '#F59E0B', icon: '💡' },
          { id: 3, name: 'Sanitation & Waste', description: 'Garbage collection, waste management, and cleanliness', color: '#10B981', icon: '🗑️' },
          { id: 4, name: 'Water Supply', description: 'Water supply issues, leaks, and water quality problems', color: '#3B82F6', icon: '💧' },
          { id: 5, name: 'Public Safety', description: 'Safety concerns, security issues, and emergency situations', color: '#EF4444', icon: '🚨' },
          { id: 6, name: 'Parks & Recreation', description: 'Parks, playgrounds, and recreational facility issues', color: '#059669', icon: '🌳' },
          { id: 7, name: 'Traffic & Transportation', description: 'Traffic signals, signs, and transportation issues', color: '#DC2626', icon: '🚦' },
          { id: 8, name: 'Noise Pollution', description: 'Noise complaints and sound pollution issues', color: '#7C3AED', icon: '🔊' },
          { id: 9, name: 'Vandalism', description: 'Property damage, graffiti, and vandalism reports', color: '#F97316', icon: '🎨' },
          { id: 10, name: 'Accessibility', description: 'Accessibility issues and disability-related concerns', color: '#0EA5E9', icon: '♿' },
          { id: 11, name: 'Other', description: 'Other civic issues not covered in specific categories', color: '#6B7280', icon: '📝' }
        ]);
      } finally {
        setIsLoading(false);
      }
    };

    void fetchCategories();
  }, []);

  return { categories, isLoading, error };
};

export type { Category };
