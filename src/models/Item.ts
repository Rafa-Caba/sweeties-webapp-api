// models/Item.ts
import { Schema, model, Document } from 'mongoose';

export interface IItem extends Document {
    name: string;
    description: string;
    price: number;
    imageUrl: string;
    imagePublicId?: string;
    materials: string[];
    size: { alto: number; ancho: number }[];
    sprites?: string[];
    spritesPublicIds?: string[];
    isFeatured: boolean;
    isVisible: boolean;
    // virtuals
    info?: string;
    available?: boolean;
}

const SizeSchema = new Schema(
    { alto: { type: Number, min: 0 }, ancho: { type: Number, min: 0 } },
    { _id: false }
);

const ItemSchema = new Schema<IItem>(
    {
        name: { type: String, required: true, trim: true },
        description: { type: String, required: true, default: '' },
        price: { type: Number, required: true, min: 0 },
        imageUrl: { type: String, required: true, default: '' },
        imagePublicId: { type: String },
        materials: { type: [String], default: [] },
        size: { type: [SizeSchema], default: [] },
        sprites: { type: [String], default: [] },
        spritesPublicIds: { type: [String], default: [] },
        isFeatured: { type: Boolean, default: false },
        isVisible: { type: Boolean, default: true },
    },
    { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// virtuals for frontend naming
ItemSchema.virtual('info')
    .get(function () { return this.description; })
    .set(function (v: string) { this.description = v; });

ItemSchema.virtual('available')
    .get(function () { return this.isVisible; })
    .set(function (v: boolean) { this.isVisible = v; });

export const Item = model<IItem>('Item', ItemSchema);
export default Item;
