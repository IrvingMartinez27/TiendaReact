// Utilidad de redondeo monetario compartida (MXN a 2 decimales).
export const roundMoney = (value) => {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return value;
  }
  return Math.round((numeric + Number.EPSILON) * 100) / 100;
};

export default roundMoney;
