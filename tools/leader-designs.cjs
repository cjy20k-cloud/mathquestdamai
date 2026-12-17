/* Gym leader designs: one funny, wholesome character per gym, each a different creature or thing tied to the topic.
   Row: short id | name | title | catchphrase | what they look like (for the 3D model prompt) | emblem | props
   Short id "S.L slug.n" means gym "GS.L.slug.n". The three samples (Prime, Zoomie, Penny) are in leaders-data.js already.
   node tools/build-leaders.cjs turns this into js/w3d/leaders-data.js and tools/leader-prompts.json. */
module.exports = `
1.1 numbers.1|Captain Digit|Admiral of Place Value|Ones, tens, hundreds, all aboard!|a cheerful sea otter sailor in a navy captain's hat and striped shirt, hugging a big wooden abacus|🔢|abacus,anchor,crates
1.1 numbers.2|Bucky|Builder of Factor Trees|Every number has a family tree!|a buck-toothed beaver builder in a yellow hard hat and tool belt, holding a small leafy tree in a pot|🌳|plants,blocks,crates
1.1 numbers.3|Chilly|Keeper of Below Zero|Brrr! Below zero is still a number!|a fluffy polar bear cub wrapped in a long striped scarf and earmuffs, holding a giant thermometer|🌡️|lanterns,crates,books
1.1 numbers.4|Rounda|Chief Rounder-Upper|Nearly there? Round it off!|a tall alert meerkat scout in a safari vest with binoculars, holding a big round magnifying glass|🎯|telescope,compass,plants
1.1 four-operations.1|Hoppy|Champion Adder of the Outback|Add a hop, take a hop!|a sporty kangaroo in a green tracksuit with a pouch full of colourful balls, giving a thumbs up|➕|balloons,cones,blocks
1.1 four-operations.2|Octavia|Eight-Armed Multiplier|Eight arms, eight times faster!|a friendly purple octopus standing on curly tentacles, wearing a tiny bow tie, juggling colourful balls|✖️|balloons,dice,books
1.1 four-operations.3|Professor Hoot|Guardian of BODMAS|Brackets first, whoo-whoo!|a round brown owl professor in a graduation cap and tweed waistcoat, holding a stack of books|🦉|books,easel,lanterns
1.1 ratio.1|Chef Simmer|Recipe Reducer|Simplify the recipe, same great taste!|a jolly hippo chef in a tall white chef hat and apron, stirring a big pot with a wooden spoon|🍲|pies,crates,awning
1.1 ratio.2|Bamboo Bo|Matcher of Equal Ratios|Double both parts, still the same!|a chubby panda gardener in blue dungarees holding two identical bamboo shoots|🎋|plants,scale,crates
1.1 ratio.3|Nutty|Fair-Share Squirrel|Two for you, three for me, all fair!|a bushy-tailed red squirrel in a little shopkeeper vest carrying a basket of acorns|🌰|crates,scale,coins
1.1 percentage.1|Koko|Hundred-Part Koala|Out of a hundred, no need to rush.|a sleepy koala in a floppy sun hat holding a big striped beach ball|💯|awning,balloons,coins
1.1 algebra.1|Bolt|Pattern-Seeking Robot|Beep! Find the rule, then beep again!|a small round friendly robot with a screen face showing a smile and an antenna with a light bulb, holding a wrench|🤖|blocks,lanterns,crates
1.1 angles.1|Flora|Angle Ballerina Flamingo|One leg, ninety degrees, perfect!|a pink flamingo ballerina in a tutu standing on one leg with wings raised gracefully|📐|shapes,balloons,plants
1.1 statistics.1|Tally Prickles|Counter of Everything|One prickle, two prickles, tally ho!|a small hedgehog in round spectacles and a librarian cardigan holding a clipboard|📊|barchart,books,easel
1.1 symmetry.1|Mirra|Mirror-Wing Butterfly|Fold me in half, I match!|a cute butterfly character standing upright with big symmetrical patterned wings and a little crown of flowers|🦋|plants,balloons,lanterns
1.1 area-and-perimeter.1|Farmer Woolly|Fence-Measuring Sheep|Fence around the edge, grass inside!|a fluffy sheep farmer in overalls and a straw hat holding a little wooden fence panel|🐑|crates,plants,abacus
1.1 surface-area-and-volume.1|Elly Boxer|Box-Packing Elephant|How many cubes fit? Let's pack!|a baby elephant removal worker in a cap, carrying a big cardboard box with its trunk|📦|crates,blocks,shapes
1.2 triangles-and-quadrilaterals.1|Trixie Tops|Shape-Loving Dino|Three horns, three sides, three cheers!|a cute baby triceratops dinosaur in a triangle-shaped party hat|🦕|shapes,blocks,plants
1.2 linear-algebraic-expressions.1|Rocky|Collector of Like Terms|Group the x's, stash the y's!|a cheeky raccoon in a little detective coat holding a big glass jar of sweets|🧺|crates,books,lanterns
1.2 linear-equations-in-one-variable.1|Ducky|One-Step Duck|Do the same to both sides, quack!|a yellow duck in a tiny sailor cap holding a little golden balance scale|⚖️|scale,lanterns,plants
1.2 linear-equations-in-one-variable.2|Leo|Breaker of Brackets|Roar! Open those brackets!|a fluffy lion cub in a red superhero cape and mask, fists on hips|🦁|blocks,checkflag,balloons
1.2 linear-equations-in-one-variable.3|Sid|Juggler of Unknowns|Move it over, change the sign!|a smiling grey seal balancing a ball on its nose, wearing a striped circus waistcoat|🦭|balloons,dice,tyres
1.2 functions-and-graphs.1|Gigi|Steepest-Slope Giraffe|Rise over run, up up up!|a tall giraffe painter in a beret holding a paintbrush and a little canvas|📈|easel,plants,abacus
1.2 proportion.1|Bun-Bun|Carrot-Counting Rabbit|More carrots, more bunnies!|a round white bunny farmer with a basket of carrots and a gardening hat|🥕|crates,plants,scale
1.2 rate-and-speed.1|Coach Chase|Sprint Coach Cheetah|Faster pace, same race!|a lanky cheetah coach in a tracksuit with a whistle around the neck and a clipboard|🏃|cones,checkflag,clock
1.2 congruence-and-similarity.1|Nesty|Same-Shape Nesting Doll|Bigger or smaller, still the same shape!|a cheerful round wooden nesting doll character painted with flowers, with little arms, holding a tiny matching doll|🪆|shapes,blocks,plants
1.2 pythagoras-theorem.1|Pythagoat|Hypotenuse Goat|a squared plus b squared, bleat!|a wise old goat with a long white beard in a simple toga, holding a wooden set square|🐐|shapes,scroll,books
1.2 data-analysis.1|Mo|Data-Digging Mole|I dig data!|a little mole miner in a helmet with a head lamp, holding a small shovel|📉|barchart,lanterns,crates
1.2 probability.1|Lucky|Chance-Taking Ladybird|Maybe yes, maybe no, let's find out!|a smiling ladybird character standing upright, holding a big pair of dice|🎲|dice,balloons,coins
1.2 prisms-and-cylinders.1|Tin Tom|Cylinder Can|Circle area times height!|a happy tin can character with a cute face, little arms and legs, wearing a paper label like a jacket|🥫|shapes,crates,blocks
1.3 indices-and-standard-form.1|Queen Buzz|Queen of Powers|Two, four, eight, sixteen, bzzz!|a fuzzy bumblebee queen in a tiny golden crown holding a honey dipper|🐝|plants,lanterns,balloons
1.3 indices-and-standard-form.2|Neggy|Negative-Index Bat|Upside down? That's a reciprocal!|a cute round fruit bat with big ears in a tiny purple cape, standing upright and smiling|🦇|lanterns,books,clock
1.3 indices-and-standard-form.3|Cosmo|Standard-Form Space Pup|Six point two times ten to the eight!|a puppy astronaut in a white spacesuit holding its helmet under one arm|🚀|telescope,globe,balloons
1.3 map-scales.1|Marco|Map-Reading Llama|One centimetre, one whole kilometre!|a llama explorer with a backpack, holding a rolled-up map|🗺️|scroll,compass,globe
1.3 algebraic-expansion-fractions-and-expression-for-the-nth-term-of-a-number-sequence.1|Wally|Bracket-Bursting Walrus|Ta-da! Multiply every term!|a cheerful walrus magician in a top hat and cape holding a magic wand with ribbons|🎩|balloons,books,lanterns
1.3 arc-lengths-and-sector-areas.1|Dottie Donut|Sector-Slicing Doughnut|Just a slice of the circle, please!|a smiling pink-frosted doughnut character with sprinkles, little arms and legs, holding a slice of cake|🍩|pies,shapes,awning
1.3 pyramids-cones-and-spheres.1|Cleo|Pyramid-Tour Camel|Cones, spheres, pyramids and humps!|a friendly camel tour guide in a sun hat holding a small flag|🐪|shapes,lanterns,crates
1.3 cumulative-frequency.1|Sammy|Running-Total Snail|Add it all up, slow and steady!|a smiling snail with a colourful spiral shell, wearing a tiny backpack and glasses|🐌|barchart,plants,books
1.3 graphs-of-linear-equations.1|Clawdia|Sideways Grid Crab|Along the corridor, up the stairs!|a red crab in a sun visor holding a little flag with a checked pattern|🦀|easel,anchor,abacus
1.3 simultaneous-linear-equations.1|Polly|Two-Clue Parrot|Two clues, one treasure! Squawk!|a colourful parrot in a little pirate hat holding two big golden keys|🦜|anchor,coins,scroll
1.4 graphs-of-quadratic-functions.1|Arc|Parabola-Jumping Dolphin|Up and over, that's a parabola!|a happy dolphin standing on its tail, wearing a lifeguard whistle|🐬|balloons,anchor,lanterns
1.4 trigonometry.1|Puffin Sohcah|Lighthouse Trig Puffin|Opposite over hypotenuse, ahoy!|a puffin lighthouse keeper in a yellow raincoat holding an old lantern|🏮|lanterns,telescope,compass
2.1 factors-and-multiples.2|Monty|Train-Timetable Moose|When do our trains meet again?|a gentle moose train conductor in a cap and waistcoat, holding a pocket lantern|🚂|checkflag,lanterns,clock
2.1 factors-and-multiples.3|Rooty|Root-Finding Radish|Dig down to the root!|a cheerful red radish character with leafy hair, little arms and legs, wearing garden gloves and holding a small spade|🌱|plants,crates,mushrooms
2.1 real-numbers.1|Yuki|Below-Zero Yeti|Minus ten? Perfect weather!|a small fluffy friendly white yeti in ski goggles holding a snowball|❄️|lanterns,crates,checkflag
2.1 real-numbers.2|Irra|Irrational Unicorn|My digits never end, and that's magic!|a pastel unicorn standing upright with a sparkly spiral horn and a long scarf|🦄|balloons,lanterns,plants
2.1 approximation-and-estimation.1|Gus|Guess-the-Jar Gorilla|About a hundred sweets, give or take!|a big gentle gorilla baker in an apron holding a big jar of sweets|🍬|crates,awning,coins
2.1 basic-algebra-and-algebraic-manipulations.1|Alfie|Variable Chameleon|I can be any number you like!|a green chameleon magician in a little cape, holding up a playing card|🦎|books,lanterns,dice
2.1 simple-equations-in-one-variable.1|Sully|Patient Equation Sloth|Slowly, step by step, solve for x.|a smiling sloth in striped pyjamas holding a mug of cocoa|🦥|scale,plants,books
2.1 angles-parallel-lines-and-triangles.1|Zig|Parallel-Stripes Zebra|My stripes never meet!|a zebra road worker in a bright safety vest holding a striped road sign|🦓|cones,abacus,shapes
2.1 ratio-rate-and-speed.1|Mixy|Paint-Mixing Mouse|Two blue to one yellow, lovely green!|a tiny mouse painter in a smock holding a palette with blobs of paint|🎨|easel,balloons,crates
2.1 ratio-rate-and-speed.2|Drip|Litres-per-Minute Droplet|Drip, drip, how fast does it fill?|a cute blue water droplet character with a face, little arms and legs, in a yellow raincoat holding an umbrella|💧|clock,lanterns,plants
2.1 sequences-and-number-patterns.1|Cal|Pattern-Crawling Caterpillar|Each segment one more than the last!|a long smiling caterpillar with rainbow-coloured segments, wearing sneakers on its feet|🐛|plants,mushrooms,blocks
2.1 perimeter-and-area-of-plane-figures.1|Sandy Wedge|Slanted Sandwich|Base times height, not the slanty side!|a happy toasted sandwich character cut diagonally, with little arms and legs, wearing a chef's bandana|🥪|pies,awning,crates
2.1 perimeter-and-area-of-plane-figures.2|Poppy|Trapezium Popcorn Tub|Half the sum of the parallel sides, times height!|a striped popcorn tub character with popcorn hair, little arms and legs, holding a cinema ticket|🍿|awning,balloons,crates
2.1 perimeter-and-area-of-plane-figures.3|Patch|Patchwork Teddy|Cut it into pieces, add them up!|a teddy bear made of colourful patchwork with button eyes, holding a big sewing needle and thread|🧸|plants,crates,blocks
2.1 volume-and-surface-area-of-prisms-and-cylinders.1|Ori|Net-Folding Paper Crane|Unfold me and I'm flat!|a paper crane character folded from bright origami paper, standing on two legs|🦢|scroll,shapes,books
2.1 volume-and-surface-area-of-prisms-and-cylinders.2|Chester|Prism Cheese Wedge|Cross-section times length, so cheesy!|a wedge of yellow cheese character with holes, little arms and legs, wearing a beret|🧀|pies,crates,shapes
2.1 volume-and-surface-area-of-prisms-and-cylinders.3|Tucker|Drum-Beating Toucan|Pi r squared h, ba-dum tss!|a toucan in a marching band jacket carrying a cylinder drum with drumsticks|🥁|music,balloons,lanterns
2.1 volume-and-surface-area-of-prisms-and-cylinders.4|Sandy Castle|Composite Sandcastle|A cylinder here, a cone on top!|a sandcastle character with towers, a cute face, little arms and legs, wearing a bucket as a hat and holding a spade|🏰|shapes,crates,anchor
2.1 data-handling.1|Chip|Survey-Taking Chipmunk|Quick question! Favourite fruit?|a busy chipmunk reporter holding a microphone and a notepad|🎤|books,easel,barchart
2.1 data-handling.2|Peacock Pip|Pie-Chart Peacock|Look at my lovely sectors!|a peacock with a fanned colourful tail, wearing a monocle|🦚|barchart,plants,balloons
2.1 data-handling.3|Newsy|Real-Life Stats Badger|Breaking news: the average went up!|a honey badger newsreader in a smart jacket and bow tie holding a newspaper|📰|barchart,books,easel
2.2 linear-equations-and-inequalities-in-one-variable.1|Clem|Segment Orange|Clear the fractions, one segment at a time!|a cheerful orange fruit character with a leafy cap, little arms and legs, holding one peeled segment|🍊|pies,crates,plants
2.2 linear-equations-and-inequalities-in-one-variable.2|Gertie|Inequality Gatekeeper Goose|Honk! Less than or equal, you may pass!|a white goose crossing guard in a little peaked cap holding a round stop sign|🪿|cones,checkflag,lanterns
2.2 linear-functions-and-graphs.1|Sven|Straight-Slope Snowman|y equals mx plus c, wheee!|a smiling snowman skier with goggles, a woolly hat and ski poles, on short skis|⛷️|checkflag,lanterns,cones
2.2 linear-equations-in-two-variables.1|Tess|Crossing-Lines Tapir|Where the lines cross, there's the answer!|a tapir detective in a deerstalker hat holding a magnifying glass|🔍|scroll,compass,books
2.2 expansion-and-factorisation-of-algebraic-expressions.1|Mossy|Factorising Mushroom Wizard|Two brackets, one spell!|a small mushroom wizard character with a red spotted cap, a white beard and a little wand|🍄|mushrooms,books,lanterns
2.2 expansion-and-factorisation-of-algebraic-expressions.2|Puffy|Expanding Pufferfish|Watch me expand! Pfff!|a round spiky pufferfish puffed up, standing on its fins, wearing a swim cap|🐡|balloons,anchor,lanterns
2.2 expansion-and-factorisation-of-algebraic-expressions.3|Ginger|Perfect-Square Cookie|a plus b, all squared, freshly baked!|a gingerbread character with icing buttons, holding a cookie cutter|🍪|pies,awning,crates
2.2 expansion-and-factorisation-of-algebraic-expressions.4|Kiwi Kit|Two-Bracket Kiwi|Find two numbers that multiply and add!|a round fluffy kiwi bird in a gardening apron holding two seed packets|🥝|plants,books,crates
2.2 expansion-and-factorisation-of-algebraic-expressions.5|Tilly|Difference-of-Squares Teapot|a squared minus b squared, tea for two!|a round flowery teapot character with a lid hat, little arms and legs, holding a teacup|🫖|pies,awning,books
2.2 algebraic-fractions.1|Mel|Fraction-Slicing Watermelon|Common denominator, cool as a melon!|a wedge of watermelon character with seeds, little arms and legs, wearing sunglasses|🍉|pies,awning,balloons
2.2 proportion.1|Lemmy|Pedal-Power Lemur|Twice the pedals, twice the distance!|a ring-tailed lemur in a cycling helmet standing beside a tiny bicycle|🚲|tyres,cones,checkflag
2.2 proportion.2|Anton|More-Workers Ant|More ants, less time!|an ant foreman in a hard hat carrying a big crumb over its head|🐜|crates,cones,blocks
2.2 quadrilaterals-and-other-polygons.1|Kitty Kite|Quadrilateral Kite|Two pairs of equal sides, up I go!|a diamond-shaped flying kite character with a smiling face, little arms and legs and a long ribbon tail|🪁|balloons,shapes,checkflag
2.2 quadrilaterals-and-other-polygons.2|Penta|Polygon Football|Pentagons and hexagons, kick off!|a football character with a cute face, little arms and legs, wearing sneakers and a sweatband|⚽|cones,checkflag,balloons
2.2 quadrilaterals-and-other-polygons.3|Woody|Compass-and-Ruler Woodpecker|Tap, tap, construct!|a woodpecker carpenter with a pencil behind its ear and a tool belt|✏️|pencil,compass,shapes
2.2 congruence-and-similarity.1|Coco|Identical-Twin Cupcake|Same size, same shape, same sprinkles!|a cupcake character with pink frosting, little arms and legs, holding a tiny identical cupcake|🧁|pies,awning,balloons
2.2 congruence-and-similarity.2|Wanda|Scale-Factor Whale|Same shape, whale-sized!|a big friendly blue whale standing on its tail, hugging a tiny toy whale|🐋|anchor,lanterns,balloons
2.2 congruence-and-similarity.3|Postie|Map-Scale Pigeon|One to fifty thousand, coo!|a pigeon postman with a satchel and a folded map|🕊️|scroll,compass,crates
2.2 pythagoras-theorem.1|Stella|Right-Angle Stork|The longest side is the hypotenuse!|a stork architect in a hard hat holding a rolled blueprint|🏗️|shapes,scroll,abacus
2.2 pythagoras-theorem.2|Rusty|Ladder-Length Red Panda|How long is the ladder? Let's check!|a red panda firefighter in a helmet carrying a short wooden ladder|🪜|cones,crates,lanterns
2.2 volume-and-surface-area-of-pyramids-cones-and-spheres.1|Scarabella|Pyramid Scarab|One third base times height!|a shiny blue scarab beetle explorer in a pith helmet, standing upright|🪲|shapes,lanterns,scroll
2.2 volume-and-surface-area-of-pyramids-cones-and-spheres.2|Scoop|Cone-Volume Ice Cream|One third pi r squared h, yum!|an ice cream cone character with a strawberry scoop head, little arms and legs, holding a waffle cone|🍦|awning,pies,balloons
2.2 volume-and-surface-area-of-pyramids-cones-and-spheres.3|Sat|Sphere-Spinning Planet|Four thirds pi r cubed, out of this world!|a small round smiling planet character with a ring around it, little arms and legs and tiny boots|🪐|globe,telescope,balloons
2.2 statistical-diagrams.1|Dotty|Dot-Diagram Dalmatian|One dot for every data point!|a dalmatian puppy painter covered in spots, holding a paintbrush|🐶|easel,barchart,balloons
2.2 statistical-diagrams.2|Stacky|Histogram Pancake Stack|Taller stack, more data!|a tall stack of pancakes character with syrup and a butter hat, little arms and legs|🥞|pies,awning,barchart
2.2 statistical-diagrams.3|Oakley|Stem-and-Leaf Tree|Tens on my trunk, ones on my leaves!|a friendly little oak tree character with leafy hair, branch arms and a smiling face|🌿|plants,mushrooms,books
2.2 measures-of-central-tendency.1|Bram|Fair-Share Mean Bear|Add them all and share equally!|a cuddly brown bear sharing out honey pots, wearing a little apron|🍯|crates,pies,plants
2.2 measures-of-central-tendency.2|Dilly|Middle-Value Armadillo|Line them up, I'm in the middle!|an armadillo traffic warden in a cap and white gloves|🎚️|cones,barchart,checkflag
2.2 measures-of-central-tendency.3|Alpa|Most-Popular Alpaca|The mode is whatever's most in fashion!|a trendy alpaca in sunglasses with a fluffy hairstyle and a scarf|🕶️|balloons,awning,music
2.2 probability.1|Cookie|Fortune-Cookie of Chance|Your future: a probability between 0 and 1!|a fortune cookie character with a cute face, little arms and legs, holding a small paper slip|🥠|dice,coins,lanterns
2.3 algebraic-manipulation.1|Henrietta|Grouping Hen|Group them in pairs, cluck cluck!|a plump hen in an apron with a basket of eggs|🥚|crates,plants,pies
2.3 algebraic-manipulation.2|Jack Spring|Pop-Out Expander|Boing! Open the brackets!|a jack-in-the-box toy character springing out of a colourful box with a big grin|🎁|balloons,crates,blocks
2.3 algebraic-manipulation.3|Gnorman|Rearranging Garden Gnome|Make it the subject, then water it!|a tiny friendly garden gnome with a red pointy hat and a watering can|🪴|plants,mushrooms,lanterns
2.3 quadratic-equations.1|Chirpy|Two-Root Cricket|Two answers, two chirps!|a green cricket insect violinist in a bow tie holding a little violin|🦗|music,lanterns,plants
2.3 graphs-of-quadratic-functions.1|Capy|Half-Pipe Capybara|U-shaped ramp, U-shaped graph!|a capybara skateboarder in a helmet and knee pads, holding a skateboard|🛹|cones,tyres,checkflag
2.3 graphs-of-quadratic-functions.2|Harriet|Where-It-Crosses Heron|Cast the line where the graphs meet!|a grey heron in a fishing hat and waders holding a fishing rod|🎣|anchor,lanterns,plants
2.3 indices.1|Ember|Power-Up Baby Dragon|Multiply? Add the powers! Rawr!|a cute chubby baby dragon with tiny wings, blowing a little puff of smoke|🐉|lanterns,balloons,crates
2.3 indices.2|Bankston|Compound-Interest Piggy Bank|Interest on interest, oink oink!|a pink piggy bank character with a coin slot, little legs and a happy face|🐷|coins,crates,awning
2.3 congruence-and-similarity.1|Kai|Matching Koi|Same angles, scaled sides, splash!|an orange and white koi fish standing upright on its tail fins, holding a paper lantern|🎏|lanterns,plants,anchor
2.3 congruence-and-similarity.2|Bowie|Scale-Drawing Bowerbird|Draw it smaller, keep it true!|a blue bowerbird artist holding a pencil and a sketchbook|🏛️|pencil,easel,abacus
2.3 coordinate-geometry.1|Narla|Coordinate Narwhal|x first, then y, then treasure!|a cute narwhal with a spiral tusk, standing on its tail, holding a compass|📍|compass,anchor,scroll
2.3 functions-and-graphs.1|Jelly Jo|Curvy-Graph Jellyfish|Wobbly curves are graphs too!|a glowing pink jellyfish character with wavy tentacles and a cheerful face|🪼|lanterns,balloons,anchor
2.3 trigonometric-ratios.1|Marty|SOH-CAH-TOA Marmot|Climb with sine, cosine and tangent!|a marmot mountain climber in a helmet with a coil of rope over its shoulder|🧗|compass,checkflag,abacus
2.3 further-trigonometry.1|Doxie|Obtuse-Angle Dachshund|Past ninety degrees, still stretching!|a long dachshund dog in a cosy knitted sweater, stretching happily|🐕|cones,balloons,tyres
2.3 further-trigonometry.2|Sally Sail|Half-ab-sin-C Sailboat|Half a b sine C, full sails!|a little sailboat character with a triangular sail, a smiling face on the hull, and little arms|⛵|anchor,lanterns,shapes
2.3 further-trigonometry.3|Pina|Sine-Rule Surfer Pineapple|a over sine A, catch the wave!|a pineapple character with leafy hair, little arms and legs, in board shorts holding a surfboard|🍍|anchor,balloons,awning
2.3 further-trigonometry.4|Cosy|Cosine-Rule Wombat|Two sides and the angle between, cosy!|a round wombat in a woolly hat knitting a long scarf|🧶|plants,books,lanterns
2.4 applications-of-trigonometry.1|Hal|North-Pointing Husky|Clockwise from north, mush mush!|a husky sled dog in a warm parka and goggles holding a compass|🧭|compass,checkflag,lanterns
2.4 applications-of-trigonometry.2|Helia|Up-and-Down Balloon|Look up for elevation, down for depression!|a hot-air balloon character with a smiling face on the balloon and a little basket|🎈|balloons,telescope,checkflag
2.4 applications-of-trigonometry.3|Captain Aquila|3D-Flying Eagle|Find the right triangle in the sky!|a proud eagle pilot in a leather flying cap and goggles with a scarf|🦅|telescope,compass,checkflag
2.4 arc-lengths-sector-areas-and-radian-measure.1|Ray|Arc-Length Rainbow|Part of the circumference, all the colours!|a rainbow arch character with fluffy cloud feet and a smiling face|🌈|balloons,lanterns,plants
2.4 arc-lengths-sector-areas-and-radian-measure.2|Fenna|Sector Fan|Open me up, I'm a sector!|an open folding paper fan character with a painted face, little arms and legs|🪭|lanterns,shapes,plants
2.4 arc-lengths-sector-areas-and-radian-measure.3|Sunny|Radian Sun|Two pi radians, all the way round!|a smiling round sun character with flame-like rays, little arms and legs, wearing sunglasses|☀️|telescope,globe,lanterns
2.4 data-analysis-measures-of-spread.1|Beanie|Running-Total Beanstalk|Keep growing, keep adding!|a tall curly beanstalk character with leaves, a smiling face and a little watering can|🪴|plants,barchart,mushrooms
2.4 data-analysis-measures-of-spread.2|Quinn|Quartile Quokka|Split it into quarters and smile!|a beaming quokka holding a long measuring tape|📏|barchart,books,abacus
2.4 data-analysis-measures-of-spread.3|Whiskers|Box-and-Whisker Cat|My whiskers show the range!|a ginger cat with extra-long whiskers sitting proudly in a cardboard box|🐱|crates,barchart,blocks
2.4 data-analysis-measures-of-spread.4|Greta|Spread-Out Grapes|How far from the mean is each grape?|a bunch of purple grapes character with a cute face, little arms and legs, and a leafy hat|🍇|crates,pies,plants
2.4 probability.1|Gumbo|Gumball Machine of Chance|Red then blue? Multiply along the branches!|a gumball machine character full of colourful gumballs, with a cute face and little arms|🍭|balloons,coins,dice
2.4 probability.2|Maggie|With-or-Without-Replacement Magpie|Put it back, or keep it? Changes everything!|a black and white magpie holding a little bag of shiny marbles|⚪|coins,dice,crates
2.4 properties-of-circles.1|Strummy|Chord-Strumming Guitar|A chord joins two points on the circle!|an acoustic guitar character with a smiling face on the body, little arms and legs|🎸|music,balloons,lanterns
2.4 properties-of-circles.2|Cora|Angle-at-Centre Cuckoo|The centre angle is twice, cuckoo!|a little cuckoo bird popping out of a wooden cuckoo clock house|🕰️|clock,lanterns,books
2.4 properties-of-circles.3|Ferris|Cyclic-Quad Ferris Wheel|Opposite angles add up to 180!|a ferris wheel character with colourful cabins and a smiling face in the middle|🎡|balloons,lanterns,checkflag
2.4 properties-of-circles.4|Yoyo|Tangent Yo-Yo|Tangent meets radius at ninety degrees!|a round yo-yo character with a cute face, little arms and legs, holding its string|🪀|balloons,blocks,dice
3.1 factors-and-multiples.1|Tiko|Prime-Hunting Tiger Cub|Break it down into primes, grr!|a tiger cub explorer in a safari hat with a little backpack|🐯|plants,telescope,compass
3.1 factors-and-multiples.2|Pango|Short-Division Pangolin|Divide, divide, then roll up!|a pangolin with neat scales, wearing round glasses and holding a chalk stick|➗|books,blocks,crates
3.1 factors-and-multiples.3|Oscar|Highest-Common-Factor Orangutan|The biggest number that divides both!|a friendly orangutan builder in a hard hat holding stacked wooden crates|🦧|crates,blocks,plants
3.1 factors-and-multiples.4|Yorik|Bells-Ring-Together Yak|When will both bells ring again?|a shaggy yak with two brass bells on a ribbon around its neck and a woolly hat|🔔|music,lanterns,clock
3.1 factors-and-multiples.5|Betty|Square-and-Cube-Root Beetroot|What times itself makes me?|a purple beetroot character with leafy hair, little arms and legs, wearing gardening dungarees|🧊|crates,plants,blocks
3.1 real-numbers.1|Subby|Deep-Dive Submarine|Minus fifty metres and diving!|a little yellow submarine character with porthole eyes, a periscope and little arms|🤿|anchor,lanterns,crates
3.1 real-numbers.2|Nimbus|Number-Line Cloud|Rational or irrational, all float on the line!|a fluffy white cloud character with a happy face, little arms and legs and tiny raindrop earrings|☁️|balloons,lanterns,plants
3.1 approximation-and-estimation.1|Rhona|Round-Off Rhino Baker|About two hundred buns, near enough!|a rhino baker in a white hat and apron holding a tray of round buns|🦏|pies,awning,crates
3.1 basic-algebra-and-manipulations.1|Calc|Algebra Calculator|Letters are just numbers in disguise!|a chunky pocket calculator character with button eyes, a screen smile, little arms and legs|🧮|blocks,books,dice
3.1 simple-equations-in-one-variable.1|Mona|Balance-Beam Monkey|Keep both sides balanced, hup!|a little monkey gymnast in a leotard balancing with arms out wide|🤸|scale,cones,balloons
3.1 angles-and-parallel-lines.1|Tracky|Parallel-Tracks Train|Alternate angles, all aboard!|a little steam train engine character with a smiling face and little arms|🛤️|checkflag,lanterns,abacus
3.1 triangles-quadrilaterals-polygons.1|Gemmy|Polygon Gem Golem|Count my sides, count my angles!|a small friendly golem made of colourful gem crystals with a smiling face|💎|shapes,blocks,lanterns
3.1 ratio-rate-and-speed.1|Vroomy|Ratio-Rate-Speed Racer|Distance, speed, time: ready, set, go!|a little red race car character with big eyes on the windscreen and a happy grin|🏎️|tyres,checkflag,cones
3.1 percentage.1|Pelly|Discount Pelican|Twenty percent off, straight from my pouch!|a pelican shopkeeper in a striped waistcoat with coins in its beak pouch|🧾|coins,awning,crates
3.1 sequences-and-number-patterns.1|Domi|Domino Pattern-Maker|Next term? Just follow the pattern!|a domino tile character with dots, a cute face, little arms and legs|🔁|dice,blocks,books
3.1 linear-functions-and-graphs.1|Slidey|Gradient Slide|Steeper slide, bigger gradient!|a colourful playground slide character with a smiling face, a little ladder and arms|🛝|cones,balloons,checkflag
3.1 perimeter-and-area-of-plane-figures.1|Mowby|Lawn-Measuring Mower|Mow the area, walk the perimeter!|a little green push lawnmower character with a happy face and little arms|🌾|plants,crates,abacus
3.1 volume-and-surface-area-of-prisms-and-cylinders.1|Tenty|Prism Tent|Unfold me, I'm a net!|an orange camping tent character with a cute face at the door flap, little arms and legs|⛺|lanterns,crates,shapes
3.1 volume-and-surface-area-of-prisms-and-cylinders.2|Wicky|Cylinder Candle|Curved surface: two pi r h!|a candle character with a little flame on its head, a cute face, little arms and legs|🕯️|lanterns,shapes,books
3.1 data-handling.1|Gus Groundhog|Data-Forecast Groundhog|Today's forecast: eighty percent chance of graphs!|a groundhog weather reporter in a raincoat holding a clipboard|🌦️|barchart,easel,books
3.2 linear-inequalities.1|Warty|You-Must-Be-This-Tall Warthog|At least 120 centimetres to ride!|a friendly warthog fairground attendant in a striped cap holding a measuring stick|🎢|abacus,balloons,checkflag
3.2 equations-in-two-variables.1|Mitty|Matching-Pair Mitten|Two unknowns, two equations, a perfect pair!|a red woolly mitten character with a cute face, little legs, holding a matching mitten|🧤|crates,books,plants
3.2 expansion-and-factorisation-of-algebraic-expressions.1|Squeezy|Expand-and-Squeeze Accordion|Stretch out, squeeze in!|an accordion character with a smiling face, little arms and legs|🪗|music,balloons,lanterns
3.2 functions-graphs-and-equations.1|Dunk|Parabola Basketball|Every shot makes a parabola!|an orange basketball character with a cute face, little arms and legs, wearing a headband|🏀|cones,checkflag,balloons
3.2 functions-graphs-and-equations.2|Cherry Twins|Two-Root Cherries|Two solutions on one stem!|a pair of red cherries joined by a stem, each with a cute face, holding hands|🍒|pies,awning,plants
3.2 proportion.1|Teeter|Proportion Seesaw|One goes up, one goes down!|a wooden playground seesaw character with a smiling face in the middle and little arms|🔃|scale,balloons,cones
3.2 congruence-and-similarity.1|Stampy|Same-Shape Stamp|Stamp, stamp, congruent every time!|a rubber stamp character with a wooden handle head, a cute face and little arms|📮|books,crates,blocks
3.2 pythagoras-theorem.1|Hammy|Right-Triangle Hammerhead|a squared plus b squared, nail it!|a friendly cartoon hammerhead shark builder in a hard hat, standing on its tail|🦈|abacus,crates,shapes
3.2 trigonometric-ratios.1|Ozzy|Height-Measuring Ostrich|Tangent tells me how tall that tree is!|an ostrich surveyor in a sun hat standing beside a surveying tripod|🔭|telescope,compass,abacus
3.2 trigonometric-ratios.2|Heli|Angle-Finding Helicopter|Find the angle, then the rescue!|a small friendly rescue helicopter character with big eyes on the cockpit and a smile|🚁|telescope,checkflag,compass
3.2 volume-and-surface-area-of-pyramids-cones-and-spheres.1|Birdy|Pyramid-Roof Birdhouse|One third base area times height!|a wooden birdhouse character with a pointy pyramid roof, a cute face, little arms and legs, a bird peeking out|🛖|shapes,plants,crates
3.2 volume-and-surface-area-of-pyramids-cones-and-spheres.2|Connie|Traffic-Cone Volume|Curved surface is pi r l, safety first!|an orange traffic cone character with a cute face, little arms and legs|🚧|cones,checkflag,tyres
3.2 volume-and-surface-area-of-pyramids-cones-and-spheres.3|Max|Sphere Disco Ball|Four pi r squared of sparkle!|a shiny mirrored disco ball character with a cute face, little arms and legs|🪩|balloons,lanterns,music
3.2 statistical-diagrams.1|Crayonne|Chart-Drawing Crayon|Pick the right diagram, colour it in!|a blue wax crayon character with a paper wrapper, a cute face, little arms and legs|🖍️|easel,barchart,pencil
3.2 measures-of-central-tendency.1|Hum|Average-Finding Hummingbird|Mean, median, mode, three sweet flowers!|a tiny shimmering hummingbird hovering beside a flower, with a happy face|🌸|plants,barchart,balloons
3.2 probability.1|Clover|Four-Leaf Chance Clover|Lucky? No, it's probability!|a four-leaf clover character with a cute face, little arms and legs, wearing a tiny green hat|🍀|dice,coins,plants
3.3 more-about-quadratic-equations-and-quadratic-functions.1|Coaster|Quadratic Roller Coaster|Complete the square, here comes the turning point!|a roller coaster car character with a big smile and safety bar, little arms|🎠|checkflag,balloons,tyres
3.3 more-about-linear-inequalities.1|Signal Sam|Inequality Traffic Light|Times by a negative? Flip the sign! Stop!|a traffic light character with a smiling face, little arms and legs|🚦|cones,checkflag,lanterns
3.3 indices.1|Bruno|Power-Lifting Bison|Same base? Add the powers!|a strong friendly bison in a sports vest lifting a light foam dumbbell|🏋️|tyres,crates,cones
3.3 indices.2|Boo|Zero-Power Ghost|Anything to the power zero is one, boo!|a cute friendly little white ghost wearing a tiny striped scarf|👻|lanterns,books,mushrooms
3.3 indices.3|Lemony|Root-and-Power Lemon|Power a half? That's a square root, zesty!|a yellow lemon character with a leaf, a cute face, little arms and legs|🍋|pies,awning,crates
3.3 indices.4|Basil|Index-Equation Detective|Same base, compare the powers, case closed!|a basset hound detective in a long coat holding a magnifying glass|🕵️|books,lanterns,scroll
3.3 indices.5|Cosima|Standard-Form Comet|Three times ten to the eight, zoom!|a smiling round comet character with a sparkly rainbow tail|☄️|telescope,globe,lanterns
3.3 indices.6|Chesty|Growing-Gold Treasure Chest|Interest grows every year!|a wooden treasure chest character with a cute face, little arms and legs, gold coins peeking out|💰|coins,crates,anchor
3.3 coordinate-geometry.1|Bushy|Gradient-and-Midpoint Bush Baby|Midpoint? Average the coordinates!|a big-eyed bush baby holding a map with a grid|📌|scroll,compass,abacus
3.3 functions-and-graphs.1|Wiggles|Curve-Sketching Snake|Read where the curves cross, hiss!|a friendly curly green snake wearing round glasses and a bow tie|🐍|books,plants,lanterns
3.3 conditions-of-congruence-and-similarity.1|Copy|Congruence Copier|SSS, SAS, ASA, RHS, copy that!|a photocopier machine character with a cute screen face and little arms|🖨️|books,crates,blocks
3.3 further-trigonometry.1|Luna|Sine-and-Cosine Moon|Sine rule, cosine rule, over the moon!|a crescent moon character with a sleepy smile, a nightcap, little arms and legs|🌙|telescope,lanterns,globe
3.3 applications-of-trigonometry.1|Rena|Three-Figure Bearing Reindeer|Always three figures: zero four five!|a reindeer navigator in a woolly scarf holding a compass|🦌|compass,checkflag,lanterns
3.3 applications-of-trigonometry.2|Cabby|Elevation Cable Car|Looking up, looking down, all angles!|a red cable car cabin character with a smiling face and windows, hanging from a little wire|🚡|telescope,checkflag,compass
3.3 applications-of-trigonometry.3|Wobbles|3-D Jelly Cube|Find the triangle inside the cube!|a green jelly cube character with a wobbly smile, little arms and legs|🧊|blocks,shapes,crates
3.3 arc-lengths-sector-areas-and-radian-measure.1|Cara|Radian Carousel|Arc length is r theta, round we go!|a small carousel merry-go-round character with a striped roof, a smiling face and little arms|🎠|balloons,lanterns,checkflag
3.3 properties-of-circles.1|Buoy|Circle-Theorem Lifebuoy|Tangent and radius, always ninety degrees!|a red and white lifebuoy ring character with a cute face, little arms and legs|🛟|anchor,lanterns,balloons
3.4 set-language-and-notation.1|Bento|Set-Sorting Bento Box|Each compartment is a set!|a bento lunch box character with a cute face, little arms and legs, compartments of colourful food|🍱|crates,pies,blocks
3.4 data-analysis-measures-of-spread.1|Spike|Ogive Cactus|Cumulative frequency, always going up!|a cheerful potted cactus character with a pink flower on top and little arms|🌵|plants,barchart,lanterns
3.4 data-analysis-measures-of-spread.2|Tapey|Interquartile Tape Measure|Upper quartile minus lower, measure up!|a yellow tape measure character with a cute face, little arms and legs, tape pulled out like a scarf|🧵|abacus,barchart,crates
3.4 data-analysis-measures-of-spread.3|Barbel|Whisker-Plot Catfish|Box in the middle, whiskers to the ends!|a friendly catfish with long whiskers standing on its tail fin, holding a small box|🐟|anchor,crates,barchart
3.4 data-analysis-measures-of-spread.4|Dandy|Spread-Out Dandelion|Blow! See how far the seeds spread!|a dandelion character with a fluffy seed head, a cute face, little arms and legs|🌼|plants,balloons,barchart
3.4 probability.1|Spinny|Tree-Diagram Spinning Top|And means multiply, or means add!|a colourful spinning top toy character with a cute face and little arms|🌀|dice,balloons,coins
3.4 matrices.1|Waffles|Matrix Waffle|Rows and columns, syrupy!|a golden square waffle character with a cute face, little arms and legs, butter on its head|🧇|pies,awning,blocks
3.4 vectors-in-two-dimensions.1|Plano|Vector Paper Plane|Direction and size, whoosh!|a folded paper aeroplane character with a cute face, standing on little legs|✈️|checkflag,compass,balloons
3.4 vectors-in-two-dimensions.2|Darta|Vector-Path Dragonfly|Add the vectors, zip zip zip!|a dragonfly with shimmering wings wearing aviator goggles, standing upright|➡️|plants,compass,lanterns
`;
