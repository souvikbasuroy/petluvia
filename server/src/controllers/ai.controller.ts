import type { Request, Response } from 'express';
import { aiModelService } from '../services/ai-model.service';

function text(value: unknown, maxLength: number): string { return typeof value === 'string' ? value.trim().slice(0, maxLength) : ''; }

export async function aiStatus(_req: Request, res: Response): Promise<void> { res.json({ success: true, data: await aiModelService.status() }); }

export async function analyzePetImage(req: Request, res: Response): Promise<void> {
  if (!req.file || !req.file.mimetype.startsWith('image/')) { res.status(400).json({ success: false, error: 'A valid pet image is required' }); return; }
  try { const data = await aiModelService.analyzeImage(req.file.buffer, req.file.mimetype); res.json({ success: true, data }); }
  catch (error) { res.status(503).json({ success: false, error: error instanceof Error ? error.message : 'Image model is unavailable' }); }
}

export async function writePetDescription(req: Request, res: Response): Promise<void> {
  const current = text(req.body?.current, 4000); const context = text(req.body?.context, 2000);
  if (!current) { res.status(400).json({ success: false, error: 'Description text is required' }); return; }
  try { const description = await aiModelService.writeDescription(current, context); res.json({ success: true, data: { description } }); }
  catch (error) { res.status(503).json({ success: false, error: error instanceof Error ? error.message : 'Writer model is unavailable' }); }
}

export async function proofreadPetDescription(req: Request, res: Response): Promise<void> {
  const value = text(req.body?.text, 4000);
  if (!value) { res.status(400).json({ success: false, error: 'Description text is required' }); return; }
  try { const corrected = await aiModelService.proofread(value); res.json({ success: true, data: { corrected } }); }
  catch (error) { res.status(503).json({ success: false, error: error instanceof Error ? error.message : 'Proofreader model is unavailable' }); }
}

export async function translatePetDescription(req: Request, res: Response): Promise<void> {
  const value = text(req.body?.text, 8000); const sourceLanguage = text(req.body?.sourceLanguage, 8); const targetLanguage = text(req.body?.targetLanguage, 8);
  if (!value || !sourceLanguage || !targetLanguage) { res.status(400).json({ success: false, error: 'Text, source language, and target language are required' }); return; }
  try { const translated = await aiModelService.translate(value, sourceLanguage, targetLanguage); res.json({ success: true, data: { translated } }); }
  catch (error) { res.status(503).json({ success: false, error: error instanceof Error ? error.message : 'Translator model is unavailable' }); }
}
