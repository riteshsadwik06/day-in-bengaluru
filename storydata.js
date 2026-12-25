// The words for "Live the day". Tasks, costs, trades, cards and diary lines all come from data.js,
// so a number only ever changes in one place.
// Shantha's and Kavya's scenes still need checking with people who live those lives.
const TALES = {
  // the two things each part of the day brings, matching the rounds each task is allowed in
  plan: {
    tanya: [["reach", "help"], ["eat", "work"], ["pickup", "gym"], ["parents", "rest"]],
    shantha: [["house1", "water"], ["house2", "eat"], ["welfare", "ration"], ["home", "rest"]],
    kavya: [["reach", "form"], ["work", "eat"], ["fee", "skill"], ["home", "rest"]],
    manju: [["reach", "battery"], ["shift1", "doctor"], ["shift2", "eat"], ["appeal", "rest"]]
  },
  askedRounds: [2, 3],   // parts of the day when someone asks for your help
  open: {
    tanya: ["The phone buzzes before the alarm does. Two messages from California, one from daycare.", "You have money. What you never have is time."],
    shantha: ["You're up before the children. Two houses to clean today, and nobody pays you for the walk between them.", "You can work hard and you know people. Money and time are what you're short of."],
    kavya: ["Your brother has the laptop. Your first class is at nine, and the internship form closes tonight.", "You have some time and plenty of energy. What you don't have is money, or anyone who can put in a word."],
    manju: ["The app says good morning and shows today's target. Twenty-five kilometres to the first pickup.", "You have the energy. What you don't have is much between you and a bad day."]
  },
  // what is in front of you
  scene: {
    tanya: {
      reach: "Six kilometres to the office. The map says fifty minutes. Your review is at ten.",
      help: "The sink is full, the laundry is a hill, and the week has only started.",
      eat: "It's two o'clock. You've had coffee and half of your daughter's toast.",
      work: "The release is stuck on one bug, and everyone is looking at you.",
      pickup: "Daycare closes at seven. The map says you should have left ten minutes ago.",
      gym: "Your gym card renews by itself every month. You've been twice since June.",
      parents: "Two missed calls from your parents in Pune.",
      rest: "There's a call at eleven that you could decline."
    },
    shantha: {
      house1: "The first house has had guests. The kitchen looks like it.",
      water: "The tap in your lane runs for a short while each day. Fourteen pots are already in line.",
      house2: "The second house rings to ask where you are. You're at the gate.",
      eat: "You've cooked for six people today. None of them was you.",
      welfare: "There's a card that pays if you get hurt at work. The form is online, and in English.",
      ration: "Your ration card has your name spelled wrong. The shop has started to mind.",
      home: "The last house kept you late. The lane home is dark and it isn't empty.",
      rest: "The children are asleep. The uniforms aren't washed."
    },
    kavya: {
      reach: "Attendance is taken at nine sharp. The bus takes most of an hour.",
      form: "The internship form has one box you can't fill in: \"Referred by\".",
      work: "The café is short of hands and wants a week of posts as well.",
      eat: "The canteen smells of something you can't afford every day.",
      fee: "The exam fee closes this week. Your father doesn't say he's short. You can tell.",
      skill: "Every internship asks for spreadsheets. You're halfway through a free course.",
      home: "The bus leaves you at the main road. The last stretch has no working light.",
      rest: "Four people in one room, and somebody's phone is playing a serial."
    },
    manju: {
      reach: "Orders start near the hub, not near your bed. Twenty-five kilometres on the scooter.",
      battery: "The battery is down to a fifth. The swap station has a line.",
      shift1: "Lunch orders are coming in fast. If you stop, the bonus resets.",
      doctor: "Your back has hurt since the monsoon. Seeing someone means going offline.",
      shift2: "Dinner rush. The app is offering extra if you don't log off.",
      eat: "You've carried thirty meals today and eaten none of them.",
      appeal: "The app has blocked your ID over a complaint you never saw. The help page talks to itself.",
      rest: "Late-night orders pay better. Your eyes are closing."
    }
  },
  skip: {
    goal: "It was one of the things today was for. That chance has gone.",
    stretch: "It was only for you. Those are the easiest ones to drop.",
    duty: "You put it off. It will catch up with you tonight.",
    everyday: "It can wait. Most things do, until they don't."
  },
  offer: { tanya: "She's walking to a meeting. She has about a minute.", shantha: "She's between two houses, with her bag still on her shoulder.", kavya: "She's on the college steps with a borrowed laptop.", manju: "He's outside a restaurant, waiting on an order." },
  lines: {
    tanya: { no: ["\"I'd love to, but this week is impossible.\" She's already looking at her phone.", "\"I'm so sorry, I really can't today.\" She means it. She still walks away."], yes: ["\"Send me the details.\" She does it from the lift, before the doors open.", "\"Happy to. It's two minutes for me.\" It is. It would have been two weeks for you."] },
    shantha: { no: ["\"I have two more houses. If I'm late, they cut it.\"", "\"For that much, I can't. My feet are finished.\""], yes: ["\"Give me an hour.\" She puts her bag down and starts.", "\"All right. But I have to be gone by four.\" She's done by half past three."] },
    kavya: { no: ["\"I've got class in five minutes, I'm sorry.\"", "\"My brother needs the laptop back by two. I can't.\""], yes: ["\"Show me.\" She has it done before you finish explaining.", "\"These pages are built to make you give up,\" she says, and doesn't."] },
    manju: { no: ["\"If I leave this order they'll mark me down. Sorry.\"", "\"That side of town, for that? I'd lose money getting there.\""], yes: ["\"Fifteen minutes,\" he says. It takes him twelve.", "He doesn't switch his engine off. \"Where to?\""] }
  },
  many: { yes: ["They don't ask many questions. They've been there."], no: ["They look at the ground. \"Not today. Sorry.\""] },
  asked: {
    tanya: [["kavya", "Kavya, a student you've never met, messages you: \"I'm applying to your company. Would you refer me?\"", "You fill in the form from your desk. It's the first thing today that felt useful."], ["manju", "The rider at your gate, Manju, asks if you know anyone at the app company. His account is blocked.", "You forward it to a friend. It's fixed in an hour. He'd been trying for nine days."]],
    shantha: [["tanya", "Tanya calls. Her cook hasn't come, and there are guests at eight. \"Could you? Please?\"", "You go. She thanks you three times. Your own dinner is late."], ["manju", "Manju from the next lane has an inspection tomorrow. Four men have never cleaned a room.", "You show them where dust lives. They're quiet about it."]],
    kavya: [["shantha", "Shantha, who cleans near your college, holds out her phone. The ration card page is in English.", "You do it together, so next time she can. She makes you take a banana."], ["tanya", "Tanya, who you met at a college talk, can't get past a school portal. \"You're good with these, aren't you?\"", "It takes you six minutes. She says you should be charging for this."]],
    manju: [["shantha", "Shantha has left her phone at a house across the ring road. She can't work without it.", "You find it on a kitchen shelf. She checks it's really hers, then laughs."], ["tanya", "Tanya's daughter needs medicine, and Tanya is stuck in meetings. It's raining.", "You hand it over at the door. She's on a call. She mouths \"thank you\"."]]
  },
  askedNo: "You say you can't. It's true, and you think about it for the next hour.",
  haggle: ["\"All right, two.\" They'd clearly expected to be asked.", "\"I can't do that much.\" They go to find someone else."],
  ends: {
    tanya: "You bought your way past some of today. Think about who sold you the time.", shantha: "Two homes are clean tonight. Neither will know what your own day was like.",
    kavya: "You did a lot for very little today. Some people call that experience.", manju: "The city got its dinner. You know exactly how."
  }
};
if (typeof module !== "undefined") module.exports = TALES;
