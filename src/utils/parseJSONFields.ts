
export const parseJsonFields = (body: any) => {
    ['materials', 'size'].forEach((k) => {
        if (typeof body[k] === 'string') {
            try { body[k] = JSON.parse(body[k]); } catch { }
        }
    });
};

// Helpers
export const parseMaybeJSON = <T = unknown>(value: any, fallback: T): T => {
    if (typeof value !== 'string') return (value ?? fallback) as T;
    try { return JSON.parse(value) as T; } catch { return fallback; }
};

export const parseNumberOrNull = (v: any): number | null => {
    if (v === '' || v === undefined || v === null) return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
};

export const parseJsonArray = <T>(value: string): T[] => {
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

export const parseBool = (v: any): boolean => {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'string') return v.toLowerCase() === 'true';
    return Boolean(v);
};