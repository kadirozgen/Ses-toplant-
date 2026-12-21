/** Web sunucusunun adresi. Geliştirmede bilgisayarınızın yerel IP'si (ör. http://192.168.1.20:3000). */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000").replace(/\/$/, "");
