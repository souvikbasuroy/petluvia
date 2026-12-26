export interface Age {
  years: number;
  months: number;
}

export const PET_ANIMAL_TYPES = ['cat', 'dog', 'hamster', 'bird', 'rabbit', 'guinea-pig', 'fish', 'tortoise', 'other'] as const;
export type PetAnimal = typeof PET_ANIMAL_TYPES[number];
export type PetSize = 'small' | 'medium' | 'large';
export type VaccinationStatus = 'fully-vaccinated' | 'partially-vaccinated' | 'not-vaccinated' | 'unknown';
export type MedicalCondition = 'healthy' | 'under-treatment' | 'special-care-required' | 'unknown';
export type AdoptionStatus = 'available' | 'reserved' | 'adopted';

export interface Pet {
  id: string;
  name: string;
  animalType: PetAnimal;
  breed: string;
  gender: 'male' | 'female' | 'unknown';
  age: Age;
  location: string;
  adoptionDate: string;
  imageUrl: string;
  description: string;
  images?: string[];
  size?: PetSize;
  colour?: string;
  weightKg?: number;
  country?: string;
  state?: string;
  city?: string;
  area?: string;
  pinCode?: string;
  adoptionLocation?: string;
  vaccination?: VaccinationStatus;
  deworming?: 'yes' | 'no' | 'unknown';
  neuteredSpayed?: 'yes' | 'no' | 'not-applicable' | 'unknown';
  medicalCondition?: MedicalCondition;
  hasDisability?: boolean;
  medicalDetails?: string;
  personalityTraits?: string[];
  adoptionStatus?: AdoptionStatus;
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

export interface CreatePetDto {
  name: string;
  animalType: PetAnimal;
  breed: string;
  gender: 'male' | 'female' | 'unknown';
  age: Age;
  location: string;
  adoptionDate: string;
  imageUrl: string;
  description?: string;
  images?: string[];
  size?: PetSize;
  colour?: string;
  weightKg?: number;
  country?: string;
  state?: string;
  city?: string;
  area?: string;
  pinCode?: string;
  adoptionLocation?: string;
  vaccination?: VaccinationStatus;
  deworming?: 'yes' | 'no' | 'unknown';
  neuteredSpayed?: 'yes' | 'no' | 'not-applicable' | 'unknown';
  medicalCondition?: MedicalCondition;
  hasDisability?: boolean;
  medicalDetails?: string;
  personalityTraits?: string[];
  adoptionStatus?: AdoptionStatus;
  goodWith?: string[];
  suitableFor?: string[];
  indoorOutdoor?: 'indoor' | 'outdoor' | 'both';
  adoptionFeeType?: 'free' | 'fee' | 'contact';
  adoptionFeeAmount?: number;
  adoptionRequirements?: string;
  ownerId?: string;
  ownerName?: string;
  ownerEmail?: string;
}

