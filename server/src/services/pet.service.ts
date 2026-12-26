import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';
import type { Pet, CreatePetDto } from '../models/pet.model';
import FirebaseService from './firebase.service';

const PETS_FILE_PATH = join(__dirname, '../../data/pets.json');
export interface AdoptionRequest { id: string; petId: string; userId: string; userEmail: string; message: string; contact: string; status: 'pending' | 'approved' | 'rejected'; createdAt: string; }

export class PetService {
  private static writeQueues = new Map<string, Promise<unknown>>();
  private readonly filePath: string;
  private readonly useFirestore: boolean;
  private get requestsFilePath(): string { return join(this.filePath, '..', 'adoption-requests.json'); }
  private get firestore() { return FirebaseService.getInstance().getFirestore(); }

  constructor(filePath?: string) {
    this.filePath = filePath ?? PETS_FILE_PATH;
    const backend = process.env.PET_STORAGE_BACKEND;
    this.useFirestore = filePath === undefined && (backend === 'firestore' || (!backend && process.env.NODE_ENV === 'production'));
  }

  private enqueueWrite<T>(operation: () => Promise<T>): Promise<T> {
    const previous = PetService.writeQueues.get(this.filePath) ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(operation);
    const settled = next.catch(() => undefined);
    PetService.writeQueues.set(this.filePath, settled);
    void settled.finally(() => {
      if (PetService.writeQueues.get(this.filePath) === settled) PetService.writeQueues.delete(this.filePath);
    });
    return next;
  }

  private async readPets(): Promise<Pet[]> {
    try {
      return JSON.parse(await readFile(this.filePath, 'utf-8')) as Pet[];
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return [];
      throw error;
    }
  }

  private async writePets(pets: Pet[]): Promise<void> {
    await writeFile(this.filePath, JSON.stringify(pets, null, 2), 'utf-8');
  }

  private generateId(pets: Pet[]): string {
    const numericIds = pets.map(pet => (/^\d+$/.test(pet.id) ? parseInt(pet.id, 10) : NaN)).filter(Number.isFinite);
    return numericIds.length ? String(Math.max(...numericIds) + 1) : '1';
  }

  async getAllPets(): Promise<Pet[]> {
    if (this.useFirestore) {
      const snapshot = await this.firestore.collection('pets').get();
      return snapshot.docs.map(document => {
        const data = document.data() as Pet;
        return { ...data, createdAt: data.createdAt ?? document.createTime.toMillis() };
      }).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
    }
    return (await this.readPets()).sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
  }

  async addPet(petData: CreatePetDto): Promise<Pet> {
    if (this.useFirestore) {
      const document = this.firestore.collection('pets').doc();
      const newPet: Pet = { ...petData, description: petData.description ?? '', id: document.id, createdAt: Date.now() };
      await document.set(newPet);
      return newPet;
    }
    return this.enqueueWrite(async () => {
      const pets = await this.readPets();
      const newPet: Pet = { ...petData, description: petData.description ?? '', id: this.generateId(pets), createdAt: Date.now() };
      pets.push(newPet);
      await this.writePets(pets);
      return newPet;
    });
  }

  async getPetById(id: string): Promise<Pet> {
    if (this.useFirestore) {
      const document = await this.firestore.collection('pets').doc(id).get();
      if (!document.exists) throw new Error(`Pet with id ${id} not found`);
      return document.data() as Pet;
    }
    const pet = (await this.readPets()).find(item => item.id === id);
    if (!pet) throw new Error(`Pet with id ${id} not found`);
    return pet;
  }

  async updatePet(id: string, changes: Partial<CreatePetDto>): Promise<Pet> {
    if (this.useFirestore) {
      const document = this.firestore.collection('pets').doc(id);
      const snapshot = await document.get();
      if (!snapshot.exists) throw new Error(`Pet with id ${id} not found`);
      const updated = { ...(snapshot.data() as Pet), ...changes, id };
      await document.set(updated);
      return updated;
    }
    return this.enqueueWrite(async () => {
      const pets = await this.readPets();
      const index = pets.findIndex(pet => pet.id === id);
      if (index < 0) throw new Error(`Pet with id ${id} not found`);
      pets[index] = { ...pets[index], ...changes };
      await this.writePets(pets);
      return pets[index];
    });
  }

  async deletePet(id: string): Promise<void> {
    if (this.useFirestore) {
      const document = this.firestore.collection('pets').doc(id);
      const snapshot = await document.get();
      if (!snapshot.exists) throw new Error(`Pet with id ${id} not found`);
      await document.delete();
      return;
    }
    return this.enqueueWrite(async () => {
      const pets = await this.readPets();
      const next = pets.filter(pet => pet.id !== id);
      if (next.length === pets.length) throw new Error(`Pet with id ${id} not found`);
      await this.writePets(next);
    });
  }

  private async readRequests(): Promise<AdoptionRequest[]> {
    try { return JSON.parse(await readFile(this.requestsFilePath, 'utf-8')) as AdoptionRequest[]; }
    catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return [];
      throw error;
    }
  }

  private async writeRequests(requests: AdoptionRequest[]): Promise<void> {
    await writeFile(this.requestsFilePath, JSON.stringify(requests, null, 2));
  }

  async addAdoptionRequest(data: Omit<AdoptionRequest, 'id' | 'status' | 'createdAt'>): Promise<AdoptionRequest> {
    if (this.useFirestore) {
      const collection = this.firestore.collection('adoptionRequests');
      const existing = await collection.where('userId', '==', data.userId).get();
      if (existing.docs.some(document => {
        const request = document.data() as AdoptionRequest;
        return request.petId === data.petId && request.status !== 'rejected';
      })) throw new Error('You already have an active request for this pet');
      const document = collection.doc();
      const item: AdoptionRequest = { ...data, id: document.id, status: 'pending', createdAt: new Date().toISOString() };
      await document.set(item);
      return item;
    }
    const requests = await this.readRequests();
    if (requests.some(request => request.petId === data.petId && request.userId === data.userId && request.status !== 'rejected')) throw new Error('You already have an active request for this pet');
    const item: AdoptionRequest = { ...data, id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, status: 'pending', createdAt: new Date().toISOString() };
    requests.push(item);
    await this.writeRequests(requests);
    return item;
  }

  async getAdoptionRequests(userId?: string): Promise<AdoptionRequest[]> {
    if (this.useFirestore) {
      const collection = this.firestore.collection('adoptionRequests');
      const snapshot = userId ? await collection.where('userId', '==', userId).get() : await collection.get();
      return snapshot.docs.map(document => document.data() as AdoptionRequest);
    }
    const requests = await this.readRequests();
    return userId ? requests.filter(request => request.userId === userId) : requests;
  }

  async updateAdoptionRequest(id: string, status: 'approved' | 'rejected'): Promise<AdoptionRequest> {
    if (this.useFirestore) {
      const document = this.firestore.collection('adoptionRequests').doc(id);
      const snapshot = await document.get();
      if (!snapshot.exists) throw new Error('Adoption request not found');
      const item = { ...(snapshot.data() as AdoptionRequest), status };
      await document.set(item);
      return item;
    }
    const requests = await this.readRequests();
    const item = requests.find(request => request.id === id);
    if (!item) throw new Error('Adoption request not found');
    item.status = status;
    await this.writeRequests(requests);
    return item;
  }
}
