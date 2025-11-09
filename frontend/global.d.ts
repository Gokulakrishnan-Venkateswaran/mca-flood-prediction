// frontend/src/types.d.ts (or global.d.ts)

type BoundsLiteralType = [[number, number], [number, number]];

// 1. Module declaration for images (Fixes TS2307 errors)
declare module '*.png' {
    const content: string;
    export default content;
}
declare module '*.svg' {
    const content: string;
    export default content;
}
declare module '*.jpg' {
    const content: string;
    export default content;
}
declare module '*.jpeg' {
    const content: string;
    export default content;
}

// 2. Global declarations for Leaflet (If not already present)
declare module 'react-leaflet';
declare module 'leaflet';