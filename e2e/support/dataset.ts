import type { PassportOnlyRow, PCARow } from '@/lib/load-progress';

/** Made-up accessions, grouped by sub-region. */
const GROUPS = [
  { region: 'Africa', subRegion: 'Northern Africa', country: 'Morocco', count: 8 },
  { region: 'Asia', subRegion: 'Western Asia', country: 'Türkiye', count: 12 },
  { region: 'Oceania', subRegion: 'Australia and New Zealand', country: 'Australia', count: 10 },
];

export const passportRows: PassportOnlyRow[] = GROUPS.flatMap(({ count, ...origin }) =>
  Array.from({ length: count }, () => origin),
).map(({ region, subRegion, country }, index) => {
  const accession = 900001 + index;
  return {
    genotypeID: `AGG${accession}WHEA1-B00001-1-${index + 1}`,
    accessionNumber: `AGG ${accession} WHEA`,
    accessionName: `Test wheat ${index + 1}`,
    'countryOfOrigin.name': country,
    region,
    subRegion,
    doi: `10.0000/test-${accession}`,
    donorName: 'Australian Grains Genebank',
    'taxonomy.taxonName': 'Triticum aestivum L. subsp. aestivum',
    sampStat: 'Traditional cultivar/landrace',
    'subsets.title': '--',
  };
});

/** Points spread around a circle, so none overlap. */
export const pcaRows: PCARow[] = passportRows.map(({ genotypeID }, index) => {
  const angle = (index / passportRows.length) * 2 * Math.PI;
  return {
    FID: genotypeID,
    IID: genotypeID,
    PC1: String(Math.cos(angle)),
    PC2: String(Math.sin(angle)),
    PC3: '0', PC4: '0', PC5: '0', PC6: '0', PC7: '0', PC8: '0', PC9: '0', PC10: '0',
  };
});
