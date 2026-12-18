export const MAX_PAGE = 10_000;
export const MAX_SEARCH_LENGTH = 100;

export type SearchParamValue = string | string[] | undefined;

interface SafeParseSchema<T> {
	safeParse: (
		input: unknown,
	) => { success: true; data: T } | { success: false };
}

export function getSingleParam(value: SearchParamValue): string | undefined {
	if (Array.isArray(value)) {
		return value[0];
	}
	return value;
}

export function parsePageParam(
	value: SearchParamValue,
	maxPage: number = MAX_PAGE,
): number {
	const raw = getSingleParam(value)?.trim();
	if (!raw || !/^\d+$/.test(raw)) {
		return 1;
	}
	const parsed = Number(raw);
	if (!Number.isFinite(parsed)) {
		return 1;
	}
	return Math.min(maxPage, Math.max(1, Math.floor(parsed)));
}

export function parseSearchParam(
	value: SearchParamValue,
	maxLength: number = MAX_SEARCH_LENGTH,
): string {
	const raw = getSingleParam(value);
	if (!raw) {
		return "";
	}
	return raw.trim().slice(0, maxLength);
}

export function parseEnumParam<T extends string, F extends string>(
	value: SearchParamValue,
	schema: SafeParseSchema<T>,
	fallback: F,
): T | F {
	const raw = getSingleParam(value);
	if (!raw) {
		return fallback;
	}
	const parsed = schema.safeParse(raw);
	return parsed.success ? parsed.data : fallback;
}
