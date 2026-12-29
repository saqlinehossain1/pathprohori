const BRAND = 'Path Prohori';

/** The page comes first: a narrow tab shows only the first words, and the icon already says the brand. */
export const tabTitle = (page) => (page ? `${page} | ${BRAND}` : `${BRAND} | নিরাপদ পথচলার বিশ্বস্ত সঙ্গী`);

export default tabTitle;
