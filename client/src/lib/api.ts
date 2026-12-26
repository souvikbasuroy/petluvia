import { firebaseAuth } from './auth';

export const API_BASE = import.meta.env.VITE_API_URL?.trim() || (import.meta.env.DEV ? 'http://localhost:3000/api' : '/api');

export const PET_ANIMAL_TYPES = ['cat', 'dog', 'hamster', 'bird', 'rabbit', 'guinea-pig', 'fish', 'tortoise', 'other'] as const;
export type PetAnimal = typeof PET_ANIMAL_TYPES[number];
export const PET_SIZES = ['small', 'medium', 'large'] as const;
export const VACCINATION_STATUSES = ['fully-vaccinated', 'partially-vaccinated', 'not-vaccinated', 'unknown'] as const;
export const YES_NO_UNKNOWN = ['yes', 'no', 'unknown'] as const;
export const MEDICAL_CONDITIONS = ['healthy', 'under-treatment', 'special-care-required', 'unknown'] as const;
export const PERSONALITY_TRAITS = ['Friendly', 'Playful', 'Calm', 'Shy', 'Energetic', 'Affectionate', 'Social', 'Independent', 'Gentle', 'Protective', 'Curious', 'Intelligent', 'Quiet', 'Active'] as const;
export const PET_ADOPTION_STATUSES = ['available', 'reserved', 'adopted'] as const;
export const GOOD_WITH_OPTIONS = ['Children', 'Dogs', 'Cats', 'Other pets'] as const;
export const SUITABLE_FOR_OPTIONS = ['Families', 'Singles', 'Experienced owners'] as const;

export function petAnimalLabel(animal: string): string {
  return animal === 'guinea-pig' ? 'Guinea pig' : animal.charAt(0).toUpperCase() + animal.slice(1);
}

export function normalizePetAnimal(value: unknown): PetAnimal | '' {
  if (typeof value !== 'string') return '';
  const normalized = value.trim().toLowerCase().replace(/[ _]+/g, '-');
  const alias = normalized === 'turtle' ? 'tortoise' : normalized;
  return (PET_ANIMAL_TYPES as readonly string[]).includes(alias) ? alias as PetAnimal : '';
}

export async function api<T>(path: string, options: RequestInit = {}, authenticated = true): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && options.body !== undefined) headers.set('Content-Type', 'application/json');
  if (authenticated && firebaseAuth.currentUser) headers.set('Authorization', `Bearer ${await firebaseAuth.currentUser.getIdToken()}`);
  const response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const payload = await response.json().catch(() => null) as { success?: boolean; data?: T; error?: string } | null;
  if (!response.ok || payload?.success === false) throw new Error(payload?.error || `Request failed (${response.status})`);
  return (payload && 'data' in payload ? payload.data : payload) as T;
}

export interface Pet {
  id: string;
  name: string;
  animalType: PetAnimal;
  breed: string;
  gender: 'male' | 'female' | 'unknown';
  age: { years: number; months: number };
  location: string;
  adoptionDate: string;
  imageUrl: string;
  description: string;
  images?: string[];
  size?: 'small' | 'medium' | 'large';
  colour?: string;
  weightKg?: number;
  country?: string;
  state?: string;
  city?: string;
  area?: string;
  pinCode?: string;
  adoptionLocation?: string;
  vaccination?: typeof VACCINATION_STATUSES[number];
  deworming?: 'yes' | 'no' | 'unknown';
  neuteredSpayed?: 'yes' | 'no' | 'not-applicable' | 'unknown';
  medicalCondition?: typeof MEDICAL_CONDITIONS[number];
  hasDisability?: boolean;
  medicalDetails?: string;
  personalityTraits?: string[];
  adoptionStatus?: typeof PET_ADOPTION_STATUSES[number];
  goodWith?: string[];
  suitableFor?: string[];
  indoorOutdoor?: 'indoor' | 'outdoor' | 'both';
  adoptionFeeType?: 'free' | 'fee' | 'contact';
  adoptionFeeAmount?: number;
  adoptionRequirements?: string;
  ownerId?: string;
  ownerName?: string;
  ownerEmail?: string;
  createdAt?: number;
}

export interface AdoptionRequest {
  id: string;
  petId: string;
  userId?: string;
  userEmail?: string;
  contact?: string;
  message: string;
  status: 'pending' | 'approved' | 'rejected';
}

export function ageLabel(age?: Pet['age']): string {
  if (!age) return 'Age not listed';
  const chunks: string[] = [];
  if (age.years) chunks.push(`${age.years} ${age.years === 1 ? 'year' : 'years'}`);
  if (age.months) chunks.push(`${age.months} ${age.months === 1 ? 'month' : 'months'}`);
  return chunks.join(' ') || 'Under 1 month';
}
