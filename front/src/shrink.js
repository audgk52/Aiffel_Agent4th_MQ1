const MAX = 1500;

// 사진 파일 → 긴 변 1500px 이하 JPEG data URL. 이미지로 읽을 수 없는 파일이면 예외.
export async function shrink(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff'; // 투명 PNG가 검게 나오지 않게
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const jpeg = canvas.toDataURL('image/jpeg', 0.8);
    if (!jpeg.startsWith('data:image/jpeg')) throw new Error('사진 변환 실패');
    return jpeg;
  } finally {
    URL.revokeObjectURL(url);
  }
}
