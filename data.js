// A DAY IN BENGALURU: every number and card in the game.
// Change things here between playtests. Nothing else needs touching.
// Meters are written t (Time), m (Money), e (Energy), s (Safety).
const DATA = {
  rules: {
    version: "v6 test",
    build: 12,                // raise this and every ?v= in index.html together
    rounds: 6,
    actionsPerRound: 3,
    minutesPerRound: 6,
    voteSeconds: 90,          // countdown shown while the room argues about a vote
    askSeconds: 45,           // an unanswered request closes by itself
    loans: 1,                 // loan-app advances allowed per player
    loanGives: 3,             // added to the empty meter
    loanCosts: 1,             // Money lost after every later round
    lastLoanRound: 4,         // no loans offered after this round's bell
    recover: 2,               // what sitting out gives back to each empty meter
    hoursBack: 1,             // Time everyone gets as each new round starts
    newNeeds: [3, 4, 5, 6],   // rounds that bring a new "need someone" task
    lifeRounds: [2, 4],
    rushRounds: [2, 5],       // "Reach ... on time" costs 1 more Time
    policyAfter: 3,
    secondVoteRound: 5,       // the "Election announced" card always comes here
    lateTime: 2,              // Time lost by anyone who joins after the start, but never below 1
    score: { task: 1, togetherExtra: 1, lowest: 2 },
    typical: { tanya: 19, shantha: 17, kavya: 20, manju: 17 }   // a rough typical day. The gaps between the four come from simulation, the level from nine AI test games. Replace with real averages
  },
  order: ["tanya", "shantha", "kavya", "manju"],
  meters: { t: "Time", m: "Money", e: "Energy", s: "Safety" },
  rounds: [["6 am", "Early morning"], ["9 am", "Morning rush"], ["1 pm", "Midday"], ["4 pm", "Afternoon"], ["7 pm", "Evening rush"], ["10 pm", "Night"]],
  personas: {
    tanya: {
      name: "Tanya", role: "Engineering manager, 34", type: "IT professional", colour: "#1c4fa0",
      start: { t: 2, m: 9, e: 5, s: 7 }, vote: 3,
      life: "From Pune. Manages engineers at a US company's India centre on the Outer Ring Road. Husband in fintech, daughter aged 4.",
      asset: ["Buy time", "Any time, turn 2 Money into 1 Time: cabs, delivery apps, paid help."],
      limit: ["Calls till 10 pm", "Lose 1 Energy after rounds 2, 4 and 6."],
      convert: { label: "Buy time", pay: { m: 2 }, get: { t: 1 } },
      after: { rounds: [2, 4, 6], change: { e: -1 }, why: "Late calls" },
      helps: { square: "referral", verb: "Referral or tech help", pay: { t: 1 } }
    },
    shantha: {
      name: "Shantha", role: "Domestic worker, 41", type: "Domestic worker", colour: "#c2255c",
      start: { t: 3, m: 2, e: 6, s: 4 }, vote: 1,
      life: "From Kolar district. Cooks and cleans in four flats off Sarjapur Road, paid per house. Two children in a government school.",
      asset: ["Worker network", "Once a game, cancel a Life card drawn by you or anyone else."],
      limit: ["Earns only when hired", "Money comes only from working a shift or being paid to help."],
      network: 1,
      helps: { square: "household", verb: "Household help", pay: { e: 1 } }
    },
    kavya: {
      name: "Kavya", role: "College student, 19", type: "Student", colour: "#2b8a3e",
      start: { t: 7, m: 2, e: 7, s: 5 }, vote: 2,
      life: "Second-year B.Com at a government college, first in her family to go. Shares a 1BHK in Madiwala with her parents and brother.",
      asset: ["Hustle", "Any time, turn 2 Time into 1 Money: freelance work."],
      limit: ["Shared laptop", "Reporting a pothole or helping with a form costs 1 more Time, unless a Tanya lends a laptop."],
      convert: { label: "Hustle", pay: { t: 2 }, get: { m: 1 } },
      laptopExtra: { t: 1 },
      helps: { square: "form", verb: "Help with an online form", pay: { t: 1 } }
    },
    manju: {
      name: "Manju", role: "Delivery rider, 28", type: "Gig worker", colour: "#d9480f",
      start: { t: 3, m: 3, e: 7, s: 3 }, vote: 1,
      life: "From Tumakuru district. Switches between food, grocery and bike-taxi apps. Rents a swap battery for his e-scooter.",
      asset: ["Street knowledge", "Each round, you and one player you choose ignore the City card's Time loss."],
      limit: ["No orders, no pay", "Lose 1 Money after rounds 3 and 6, unless you have worked a shift."],
      shield: true, noRush: true,
      after: { rounds: [3, 6], change: { m: -1 }, why: "No shift worked", unless: "shift" },
      helps: { square: "delivery", verb: "Delivery", pay: { e: 1 } }
    }
  },
  // The 16 tasks. "with" = needs that persona.
  squares: {
    delivery:  { name: "Get a delivery", with: "manju" },
    household: { name: "Get household help", with: "shantha" },
    form:      { name: "Get help with an online form", with: "kavya" },
    referral:  { name: "Get a referral or tech help", with: "tanya" },
    water:   { name: "Fetch water", at: "Home" },
    rent:    { name: "Pay the rent", at: "Home" },
    family:  { name: "Call family back home", at: "Home" },
    rest:    { name: "Rest for 7 hours", at: "Home", again: "Rest again" },
    safe:    { name: "Get home safely after dark", at: "Home", from: 5 },
    dayoff:  { name: "Take a day off", at: "Home" },
    reach:   { name: "Reach work on time", rush: true },
    shift:   { name: "Work a shift", again: "Work another shift" },
    doctor:  { name: "See a doctor", at: "Clinic" },
    papers:  { name: "Get a document", at: "Ward Office" },
    pothole: { name: "Report a pothole or broken streetlight", at: "Ward Office", online: true },
    skill:   { name: "Learn a new skill", at: "College" }
  },
  // One of these turns up for each player in the newNeeds rounds
  extras: {
    x_manju_0: { name: "Get medicine delivered", with: "manju" }, x_manju_1: { name: "Send a parcel across town", with: "manju" }, x_manju_2: { name: "Fetch the phone you left behind", with: "manju" }, x_manju_3: { name: "Get dinner brought home", with: "manju" },
    x_shantha_0: { name: "Cook for guests tonight", with: "shantha" }, x_shantha_1: { name: "Have someone sit with a sick relative", with: "shantha" }, x_shantha_2: { name: "Get the place ready for an inspection", with: "shantha" }, x_shantha_3: { name: "Clear up after a flooded kitchen", with: "shantha" },
    x_kavya_0: { name: "Sort out a failed online payment", with: "kavya" }, x_kavya_1: { name: "Fill in an insurance claim", with: "kavya" }, x_kavya_2: { name: "Upload a document that keeps failing", with: "kavya" }, x_kavya_3: { name: "Book a government appointment online", with: "kavya" },
    x_tanya_0: { name: "Get a CV looked over", with: "tanya" }, x_tanya_1: { name: "Have someone make a call for you", with: "tanya" }, x_tanya_2: { name: "Get a blocked account reopened", with: "tanya" }, x_tanya_3: { name: "Get a contract explained", with: "tanya" }
  },
  stations: ["Home", "Tech Park", "College", "Market", "Ward Office", "Clinic"],
  // What each task costs each persona. "or" is another way to pay.
  costs: {
    tanya: {
      water: { pay: {}, note: "society tank" }, reach: { at: "Tech Park", pay: { t: 1, m: 1 }, note: "car, 50 min" }, rent: { pay: { m: 2 } },
      shift: { at: "Tech Park", pay: { t: 1, e: 1 }, get: { m: 2 } }, doctor: { pay: { m: 1 }, note: "insured" }, family: { pay: { t: 1, e: 1 }, note: "parents in Pune" },
      rest: { pay: { t: 2 }, get: { e: 3 } }, papers: { pay: { m: 2 }, note: "pays an agent" }, safe: { pay: { m: 1 }, note: "cab" },
      skill: { pay: { t: 2 } }, pothole: { pay: { t: 1 }, note: "society app" }, dayoff: { pay: { s: 1 }, get: { t: 2, e: 2 }, note: "busy quarter" }
    },
    shantha: {
      water: { pay: { t: 2, e: 1 }, note: "tap queue" }, reach: { name: "Reach your first house on time", at: "Home", pay: { t: 2 }, note: "bus and walk" }, rent: { pay: { m: 2 } },
      shift: { at: "Home", pay: { e: 2 }, get: { m: 2 } }, doctor: { pay: { t: 2, m: 1 }, note: "government clinic queue" }, family: { pay: { t: 1 } },
      rest: { pay: { t: 2 }, get: { e: 3 } }, papers: { pay: { t: 3 } }, safe: { pay: { s: 2 } },
      skill: { pay: { t: 3 } }, pothole: { pay: { t: 2 } }, dayoff: { pay: { m: 2 }, get: { t: 2, e: 2 }, note: "wage cut" }
    },
    kavya: {
      water: { pay: { t: 1 } }, reach: { name: "Reach college on time", at: "College", pay: { t: 1 }, note: "bus" }, rent: { pay: { m: 1 }, note: "family share" },
      shift: { at: "Market", pay: { t: 1, e: 2 }, get: { m: 2 }, note: "the café" }, doctor: { pay: { t: 2 } }, family: { pay: {}, note: "lives with them" },
      rest: { pay: { t: 1 }, get: { e: 3 } }, papers: { pay: { t: 2 } }, safe: { pay: { s: 2 }, or: { m: 2 }, note: "or pay for an auto" },
      skill: { pay: { t: 1 } }, pothole: { pay: { t: 1 } }, dayoff: { pay: { s: 1 }, get: { t: 2, e: 2 }, note: "attendance" }
    },
    manju: {
      water: { pay: { m: 1 }, note: "buys cans" }, reach: { name: "Reach the rider hub on time", at: "Market", pay: { e: 1 }, note: "25 km ride" }, rent: { pay: { m: 2 } },
      shift: { at: "Market", pay: { e: 2 }, get: { m: 3 } }, doctor: { pay: { m: 2 }, note: "lost orders" }, family: { pay: { t: 1 } },
      rest: { pay: { t: 2, m: 1 }, get: { e: 3 }, note: "lost orders" }, papers: { pay: { t: 3 } }, safe: { pay: { s: 1 }, note: "late orders" },
      skill: { pay: { t: 3 } }, pothole: { pay: { t: 2 } }, dayoff: { pay: { m: 3 }, get: { t: 2, e: 2 }, note: "no orders" }
    }
  },
  city: [
    { n: "Silk Board Special", x: "A 2 km stretch takes an hour.", tanya: [{ t: -2 }, "stuck, on calls"], shantha: [{ t: -1 }], kavya: [{ t: -1 }], manju: [{ t: -1 }] },
    { n: "Rain surge 2.5×", x: "A sudden downpour. Cab prices surge and orders spike.", tanya: [{ m: -1 }, "pays the surge"], shantha: [{ t: -2 }, "bus late, wades home"], kavya: [{ t: -1 }], manju: [{ m: 2, s: -1, e: -1 }, "soaked, busy"] },
    { n: "Everything costs more", x: "Vegetables, fuel and rent are up again.", tanya: [{}], shantha: [{ m: -1 }], kavya: [{ m: -1 }], manju: [{ m: -1 }, "fuel, charging"] },
    { n: "New AI tool rollout", x: "Companies say AI will now handle testing and support.", tanya: [{ s: -1, e: -1 }, "reorg talk"], shantha: [{}], kavya: [{ s: -1 }, "fewer entry jobs"], manju: [{}] },
    { n: "VVIP convoy", x: "Roads sealed for two hours.", tanya: [{ t: -1 }], shantha: [{ t: -1, m: -1 }, "late, pay docked"], kavya: [{ t: -1 }], manju: [{ t: -1, m: -1 }, "missed orders"] },
    { n: "Auto and cab strike", x: "No autos or cabs today.", tanya: [{ t: -1, m: -1 }], shantha: [{ t: -1 }], kavya: [{ t: -1 }], manju: [{ m: 2 }, "bike-taxi demand"] },
    { n: "Bandh", x: "Shops shut; buses stay off the road.", tanya: [{ t: 1 }, "works from home"], shantha: [{ m: -1 }, "homes cancel"], kavya: [{ t: 2 }, "college shut"], manju: [{ m: -2, s: -1 }] },
    { n: "Water tanker prices double", x: "The borewells are dry again.", tanya: [{ m: -1 }, "society pays more"], shantha: [{ t: -2, e: -1 }, "queue at the tap"], kavya: [{ t: -1 }], manju: [{ m: -1 }] },
    { n: "Heatwave and power cuts", x: "38°C and four hours without power.", tanya: [{ m: -1 }, "inverter"], shantha: [{ e: -1 }], kavya: [{ e: -1 }, "studies in the dark"], manju: [{ e: -2 }, "no shade, no water stops"] },
    { n: "Tech layoffs", x: "A big IT firm's headcount falls by 23,000+ in a year.", tanya: [{ s: -2 }], shantha: [{ m: -1 }, "an employer cuts help"], kavya: [{ s: -1 }, "placements frozen"], manju: [{ m: -1 }, "fewer tech-park orders"] },
    { n: "Platform cuts per-order pay", x: "The app changes its payout formula overnight.", tanya: [{}], shantha: [{}], kavya: [{}], manju: [{ m: -2 }] },
    { n: "Dengue season", x: "Every second office has someone down with fever.", tanya: [{ e: -1 }, "paid sick leave"], shantha: [{ e: -1, m: -1 }, "no sick pay"], kavya: [{ e: -1 }], manju: [{ e: -1, m: -1 }, "no sick pay"] },
    { n: "Same road dug up again", x: "Third time this year.", tanya: [{ t: -1 }], shantha: [{ t: -1 }], kavya: [{ t: -1 }], manju: [{ s: -1, e: -1 }] },
    { n: "New Metro line opens", x: "A new stretch opens to the public.", tanya: [{}, "drives"], shantha: [{ t: 1 }], kavya: [{ t: 2 }], manju: [{}] },
    { n: "Festival rush", x: "Dasara week: orders, bonuses and packed buses.", tanya: [{ m: -2, t: 1 }], shantha: [{ m: 1, e: -2 }, "festival cleaning, bonus"], kavya: [{ t: 1 }, "holidays"], manju: [{ m: 2, e: -2 }] },
    { n: "Election announced", x: "Ward elections are called, so the whole room votes on one change for the city next.", election: true }
  ],
  // o = choices. ask = needs another player: who, what you pay them, what it costs them, what you get, how many must agree.
  life: {
    tanya: [
      { n: "Just one quick call", x: "At 9:45 pm. It is never quick.", o: [{ d: { e: -1, t: -1 } }] },
      { n: "Meets expectations", x: "Review season. Growth is slow with so many layers above you.", o: [{ d: { s: -1 } }] },
      { n: "Daycare closes at 7", x: "The release is running late.", o: [{ l: "Pick her up yourself", d: { t: -2 } }], ask: { who: ["shantha"], l: "Ask a Shantha to pick up your daughter", price: 2, helper: { t: -1 } } },
      { n: "Parents unwell in Pune", x: "You book a flight for the weekend.", o: [{ d: { m: -2, t: -2 } }] },
      { n: "Cook quits", x: "Nobody to cook this week.", o: [{ l: "Cook it yourself", d: { t: -2 } }], ask: { who: ["shantha"], l: "Hire a Shantha", price: 2, helper: { e: -2 } } },
      { n: "Recruiter DM", x: "A bigger role, but you would start over.", o: [{ l: "Ignore it", d: {} }, { l: "Interview", d: { s: 1, m: 1, e: -2 } }] },
      { n: "Rain surge, again", x: "You barely notice.", o: [{ d: { m: -1 } }] },
      { n: "Reorg rumours", x: "Mid-level roles are being cut.", o: [{ d: { s: -1, e: -1 } }] }
    ],
    shantha: [
      { n: "Employer family away", x: "They are abroad for a month: no pay for those days.", o: [{ l: "Lose the pay", d: { m: -2 } }], ask: { who: ["tanya"], l: "Ask a Tanya to hire you for now", helper: { m: -2 } } },
      { n: "Child has a fever", x: "Someone has to stay home.", o: [{ l: "Stay home: wage cut", d: { m: -1 } }, { l: "Go to work: worry", d: { s: -1 } }] },
      { n: "New gate app", x: "The society wants your ID uploaded to an app before you can enter.", o: [{ l: "Work it out alone", d: { t: -1 } }], ask: { who: ["kavya", "tanya"], l: "Ask a Kavya or a Tanya to set it up" } },
      { n: "Water day", x: "The tap in your area runs only at 5 am.", o: [{ d: { t: -1, e: -1 } }] },
      { n: "Festival bonus", x: "One family gives a month's extra pay.", o: [{ d: { m: 2 } }] },
      { n: "Extra work, same pay", x: "Guests are coming. Can you also clean the balcony?", o: [{ l: "Clean it", d: { e: -2 } }, { l: "Refuse: you might lose the house", d: { s: -1 } }] },
      { n: "Savings group pays out", x: "Your women's savings circle pays out this month.", o: [{ d: { m: 2 } }] },
      { n: "Bus skips your stop", x: "It is packed. You walk.", o: [{ d: { t: -1, e: -1 } }] }
    ],
    kavya: [
      { n: "Referred by?", x: "The internship form asks who referred you.", o: [{ l: "Leave it blank", d: { s: -1 } }], ask: { who: ["tanya"], l: "Ask a Tanya to refer you", get: { s: 1 } } },
      { n: "Laptop crash", x: "Assignment due at midnight; the family laptop won't start.", o: [{ l: "Use a cyber café", d: { t: -2, m: -1 } }], ask: { who: ["tanya"], l: "Borrow a Tanya's laptop", laptop: true } },
      { n: "Exam fee due", x: "The fee is due this week.", o: [{ l: "Pay it", d: { m: -2 } }], ask: { who: ["tanya", "shantha", "kavya", "manju"], l: "Ask someone to chip in half", helper: { m: -1 }, get: { m: -1 } } },
      { n: "Dark road home", x: "The last stretch has no working streetlight.", o: [{ l: "Walk it", d: { s: -1 } }, { l: "Take an auto", d: { m: -1 } }] },
      { n: "Extra posts for the café", x: "Three more posts this week.", o: [{ d: { m: 2, t: -1 } }] },
      { n: "Family needs you", x: "Your mother's shift changed. You collect your brother from school.", o: [{ d: { t: -2 } }] },
      { n: "Scholarship comes through", x: "The state scholarship is finally credited.", o: [{ d: { m: 3 } }] },
      { n: "The café tries an AI tool", x: "It writes the captions now.", o: [{ d: { m: -1 } }] }
    ],
    manju: [
      { n: "Battery dies mid-shift", x: "The swap station has no charged batteries.", o: [{ l: "Wait", d: { t: -2 } }, { l: "Pay for a lift", d: { m: -2 } }] },
      { n: "Gate trouble", x: "Security won't let you in and the customer isn't answering.", o: [{ d: { t: -1, e: -1 } }] },
      { n: "Wrong pin-drop", x: "The pin is 2 km off, and the customer speaks a language you only half know.", o: [{ l: "Find it yourself", d: { t: -1 } }], ask: { who: ["tanya", "shantha", "kavya", "manju"], l: "Ask anyone to translate" } },
      { n: "ID blocked", x: "A customer blames you for the restaurant's delay. The app blocks you.", o: [{ l: "Accept it", d: { m: -2 } }], ask: { who: ["tanya", "shantha", "kavya"], l: "Get two different personas to sign your appeal", need: 2 } },
      { n: "Late-night order, double pay", x: "11 pm, to an area you don't know.", o: [{ l: "Decline: streak broken", d: { m: -1 } }, { l: "Take it", d: { m: 3, s: -2 } }] },
      { n: "Rider group tip", x: "Someone posts which underpasses are flooded. Every other Manju gains 1 Time too.", o: [{ d: { t: 1 } }], twins: { t: 1 } },
      { n: "Restaurant rush", x: "Twenty minutes waiting at the counter.", o: [{ d: { t: -2 } }] },
      { n: "Kind customer", x: "A tip and a glass of water at the door.", o: [{ d: { m: 1, e: 1 } }] }
    ]
  },
  policy: [
    { n: "Rest stops for riders: shade, water, toilets", who: "City budget and platforms", shantha: { e: 1 }, manju: { e: 2 } },
    { n: "Gig workers' welfare fund", who: "A small levy on platform payouts", tanya: { m: -1 }, manju: { s: 2, m: 1 } },
    { n: "Contracts and a weekly day off for domestic workers", who: "Employers", tanya: { m: -1 }, shantha: { m: 2, s: 1 } },
    { n: "Cap rental deposits at two months", who: "Landlords", shantha: { m: 1 }, manju: { m: 1 } },
    { n: "Feeder buses to every Metro station", who: "City budget", shantha: { t: 1 }, kavya: { t: 1 }, lasts: { reach: { t: -1 } }, says: "From now on, getting to work or college costs 1 less Time." },
    { n: "Cheaper Metro for students and low-wage workers", who: "State budget", shantha: { m: 1 }, kavya: { m: 2 } },
    { n: "Desilt the stormwater drains", who: "City budget (other works wait)", tanya: { s: 1 }, shantha: { s: 1 }, kavya: { s: 1 }, manju: { s: 1 } },
    { n: "Streetlights and night buses", who: "City budget", shantha: { s: 2 }, kavya: { s: 2 }, manju: { s: 1 }, lasts: { safe: { s: -1 } }, says: "From now on, getting home after dark costs 1 less Safety." },
    { n: "Ward creches open till 8 pm", who: "City budget and employers", tanya: { t: 2 }, shantha: { t: 2 } },
    { n: "Free parks and libraries, open late", who: "City budget", shantha: { e: 1 }, kavya: { e: 1 }, manju: { e: 1 } },
    { n: "AI reskilling fund", who: "A levy on large IT firms", tanya: { s: 1 }, kavya: { s: 1 } },
    { n: "Cap water-tanker prices", who: "Tanker operators", shantha: { m: 1, t: 1 }, kavya: { m: 1 }, manju: { m: 1 }, lasts: { water: { t: -1, m: -1 } }, says: "From now on, fetching water costs less." }
  ]
};
if (typeof module !== "undefined") module.exports = DATA;
