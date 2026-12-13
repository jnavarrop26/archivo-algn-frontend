/** Contact details for "Ayuda y soporte", configured per deployment (see .env.example). */
export const SUPPORT = {
  email: import.meta.env.VITE_SUPPORT_EMAIL?.trim() ?? '',
  phone: import.meta.env.VITE_SUPPORT_PHONE?.trim() ?? '',
  hours: import.meta.env.VITE_SUPPORT_HOURS?.trim() ?? '',
}
