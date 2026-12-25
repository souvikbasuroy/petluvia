import { Router } from 'express';
import multer from 'multer';
import { getAllPets, createPet, getPetById, updatePet, deletePet, createAdoptionRequest, getAdoptionRequests, manageAdoptionRequest } from '../controllers/pets.controller';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

// Configure multer for memory storage (to get Buffer)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max file size
    files: 8,
  },
  fileFilter: (_req, file, cb) => {
    // Accept only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

router.post('/adoption-requests', authenticate, createAdoptionRequest);
router.get('/adoption-requests', authenticate, getAdoptionRequests);
router.put('/adoption-requests/:requestId', authenticate, requireAdmin, manageAdoptionRequest);
router.get('/', getAllPets);
router.get('/:id', getPetById);
router.post('/', authenticate, upload.any(), createPet);
router.put('/:id', authenticate, upload.any(), updatePet);
router.delete('/:id', authenticate, deletePet);

export default router;

