export async function prepararLogo(file: File): Promise<File> {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        throw new Error('Elige un logo en formato PNG, JPEG o WebP.');
    }
    const url = URL.createObjectURL(file);
    try {
        const image = new Image();
        image.src = url;
        await image.decode();
        // El servidor guarda una miniatura de 320 px. Conservamos la proporción y el canal alfa.
        const scale = Math.min(1, 320 / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error();
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'));
        if (!blob || blob.size > 4 * 1024 * 1024) throw new Error();
        return new File([blob], 'logo.png', { type: 'image/png' });
    } catch {
        throw new Error('No se pudo optimizar el logo. Comprueba que la imagen se abre o prueba una de menor resolución.');
    } finally {
        URL.revokeObjectURL(url);
    }
}
