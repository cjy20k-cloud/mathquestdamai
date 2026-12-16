/* Gym Quest 3D: the main app's maths tools (manipulatives), copied into manips/ by tools/sync-manips.cjs.
   kw matches a town's name and its gym names (lower case): a tool stands in every town it matches (at most 3 per town,
   best match first), and all of them are in the Tool Library on the Hub. */
export const TOOLS = [
  {id: 'hcf-lcm', name: 'HCF & LCM Factor Trees', icon: '🌳', group: 'Number', kw: /factors and multiples|hcf|lcm|factors/},
  {id: 'roots-powers', name: 'Square & Cube Roots', icon: '√', group: 'Number', kw: /square|cube root/},
  {id: 'negative-numbers', name: 'Negative & Real Numbers', icon: '➖', group: 'Number', kw: /real numbers|negative numbers/},
  {id: 'significant-figures', name: 'Significant Figures', icon: '🎯', group: 'Number', kw: /approximation|rounding|estimation/},
  {id: 'indices', name: 'Indices & Standard Form', icon: '🔢', group: 'Number', kw: /indices|standard form/},
  {id: 'percentage', name: 'Percentage', icon: '💯', group: 'Number', kw: /percentage/},
  {id: 'compound-interest', name: 'Compound Interest', icon: '💰', group: 'Number', kw: /compound interest/},
  {id: 'ratio-rate-speed', name: 'Ratio, Rate & Speed', icon: '🚗', group: 'Number', kw: /\bratio\b|\bratios? |rate and speed|\bspeed|map scale|^rate/},
  {id: 'proportion', name: 'Direct & Inverse Proportion', icon: '🔗', group: 'Number', kw: /proportion/},
  {id: 'time-zones', name: 'Time Zones', icon: '🌐', group: 'Number', kw: /time zone/},
  {id: 'algebra-tiles', name: 'Algebra Tiles', icon: '🟩', group: 'Algebra', kw: /basic algebra|linear algebraic|expansion|factorising|factorisation (of|by|and)|special factorisation|algebraic manipulation/},
  {id: 'algebra-discs', name: 'Algebraic Fractions', icon: '➗', group: 'Algebra', kw: /algebraic fraction|fractions and expression/},
  {id: 'linear-equation-level-1', name: 'Linear Equation Solver', icon: '⚖️', group: 'Algebra', kw: /equations in one variable|simple equations|linear equations|simultaneous|solving equations|inequalit/},
  {id: 'sequences', name: 'Sequences & Patterns', icon: '🔁', group: 'Algebra', kw: /sequence|nth term/},
  {id: 'linear-graphs', name: 'Linear Graphs', icon: '📉', group: 'Graphs', kw: /linear functions|graphs of linear|two variables|coordinate geometry|linear graphs/},
  {id: 'functions-graphs', name: 'Functions & Graphs', icon: '📈', group: 'Graphs', kw: /functions and graphs|graphical solutions|functions, graphs/},
  {id: 'quadratic-graphs', name: 'Quadratic Graphs', icon: '🎢', group: 'Graphs', kw: /quadratic/},
  {id: 'matrices', name: 'Matrices', icon: '🔲', group: 'Graphs', kw: /matri/},
  {id: 'vectors', name: 'Vectors', icon: '➡️', group: 'Graphs', kw: /vector/},
  {id: 'parallel-lines', name: 'Angles in Parallel Lines', icon: '🛤️', group: 'Geometry', kw: /parallel lines|^angles(,| and|$)/},
  {id: 'polygons', name: 'Triangles & Polygons', icon: '⬡', group: 'Geometry', kw: /polygon|quadrilateral|triangles/},
  {id: 'construction', name: 'Constructing Triangles', icon: '📏', group: 'Geometry', kw: /construction/},
  {id: 'bisectors', name: 'Angle & Perpendicular Bisectors', icon: '✂️', group: 'Geometry', kw: /construction|bisector|symmetry/},
  {id: 'congruence-similarity', name: 'Congruence & Similarity', icon: '🔺', group: 'Geometry', kw: /congruence|similarity/},
  {id: 'pythagoras', name: "Pythagoras' Theorem", icon: '📐', group: 'Geometry', kw: /pythagoras/},
  {id: 'area-perimeter', name: 'Perimeter & Area', icon: '🟦', group: 'Geometry', kw: /perimeter|area of plane/},
  {id: 'solids3d', name: '3D Solids Explorer', icon: '🧊', group: 'Geometry', kw: /volume|surface area|prisms|pyramids|cones|spheres/},
  {id: 'circle-properties', name: 'Properties of Circles', icon: '⭕', group: 'Geometry', kw: /properties of circles|circle/},
  {id: 'circle-sectors', name: 'Arc Length, Sectors & Radians', icon: '🍕', group: 'Geometry', kw: /arc length|sector|radian/},
  {id: 'trigonometry', name: 'Trigonometric Ratios', icon: '📐', group: 'Trigonometry', kw: /trigonometr/},
  {id: 'trig-rules', name: 'Sine Rule, Cosine Rule & Area', icon: '🔺', group: 'Trigonometry', kw: /further trigonometry|sine rule|cosine rule/},
  {id: 'bearings', name: 'Bearings', icon: '🧭', group: 'Trigonometry', kw: /bearing/},
  {id: 'three-d-problems', name: 'Simple 3D Problems', icon: '🏗️', group: 'Trigonometry', kw: /3-?d (problems|trigonometry)/},
  {id: 'statistics', name: 'Statistics', icon: '📊', group: 'Statistics', kw: /statistic|data handling|data analysis$|central tendency|mean|median/},
  {id: 'statistics-spread', name: 'Quartiles, Box Plots & SD', icon: '📦', group: 'Statistics', kw: /spread|cumulative|quartile|box-and|standard deviation/},
  {id: 'probability-learn', name: "Let's Learn Probability", icon: '🎲', group: 'Statistics', kw: /^probability/},
  {id: 'probability-tree', name: 'Probability Trees', icon: '🌲', group: 'Statistics', kw: /probability|combined events/},
  {id: 'sets', name: 'Sets & Venn Diagrams', icon: '🔵', group: 'Statistics', kw: /set language|sets/},
];
export const TOOL_GROUPS = ['Number', 'Algebra', 'Graphs', 'Geometry', 'Trigonometry', 'Statistics'];
export const TOOL_BY_ID = Object.fromEntries(TOOLS.map(t => [t.id, t]));

/* the tools for one town: the town's own name counts double, so "Pythagoras' Theorem" puts Pythagoras first */
export function toolsForTown(t) {
  const name = t.name.toLowerCase(), gyms = t.gyms.map(g => g.name.toLowerCase());
  return TOOLS.map(tool => ({tool, s: (tool.kw.test(name) ? 2 : 0) + gyms.filter(g => tool.kw.test(g)).length}))
    .filter(x => x.s > 0).sort((a, b) => b.s - a.s).slice(0, 3).map(x => x.tool);
}
