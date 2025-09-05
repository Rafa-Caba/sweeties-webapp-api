import AdminSettings from '../models/AdminSettings';

export async function ensureAdminSettingsSingleton() {
    const existing = await AdminSettings.findOne({ singleton: true });
    if (existing) return existing;

    const created = new AdminSettings({
        singleton: true,
        siteName: 'Sweeties | Crochet Arts',
        siteTagline: 'Catálogo de muñecos de crochet',
        home: {
            heroTitle: 'Catálogo de muñecos de crochet',
            heroSubtitle: 'Hecho con amor — pedidos personalizados',
            creatorName: 'por Sweeties | Crochet Arts',
        },
        gallery: { itemsPerPage: 10 },
        footer: { legalText: '© Sweeties | Crochet Arts' },
        // …any other boot defaults you prefer
    });

    return created.save();
}
