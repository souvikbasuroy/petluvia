import type { Request, Response } from 'express';
import { PetService } from '../services/pet.service';
import { PET_ANIMAL_TYPES, type CreatePetDto, type Pet, type PetAnimal } from '../models/pet.model';
import FirebaseService from '../services/firebase.service';

export interface ImageUploader {
  uploadImageToStorage(
    imageBuffer: Buffer,
    animalType: PetAnimal,
    mimeType?: string
  ): Promise<string>;
}

export interface PetsControllerDeps {
  petService?: PetService;
  getFirebaseService?: () => ImageUploader;
}

function publicPet(pet: Pet): Omit<Pet, 'ownerEmail'> {
  return Object.fromEntries(Object.entries(pet).filter(([key]) => key !== 'ownerEmail')) as Omit<Pet, 'ownerEmail'>;
}
function stringArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string').slice(0, 30);
  if (typeof value !== 'string' || !value) return [];
  try { const parsed: unknown = JSON.parse(value); return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string').slice(0, 30) : []; }
  catch { return []; }
}
function optionalText(value: unknown, maxLength = 2000): string { return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''; }
interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export function createPetsController(deps: PetsControllerDeps = {}) {
  const petService = deps.petService ?? new PetService();
  const getFirebaseService = deps.getFirebaseService ?? (() => FirebaseService.getInstance());

  const getAllPets = async (_req: Request, res: Response): Promise<void> => {
    try {
      const pets = (await petService.getAllPets()).map(publicPet);
      const response: ApiResponse<typeof pets> = {
        success: true,
        data: pets,
      };
      res.status(200).json(response);
    } catch (error) {
      const response: ApiResponse<never> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve pets',
      };
      res.status(500).json(response);
    }
  };

  const createPet = async (req: Request, res: Response): Promise<void> => {
    try {
      const uploadedFiles = req.files as Express.Multer.File[] | undefined;
      const uploadFields = req.files as Record<string, Express.Multer.File[]> | undefined;
      const imageFiles = uploadedFiles ?? uploadFields?.images ?? uploadFields?.image ?? (req.file ? [req.file] : []);
      if (!imageFiles.length || imageFiles.length > 8) {
        const response: ApiResponse<never> = {
          success: false,
          error: 'Add between 1 and 8 pet photos',
        };
        res.status(400).json(response);
        return;
      }

      if (imageFiles.some(file => !file.mimetype.startsWith('image/'))) {
        const response: ApiResponse<never> = {
          success: false,
          error: 'Only image files are allowed',
        };
        res.status(400).json(response);
        return;
      }

      // Validate the complete listing before uploading any photos.
      const body = req.body ?? {};
      const { name, animalType, breed, gender, age, location, adoptionDate, description } = body;
      const requiredTextFields: Array<[string, unknown]> = [
        ['Pet name', name], ['Breed', breed], ['Location', location], ['Country', body.country],
        ['State or province', body.state], ['City', body.city], ['Area or locality', body.area],
        ['Adoption date', adoptionDate], ['Description', description],
      ];
      const missingText = requiredTextFields.filter(([, value]) => !optionalText(value, 2000));
      if (!animalType || !gender || !age || missingText.length) {
        res.status(400).json({ success: false, error: `Complete all required listing fields${missingText.length ? `: ${missingText.map(([label]) => label).join(', ')}` : ''}` });
        return;
      }
      if (optionalText(description, 5000).length < 20) {
        res.status(400).json({ success: false, error: 'Description must contain at least 20 characters' });
        return;
      }
      const postal = optionalText(body.pinCode, 12);
      const isIndia = optionalText(body.country, 100).toLowerCase() === 'india';
      const validPostal = !postal || (isIndia ? /^\d{6}$/.test(postal) : /^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/.test(postal));
      if (!validPostal) {
        res.status(400).json({ success: false, error: isIndia ? 'PIN code must contain 6 digits' : 'Enter a valid postal or ZIP code' });
        return;
      }
      if ((body.size && !['small', 'medium', 'large'].includes(body.size)) || !['available', 'reserved', 'adopted'].includes(body.adoptionStatus) || (body.indoorOutdoor && !['indoor', 'outdoor', 'both'].includes(body.indoorOutdoor)) || !['free', 'fee', 'contact'].includes(body.adoptionFeeType)) {
        res.status(400).json({ success: false, error: 'Choose a valid adoption status and fee option, and valid values for any optional size or home type' });
        return;
      }
      if (body.adoptionFeeType === 'fee' && (body.adoptionFeeAmount === undefined || body.adoptionFeeAmount === '' || !Number.isFinite(Number(body.adoptionFeeAmount)) || Number(body.adoptionFeeAmount) < 0)) {
        res.status(400).json({ success: false, error: 'Enter a valid adoption fee amount' });
        return;
      }

      // Validate animalType
      if (!(PET_ANIMAL_TYPES as readonly unknown[]).includes(animalType)) {
        const response: ApiResponse<never> = {
          success: false,
          error: `animalType must be one of: ${PET_ANIMAL_TYPES.join(', ')}`,
        };
        res.status(400).json(response);
        return;
      }

      // Validate gender
      if (gender !== 'male' && gender !== 'female' && gender !== 'unknown') {
        const response: ApiResponse<never> = {
          success: false,
          error: "gender must be 'male', 'female', or 'unknown'",
        };
        res.status(400).json(response);
        return;
      }

      // Parse age (from form data, it comes as a string)
      let parsedAge: { years: number; months: number };
      try {
        parsedAge = typeof age === 'string' ? JSON.parse(age) : age;
      } catch {
        const response: ApiResponse<never> = {
          success: false,
          error: 'Invalid age format. age must be a valid JSON object with years and months',
        };
        res.status(400).json(response);
        return;
      }

      // Validate age structure
      if (
        !parsedAge ||
        typeof parsedAge.years !== 'number' || !Number.isInteger(parsedAge.years) ||
        typeof parsedAge.months !== 'number' || !Number.isInteger(parsedAge.months) ||
        parsedAge.years < 0 ||
        parsedAge.months < 0 ||
        parsedAge.months > 11
      ) {
        const response: ApiResponse<never> = {
          success: false,
          error: 'Invalid age format. years must be >= 0 and months must be between 0 and 11',
        };
        res.status(400).json(response);
        return;
      }

      let images: string[];
      try {
        const firebaseService = getFirebaseService();
        images = await Promise.all(imageFiles.map(file => firebaseService.uploadImageToStorage(file.buffer, animalType as PetAnimal, file.mimetype)));
      } catch (error) {
        const response: ApiResponse<never> = {
          success: false,
          error:
            error instanceof Error
              ? `Failed to upload image: ${error.message}`
              : 'Failed to upload image to Firebase Storage',
        };
        res.status(500).json(response);
        return;
      }

      // Create pet data with uploaded image URL
      const petData: CreatePetDto = {
        name,
        animalType: animalType as PetAnimal,
        breed,
        gender: gender as 'male' | 'female' | 'unknown',
        age: parsedAge,
        location,
        adoptionDate,
        imageUrl: images[0],
        images,
        description: typeof description === 'string' ? description : '',
        size: ['small', 'medium', 'large'].includes(body.size) ? body.size : undefined,
        colour: optionalText(body.colour, 100) || undefined,
        weightKg: body.weightKg === '' || body.weightKg === undefined ? undefined : Number(body.weightKg),
        country: optionalText(body.country, 100) || undefined,
        state: optionalText(body.state, 100) || undefined,
        city: optionalText(body.city, 100) || undefined,
        area: optionalText(body.area, 150) || undefined,
        pinCode: postal && validPostal ? postal : undefined,
        adoptionLocation: optionalText(body.adoptionLocation, 300) || undefined,
        vaccination: ['fully-vaccinated', 'partially-vaccinated', 'not-vaccinated', 'unknown'].includes(body.vaccination) ? body.vaccination : 'unknown',
        deworming: ['yes', 'no', 'unknown'].includes(body.deworming) ? body.deworming : 'unknown',
        neuteredSpayed: ['yes', 'no', 'not-applicable', 'unknown'].includes(body.neuteredSpayed) ? body.neuteredSpayed : 'unknown',
        medicalCondition: ['healthy', 'under-treatment', 'special-care-required', 'unknown'].includes(body.medicalCondition) ? body.medicalCondition : 'unknown',
        hasDisability: body.hasDisability === true || body.hasDisability === 'true',
        medicalDetails: optionalText(body.medicalDetails),
        personalityTraits: stringArray(body.personalityTraits),
        adoptionStatus: ['available', 'reserved', 'adopted'].includes(body.adoptionStatus) ? body.adoptionStatus : 'available',
        goodWith: stringArray(body.goodWith),
        suitableFor: stringArray(body.suitableFor),
        indoorOutdoor: ['indoor', 'outdoor', 'both'].includes(body.indoorOutdoor) ? body.indoorOutdoor : 'both',
        adoptionFeeType: ['free', 'fee', 'contact'].includes(body.adoptionFeeType) ? body.adoptionFeeType : 'contact',
        adoptionFeeAmount: body.adoptionFeeAmount === '' || body.adoptionFeeAmount === undefined ? undefined : Number(body.adoptionFeeAmount),
        adoptionRequirements: optionalText(body.adoptionRequirements),
      };
      const user = req.user;
      if (user) { petData.ownerId = user.uid; petData.ownerName = user.name; petData.ownerEmail = user.email; }
      const newPet = await petService.addPet(petData);
      const response: ApiResponse<Omit<Pet, 'ownerEmail'>> = {
        success: true,
        data: publicPet(newPet),
      };
      res.status(201).json(response);
    } catch (error) {
      const response: ApiResponse<never> = {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create pet',
      };
      res.status(500).json(response);
    }
  };

  const getPetById = async (req: Request, res: Response): Promise<void> => {
    try {
      const rawId = req.params.id;
      const id = Array.isArray(rawId) ? rawId[0] : rawId;
      if (!id) {
        const response: ApiResponse<never> = {
          success: false,
          error: 'Pet ID is required',
        };
        res.status(400).json(response);
        return;
      }

      const pet = await petService.getPetById(id);
      const response: ApiResponse<typeof pet> = {
        success: true,
        data: publicPet(pet),
      };
      res.status(200).json(response);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to retrieve pet';
      const response: ApiResponse<never> = {
        success: false,
        error: errorMessage,
      };
      // Check if it's a "not found" error
      if (errorMessage.includes('not found')) {
        res.status(404).json(response);
      } else {
        res.status(500).json(response);
      }
    }
  };

  const updatePet = async (req: Request, res: Response): Promise<void> => {
    try {
      const id = String(req.params.id);
      const pet = await petService.getPetById(id);
      const user = req.user;
      if (!user || (user.role !== 'admin' && pet.ownerId !== user.uid)) {
        res.status(403).json({ success: false, error: 'You can only edit pets you uploaded' });
        return;
      }
      const body = req.body ?? {};
      if (body.animalType !== undefined && !(PET_ANIMAL_TYPES as readonly unknown[]).includes(body.animalType)) {
        res.status(400).json({ success: false, error: `animalType must be one of: ${PET_ANIMAL_TYPES.join(', ')}` });
        return;
      }
      if (body.gender !== undefined && !['male', 'female', 'unknown'].includes(body.gender)) {
        res.status(400).json({ success: false, error: 'Invalid gender' });
        return;
      }
      const changes: Partial<CreatePetDto> = {};
      for (const key of ['name', 'animalType', 'breed', 'gender', 'age', 'location', 'adoptionDate', 'description', 'size', 'colour', 'weightKg', 'country', 'state', 'city', 'area', 'pinCode', 'adoptionLocation', 'vaccination', 'deworming', 'neuteredSpayed', 'medicalCondition', 'hasDisability', 'medicalDetails', 'personalityTraits', 'adoptionStatus', 'goodWith', 'suitableFor', 'indoorOutdoor', 'adoptionFeeType', 'adoptionFeeAmount', 'adoptionRequirements'] as const) {
        if (body[key] !== undefined) Object.assign(changes, { [key]: body[key] });
      }

      const uploadedFiles = req.files as Express.Multer.File[] | undefined;
      const uploadFields = req.files as Record<string, Express.Multer.File[]> | undefined;
      const imageFiles = Array.isArray(uploadedFiles) ? uploadedFiles : (uploadFields?.images ?? uploadFields?.image ?? (req.file ? [req.file] : []));
      const hasImageUpdate = body.existingImages !== undefined || imageFiles.length > 0;
      if (hasImageUpdate) {
        if (imageFiles.some(file => !file.mimetype.startsWith('image/'))) {
          res.status(400).json({ success: false, error: 'Only image files are allowed' });
          return;
        }
        const currentImages = pet.images?.length ? pet.images : (pet.imageUrl ? [pet.imageUrl] : []);
        const keptImages = body.existingImages !== undefined
          ? stringArray(body.existingImages).filter(url => currentImages.includes(url))
          : currentImages;
        const totalImages = keptImages.length + imageFiles.length;
        if (totalImages < 1 || totalImages > 8) {
          res.status(400).json({ success: false, error: 'Keep between 1 and 8 pet photos' });
          return;
        }
        let uploadedUrls: string[] = [];
        if (imageFiles.length > 0) {
          try {
            const firebaseService = getFirebaseService();
            const targetAnimal = (body.animalType ?? pet.animalType) as PetAnimal;
            uploadedUrls = await Promise.all(
              imageFiles.map(file => firebaseService.uploadImageToStorage(file.buffer, targetAnimal, file.mimetype))
            );
          } catch (error) {
            res.status(500).json({
              success: false,
              error: error instanceof Error ? `Failed to upload image: ${error.message}` : 'Failed to upload image to Firebase Storage',
            });
            return;
          }
        }
        const finalImages = [...keptImages, ...uploadedUrls];
        changes.images = finalImages;
        changes.imageUrl = finalImages[0];
      }

      const updated = await petService.updatePet(id, changes);
      res.json({ success: true, data: publicPet(updated) });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update pet';
      res.status(message.includes('not found') ? 404 : 500).json({ success: false, error: message });
    }
  };
  const deletePet = async (req: Request, res: Response): Promise<void> => {
    try { const pet = await petService.getPetById(String(req.params.id)); const user = req.user; if (!user || (user.role !== 'admin' && pet.ownerId !== user.uid)) { res.status(403).json({ success: false, error: 'You can only delete pets you uploaded' }); return; } await petService.deletePet(pet.id); res.json({ success: true }); }
    catch (error) { const message = error instanceof Error ? error.message : 'Failed to delete pet'; res.status(message.includes('not found') ? 404 : 500).json({ success: false, error: message }); }
  };
  const createAdoptionRequest = async (req: Request, res: Response): Promise<void> => { try { const user = req.user!; const { petId, message, contact } = req.body ?? {}; if (!petId || !message || !contact) { res.status(400).json({ success: false, error: 'Pet, message, and contact are required' }); return; } await petService.getPetById(String(petId)); const data = await petService.addAdoptionRequest({ petId: String(petId), userId: user.uid, userEmail: user.email, message: String(message).slice(0, 1000), contact: String(contact).slice(0, 200) }); res.status(201).json({ success: true, data }); } catch (error) { const message = error instanceof Error ? error.message : 'Failed to create request'; res.status(message.includes('not found') ? 404 : 400).json({ success: false, error: message }); } };
  const getAdoptionRequests = async (req: Request, res: Response): Promise<void> => { const requests = await petService.getAdoptionRequests(req.user?.role === 'admin' ? undefined : req.user?.uid); res.json({ success: true, data: requests }); };
  const manageAdoptionRequest = async (req: Request, res: Response): Promise<void> => { try { const status = req.body?.status; if (status !== 'approved' && status !== 'rejected') { res.status(400).json({ success: false, error: 'Status must be approved or rejected' }); return; } const data = await petService.updateAdoptionRequest(String(req.params.requestId), status); res.json({ success: true, data }); } catch (error) { res.status(404).json({ success: false, error: error instanceof Error ? error.message : 'Request not found' }); } };

  return { getAllPets, createPet, getPetById, updatePet, deletePet, createAdoptionRequest, getAdoptionRequests, manageAdoptionRequest };
}

const defaultController = createPetsController();

export const getAllPets = defaultController.getAllPets;
export const createPet = defaultController.createPet;
export const getPetById = defaultController.getPetById;
export const updatePet = defaultController.updatePet;
export const deletePet = defaultController.deletePet;
export const createAdoptionRequest = defaultController.createAdoptionRequest;
export const getAdoptionRequests = defaultController.getAdoptionRequests;
export const manageAdoptionRequest = defaultController.manageAdoptionRequest;

