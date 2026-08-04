import { useCallback, useEffect, useState } from 'react';
import { getApiBaseUrl } from '@src/services/apiBase';
import { TRANSLATION_LANGUAGES } from '@/constants/config';
import type { Language } from '@/types';

/** Base language code, matching the API's own normalisation of `pt-BR` etc. */
function toBaseCode(code: string): string {
  return code.trim().toLowerCase().split(/[-_]/)[0] ?? '';
}

/**
 * Languages the translation service can actually produce.
 *
 * The deployed LibreTranslate instance decides this via LT_LOAD_ONLY, so a
 * hardcoded list drifts from reality as soon as that changes. The bundled
 * TRANSLATION_LANGUAGES list is kept only as an offline fallback, and is
 * intersected with the server's answer when one arrives so the picker can never
 * offer a language the instance will reject.
 */
export function useTranslateLanguages(sourceLang: string): {
  languages: Language[];
  isLoading: boolean;
} {
  const [serverCodes, setServerCodes] = useState<Set<string> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    (async () => {
      try {
        const res = await fetch(`${getApiBaseUrl()}/translate/languages`, {
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });
        if (!res.ok) return;
        const body = (await res.json()) as {
          success?: boolean;
          data?: { languages?: { code?: unknown }[] };
        };
        if (!body.success || !Array.isArray(body.data?.languages)) return;
        const codes = body.data.languages
          .map((l) => (typeof l?.code === 'string' ? toBaseCode(l.code) : ''))
          .filter(Boolean);
        if (!cancelled && codes.length > 0) setServerCodes(new Set(codes));
      } catch {
        // Keep the bundled fallback; translation itself will report the real
        // problem if the service is genuinely unreachable.
      } finally {
        clearTimeout(timeout);
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
      clearTimeout(timeout);
    };
  }, []);

  const filter = useCallback(
    (list: readonly Language[]) => {
      const source = toBaseCode(sourceLang);
      return list.filter((l) => {
        const code = toBaseCode(l.code);
        if (code === source) return false;
        return serverCodes === null || serverCodes.has(code);
      });
    },
    [sourceLang, serverCodes]
  );

  return { languages: filter(TRANSLATION_LANGUAGES), isLoading };
}
