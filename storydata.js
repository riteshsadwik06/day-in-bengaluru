// The words for "Live the day". Costs come from data.js, so a number only ever changes in one place.
// Shantha's and Kavya's scenes still need checking with people who live those lives.
const TALES = {
  hoursBack: 1,          // Time everyone gets back as each new part of the day begins
  recover: 2,            // what stopping to recover gives back
  loanCosts: 1,
  yes: [0.35, 0.7, 1],   // chance a stranger agrees for a favour, 1 Money, 2 Money
  rounds: [["6 am", "Early morning"], ["9 am", "Morning rush"], ["1 pm", "Midday"], ["4 pm", "Afternoon"], ["7 pm", "Evening rush"], ["10 pm", "Night"]],
  personas: {
    tanya: { start: { t: 2, m: 9, e: 5, s: 7 }, convert: { label: "Buy time", pay: { m: 2 }, get: { t: 1 } }, helps: { pay: { t: 1 } } },
    shantha: { start: { t: 3, m: 2, e: 6, s: 4 }, network: 1, helps: { pay: { e: 1 } } },
    kavya: { start: { t: 7, m: 2, e: 7, s: 5 }, convert: { label: "Hustle", pay: { t: 2 }, get: { m: 1 } }, laptopExtra: { t: 1 }, helps: { pay: { t: 1 } } },
    manju: { start: { t: 3, m: 3, e: 7, s: 3 }, helps: { pay: { e: 1 } } }
  },
  squares: {
    delivery: { name: "Get a delivery", with: "manju" },
    household: { name: "Get household help", with: "shantha" },
    form: { name: "Get help with an online form", with: "kavya" },
    referral: { name: "Get a referral or tech help", with: "tanya" },
    water: { name: "Fetch water" }, rent: { name: "Pay the rent" }, family: { name: "Call family back home" },
    rest: { name: "Rest for 7 hours" }, safe: { name: "Get home safely after dark" }, dayoff: { name: "Take a day off" },
    reach: { name: "Reach work on time" }, shift: { name: "Work a shift" }, doctor: { name: "See a doctor" },
    papers: { name: "Get a document" }, pothole: { name: "Report a pothole or broken streetlight" }, skill: { name: "Learn a new skill" }
  },
  costs: {
    tanya: {
      water: { pay: {} }, reach: { pay: { t: 1, m: 1 } }, rent: { pay: { m: 2 } }, shift: { pay: { t: 1, e: 1 }, get: { m: 2 } },
      doctor: { pay: { m: 1 } }, family: { pay: { t: 1, e: 1 } }, rest: { pay: { t: 2 }, get: { e: 3 } }, papers: { pay: { m: 2 } },
      safe: { pay: { m: 1 } }, skill: { pay: { t: 2 } }, pothole: { pay: { t: 1 } }, dayoff: { pay: { s: 1 }, get: { t: 2, e: 2 } }
    },
    shantha: {
      water: { pay: { t: 2, e: 1 } }, reach: { pay: { t: 2 } }, rent: { pay: { m: 2 } }, shift: { pay: { e: 2 }, get: { m: 2 } },
      doctor: { pay: { t: 2, m: 1 } }, family: { pay: { t: 1 } }, rest: { pay: { t: 2 }, get: { e: 3 } }, papers: { pay: { t: 3 } },
      safe: { pay: { s: 2 } }, skill: { pay: { t: 3 } }, pothole: { pay: { t: 2 } }, dayoff: { pay: { m: 2 }, get: { t: 2, e: 2 } }
    },
    kavya: {
      water: { pay: { t: 1 } }, reach: { pay: { t: 1 } }, rent: { pay: { m: 1 } }, shift: { pay: { t: 1, e: 2 }, get: { m: 2 } },
      doctor: { pay: { t: 2 } }, family: { pay: {} }, rest: { pay: { t: 1 }, get: { e: 3 } }, papers: { pay: { t: 2 } },
      safe: { pay: { s: 2 }, or: { m: 2 } }, skill: { pay: { t: 1 } }, pothole: { pay: { t: 1 } }, dayoff: { pay: { s: 1 }, get: { t: 2, e: 2 } }
    },
    manju: {
      water: { pay: { m: 1 } }, reach: { pay: { e: 1 } }, rent: { pay: { m: 2 } }, shift: { pay: { e: 2 }, get: { m: 3 } },
      doctor: { pay: { m: 2 } }, family: { pay: { t: 1 } }, rest: { pay: { t: 2, m: 1 }, get: { e: 3 } }, papers: { pay: { t: 3 } },
      safe: { pay: { s: 1 } }, skill: { pay: { t: 3 } }, pothole: { pay: { t: 2 } }, dayoff: { pay: { m: 3 }, get: { t: 2, e: 2 } }
    }
  },
  plan: [["water", "reach", "household"], ["LIFE", "shift", "delivery"], ["doctor", "papers", "ASKED", "form"], ["LIFE", "skill", "referral"], ["pothole", "ASKED", "rent", "family"], ["safe", "rest", "dayoff"]],
  open: {
    tanya: ["The phone buzzes before the alarm does. Two messages from California, one from daycare.", "You have money. What you never have is time."],
    shantha: ["You're up before the children. Four flats to clean today, and nobody pays you for the walk between them.", "You can work hard and you know people. Money and time are what you're short of."],
    kavya: ["Your brother has the laptop. Your first class is at nine, and the internship form closes tonight.", "You have hours to spend. What you don't have is money, or anyone who can put in a word."],
    manju: ["The app says good morning and shows today's target. Twenty-five kilometres to the first pickup.", "You have the energy. What you don't have is much between you and a bad day."]
  },
  // [what happens, the choice, what follows, what it looked like for someone else]
  solo: {
    water: { skip: ["Leave it for today", "You wash with half a bucket and hope there's more tomorrow."],
      tanya: ["You turn on the tap.", "Fill the kettle", "That was all it took. You didn't notice doing it.", "Tanya turned on a tap and didn't notice doing it."],
      shantha: ["The tap in your lane runs for a short while each morning. Fourteen pots are already in line.", "Stand in the queue", "Your pots are full. The bus you wanted has gone.", "Shantha stood in a queue behind fourteen pots."],
      kavya: ["The building's tank is low. Someone has to carry water up before the others wake.", "Carry it up", "Three trips. Your arms ache, but nobody at home runs out today.", "Kavya carried buckets up the stairs before class."],
      manju: ["The shared room ran dry last night. The shop on the corner sells cans.", "Buy a can", "It costs more than it should. It always does.", "Manju bought a can from the corner shop."] },
    reach: { skip: ["Go in late", "You get there when you get there. Somebody noticed."],
      tanya: ["Six kilometres to the office. The map says fifty minutes.", "Drive, and take the first call from the car", "You've run a whole meeting without moving past one signal.", "Tanya sat in her own car and took a call."],
      shantha: ["Your first house wants breakfast made by eight. The bus is packed and the rest is on foot.", "Squeeze on, then walk", "You ring the bell at two minutes to eight. Nobody asks how you got there.", "Shantha squeezed onto a bus, then walked the rest."],
      kavya: ["Attendance is taken at nine sharp. The bus takes most of an hour.", "Catch the early bus", "You answer to your name with a minute to spare.", "Kavya stood on a bus for most of an hour."],
      manju: ["Orders start near the hub, not near your bed. Twenty-five kilometres on the scooter.", "Ride in", "You haven't earned anything yet, and the battery is already down a third.", "Manju rode 25 km before earning anything."] },
    shift: { skip: ["Skip work today", "The day goes by quietly. So does the money."],
      tanya: ["Eleven meetings, two of them about having fewer meetings.", "Get through them", "You answered everybody. You built nothing.", "Tanya got through a day of meetings."],
      shantha: ["Four kitchens, four sets of floors. One house has had guests.", "Clean all four", "Your back knows how many floors it was. The money is counted into your hand.", "Shantha cleaned four flats."],
      kavya: ["The café wants a week of posts by lunch. It pays a little.", "Write them", "They change every caption, then use yours.", "Kavya wrote a week of posts for a café."],
      manju: ["Lunch orders are coming in fast. If you stop, the bonus resets.", "Ride through the rush", "You hit the target. You ate nothing while carrying forty meals.", "Manju rode through the lunch rush without eating."] },
    doctor: { skip: ["Wait and see", "You tell yourself it's probably nothing."],
      tanya: ["That cough again. The clinic app has a slot in twenty minutes.", "Take the slot", "In and out. The insurance card does the rest.", "Tanya booked a slot on her phone."],
      shantha: ["The cough hasn't gone. The government clinic is cheap, and the queue is out of the door.", "Join the queue", "You're seen for four minutes after two hours on your feet.", "Shantha waited two hours to be seen for four minutes."],
      kavya: ["You've had a fever since Sunday. The college doctor only comes on Tuesdays.", "Go to the public clinic and wait", "You revise in the waiting room. It's louder than home, but only just.", "Kavya waited most of an afternoon."],
      manju: ["Your wrist has hurt since you skidded last week. Seeing someone means going offline.", "Log off and get it looked at", "It's a sprain. The orders you missed hurt more.", "Manju lost orders to get his wrist looked at."] },
    papers: { skip: ["Try another day", "The form goes back in the plastic folder."],
      tanya: ["You need a certificate from the ward office. Someone at work knows an agent.", "Pay the agent", "It arrives in an envelope. You never saw the office.", "Tanya paid an agent and never saw the office."],
      shantha: ["Without a certificate, the school won't process the form. The ward office opens at ten, and so does the queue.", "Give it the afternoon", "Counter two sent you to counter five. Counter five sent you for a photocopy. You have it now.", "Shantha gave up an afternoon to three counters."],
      kavya: ["The scholarship needs an income certificate. The website says to visit the office.", "Go and wait", "The clerk asks for your father. You explain, twice, that you can sign for yourself.", "Kavya waited, and explained herself twice."],
      manju: ["To rent a better room you need address proof. To get address proof you need a room.", "Go and argue it out", "You got a stamp. You also lost the best part of a working day.", "Manju lost the best part of a working day."] },
    skill: { skip: ["Not today", "The tab stays open. It's been open since June."],
      tanya: ["The company has paid for an AI course. The deadline is this week.", "Do two modules tonight", "You half watched it. The certificate doesn't ask which half.", "Tanya did a course her company paid for."],
      shantha: ["A woman you know is teaching tailoring in the evenings. It could be a way out of other people's kitchens.", "Go to the class", "Your first seam is crooked. You keep it anyway.", "Shantha went to a class after four shifts of cleaning."],
      kavya: ["Every internship asks for spreadsheets. The library has a computer, if you're quick.", "Teach yourself", "You learned three formulas before they turned the lights off.", "Kavya taught herself on a library computer."],
      manju: ["A friend got off the bike by learning to repair them. The class is across town.", "Go and learn", "You can strip a brake now. You did it on four hours' sleep.", "Manju crossed the city to learn a trade."] },
    pothole: { skip: ["Someone else will report it", "Everyone on the street is thinking the same thing."],
      tanya: ["The streetlight outside the gate is out. The society app has a button for it.", "Report it", "By evening there's a ticket number and a thumbs up.", "Tanya pressed a button in the society's app."],
      shantha: ["The light on your lane has been dead for a month. You'd have to go to the office and ask someone to write it down.", "Go and say so", "They wrote it in a register. You asked them to read it back to you.", "Shantha went in person and asked them to write it down."],
      kavya: ["There's a pothole outside college that everyone has stopped seeing.", "File it on the laptop, if you can get it", "Your brother wanted the laptop. The complaint took nine screens.", "Kavya filled in nine screens on a shared laptop."],
      manju: ["You know every pothole between here and Koramangala. One of them nearly had you yesterday.", "Report it properly", "You were late for a pickup because you stopped. You'd do it again.", "Manju stopped riding to report it, and paid for the delay."] },
    rent: { skip: ["Ask for a few more days", "The owner says yes in the voice that means no."],
      tanya: ["Rent is due. It leaves your account by itself.", "Let it go through", "You see the message between two other messages.", "Tanya's rent left her account by itself."],
      shantha: ["The owner comes for the rent himself, in the evening, when he knows you're home.", "Count it out", "He counts it again in front of you.", "Shantha counted it out, and he counted it again."],
      kavya: ["Your father is short this month. He doesn't say so.", "Put in your share", "He folds it without looking up. You both pretend it's normal.", "Kavya quietly covered part of her family's rent."],
      manju: ["Four of you split the room. It's due tonight.", "Pay your part", "That's today's lunch rush, gone.", "Manju handed over a day's earnings."] },
    family: { skip: ["Call tomorrow", "You said that yesterday."],
      tanya: ["Two missed calls from your parents in Pune.", "Call them back", "Your mother says they're fine. She says it the way you say it.", "Tanya called her parents after work."],
      shantha: ["Your mother in Kolar waits by the phone on this day every week.", "Ring her", "She asks if you've eaten. You say yes.", "Shantha told her mother she'd eaten."],
      kavya: ["Your mother is in the next room, home from her shift.", "Sit with her for a bit", "She falls asleep mid-sentence. You turn the light off.", "Kavya's family was in the next room."],
      manju: ["Your father in Tumakuru thinks you have an office job.", "Call him", "He asks about the office. You say it's busy.", "Manju told his father the office was busy."] },
    safe: { skip: ["Stay where you are until morning", "It's a long night in a plastic chair."],
      tanya: ["It's late, and there are no lights on the service road.", "Take a cab", "You share the ride details with your husband. You do it without thinking.", "Tanya took a cab."],
      shantha: ["The last house kept you late. The lane home is dark and it isn't empty.", "Walk it, quickly", "You hold your keys in your fist the whole way.", "Shantha walked home with her keys in her fist."],
      kavya: ["The bus leaves you at the main road. The last stretch has no working light.", "Walk it, on the phone to nobody", "You talk out loud about your day until you reach the door.", "Kavya pretended to be on the phone."],
      manju: ["One more order would make the bonus. It's an area riders warn each other about.", "Finish it, then head home", "Nothing happened. You still checked the mirror all the way back.", "Manju rode home checking his mirror."] },
    rest: { skip: ["Stay up", "There's always one more thing."],
      tanya: ["There's a call at eleven that you could decline.", "Decline it and sleep", "Seven hours. The world didn't end.", "Tanya declined a call and slept."],
      shantha: ["If you sleep now, the uniforms won't be washed for morning.", "Sleep anyway", "You sleep seven hours for the first time this week.", "Shantha slept, and left the washing."],
      kavya: ["Four people in one room. Someone's phone is playing a serial.", "Put a pillow over your head", "You sleep. You dream about the form.", "Kavya slept in a room shared by four."],
      manju: ["Late-night orders pay better. Your eyes are closing.", "Log off and sleep", "The app sends a message asking where you've gone.", "Manju logged off and lost the late-night orders."] },
    dayoff: { skip: ["Set the alarm as usual", "Tomorrow will look a lot like today."],
      tanya: ["You have eleven days of leave saved up. It's a busy quarter.", "Take tomorrow off", "Your manager says \"of course\" and puts a full stop after it.", "Tanya used paid leave, and worried how it looked."],
      shantha: ["You could rest tomorrow. Nobody pays you for a day you don't come.", "Take it, and lose the pay", "One house is kind about it. One house asks if your sister is free.", "Shantha lost a day's pay to take a day off."],
      kavya: ["You could miss college tomorrow. You're close to the attendance limit.", "Stay home", "You sleep in. You also do the maths on how many classes are left.", "Kavya missed class and counted what she had left."],
      manju: ["Nobody has to approve your day off. Nobody has to pay for it either.", "Stay offline tomorrow", "Your rating drops while you sleep.", "Manju took a day off and earned nothing."] }
  },
  // Four moments need another person
  need: {
    delivery: { with: "manju", skip: "Do without it",
      tanya: "Your daughter's medicine is at a pharmacy eight kilometres away. You're in meetings until six.", shantha: "You've left your phone at the second house, and you're already at the fourth.", kavya: "Your project printout is at a shop across town, and it's due today.",
      manju: "You're stuck outside a tech park with three other riders, waiting for orders." },
    household: { with: "shantha", skip: "Leave it",
      tanya: "Guests are landing tonight and the house looks like your week.", kavya: "Your mother is unwell, and there's a family to cook for before class.", manju: "Four men, one room, and the owner is inspecting today.",
      shantha: "At the society gate, you fall in beside another woman on her way to work." },
    form: { with: "kavya", skip: "Close the page",
      tanya: "The school admission portal rejects your photo for the sixth time. You manage engineers for a living.", shantha: "The ration card has to be updated online. The page is in English and it keeps timing out.", manju: "The insurance claim for your accident is a website with fourteen boxes.",
      kavya: "A classmate drops into the next seat and sighs at the same form you're looking at." },
    referral: { with: "tanya", skip: "Let it go",
      shantha: "Your nephew has finished his diploma. He's sent forty applications and heard nothing.", kavya: "The internship form has one box you can't fill in: \"Referred by\".", manju: "The app has blocked your account by mistake. The help page talks to itself.",
      tanya: "You run into someone you used to work with, in the lift." }
  },
  offer: { tanya: "She's walking to a meeting. She has about a minute.", shantha: "She's between two houses, with her bag still on her shoulder.", kavya: "She's on the college steps with a borrowed laptop.", manju: "He's outside a restaurant, waiting on an order." },
  lines: {
    tanya: { no: ["\"I'd love to, but this week is impossible.\" She's already looking at her phone.", "\"I'm so sorry, I really can't today.\" She means it. She still walks away."], yes: ["\"Send me the details.\" She does it from the lift, before the doors open.", "\"Happy to. It's two minutes for me.\" It is. It would have been two weeks for you."] },
    shantha: { no: ["\"I have two more houses. If I'm late, they cut it.\"", "\"For that much, I can't. My feet are finished.\""], yes: ["\"Give me an hour.\" She puts her bag down and starts.", "\"All right. But I have to be gone by four.\" She's done by half past three."] },
    kavya: { no: ["\"I've got class in five minutes, I'm sorry.\"", "\"My brother needs the laptop back by two. I can't.\""], yes: ["\"Show me.\" She has it done before you finish explaining.", "\"These pages are built to make you give up,\" she says, and doesn't."] },
    manju: { no: ["\"If I leave this order they'll mark me down. Sorry.\"", "\"That side of town, for that? I'd lose money getting there.\""], yes: ["\"Fifteen minutes,\" he says. It takes him twelve.", "He doesn't switch his engine off. \"Where to?\""] }
  },
  tips: [["t", "A short cut they've found"], ["m", "Someone who's paying"], ["s", "A place to avoid"]],
  tipDone: "You swap what you know. Nobody writes this kind of thing down.",
  asked: {
    tanya: [["kavya", "Kavya, a student you've never met, messages you: \"I'm applying to your company. Would you refer me?\"", "You fill in the form from your desk. It's the first thing today that felt useful."], ["manju", "The rider at your gate, Manju, asks if you know anyone at the app company. His account is blocked.", "You forward it to a friend. It's fixed in an hour. He'd been trying for nine days."]],
    shantha: [["tanya", "Tanya calls. Her cook hasn't come, and there are guests at eight. \"Could you? Please?\"", "You go. She thanks you three times. Your own dinner is late."], ["manju", "Manju from the next lane has an inspection tomorrow. Four men have never cleaned a room.", "You show them where dust lives. They're quiet about it."]],
    kavya: [["shantha", "Shantha, who cleans near your college, holds out her phone. The ration card page is in English.", "You do it together, so next time she can. She makes you take a banana."], ["tanya", "Tanya, who you met at a college talk, can't get past a school portal. \"You're good with these, aren't you?\"", "It takes you six minutes. She says you should be charging for this."]],
    manju: [["shantha", "Shantha has left her phone at a house across the ring road. She can't work without it.", "You find it on a kitchen shelf. She checks it's really hers, then laughs."], ["tanya", "Tanya's daughter needs medicine, and Tanya is stuck in meetings. It's raining.", "You hand it over at the door. She's on a call. She mouths \"thank you\"."]]
  },
  askedNo: "You say you can't. It's true, and you think about it for the next hour.",
  haggle: ["\"All right, two.\" They'd clearly expected to be asked.", "\"I can't do that much.\" They go to find someone else."],
  ends: {
    tanya: "You bought your way past some of today. Think about who sold you the time.", shantha: "Four homes are clean tonight. None of them will know what your own day was like.",
    kavya: "You did a lot for free today. Some people call that experience.", manju: "The city got its dinner. You know exactly how."
  }
};
if (typeof module !== "undefined") module.exports = TALES;
