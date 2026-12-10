/**
 * The custom properties a product sets in its brand stylesheet, after
 * styles/tokens.css: its fonts and its chart series. The
 * kit's components use them; the kit leaves their values to the product.
 * A product's test reads this list and checks its stylesheet sets each one.
 */
export const BRAND_TOKENS = [
	'--font',
	'--font-display',
	'--mono',
	'--series-1',
	'--series-2',
	'--series-3'
] as const;
