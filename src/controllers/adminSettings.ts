import { Request, Response } from 'express';
import AdminSettings, { IAdminSettings } from '../models/AdminSettings';
import { AuthenticatedRequest } from '../middlewares/verifyToken';
import { deleteFromCloudinary } from '../utils/deleteFromCloudinary';

type CloudinaryFile = {
    path: string;       // secure_url
    filename?: string;  // public_id (multer-storage-cloudinary usually sets .filename)
    public_id?: string; // fallback if provided by your config
};

const PUBLIC_PROJECTION: Partial<Record<keyof IAdminSettings, 1>> = {
    siteName: 1,
    siteTagline: 1,

    logoLightUrl: 1,
    logoDarkUrl: 1,
    faviconUrl: 1,

    contactEmail: 1,
    contactPhone: 1,
    contactWhatsApp: 1,
    contactAddress: 1,

    social: 1,
    defaultThemeMode: 1,
    publicThemeGroup: 1,

    features: 1,
    seo: 1,
    visibility: 1,
    home: 1,
    gallery: 1,
    footer: 1,
};

async function getOrCreateSingleton(): Promise<IAdminSettings> {
    const existing = await AdminSettings.findOne({ singleton: true });
    if (existing) return existing;
    const created = new AdminSettings({ singleton: true });
    return created.save();
}

function pickPayload(body: any) {
    // only allow safe fields (prevent arbitrary writes)
    const allowed: Partial<IAdminSettings> = {
        siteName: body.siteName,
        siteTagline: body.siteTagline,

        contactEmail: body.contactEmail,
        contactPhone: body.contactPhone,
        contactWhatsApp: body.contactWhatsApp,
        contactAddress: body.contactAddress,

        social: {
            facebook: body?.social?.facebook,
            instagram: body?.social?.instagram,
            tiktok: body?.social?.tiktok,
            youtube: body?.social?.youtube,
            threads: body?.social?.threads,
            x: body?.social?.x,
        },

        defaultThemeMode: body.defaultThemeMode,
        publicThemeGroup: body.publicThemeGroup,
        adminThemeGroup: body.adminThemeGroup,

        features: {
            enableOrders: body?.features?.enableOrders,
            enableGallery: body?.features?.enableGallery,
            enableMaterials: body?.features?.enableMaterials,
            enableContactPage: body?.features?.enableContactPage,
            enableCart: body?.features?.enableCart,
        },

        seo: {
            siteDescription: body?.seo?.siteDescription,
            metaKeywords: body?.seo?.metaKeywords,
            ogTitle: body?.seo?.ogTitle,
            ogDescription: body?.seo?.ogDescription,
            // ogImage handled via files
        },

        visibility: {
            showEmail: body?.visibility?.showEmail,
            showPhone: body?.visibility?.showPhone,
            showWhatsApp: body?.visibility?.showWhatsApp,
            showAddress: body?.visibility?.showAddress,
            showSocial: body?.visibility?.showSocial,
        },

        home: {
            heroTitle: body?.home?.heroTitle,
            heroSubtitle: body?.home?.heroSubtitle,
            creatorName: body?.home?.creatorName,
        },

        gallery: {
            itemsPerPage: body?.gallery?.itemsPerPage,
        },

        footer: {
            legalText: body?.footer?.legalText,
            auxiliaryLinks: body?.footer?.auxiliaryLinks,
        },
    };

    return allowed;
}

// GET (admin) – full doc
export const getAdminSettings = async (_req: AuthenticatedRequest, res: Response) => {
    try {
        const settings = await getOrCreateSingleton();
        res.json(settings);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching admin settings' });
    }
};

// GET (public) – projected doc
export const getPublicSettings = async (_req: Request, res: Response) => {
    try {
        const settings = await getOrCreateSingleton();
        const projected = await AdminSettings.findById(settings._id, PUBLIC_PROJECTION);
        res.json(projected);
    } catch (err) {
        res.status(500).json({ message: 'Error fetching public settings' });
    }
};

// PUT (admin) – update + image management
export const updateAdminSettings = async (req: AuthenticatedRequest, res: Response) => {
    try {
        const settings = await getOrCreateSingleton();
        const payload = pickPayload(req.body);

        // Handle files (multer .fields)
        // Expect field names: logoLight, logoDark, favicon, ogImage
        const files = (req.files || {}) as Record<string, CloudinaryFile[] | undefined>;

        const applyImage = async (
            field: 'logoLight' | 'logoDark' | 'favicon' | 'ogImage',
            urlKey: keyof IAdminSettings | 'seo.ogImageUrl',
            idKey: keyof IAdminSettings | 'seo.ogImagePublicId',
        ) => {
            const f = files[field]?.[0];
            if (!f) return;

            // Determine existing public_id to delete
            let oldPublicId: string | undefined;
            if (field === 'ogImage') {
                oldPublicId = (settings.seo?.ogImagePublicId as string | undefined) || undefined;
            } else if (field === 'logoLight') {
                oldPublicId = settings.logoLightPublicId;
            } else if (field === 'logoDark') {
                oldPublicId = settings.logoDarkPublicId;
            } else if (field === 'favicon') {
                oldPublicId = settings.faviconPublicId;
            }

            if (oldPublicId) {
                try { await deleteFromCloudinary(oldPublicId); } catch { /* non-blocking */ }
            }

            const publicId = f.filename || f.public_id || '';
            const secureUrl = f.path;

            if (field === 'ogImage') {
                payload.seo = payload.seo || {};
                (payload.seo as any).ogImageUrl = secureUrl;
                (payload.seo as any).ogImagePublicId = publicId;
            } else if (field === 'logoLight') {
                (payload as any).logoLightUrl = secureUrl;
                (payload as any).logoLightPublicId = publicId;
            } else if (field === 'logoDark') {
                (payload as any).logoDarkUrl = secureUrl;
                (payload as any).logoDarkPublicId = publicId;
            } else if (field === 'favicon') {
                (payload as any).faviconUrl = secureUrl;
                (payload as any).faviconPublicId = publicId;
            }
        };

        await applyImage('logoLight', 'logoLightUrl', 'logoLightPublicId');
        await applyImage('logoDark', 'logoDarkUrl', 'logoDarkPublicId');
        await applyImage('favicon', 'faviconUrl', 'faviconPublicId');
        await applyImage('ogImage', 'seo.ogImageUrl', 'seo.ogImagePublicId');

        const updated = await AdminSettings.findByIdAndUpdate(
            settings._id,
            { $set: payload },
            { new: true }
        );

        res.json(updated);
    } catch (err) {
        res.status(500).json({ message: 'Error updating admin settings' });
    }
};
