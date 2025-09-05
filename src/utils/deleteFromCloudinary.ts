import { v2 as cloudinary } from 'cloudinary';

export const deleteFromCloudinary = async (publicId: string) => {
    try {
        await cloudinary.uploader.destroy(publicId);
    } catch (error) {
        console.error('❌ Failed to delete image from Cloudinary', error);
    }
};

/**
 * Extract Cloudinary public_id from a URL if possible.
 * Handles formats like:
 *  https://res.cloudinary.com/<cloud>/image/upload/v1691234567/folder/sub/name_xyz.jpg
 * Returns: folder/sub/name_xyz  (without extension)
 */
export function derivePublicIdFromUrl(url: string): string | null {
    try {
        const u = new URL(url);
        // Find the '/upload/' segment and take everything after it (path parts)
        const parts = u.pathname.split('/');

        const uploadIdx = parts.findIndex((p) => p === 'upload');
        if (uploadIdx === -1) return null;

        // slice after 'upload', optionally skip version segment like 'v1691234567'
        let tail = parts.slice(uploadIdx + 1);
        if (tail[0] && /^v\d+$/.test(tail[0])) {
            tail = tail.slice(1);
        }
        if (!tail.length) return null;

        // last segment may contain extension -> strip it
        const last = tail[tail.length - 1];
        const lastNoExt = last.replace(/\.[^.]+$/, '');
        tail[tail.length - 1] = lastNoExt;

        // public_id is the tail joined by '/'
        return tail.join('/');
    } catch {
        return null;
    }
}

/**
 * Deletes many Cloudinary assets.
 * Accepts either public IDs or full URLs. If a URL is provided, we attempt to derive the public_id.
 * Logs failures but continues; resolves when all attempts are settled.
 */
export async function deleteManyFromCloudinary(idsOrUrls: (string | undefined | null)[] = []) {
    const tasks = (idsOrUrls || [])
        .filter(Boolean)
        .map((val) => {
            const s = String(val);
            const publicId = s.startsWith('http') ? derivePublicIdFromUrl(s) : s;
            if (!publicId) return Promise.resolve(); // skip if cannot derive
            return deleteFromCloudinary(publicId);
        });

    if (!tasks.length) return;

    const results = await Promise.allSettled(tasks);
    results.forEach((r) => {
        if (r.status === 'rejected') {
            console.warn('[cloudinary] delete failed:', r.reason);
        }
    });
}