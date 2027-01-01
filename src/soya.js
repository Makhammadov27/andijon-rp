// Faqat soya tushiradigan (o'zi ko'rinmaydigan) obyekt
export function shadowOnly(m) {
  m.castShadow = true;
  m.receiveShadow = false;
  m.geometry = m.geometry.clone();
  // geometriya keyin almashishi mumkin (ezilgan kuzov), shuning uchun har safar hozirgisi olinadi
  m.onBeforeShadow = () => m.geometry.setDrawRange(0, Infinity);
  m.onBeforeRender = () => m.geometry.setDrawRange(0, 0);
  return m;
}
