import { getRequestConfig } from 'next-intl/server';
import { getUserLocale } from './lib/locale';

export default getRequestConfig(async () => {
    const locale = await getUserLocale();

    let messages;
    try {
        if (locale === 'en') {
            messages = (await import('./messages/en.json')).default;
        } else {
            messages = (await import('./messages/es.json')).default;
        }
    } catch (error) {
        // Fallback robusto en caso de error de importación (ej. locale mal formado en la cookie)
        messages = (await import('./messages/es.json')).default;
    }

    return {
        locale,
        messages
    };
});
