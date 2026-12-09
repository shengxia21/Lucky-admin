/**
 * 金额展示
 * <p>
 * 模型调用与评测的单次成本常在 0.00x 量级，保留两位会看不出差异，统一保留四位并带单位。
 * 只用于「成本」这类小额累计，配额限额等按元展示的场景仍各自决定精度。
 */
export const formatCost = (value?: number | string | null) => `¥${Number(value ?? 0).toFixed(4)}`;
