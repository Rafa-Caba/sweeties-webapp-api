import { Schema, model, Document } from 'mongoose';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface IAdminSettings extends Document {
    // singleton guard
    singleton: true;

    // Branding
    siteName: string;
    siteTagline?: string;
    logoLightUrl?: string;
    logoLightPublicId?: string;
    logoDarkUrl?: string;
    logoDarkPublicId?: string;
    faviconUrl?: string;
    faviconPublicId?: string;

    // Contact
    contactEmail?: string;
    contactPhone?: string;
    contactWhatsApp?: string;
    contactAddress?: string;

    // Social
    social: {
        facebook?: string;
        instagram?: string;
        tiktok?: string;
        youtube?: string;
        threads?: string;
        x?: string; // twitter rebrand
    };

    // UI / Theme / Feature toggles
    defaultThemeMode: ThemeMode; // system | light | dark
    publicThemeGroup?: string;   // tie-in with your ThemeGroup infra
    adminThemeGroup?: string;
    features: {
        enableOrders?: boolean;          // show "Órdenes" (guest checkout)
        enableGallery?: boolean;         // public gallery
        enableMaterials?: boolean;       // show "Materiales"
        enableContactPage?: boolean;     // public contact/help
        enableCart?: boolean;            // cart icon
    };

    // SEO
    seo: {
        siteDescription?: string;
        metaKeywords?: string[];
        ogTitle?: string;
        ogDescription?: string;
        ogImageUrl?: string;
        ogImagePublicId?: string;
    };

    // Public exposure (fine-grained toggles)
    visibility: {
        showEmail?: boolean;
        showPhone?: boolean;
        showWhatsApp?: boolean;
        showAddress?: boolean;
        showSocial?: boolean;
    };

    // Page Copy / Config
    home: {
        heroTitle?: string;
        heroSubtitle?: string;
        creatorName?: string; // “por Sweeties | Crochet Arts”
    };
    gallery: {
        itemsPerPage: number; // default 10
    };
    footer: {
        legalText?: string;     // e.g., © year Sweeties
        auxiliaryLinks?: { label: string; url: string }[];
    };

    createdAt: Date;
    updatedAt: Date;
}

const AdminSettingsSchema = new Schema<IAdminSettings>(
    {
        singleton: { type: Boolean, default: true, unique: true },

        siteName: { type: String, required: true, default: 'Sweeties | Crochet Arts' },
        siteTagline: String,

        logoLightUrl: String,
        logoLightPublicId: String,
        logoDarkUrl: String,
        logoDarkPublicId: String,
        faviconUrl: String,
        faviconPublicId: String,

        contactEmail: String,
        contactPhone: String,
        contactWhatsApp: String,
        contactAddress: String,

        social: {
            facebook: String,
            instagram: String,
            tiktok: String,
            youtube: String,
            threads: String,
            x: String,
        },

        defaultThemeMode: { type: String, enum: ['system', 'light', 'dark'], default: 'system' },
        publicThemeGroup: String,
        adminThemeGroup: String,

        features: {
            enableOrders: { type: Boolean, default: true },
            enableGallery: { type: Boolean, default: true },
            enableMaterials: { type: Boolean, default: true },
            enableContactPage: { type: Boolean, default: true },
            enableCart: { type: Boolean, default: true },
        },

        seo: {
            siteDescription: String,
            metaKeywords: [String],
            ogTitle: String,
            ogDescription: String,
            ogImageUrl: String,
            ogImagePublicId: String,
        },

        visibility: {
            showEmail: { type: Boolean, default: true },
            showPhone: { type: Boolean, default: false },
            showWhatsApp: { type: Boolean, default: true },
            showAddress: { type: Boolean, default: false },
            showSocial: { type: Boolean, default: true },
        },

        home: {
            heroTitle: { type: String, default: 'Catálogo de muñecos de crochet' },
            heroSubtitle: { type: String, default: 'Hecho con amor — pedidos personalizados' },
            creatorName: { type: String, default: 'por Sweeties | Crochet Arts' },
        },

        gallery: {
            itemsPerPage: { type: Number, default: 10 },
        },

        footer: {
            legalText: { type: String, default: '© Sweeties | Crochet Arts' },
            auxiliaryLinks: [
                {
                    label: String,
                    url: String,
                    _id: false,
                },
            ],
        },
    },
    { timestamps: true }
);

// Ensure only one document exists
AdminSettingsSchema.index({ singleton: 1 }, { unique: true });

const AdminSettings = model<IAdminSettings>('AdminSettings', AdminSettingsSchema);
export default AdminSettings;
