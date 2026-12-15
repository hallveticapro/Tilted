import type { Deck, Difficulty } from "../types";

type Topic = { category: string } & Partial<Record<Difficulty, string>>;

const topics: Record<string, Topic[]> = {
  "math-review": [
    { category: "Multiplication and division", easy: "Array|Repeated addition|Equal groups|Dividend|Divisor", hard: "Associative property|Commutative property|Distributive property" },
    { category: "Fractions", easy: "Fraction", medium: "Mixed number|Improper fraction" },
    { category: "Decimals", medium: "Decimal|Tenths|Hundredths" },
    { category: "Place value", easy: "Rounding|Standard form|Word form", medium: "Expanded form|Regrouping" },
    { category: "Geometry", easy: "Rectangle|Square|Triangle|Right angle", medium: "Parallel lines|Perpendicular lines|Acute angle" },
  ],
  "science-review": [
    { category: "Properties of matter", easy: "Temperature|Volume", medium: "Density" },
    { category: "Force and motion", easy: "Gravity|Push|Pull|Speed", medium: "Vibration" },
    { category: "Forms of energy", easy: "Heat energy|Solar energy", medium: "Thermal energy" },
    { category: "Electricity", easy: "Electricity", medium: "Circuit|Conductor|Insulator" },
    { category: "Light", medium: "Reflection", hard: "Refraction" },
    { category: "Weather and water", medium: "Evaporation|Condensation|Precipitation|Water cycle" },
    { category: "Earth and habitats", easy: "Rock cycle|Mineral|Soil|Habitat", medium: "Sediment" },
  ],
  vocabulary: [
    { category: "Academic vocabulary", easy: "Describe|Explain|Identify|Organize", medium: "Analyze|Illustrate|Interpret|Classify|Support|Demonstrate|Determine|Evaluate" },
    { category: "Reading", easy: "Main idea|Detail|Character|Setting|Plot", medium: "Conflict|Resolution|Point of view" },
    { category: "Word parts and meaning", medium: "Prefix|Suffix|Root word|Homophone" },
    { category: "Figurative language", medium: "Metaphor|Simile" },
  ],
  "us-states": [
    { category: "Northeast", easy: "New York|Pennsylvania", medium: "Massachusetts|New Jersey|Maine|Vermont|Connecticut", hard: "New Hampshire|Rhode Island" },
    { category: "Midwest", easy: "Ohio|Michigan|Illinois", medium: "Indiana|Wisconsin|Minnesota|Iowa|Missouri|Kansas", hard: "Nebraska|North Dakota|South Dakota" },
    { category: "South", easy: "Texas|Florida|Georgia|Virginia", medium: "Alabama|Arkansas|Delaware|Kentucky|Louisiana|Maryland|Mississippi|North Carolina|Oklahoma|South Carolina|Tennessee", hard: "West Virginia" },
    { category: "West", easy: "California|Hawaii|Alaska|Colorado|Arizona", medium: "Nevada|Oregon|Utah|Washington|New Mexico|Montana", hard: "Idaho|Wyoming" },
  ],
  "world-landmarks": [
    { category: "Europe", easy: "Eiffel Tower|Big Ben|Leaning Tower of Pisa", medium: "Colosseum|Stonehenge|Sagrada Familia|Notre-Dame Cathedral|Tower Bridge|Louvre Museum|Buckingham Palace|Arc de Triomphe", hard: "Brandenburg Gate|Acropolis|Parthenon|Neuschwanstein Castle|St. Basil's Cathedral" },
    { category: "Asia", easy: "Great Wall of China|Taj Mahal|Mount Fuji|Mount Everest", medium: "Burj Khalifa|Forbidden City|Dead Sea", hard: "Angkor Wat|Petra" },
    { category: "North America", easy: "Statue of Liberty|Mount Rushmore|Golden Gate Bridge|Empire State Building|Niagara Falls|Grand Canyon|White House|Hollywood Sign", medium: "Yellowstone|CN Tower|Space Needle|Gateway Arch|Brooklyn Bridge|Lincoln Memorial|Washington Monument|Alcatraz Island", hard: "Chichen Itza" },
    { category: "South America", medium: "Machu Picchu|Christ the Redeemer" },
    { category: "Africa", easy: "Pyramids of Giza", medium: "Victoria Falls" },
    { category: "Oceania", easy: "Sydney Opera House|Great Barrier Reef", hard: "Uluru|Easter Island" },
  ],
  "space-astronomy": [
    { category: "Solar system", easy: "Sun|Moon|Earth|Mars|Jupiter|Saturn|Planet|Star|Solar system", medium: "Mercury|Venus|Neptune|Uranus|Pluto|Comet|Asteroid|Crater", hard: "Meteor|Meteorite" },
    { category: "Deep space", easy: "Galaxy", medium: "Milky Way|Black hole|Constellation", hard: "Nebula|Supernova|Light-year" },
    { category: "Observing the sky", easy: "Telescope|Gravity|Full moon|Crescent moon", medium: "Orbit|Eclipse|Solar eclipse|Lunar eclipse|New moon|Telescope lens|Astronomy" },
    { category: "Space exploration", easy: "Astronaut|Rocket|Spacesuit|Moon landing", medium: "Satellite|Space shuttle|Space station|Mars rover|Spacewalk|Launch pad|Mission control" },
    { category: "Science fiction", easy: "Alien|UFO" },
  ],
  dinosaurs: [
    { category: "Dinosaur types", easy: "Tyrannosaurus rex|Triceratops|Stegosaurus|Velociraptor|Brachiosaurus", medium: "Allosaurus|Ankylosaurus|Apatosaurus|Diplodocus|Spinosaurus|Iguanodon|Archaeopteryx", hard: "Parasaurolophus|Pachycephalosaurus|Carnotaurus|Compsognathus|Gallimimus|Dilophosaurus|Oviraptor|Protoceratops|Therizinosaurus|Utahraptor" },
    { category: "Other prehistoric animals", medium: "Pterodactyl|Mosasaurus|Plesiosaurus|Flying reptile", hard: "Quetzalcoatlus" },
    { category: "Fossils and discovery", easy: "Fossil|Dinosaur egg|Museum skeleton|Dinosaur footprint|Dinosaur bone|Fossil brush|Natural history museum", medium: "Paleontologist|Excavation|Amber" },
    { category: "Prehistoric life", easy: "Claw|Horn|Long neck|Armored dinosaur", medium: "Herbivore|Carnivore|Omnivore|Prehistoric|Extinction|Meteor impact", hard: "Jurassic|Cretaceous|Triassic" },
  ],
  "weather-words": [
    { category: "Storms and rain", easy: "Thunderstorm|Tornado|Hurricane|Lightning|Drizzle|Rainstorm|Thunder|Flood", medium: "Hail|Tropical storm|Eye of the storm|Monsoon" },
    { category: "Snow and ice", easy: "Blizzard|Snowflake|Frost|Ice storm", medium: "Sleet|Wind chill" },
    { category: "Clouds and sky", easy: "Rainbow|Cloud|Fog|Sunshine|Overcast|Partly cloudy", medium: "Storm cloud|Cumulus cloud|Stratus cloud|Cirrus cloud" },
    { category: "Wind and air", easy: "Wind|Temperature|Breeze|Heat wave", medium: "Cold front|Warm front|Humidity|Dew|Gust|Drought", hard: "Gale" },
    { category: "Forecasting and tools", easy: "Forecast|Umbrella|Thermometer|Weather map", medium: "Weather radar|Meteorologist|Rain gauge", hard: "Barometer" },
    { category: "Other natural events", medium: "Tsunami|Avalanche|Tide" },
  ],
  "human-body": [
    { category: "Organs and body systems", easy: "Heart|Brain|Lungs|Stomach|Blood", medium: "Vein|Artery|Kidney|Liver|Intestines|Throat|Nerve", hard: "Immune system" },
    { category: "Bones and movement", easy: "Skeleton|Muscle|Elbow|Knee|Spine|Shoulder|Wrist|Hand|Finger|Ankle|Foot|Toe|Rib|Hip|Bone", medium: "Joint|Tendon" },
    { category: "Senses and appearance", easy: "Teeth|Skin|Hair|Eye|Ear|Nose|Tongue|Eyelash|Eyebrow|Forehead|Chin|Cheek", medium: "Fingerprint|Taste bud" },
    { category: "Body functions and checks", easy: "Sweat|Heartbeat|Breathing", medium: "Saliva|Pulse|X-ray" },
  ],
  "school-subjects": [
    { category: "Math and sciences", easy: "Math|Science|Computer class", medium: "Algebra|Geometry|Biology|Chemistry|Physics|Coding|Robotics|Science lab" },
    { category: "Language and writing", easy: "Reading|Writing|Spelling|Grammar|Spanish|French|Book report", medium: "Literature|Foreign language|Journalism|Essay" },
    { category: "Social studies", easy: "History|Geography", medium: "Civics|Economics" },
    { category: "Arts and practical skills", easy: "Art|Music|Physical education|Drama|Choir|Band|Orchestra|Health|Photography", medium: "Woodshop|Home economics" },
    { category: "School life", easy: "Library|Recess|Field trip|Group project|Homework|Quiz|Test|After-school club", medium: "Study hall|Presentation|Debate|Yearbook|School assembly" },
  ],
};

const topicByPrompt = new Map(Object.entries(topics).map(([deckId, groups]) => [
  deckId,
  new Map(groups.flatMap(({ category, ...levels }) => (["easy", "medium", "hard"] as const).flatMap((difficulty) =>
    (levels[difficulty]?.split("|") ?? []).map((prompt) => [prompt, { category, difficulty }] as const),
  ))),
]));

export function applyEducationTopics(deck: Deck): Deck {
  const entries = deck.category === "Education" ? topicByPrompt.get(deck.id) : undefined;
  if (!entries || !deck.cards.some((card) => card.category === deck.name && entries.has(card.prompt))) return deck;
  return {
    ...deck,
    cards: deck.cards.map((card) => {
      const topic = card.category === deck.name ? entries.get(card.prompt) : undefined;
      return topic ? { ...card, ...topic } : card;
    }),
  };
}
