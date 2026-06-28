import type { Category } from '@/shared/types';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'alimentacao', label: 'Alimentação', icon: 'silverware-fork-knife', color: '#F2682E' },
  { id: 'transporte', label: 'Transporte', icon: 'car-outline', color: '#1593D8' },
  { id: 'moradia', label: 'Moradia', icon: 'home-outline', color: '#6366F1' },
  { id: 'mercado', label: 'Mercado', icon: 'cart-outline', color: '#1F9D55' },
  { id: 'lazer', label: 'Lazer', icon: 'gamepad-variant-outline', color: '#D6307E' },
  { id: 'saude', label: 'Saúde', icon: 'heart-outline', color: '#DC3545' },
  { id: 'assinaturas', label: 'Assinaturas', icon: 'television-play', color: '#7C3AED' },
  { id: 'outros', label: 'Outros', icon: 'shape-outline', color: '#5B6472' },
];

export const PEOPLE_COLORS = [
  '#7C3AED', '#1593D8', '#D6307E', '#F2682E', '#1F9D55', '#9A3F6E',
  '#DC3545', '#6366F1', '#F59E0B', '#10B981',
];

export const CARD_COLORS = [
  { color: '#820AD1', gradient: 'linear-gradient(135deg,#820AD1,#B24FE0)' },
  { color: '#E07A00', gradient: 'linear-gradient(135deg,#E07A00,#F5A623)' },
  { color: '#1593D8', gradient: 'linear-gradient(135deg,#1593D8,#0EAEEC)' },
  { color: '#1F9D55', gradient: 'linear-gradient(135deg,#1F9D55,#27AE60)' },
  { color: '#DC3545', gradient: 'linear-gradient(135deg,#DC3545,#E74C3C)' },
  { color: '#5145CD', gradient: 'linear-gradient(135deg,#5145CD,#6B5FE0)' },
  { color: '#1A1A1A', gradient: 'linear-gradient(135deg,#1A1A1A,#3D3D3D)' },
];
