export type TourStep = {
  title: string;
  description: string;
  /** CSS selector for what to highlight. Several matches are highlighted as one area. */
  target: string;
  /** Side of the target the explanation goes on, if there is room. */
  side: 'top' | 'bottom' | 'left' | 'right';
};

/** The data explorer tour, in order. A step is skipped if its target isn't on the page. */
export const TOUR_STEPS: TourStep[] = [
  {
    title: 'Choose a dataset',
    description: 'Pick a crop, then a subset of its accessions. The plot and table both update to match.',
    target: '[data-tour="dataset"]',
    side: 'bottom',
  },
  {
    title: 'Plot tools',
    description:
      'On a 2D plot, drag around points to show only those in the table. Use these buttons to change the selection tool, pan, zoom, reset the view or download the plot as an SVG.',
    // Drawn by Plotly, so it can't carry a data-tour attribute.
    target: '.js-plotly-plot .modebar',
    side: 'left',
  },
  {
    title: 'Legend',
    description: 'Click a group to hide or show it. Double-click a group to show it on its own.',
    // The legend's background, as the legend itself includes groups scrolled out of view.
    target: '.js-plotly-plot .legend .bg',
    side: 'left',
  },
  {
    title: 'Filter genotypes',
    description: 'Filter by passport details such as region, or by your own custom list. Matches are highlighted on the plot.',
    target: '[data-tour="filter"]',
    side: 'top',
  },
  {
    title: 'Export and columns',
    description: 'Columns shows or hides table columns. Export downloads the rows and columns you have left as a CSV.',
    target: '[data-tour="table-tools"]',
    side: 'top',
  },
  {
    title: 'Group the plot',
    description: 'Choose which passport detail colours the points on the plot.',
    target: '[data-tour="group-by"]',
    side: 'top',
  },
  {
    title: 'Custom lists and settings',
    description: 'Add a list of genotypes to find on the plot, or change the colours and axes in Settings.',
    target: '[data-tour="navigation"]',
    side: 'right',
  },
  {
    title: 'Take the tour again',
    description: 'You can restart this tour from here at any time.',
    target: '[data-tour="restart"]',
    side: 'right',
  },
];
