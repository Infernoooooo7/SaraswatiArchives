/**
 * Starter stories: short editorial introductions to living traditions,
 * written for the archive and credited to "Archive editors". They give new
 * visitors something to read; real contributions follow.
 */
export type SeedStory = {
  slug: string;
  title: string;
  category: "folklore" | "tradition" | "song" | "dance" | "festival" | "ritual" | "craft" | "cuisine" | "other";
  language: string;
  region: string | null;
  place: string | null;
  summary: string;
  tags: string[];
  featured?: boolean;
  daysAgo: number;
  paragraphs: string[];
};

export const SEED_STORIES: SeedStory[] = [
  {
    slug: "the-cow-who-kept-her-word-punyakoti",
    title: "The cow who kept her word",
    category: "folklore",
    language: "en",
    region: "karnataka",
    place: null,
    summary:
      "Govina Haadu, the Kannada folk song of Punyakoti, the cow who keeps her promise to a hungry tiger. Generations of children in Karnataka have learned it by heart.",
    tags: ["punyakoti", "govina haadu", "kannada folk song", "honesty"],
    featured: true,
    daysAgo: 2,
    paragraphs: [
      "In Karnataka, many children learn one song before they learn to read: Govina Haadu, the song of the cow. Its heroine is Punyakoti, a cow who grazes with her herd at the edge of a forest.",
      "One evening a hungry tiger, Arbhuta, blocks her path. Punyakoti does not run. She asks for one thing: to go home, feed her calf one last time and say goodbye. She promises to come back.",
      "The tiger laughs, but lets her go. At home she nurses her calf and tells it how to live without her: be gentle, stay with the herd, never go near the tiger's hill. Then she walks back up the path, exactly as she promised.",
      "Arbhuta is so shaken by her honesty that he cannot eat her. In the song the tiger, ashamed of the life he has lived, leaps from the cliff, and Punyakoti returns to her calf.",
      "The verses are simple and repeat like a lullaby, which is why they stay in memory for a lifetime. Grandparents still sing the opening line, “Dharani mandala madhyadolage”, and the children finish the rest.",
      "If you grew up with this song, add your family's version in the conversation below: the verses you sing, or the lesson your grandmother drew from it.",
    ],
  },
  {
    slug: "bihu-the-songs-of-bohag",
    title: "Bihu: the songs of Bohag",
    category: "song",
    language: "en",
    region: "assam",
    place: null,
    summary:
      "Rongali Bihu welcomes the Assamese new year in mid-April with Bihu songs, the dhol, the buffalo-horn pepa and dancing in the open.",
    tags: ["bihu", "rongali bihu", "assamese new year", "dhol", "pepa"],
    daysAgo: 4,
    paragraphs: [
      "When the month of Bohag arrives in mid-April, Assam turns towards its fields. Rongali Bihu, the spring Bihu, marks the Assamese new year and the start of the sowing season, and it is carried almost entirely by music.",
      "The first day, Goru Bihu, belongs to the cattle. They are taken to the river and bathed with a paste of turmeric and black gram, and pieces of gourd and brinjal are tossed to them with a rhyme for their health in the year ahead. The next day, Manuh Bihu, is for people: new clothes, a gamosa given as a gift, elders blessed, and pitha and laru from the kitchen.",
      "Then the songs begin. Young men and women dance Bihu in the open, the dhol keeping a driving beat, the pepa, a pipe made from buffalo horn, crying over it, and the gogona, a small bamboo mouth harp, buzzing underneath. Bihu geet are full of teasing, longing and the colours of the season.",
      "Groups of singers called husori go from courtyard to courtyard singing blessings for each household, and are thanked with betel nut and a little money.",
      "Many verses are made up on the spot, which is why every village has its own. If you know a Bihu song from your family, record it and share it here.",
    ],
  },
  {
    slug: "theyyam-when-the-god-comes-to-the-shrine",
    title: "Theyyam: when the god comes to the shrine",
    category: "ritual",
    language: "en",
    region: "kerala",
    place: "Kannur and Kasaragod",
    summary:
      "In North Malabar, Theyyam performers become the deities of village shrines for a night, in red paint, towering headdresses and fire.",
    tags: ["theyyam", "north malabar", "kavu", "ritual performance"],
    featured: true,
    daysAgo: 6,
    paragraphs: [
      "Between roughly October and May, the sacred groves and shrines of North Malabar, called kavu, come alive at night. Drums start in the dark, and a Theyyam begins.",
      "Theyyam is not a play about a god. For the hours it lasts, the performer is believed to become the deity. There are hundreds of Theyyams: goddesses, heroes, ancestors, and spirits of people who suffered injustice and were later worshipped.",
      "Preparation takes hours. The face is painted in intricate patterns of red, yellow and black made from rice paste, turmeric and natural pigments. Costumes are built from tender coconut leaves, cloth and wood, and some headdresses rise many feet into the air.",
      "The performers traditionally come from communities long kept at the margins of caste society, and during the ritual people of every caste bow before them to receive blessings. Many who watch Theyyam see this reversal as its heart.",
      "Shrines announce their festival days each season. If your family's kavu holds a Theyyam, the archive would love to know its name and its story.",
    ],
  },
  {
    slug: "ghoomar-the-turning-dance",
    title: "Ghoomar, the turning dance",
    category: "dance",
    language: "en",
    region: "rajasthan",
    place: null,
    summary:
      "Ghoomar is the whirling dance of Rajasthani women, danced in flaring ghagras at weddings, Teej and Gangaur.",
    tags: ["ghoomar", "rajasthani folk dance", "teej", "gangaur"],
    daysAgo: 8,
    paragraphs: [
      "Ghoomar takes its name from ghoomna, to turn, and turning is the whole of it. Women dance in a circle, swaying and spinning so that their long, many-pleated ghagras open out like flowers.",
      "The dance is traced to the Bhil community and was taken up in the royal households of Rajasthan. Today it belongs to everyone: it is danced at weddings, when a bride is welcomed into her new home, and at festivals such as Teej and Gangaur.",
      "Faces often stay veiled under the odhni, so the story is told by the hands, the turns and the chime of anklets. The songs that go with it are sung by the women themselves, often about longing, the monsoon and the bond between the women of a household.",
      "A good ghagra for Ghoomar can use many metres of cloth, and old ones are handed down from mother to daughter.",
    ],
  },
  {
    slug: "pongal-the-boiling-over",
    title: "Pongal: the boiling over",
    category: "festival",
    language: "en",
    region: "tamil-nadu",
    place: null,
    summary:
      "Thai Pongal thanks the sun, the cattle and the harvest. New rice is boiled until it spills over, to the shout of “Pongalo Pongal!”",
    tags: ["pongal", "harvest festival", "kolam", "sugarcane"],
    daysAgo: 10,
    paragraphs: [
      "Pongal falls in mid-January, at the start of the Tamil month of Thai, when the rice harvest is in. It is celebrated over four days.",
      "Bhogi, the first day, is for clearing out the old: houses are cleaned and old things burned in a fire at dawn. On Thai Pongal, the second day, families draw kolam at the doorstep and cook new rice with milk and jaggery in a new clay pot, outdoors, facing the sun. Everyone watches the pot. When it boils over, they shout “Pongalo Pongal!”, because overflowing means plenty in the year ahead.",
      "Mattu Pongal honours the cattle who worked the fields. Their horns are painted, they are garlanded with bells, and in some places the bull-taming sport of jallikattu is held. The last day, Kaanum Pongal, is for visiting family and going out together.",
      "Sugarcane stalks, a turmeric plant tied around the pot, and sweet pongal shared with the neighbours are what most people remember from childhood.",
    ],
  },
  {
    slug: "channapatna-the-town-of-toys",
    title: "Channapatna, the town of toys",
    category: "craft",
    language: "en",
    region: "karnataka",
    place: "Channapatna",
    summary:
      "In Channapatna, wooden toys are turned on a lathe and coloured with lac and vegetable dyes, a craft that has made it the “town of toys”.",
    tags: ["channapatna toys", "lacquerware", "wooden toys", "geographical indication"],
    daysAgo: 12,
    paragraphs: [
      "Halfway between Bengaluru and Mysuru lies Channapatna, known in Kannada as gombegala ooru, the town of toys. Its rounded, glossy wooden toys have been made here for generations.",
      "The traditional wood is aale mara, a soft, pale ivory wood. Artisans turn it on a lathe into tops, rattles, dolls and little trains. Colour comes from lac, a natural resin, mixed with vegetable dyes such as turmeric for yellow and indigo for blue. As the piece spins, the artisan presses a stick of coloured lac against it, and the heat of friction melts it into a smooth, bright coat.",
      "Local tradition credits Tipu Sultan with inviting Persian artisans to teach the craft, and it took root here. Channapatna toys now carry a Geographical Indication tag.",
      "The toys have no paint and no sharp corners, which is why many parents still choose them for babies.",
    ],
  },
  {
    slug: "madhubani-paintings-on-the-walls-of-mithila",
    title: "Madhubani: paintings on the walls of Mithila",
    category: "craft",
    language: "en",
    region: "bihar",
    place: "Madhubani",
    summary:
      "Mithila painting began on the walls of village homes in Bihar, painted by women for weddings and festivals, and moved onto paper in the 1960s.",
    tags: ["madhubani", "mithila painting", "kohbar", "folk art"],
    daysAgo: 14,
    paragraphs: [
      "In the Mithila region of Bihar, women have long painted the walls and floors of their homes for weddings and festivals. The most important was the kohbar, the room where a newly married couple spent their first nights, painted with lotuses, bamboo, fish and parrots, symbols of fertility and love.",
      "The paintings were not meant to last. They were made fresh for each occasion and washed away by the rains. The outside world noticed them after the 1934 earthquake, when a British officer, William Archer, saw paintings on the exposed inner walls of damaged houses.",
      "During a severe drought in the 1960s, artists began painting on paper so the work could be sold, and the names of painters such as Sita Devi and Ganga Devi became known far beyond their villages.",
      "There are several styles, among them bharni, filled with colour, and kachni, built from fine lines. Pigments were traditionally made from soot, turmeric, flowers and leaves.",
    ],
  },
  {
    slug: "how-mysore-pak-got-its-name",
    title: "How Mysore Pak got its name",
    category: "cuisine",
    language: "en",
    region: "karnataka",
    place: "Mysuru",
    summary:
      "The story told in Mysuru: a palace cook improvised a sweet from gram flour, ghee and sugar, and named it after the city.",
    tags: ["mysore pak", "sweets", "mysuru palace", "ghee"],
    daysAgo: 16,
    paragraphs: [
      "Families in Mysuru all seem to know how Mysore Pak was born. The story goes that Kakasura Madappa, a cook in the kitchens of the Mysore Palace during the reign of Krishnaraja Wadiyar IV, was asked to make something new for the king.",
      "With what he had at hand, gram flour, ghee and sugar, he cooked a mixture that set into a porous, golden block. When the king asked its name, Madappa is said to have answered, “Mysuru paka”, paka being a sweet made with sugar syrup.",
      "The method has not changed much. Sugar is cooked to a one-string syrup, roasted gram flour is stirred in, and hot ghee is added a ladle at a time until the mixture foams and pulls away from the pan. Some like it hard and crumbly, full of tiny holes; others prefer the soft, ghee-rich kind.",
      "Madappa's descendants still run a sweet shop in the city, and Mysore Pak is a fixture at weddings and festivals across South India.",
    ],
  },
  {
    slug: "bandar-aur-magarmachh",
    title: "बंदर और मगरमच्छ",
    category: "folklore",
    language: "hi",
    region: null,
    place: null,
    summary:
      "पंचतंत्र की कहानी: एक बंदर अपनी सूझबूझ से अपने कपटी मित्र मगरमच्छ से अपनी जान बचाता है।",
    tags: ["panchatantra", "fable", "monkey", "crocodile"],
    daysAgo: 18,
    paragraphs: [
      "नदी के किनारे जामुन का एक बड़ा पेड़ था। उस पर एक बंदर रहता था। एक दिन नदी से एक मगरमच्छ आया और पेड़ के नीचे आराम करने लगा। बंदर ने उसे मीठे जामुन खाने को दिए। उस दिन से दोनों पक्के दोस्त बन गए।",
      "मगरमच्छ रोज़ आता, जामुन खाता और कुछ जामुन अपनी पत्नी के लिए भी ले जाता। उसकी पत्नी ने सोचा, जो बंदर रोज़ इतने मीठे जामुन खाता है, उसका कलेजा कितना मीठा होगा! उसने ज़िद की कि उसे बंदर का कलेजा चाहिए।",
      "मगरमच्छ दुविधा में पड़ गया, पर पत्नी की बात मान बैठा। उसने बंदर से कहा, “मेरी पत्नी तुमसे मिलना चाहती है। मेरी पीठ पर बैठो, मैं तुम्हें अपने घर ले चलता हूँ।” बंदर ख़ुशी-ख़ुशी उसकी पीठ पर बैठ गया।",
      "बीच नदी में पहुँचकर मगरमच्छ ने सच बता दिया। बंदर डर गया, पर उसने अपना धीरज नहीं खोया। उसने कहा, “अरे मित्र, यह बात पहले क्यों नहीं बताई? मैं तो अपना कलेजा पेड़ पर ही छोड़ आया हूँ। चलो, वापस चलकर ले आते हैं।”",
      "मूर्ख मगरमच्छ उसे वापस किनारे ले आया। बंदर उछलकर पेड़ पर चढ़ गया और बोला, “कलेजा भी कहीं पेड़ पर रखा जाता है? आज से हमारी दोस्ती ख़त्म।”",
      "यह कहानी पंचतंत्र के चौथे भाग, लब्धप्रणाशम्, से है। दादी-नानी इसे सुनाकर यही सिखाती हैं कि संकट में घबराने के बजाय बुद्धि से काम लेना चाहिए।",
    ],
  },
  {
    slug: "the-pandharpur-wari",
    title: "The walk to Pandharpur",
    category: "ritual",
    language: "en",
    region: "maharashtra",
    place: "Alandi and Dehu to Pandharpur",
    summary:
      "Every monsoon, hundreds of thousands of warkaris walk to Pandharpur for Ashadhi Ekadashi, singing abhangs behind the palkhis of Dnyaneshwar and Tukaram.",
    tags: ["wari", "pandharpur", "vitthal", "warkari", "abhang"],
    daysAgo: 20,
    paragraphs: [
      "Every year, as the monsoon arrives, a river of people walks across Maharashtra towards Pandharpur, the town of Vitthal, the dark god who stands on a brick with his hands on his hips. They are warkaris, and their walk, the wari, has gone on for centuries.",
      "The two great processions set out from Alandi, carrying the padukas of the poet-saint Dnyaneshwar in a palanquin, and from Dehu, carrying those of Sant Tukaram. Over about three weeks they cover more than two hundred kilometres to reach Pandharpur in time for Ashadhi Ekadashi.",
      "Warkaris walk in groups called dindis, carrying saffron flags and tulsi plants, playing cymbals and the mridang, and singing the abhangs of the saints. Villages along the route feed them and give them shelter. On the road everyone calls everyone else “mauli”, mother, whatever their caste or wealth.",
      "One of the most loved moments is the ringan, when the horses that walk with the palkhi run circles through the crowd and pilgrims rush to touch the dust of their hooves.",
    ],
  },
  {
    slug: "durga-puja-the-goddess-comes-home",
    title: "Durga Puja: the goddess comes home",
    category: "festival",
    language: "en",
    region: "west-bengal",
    place: "Kolkata",
    summary:
      "For five days each autumn, Bengal welcomes the goddess Durga home to its neighbourhoods, from the first beat of the dhak to the immersion.",
    tags: ["durga puja", "pandal", "dhak", "sindoor khela", "kolkata"],
    daysAgo: 22,
    paragraphs: [
      "In Bengal, Durga Puja is spoken of as a homecoming. The goddess is believed to visit her parents' home each autumn with her children, Lakshmi, Saraswati, Ganesha and Kartik, and for five days the whole region becomes that home.",
      "Months before, artisans in Kumartuli in north Kolkata shape the idols from bamboo, straw and river clay. Neighbourhood committees build pandals, some traditional, some astonishing works of installation art, and the city goes pandal-hopping late into the night.",
      "The sound of the festival is the dhak, a large drum played with thin sticks, and its dance is the dhunuchi naach, performed with clay burners of smoking coconut husk and incense.",
      "On Dashami, the last day, married women smear sindoor on the goddess and on each other in sindoor khela, and the idols are carried to the river with the cry “Asche bochor abar hobe”: it will happen again next year.",
      "In 2021, UNESCO added Durga Puja in Kolkata to its list of the Intangible Cultural Heritage of Humanity.",
    ],
  },
  {
    slug: "ajrakh-cloth-of-indigo-and-madder",
    title: "Ajrakh: cloth of indigo and madder",
    category: "craft",
    language: "en",
    region: "gujarat",
    place: "Ajrakhpur, Kutch",
    summary:
      "Ajrakh is a resist-printed cloth of indigo, madder red and iron black, made by Khatri families in Kutch through many rounds of printing, dyeing and washing.",
    tags: ["ajrakh", "block printing", "natural dyes", "kutch", "khatri"],
    featured: true,
    daysAgo: 24,
    paragraphs: [
      "Ajrakh cloth is recognisable from across a room: deep indigo and madder red, crossed by intricate geometric stars in white and black. In Kutch it is made by Khatri families who trace the craft back many generations, and it is also made across the border in Sindh.",
      "Making it is slow. The cotton is washed and treated, then printed by hand with carved wooden blocks: first with a resist paste that keeps some areas white, then with iron for black and alum for red. It is dyed in indigo, washed, printed again, and boiled with madder root, which turns the alum-printed areas red. A single cloth can pass through more than a dozen steps over two or three weeks.",
      "Much of the printing in Kutch once happened in the village of Dhamadka. When its river water became unusable for dyeing and the 2001 earthquake struck, many families moved and founded a new village, Ajrakhpur.",
      "Old pieces were worn by herders as turbans, shoulder cloths and lungis. Today the same patterns travel the world as saris and stoles.",
    ],
  },
  {
    slug: "bridges-that-grow-meghalaya",
    title: "Bridges that grow",
    category: "tradition",
    language: "en",
    region: "meghalaya",
    place: "Nongriat, East Khasi Hills",
    summary:
      "In the rainforests of Meghalaya, Khasi and Jaintia communities grow bridges from the roots of rubber fig trees, guiding them across streams over decades.",
    tags: ["living root bridges", "khasi", "jingkieng jri", "sustainable building"],
    daysAgo: 26,
    paragraphs: [
      "In the wettest corners of Meghalaya, where monsoon streams become torrents, Khasi and Jaintia villagers do not only build bridges. They grow them.",
      "A rubber fig tree is planted on a riverbank. Its aerial roots are guided across the stream, often along a frame of betel-nut trunks or bamboo, until they reach the other side and take hold. Over the years the roots thicken and fuse, and stones are laid into them as a walking surface. A bridge can take fifteen years or more before it carries people, and it grows stronger with age.",
      "In Khasi such a bridge is called jingkieng jri. Some are believed to be centuries old. The best known is the double-decker bridge at Nongriat, reached by thousands of steps down from the village of Tyrna.",
      "The bridges belong to their villages, and looking after them is shared work, passed down through families.",
    ],
  },
  {
    slug: "rath-yatra-the-chariots-of-puri",
    title: "Rath Yatra: the chariots of Puri",
    category: "festival",
    language: "en",
    region: "odisha",
    place: "Puri",
    summary:
      "Each summer in Puri, Jagannath, Balabhadra and Subhadra ride three enormous wooden chariots, built new every year, pulled by the crowd to the Gundicha temple.",
    tags: ["rath yatra", "jagannath", "puri", "chariot festival"],
    daysAgo: 28,
    paragraphs: [
      "Once a year, in the month of Ashadha, the deities of the Jagannath temple in Puri leave the sanctum and come out among the people. Jagannath, his elder brother Balabhadra and his sister Subhadra ride three towering wooden chariots down the Bada Danda, the grand road, to the Gundicha temple.",
      "The chariots are built new every year by hereditary carpenters, following measurements passed down through generations. Jagannath's chariot, Nandighosa, has sixteen wheels; Balabhadra's Taladhwaja has fourteen; Subhadra's Darpadalana has twelve.",
      "Before the chariots move, the Gajapati king of Puri sweeps their floors with a golden-handled broom. This ritual, chhera pahanra, is a reminder that before the lord, a king is a servant.",
      "Then hundreds of thousands of people take hold of the ropes. The deities stay at the Gundicha temple for about a week before the return journey, the Bahuda Yatra.",
    ],
  },
  {
    slug: "the-manganiyars-of-the-thar",
    title: "The Manganiyars of the Thar",
    category: "song",
    language: "en",
    region: "rajasthan",
    place: "Barmer and Jaisalmer",
    summary:
      "The Manganiyars of the Thar desert are hereditary musicians who have sung at their patron families' births, weddings and festivals for generations.",
    tags: ["manganiyar", "thar desert", "kamaicha", "folk music"],
    daysAgo: 30,
    paragraphs: [
      "In the villages of western Rajasthan, around Barmer and Jaisalmer, the Manganiyars have been musicians for as long as anyone remembers. They are a Muslim community whose families have traditionally sung for Hindu patron families, their jajmans, at every important moment: births, weddings, festivals.",
      "A patron family's history lives in these songs. A Manganiyar singer may know the names of a family's ancestors going back many generations, and sing them at a wedding.",
      "The music is carried by the kamaicha, a bowed instrument with a large round body and a deep, humming tone, with the dholak and the khartal, wooden clappers played between the fingers. The songs move between devotion to Krishna, Sufi verse, and songs of the desert, the rains and love.",
      "Children learn by ear, sitting with their fathers and uncles. Many Manganiyar musicians now perform around the world, but the bond with their patron families is still honoured at home.",
    ],
  },
  {
    slug: "onam-sadya-on-a-banana-leaf",
    title: "Onam sadya on a banana leaf",
    category: "cuisine",
    language: "en",
    region: "kerala",
    place: null,
    summary:
      "The Onam feast is served on a banana leaf in a set order, from banana chips to payasam, to welcome back King Mahabali.",
    tags: ["onam", "sadya", "banana leaf", "mahabali"],
    daysAgo: 32,
    paragraphs: [
      "Onam is Kerala's harvest festival, held in the Malayalam month of Chingam, and at its centre is a meal: the sadya. It is said that the beloved king Mahabali, sent to the underworld by Vamana, may visit his people once a year, and Onam is how Kerala shows him that they are still happy and well fed.",
      "The sadya is served on a banana leaf, its narrow tip pointing to the left of the person eating. Everything has its place on the leaf: banana chips and sharkara varatti at one end, then pickles, thoran, avial, olan, kaalan, erissery and pachadi, with rice in the middle.",
      "The rice is eaten in courses: first with parippu and ghee, then sambar, then rasam, then the payasams, often two or three of them, and finally buttermilk to settle the stomach.",
      "Families argue happily about the number of dishes, which can be more than twenty, and about whose avial is best.",
    ],
  },
  {
    slug: "cheraw-the-bamboo-dance",
    title: "Cheraw, the bamboo dance",
    category: "dance",
    language: "en",
    region: "mizoram",
    place: null,
    summary:
      "In Cheraw, dancers step in and out of pairs of bamboo poles clapped together in rhythm, one of Mizoram's best-loved dances.",
    tags: ["cheraw", "bamboo dance", "mizo", "chapchar kut"],
    daysAgo: 34,
    paragraphs: [
      "Cheraw is danced on the ground between long bamboo poles. Pairs of poles are held at each end by men who sit facing each other and bring the poles together and apart in a steady rhythm, tapping them on bamboos laid across the ground.",
      "Women in the traditional puan cloth, with bright tops and headgear, dance between the poles, stepping in and out of the gaps as they open and close. The pace quickens as the dance goes on, and a missed beat can catch an ankle, so the steps are learned from childhood.",
      "Cheraw is believed to have older roots in rites for the passing of a soul. Today it is danced at Chapchar Kut, the spring festival, and at almost every celebration in Mizoram.",
    ],
  },
];
