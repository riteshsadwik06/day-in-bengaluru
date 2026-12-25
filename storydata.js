// The words for "Play alone as a story". Tasks, costs, trades, cards and diary lines all come from data.js,
// so a number only ever changes in one place. Keep these lines short, literal and in line with the task they introduce.
// Shantha's and Kavya's scenes still need checking with people who live those lives.
const TALES = {
  // the two tasks each round brings, matching the rounds each task is allowed in
  plan: {
    tanya: [["reach", "help"], ["eat", "work"], ["pickup", "gym"], ["parents", "rest"]],
    shantha: [["house1", "water"], ["house2", "eat"], ["welfare", "ration"], ["home", "rest"]],
    kavya: [["reach", "form"], ["work", "eat"], ["fee", "skill"], ["home", "rest"]],
    manju: [["reach", "battery"], ["shift1", "doctor"], ["shift2", "eat"], ["appeal", "rest"]]
  },
  askedRounds: [2, 3],   // rounds when someone asks for your help
  open: {
    tanya: ["You manage a team of engineers. You have work, a daughter to pick up, and parents to call.", "You start with a lot of Money and very little Time."],
    shantha: ["You cook and clean in two houses today. You also need to fetch water and get home safely.", "You start with plenty of Energy, but little Money."],
    kavya: ["You have college, an internship form to submit, and an exam fee to pay.", "You start with plenty of Energy, but little Money and no contacts."],
    manju: ["You deliver food for several apps. Today you work the lunch rush and the dinner rush.", "You start with plenty of Energy, but little Money and little Safety."]
  },
  // introduces each task
  scene: {
    tanya: {
      reach: "You have a review at work this morning, and traffic is heavy.",
      help: "The housework has piled up. You could pay someone to help.",
      eat: "You haven't eaten properly today.",
      work: "Your team's release is due.",
      pickup: "Your daughter's daycare closes at 7.",
      gym: "You haven't been to the gym in a month.",
      parents: "Your parents in Pune are waiting for your call.",
      rest: "You have late calls, but you need sleep."
    },
    shantha: {
      house1: "The first house needs cooking and cleaning.",
      water: "You need water for the day. There's a line at the tap.",
      house2: "The second house needs cooking and cleaning too.",
      eat: "You've cooked for other people, but you haven't eaten.",
      welfare: "You can register for a welfare card. The form is online, or you can queue at the ward office.",
      ration: "There's a mistake on your ration card. The ward office has to correct it.",
      home: "It's late. The streetlight on the way home is broken.",
      rest: "Your work is done for the day. You're tired."
    },
    kavya: {
      reach: "College is a long bus ride away.",
      form: "The internship form asks who referred you.",
      work: "The café has work for you today.",
      eat: "You haven't eaten properly today.",
      fee: "Your exam fee is due.",
      skill: "You want to finish your online course.",
      home: "The last stretch of the road home has no streetlight.",
      rest: "You've had a long day, and you have college tomorrow."
    },
    manju: {
      reach: "Your first orders start from the rider hub, 25 km away.",
      battery: "Your scooter's battery is low.",
      shift1: "Lunch orders are coming in. If you take enough of them, you get the incentive.",
      doctor: "Your back has been hurting. Seeing a doctor means taking time off work.",
      shift2: "Dinner orders are coming in.",
      eat: "You've delivered food all day, but you haven't eaten.",
      appeal: "The app has blocked your ID because of a complaint. You can appeal.",
      rest: "It's late. You could sleep, or stay near the hub for more orders."
    }
  },
  skip: {
    goal: "You didn't do this goal, so you can't finish your day.",
    stretch: "You didn't do your stretch goal. You can still finish your day.",
    duty: "You didn't do this duty. It will cost you at the end of Night.",
    everyday: "You didn't do this task. It isn't one of your goals."
  },
  lines: {
    tanya: { no: ["\"Sorry, I don't have time today.\""], yes: ["\"Sure, send me the details.\""] },
    shantha: { no: ["\"Sorry, I have another house to get to.\""], yes: ["\"All right, I can do that today.\""] },
    kavya: { no: ["\"Sorry, I have class now.\""], yes: ["\"Sure, show me the form.\""] },
    manju: { no: ["\"Sorry, I'm on another order.\""], yes: ["\"OK, I'll be there soon.\""] }
  },
  many: { yes: ["They agree to help."], no: ["\"Sorry, not today.\""] },
  // someone asks for the kind of help this persona gives
  asked: {
    tanya: [["kavya", "Kavya asks: \"I'm applying for an internship at your company. Could you refer me?\"", "You write her a referral."], ["kavya", "Kavya asks: \"My friend is applying to your company too. Could you refer her?\"", "You write her friend a referral."]],
    shantha: [["tanya", "Tanya asks: \"My cook hasn't come today. Could you cook for us?\"", "You cook dinner at her home."], ["tanya", "Tanya asks: \"I'm stuck at work. Could you pick up my daughter?\"", "You pick up her daughter from daycare."]],
    kavya: [["shantha", "Shantha asks: \"Could you help me fill in this form online?\"", "You fill in the form with her."], ["tanya", "Tanya asks: \"Could you fill in this school form online for me?\"", "You fill in the form for her."]],
    manju: [["tanya", "Tanya asks: \"I'm in meetings all day. Could you bring me lunch?\"", "You deliver her lunch."], ["kavya", "Kavya asks: \"Could you deliver food to me? I'm studying.\"", "You deliver her food."]]
  },
  askedNo: "You say no.",
  haggle: ["They agree to pay more.", "\"I can't pay that much.\" They ask someone else."],
  ends: {
    tanya: "Think about the people who helped you today. What did it cost them?", shantha: "You worked in two homes today. What was left for your own?",
    kavya: "What would have been easier today if you had Money or contacts?", manju: "What did today's orders cost you?"
  }
};
if (typeof module !== "undefined") module.exports = TALES;
