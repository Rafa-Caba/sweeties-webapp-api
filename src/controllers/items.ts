import { Request, Response } from 'express';
import Item from '../models/Item';
import { AuthenticatedRequest } from '../middlewares/verifyToken';
import { CloudinaryFile } from '../types/cloudinary';
import { deleteFromCloudinary, deleteManyFromCloudinary, derivePublicIdFromUrl } from '../utils/deleteFromCloudinary';
import { parseBool, parseJsonArray, parseJsonFields, parseMaybeJSON, parseNumberOrNull } from '../utils/parseJSONFields';
import { ItemUpdateDTO } from '../types/items';

// ✅ GET /api/items – 
export const getAllItems = async (req: Request, res: Response) => {
    try {
        const items = await Item.find().sort({ createdAt: -1 });
        res.status(200).json(items);
    } catch (error) {
        res.status(500).json({ message: 'Error al obtener los productos' });
    }
};

// ✅ GET /api/items/:id
export const getItemById = async (req: Request, res: Response) => {
    try {
        const item = await Item.findById(req.params.id);
        if (!item) return res.status(404).json({ message: 'Producto no encontrado' });
        res.status(200).json(item);
    } catch (error) {
        res.status(500).json({ message: 'Error al obtener el producto' });
    }
};

// ✅ POST /api/items
export const createItem = async (req: AuthenticatedRequest, res: Response) => {
    try {
        // Normalize stringified arrays
        const materials = typeof req.body.materials === 'string'
            ? parseJsonArray<string>(req.body.materials)
            : req.body.materials ?? [];

        const size = typeof req.body.size === 'string'
            ? parseJsonArray<{ alto: number; ancho: number }>(req.body.size)
            : req.body.size ?? [];

        const available = req.body.available !== undefined
            ? parseBool(req.body.available)
            : true;

        const description = typeof req.body.info === 'string'
            ? req.body.info.trim()
            : '';

        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        const priceParsed = parseFloat(req.body.price);
        const price = isNaN(priceParsed) ? 0 : priceParsed;

        // Images (main + sprites)
        const files = req.files as {
            image?: Express.Multer.File[];
            sprites?: Express.Multer.File[];
        } | undefined;

        const main = files?.image?.[0] as CloudinaryFile;
        const spriteFiles = (files?.sprites as CloudinaryFile[] | undefined) ?? [];

        const spritesUrls = spriteFiles.map((f) => f.path);
        const spritesPublicIds = spriteFiles
            .map((f) => f.filename || f.public_id || '')
            .filter(Boolean);

        // Construct the item
        const newItem = new Item({
            name,
            price,
            description,
            isVisible: available,
            materials,
            size,
            imageUrl: main?.path || '',
            imagePublicId: main?.filename || main?.public_id || '',
            sprites: spritesUrls,
            spritesPublicIds,
        });

        const saved = await newItem.save();

        return res.status(201).json(saved.toObject({ virtuals: true }));
    } catch (error) {
        console.error('[createItem] error:', error);
        return res.status(500).json({ message: 'Error al crear el producto' });
    }
};

// ✅ PUT /api/items/:id
export const updateItem = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const { id } = req.params;

        // Multer files (Cloudinary)
        const files = req.files as {
            image?: Express.Multer.File[];    // single file (we'll take [0])
            sprites?: Express.Multer.File[];  // multiple
        } | undefined;

        const mainFile = files?.image?.[0] as CloudinaryFile;
        const newSpriteFiles = (files?.sprites as CloudinaryFile[] | undefined) ?? [];

        // Existing DB item
        const existingItem = await Item.findById(id);
        if (!existingItem) {
            return res.status(404).json({ message: 'Producto no encontrado' });
        }

        // ---- Normalize body fields coming from multipart/form-data ----
        // Expecting client to send:
        // - name (string)
        // - price (number-like)
        // - info (string, can be empty)
        // - available ("true"/"false")
        // - materials (JSON array of strings)
        // - size (JSON array of { alto:number, ancho:number })
        // - existingImage (string URL) - optional, signals keeping current image if no new upload
        // - existingSprites (JSON array of sprite URLs to keep)

        const normalizedMaterials = parseMaybeJSON<string[]>(req.body.materials, []);
        const normalizedSize = parseMaybeJSON<Array<{ alto: number; ancho: number }>>(req.body.size, []);
        const existingSpritesKept = parseMaybeJSON<string[]>(req.body.existingSprites, []);
        const available = req.body.available !== undefined ? parseBool(req.body.available) : existingItem.available;
        const info = (req.body.info ?? existingItem.info) as string;
        const name = (req.body.name ?? existingItem.name) as string;

        // price can be null (if you want to disallow null, enforce in schema/validators)
        const priceParsed = parseNumberOrNull(req.body.price);
        const price = priceParsed !== null ? priceParsed : existingItem.price;

        // ----- MAIN IMAGE LOGIC -----
        // If a new main file arrived, replace old one (delete old publicId)
        // Else if client sent `existingImage`, do nothing (keep current).
        // If you ever want to support removing the main image, agree on a flag (e.g., removeImage=true).
        const updates: ItemUpdateDTO = {
            name,
            price,
            materials: normalizedMaterials,
            size: normalizedSize,
            description: info,
            isVisible: available,
        };

        if (mainFile) {
            // Replace old image: delete it if present
            if (existingItem.imagePublicId) {
                await deleteManyFromCloudinary([existingItem.imagePublicId]);
            }
            updates.imageUrl = mainFile.path;
            updates.imagePublicId = mainFile.filename || mainFile.public_id;
        }
        // else: no change to main image (keeping it). If you want to force keeping, you can also
        // check req.body.existingImage but it's unnecessary if we simply don't set new fields.

        // ----- SPRITES MERGE/DIFF -----
        // 1) Determine kept existing sprites (by URL) from the client.
        // 2) Compute removed sprites = existing - kept; delete their publicIds.
        // 3) Append new uploaded sprites.
        const prevSprites = Array.isArray(existingItem.sprites) ? existingItem.sprites : [];
        const prevSpritesPublicIds = Array.isArray(existingItem.spritesPublicIds) ? existingItem.spritesPublicIds : [];

        // Ensure kept array is unique and valid URLs
        const keptSet = new Set(existingSpritesKept.filter((u) => typeof u === 'string' && u.length > 0));

        // Determine removed (by URL)
        const removedSprites: string[] = prevSprites.filter((url) => !keptSet.has(url));
        if (removedSprites.length > 0 && prevSpritesPublicIds.length > 0) {
            // Map removed URLs -> their publicIds by index (assuming 1:1 position mapping)
            const removedPublicIds: string[] = [];
            removedSprites.forEach((url) => {
                const idx = prevSprites.indexOf(url);
                if (idx >= 0 && prevSpritesPublicIds[idx]) {
                    removedPublicIds.push(prevSpritesPublicIds[idx]);
                }
            });
            if (removedPublicIds.length) {
                await deleteManyFromCloudinary(removedPublicIds);
            }
        }

        // Kept lists aligned (preserve order from client-kept if you want; here we keep DB order for kept)
        const keptSprites: string[] = prevSprites.filter((url) => keptSet.has(url));
        const keptPublicIds: string[] = keptSprites.map((url) => {
            const idx = prevSprites.indexOf(url);
            return idx >= 0 ? prevSpritesPublicIds[idx] : undefined;
        }).filter(Boolean) as string[];

        // New sprites from upload
        const newSpriteUrls = newSpriteFiles.map((f) => f.path);
        const newSpritePublicIds = newSpriteFiles
            .map((f) => f.filename || f.public_id || '')
            .filter((x: string) => x);

        // Final sprites arrays = kept + new
        updates.sprites = [...keptSprites, ...newSpriteUrls];
        updates.spritesPublicIds = [...keptPublicIds, ...newSpritePublicIds];

        // If client intentionally cleared all sprites:
        // existingSpritesKept === [] and no new uploads => updates.sprites = [], spritesPublicIds = []

        // ----- APPLY UPDATE -----
        const updated = await Item.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        );

        // ✅ this ensures the returned object has "info" and "available"
        return res.status(200).json(updated?.toObject({ virtuals: true }));
    } catch (error) {
        console.error('updateItem error:', error);
        return res.status(500).json({ message: 'Error al actualizar el producto' });
    }
};


// ✅ DELETE /api/items/:id
export const deleteItem = async (req: AuthenticatedRequest, res: Response) => {
    try {

        const { id } = req.params;
        const item = await Item.findById(id);
        if (!item) return res.status(404).json({ message: 'Producto no encontrado' });

        // prepare list of assets to delete
        const toDelete: string[] = [];

        // main image (prefer publicId if present; otherwise derive from URL)
        if (item.imagePublicId) {
            toDelete.push(item.imagePublicId);
        } else if (item.imageUrl) {
            const pid = derivePublicIdFromUrl(item.imageUrl);
            if (pid) toDelete.push(pid);
        }

        // sprites: use publicIds if available; else derive from URLs
        if (Array.isArray(item.spritesPublicIds) && item.spritesPublicIds.length) {
            toDelete.push(...item.spritesPublicIds);
        } else if (Array.isArray(item.sprites) && item.sprites.length) {
            for (const url of item.sprites) {
                const pid = derivePublicIdFromUrl(url);
                if (pid) toDelete.push(pid);
            }
        }

        // try to delete assets but don't block DB delete on failures
        await deleteManyFromCloudinary(toDelete);

        await item.deleteOne();
        return res.status(200).json({ message: 'Producto eliminado exitosamente' });
    } catch (error) {
        console.error('[deleteItem] error:', error);
        return res.status(500).json({ message: 'Error al eliminar el producto' });
    }
};
