
export type ItemUpdateDTO = {
    name?: string;
    price?: number;
    description?: string;
    isVisible?: boolean;
    materials?: string[];
    size?: Array<{ alto: number; ancho: number }>;
    imageUrl?: string;
    imagePublicId?: string;
    sprites?: string[];
    spritesPublicIds?: string[];
};