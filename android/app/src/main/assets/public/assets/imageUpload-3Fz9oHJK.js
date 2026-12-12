// src/lib/imageUpload.ts
var MAX_DIMENSION = 960;
var MAX_DATA_URL_BYTES = 24e4;
async function compressImageFileToDataUrl(file) {
	if (!file.type.startsWith("image/")) throw new Error("Pilih file foto atau gambar (JPG, PNG, WebP, atau GIF).");
	if (file.size > 0xf00000) throw new Error("Ukuran file gambar maksimal 15 MB.");
	const objectUrl = URL.createObjectURL(file);
	try {
		const img = await new Promise((resolve, reject) => {
			const image = new Image();
			image.onload = () => resolve(image);
			image.onerror = () => reject(/* @__PURE__ */ new Error("Gagal memuat gambar yang dipilih."));
			image.src = objectUrl;
		});
		const naturalW = img.naturalWidth || img.width || 640;
		const naturalH = img.naturalHeight || img.height || 480;
		const scale = Math.min(1, MAX_DIMENSION / Math.max(naturalW, naturalH));
		const width = Math.max(1, Math.round(naturalW * scale));
		const height = Math.max(1, Math.round(naturalH * scale));
		const canvas = document.createElement("canvas");
		canvas.width = width;
		canvas.height = height;
		const ctx = canvas.getContext("2d");
		if (!ctx) throw new Error("Browser tidak mendukung pemrosesan gambar.");
		ctx.fillStyle = "#ffffff";
		ctx.fillRect(0, 0, width, height);
		ctx.drawImage(img, 0, 0, width, height);
		for (const quality of [
			.8,
			.65,
			.5,
			.38
		]) {
			const dataUrl = canvas.toDataURL("image/jpeg", quality);
			if (dataUrl.length <= MAX_DATA_URL_BYTES) return dataUrl;
		}
		const smallerCanvas = document.createElement("canvas");
		smallerCanvas.width = Math.max(1, Math.round(width * .6));
		smallerCanvas.height = Math.max(1, Math.round(height * .6));
		const smallCtx = smallerCanvas.getContext("2d");
		if (smallCtx) {
			smallCtx.fillStyle = "#ffffff";
			smallCtx.fillRect(0, 0, smallerCanvas.width, smallerCanvas.height);
			smallCtx.drawImage(img, 0, 0, smallerCanvas.width, smallerCanvas.height);
			const compact = smallerCanvas.toDataURL("image/jpeg", .5);
			if (compact.length <= MAX_DATA_URL_BYTES) return compact;
		}
		throw new Error("Gambar terlalu besar setelah dikompresi. Gunakan foto lain yang lebih ringan.");
	} finally {
		URL.revokeObjectURL(objectUrl);
	}
}
export { compressImageFileToDataUrl as t };
