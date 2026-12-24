# -*- coding: utf-8 -*-
# A Day in Bengaluru v3: goals, 8 tasks each, two ways, trades. Meters: t m e s.
# Deltas: negative = you pay, positive = you gain. "with" = that way needs another persona.
RULES = dict(rounds=4, actions=2, round_names=["Morning", "Midday", "Evening", "Night"],
             time_back=0, energy_back=0, back_rounds=[],   # no automatic top-ups: recovery comes from tasks and trades
             life_rounds=[2, 3], policy_after=2, tanya_calls=[2, 3], loans=1, loan_gives=3, loan_cost=1,
             cap=10, money_cap=None)          # Money has no cap

# help prices: what the asker pays, what it costs the helper
HELP = {
 "delivery":  dict(by="manju",   price={"m": 1}, cost={"e": 1}, label="Deliver food or a parcel"),
 "household": dict(by="shantha", price={"m": 2}, cost={"e": 1}, label="Household help or a school pick-up"),
 "form":      dict(by="kavya",   price={"m": 1}, cost={"t": 1}, label="Fill in an online form"),
 "referral":  dict(by="tanya",   price={},       cost={"t": 1}, label="Write a referral"),
 "sign":      dict(by="any",     price={},       cost={},       label="Sign an appeal"),
}

P = {
 "tanya": dict(name="Tanya", type="IT professional", start=dict(t=2, m=12, e=5, s=7),
   trades=[("Buy time: a cab or paid help", {"m": -2, "t": 1}), ("Order in or delegate", {"m": -1, "e": 1})],
   tasks=[
    dict(id="reach", name="Reach work", goal=True, rounds=[1], ways=[
       ("Drive in through traffic", {"t": -1, "m": -1}, "Sat in Silk Board traffic on three calls."),
       ("Work from home and miss the review", {"s": -1}, "Stayed home and missed the review. My manager noticed.")]),
    dict(id="pickup", name="Pick up her daughter by 7", goal=True, rounds=[3], ways=[
       ("Leave work early", {"t": -2}, "Walked out of a meeting at 6:15 to make the pick-up."),
       ("Pay a Shantha to pick her up", {}, "Paid Shantha to fetch her. Felt guilty all evening.", "household")]),
    dict(id="parents", name="Call her parents in Pune", goal=True, rounds=[3, 4], ways=[
       ("A proper call", {"t": -1, "e": -1}, "Called Amma. She sounded tired."),
       ("Pay for a nurse to visit them", {"m": -2}, "Paid for a nurse to check on Appa instead of calling.")]),
    dict(id="gym", name="Get to the gym", stretch=True, ways=[
       ("Go after work", {"t": -2, "e": -2}, "Made it to the gym for the first time in a month."),
       ("A trainer comes home", {"m": -4, "t": -1}, "Paid a trainer to come home at 9 pm.")]),
    dict(id="eat", name="Eat a proper meal", ways=[
       ("Cook at home", {"t": -1, "e": 2}, "Cooked dal and rice between calls."),
       ("Order in from a Manju", {"e": 2}, "Ordered in. A rider brought it up seven floors.", "delivery")]),
    dict(id="rest", name="Sleep before midnight", rounds=[4], ways=[
       ("Close the laptop at 10", {"t": -1, "e": 3}, "Closed the laptop at 10 and slept."),
       ("A power nap between calls", {"e": 1}, "Napped for twenty minutes between calls.")]),
    dict(id="work", name="Ship the release", ways=[
       ("Stay late and see it through", {"t": -1, "e": -1, "s": 1}, "Stayed late. The release went out clean."),
       ("Hand it to the team", {"s": -1, "t": 1}, "Handed the release to the team and hoped.")]),
    dict(id="help", name="Get help at home for the week", ways=[
       ("Hire a Shantha", {"t": 1, "e": 1}, "Hired Shantha for the week. The house runs again.", "household"),
       ("Book a cleaner on an app", {"m": -3, "t": 1, "e": 1}, "Booked an app cleaner. A stranger in the house.")]),
   ]),
 "shantha": dict(name="Shantha", type="Domestic worker", start=dict(t=3, m=2, e=6, s=4),
   trades=[("Take on an extra house", {"e": -2, "m": 1}), ("Eat out or take an auto", {"m": -2, "e": 1})],
   tasks=[
    dict(id="house1", name="Work at the first house", goal=True, rounds=[1], ways=[
       ("Cook and clean properly", {"e": -2, "m": 2}, "Cooked for six and mopped three floors before 9."),
       ("A quick clean", {"e": -1, "m": 1, "s": -1}, "Did a quick clean. Madam noticed the corners.")]),
    dict(id="house2", name="Work at the second house", goal=True, rounds=[2], ways=[
       ("Cook and clean properly", {"e": -2, "m": 2}, "Second house, same again."),
       ("A quick clean", {"e": -1, "m": 1, "s": -1}, "Rushed the second house. They may let me go.")]),
    dict(id="water", name="Fetch water", goal=True, rounds=[1, 2], ways=[
       ("Wait at the tap", {"t": -2, "e": -1}, "Waited an hour at the tap with four pots."),
       ("Buy cans", {"m": -1}, "Bought water cans. That was the bus money.")]),
    dict(id="home", name="Get home safely", goal=True, rounds=[4], ways=[
       ("Walk the dark lane", {"s": -1}, "Walked home past the broken streetlight."),
       ("Share an auto", {"m": -1}, "Shared an auto home with two other women.")]),
    dict(id="ration", name="Get the ration card corrected", stretch=True, ways=[
       ("Queue at the ward office", {"t": -3}, "Spent the afternoon in the ward office queue."),
       ("Pay an agent", {"m": -2, "t": -1}, "Paid an agent to get it moving.")]),
    dict(id="eat", name="Eat a proper meal", ways=[
       ("Cook at home", {"t": -1, "e": 2}, "Cooked ragi mudde for everyone."),
       ("Street food", {"m": -1, "e": 2}, "Ate idli at the cart near the society.")]),
    dict(id="rest", name="Rest", ways=[
       ("Sleep early", {"t": -1, "e": 2}, "Slept early. The room was noisy."),
       ("Sit with the neighbours", {"t": -1, "e": 1, "s": 1}, "Sat with the neighbours. They'll watch the kids tomorrow.")]),
    dict(id="welfare", name="Register for a welfare card", ways=[
       ("Ask a Kavya to fill it online", {"s": 2}, "Kavya filled the form on her phone in ten minutes.", "form"),
       ("Queue at the ward office", {"t": -3, "s": 2}, "Queued three hours for a form I couldn't read.")]),
   ]),
 "kavya": dict(name="Kavya", type="Student", start=dict(t=4, m=2, e=6, s=5),
   trades=[("Freelance late at night", {"t": -2, "e": -1, "m": 1}), ("Take an auto, not the dark road", {"m": -1, "s": 1})],
   tasks=[
    dict(id="reach", name="Reach college", goal=True, rounds=[1], ways=[
       ("Bus and a walk", {"t": -1, "e": -1}, "Stood for 50 minutes on the bus."),
       ("An auto", {"m": -1}, "Took an auto. That was lunch.")]),
    dict(id="form", name="Submit the internship form", goal=True, ways=[
       ("With a Tanya's referral", {"t": -1}, "Tanya wrote my referral in five minutes.", "referral"),
       ("Apply cold", {"t": -3, "e": -1}, "Applied cold. The form wanted a referral anyway.")]),
    dict(id="home", name="Get home safely", goal=True, rounds=[4], ways=[
       ("Walk the unlit road", {"s": -1}, "Walked the last stretch with my phone torch on."),
       ("An auto", {"m": -2}, "Took an auto home. Appa asked why I was late.")]),
    dict(id="skill", name="Finish the online course", stretch=True, ways=[
       ("Study late", {"t": -3, "e": -1}, "Finished the course module at 1 am."),
       ("A paid workshop", {"m": -2, "t": -1}, "Paid for the weekend workshop.")]),
    dict(id="eat", name="Eat a proper meal", ways=[
       ("Eat at home", {"t": -1, "e": 2}, "Amma kept rice for me."),
       ("Order from a Manju", {"m": -1, "e": 2}, "Ordered in while studying. Felt rich.", "delivery")]),
    dict(id="rest", name="Rest", ways=[
       ("Sleep on time", {"t": -1, "e": 2}, "Slept by eleven for once."),
       ("Nap on the bus", {"e": 1}, "Dozed on the bus home.")]),
    dict(id="work", name="Work at the café", rounds=[2, 3], ways=[
       ("A full shift", {"t": -2, "e": -1, "m": 2}, "Four hours at the café counter."),
       ("Post from home", {"t": -1, "m": 1}, "Did the café's posts from home.")]),
    dict(id="fee", name="Pay the exam fee", duty=dict(s=-2), ways=[
       ("Pay it", {"m": -2}, "Paid the exam fee. Nothing left."),
       ("Ask someone to chip in", {"m": -1}, "Someone chipped in half. I'll pay them back.", "chip")]),
   ]),
 "manju": dict(name="Manju", type="Gig worker", start=dict(t=4, m=3, e=7, s=3),
   trades=[("Take risky late orders", {"s": -1, "m": 2}), ("A dhaba meal and a shaded stop", {"m": -1, "e": 1})],
   tasks=[
    dict(id="reach", name="Reach the rider hub", goal=True, rounds=[1], ways=[
       ("Ride 25 km fast", {"e": -1, "s": -1}, "Rode 25 km in 40 minutes, weaving through Hosur Road."),
       ("The long, safe route", {"t": -1, "e": -1}, "Took the long way. Lost the first orders.")]),
    dict(id="shift1", name="Work the lunch rush", goal=True, rounds=[2], ways=[
       ("Stack orders", {"e": -2, "m": 3}, "Stacked five orders and hit the lunch incentive."),
       ("Take it easy", {"e": -1, "m": 1}, "Took fewer orders. Missed the incentive.")]),
    dict(id="shift2", name="Work the dinner rush", goal=True, rounds=[3], ways=[
       ("Stack orders", {"e": -2, "m": 3}, "Dinner rush. Three apps at once."),
       ("Take it easy", {"e": -1, "m": 1}, "Slowed down. The app noticed.")]),
    dict(id="rest", name="Sleep 7 hours", goal=True, rounds=[4], ways=[
       ("Sleep in the shared room", {"t": -2, "e": 3}, "Slept seven hours for the first time this week."),
       ("Sleep at the hub between orders", {"t": -1, "e": 1, "s": -1}, "Slept on the scooter seat at the hub.")]),
    dict(id="doctor", name="See a doctor about his back", stretch=True, ways=[
       ("Government clinic queue", {"t": -3}, "Waited three hours at the government clinic."),
       ("A private clinic", {"m": -4}, "Paid a private clinic. A whole day's orders.")]),
    dict(id="eat", name="Eat a proper meal", ways=[
       ("A dhaba thali", {"m": -1, "e": 2}, "Ate a thali at the dhaba near the hub."),
       ("Biscuits at a red light", {"e": 1}, "Biscuits at a red light. That was lunch.")]),
    dict(id="battery", name="Swap the battery", duty=dict(s=-1), ways=[
       ("Pay at the swap station", {"m": -1}, "Swapped the battery. The morning's tips, gone."),
       ("Wait for a charge", {"t": -2}, "Waited two hours for a charged battery.")]),
    dict(id="appeal", name="Appeal a blocked ID", duty=dict(m=-2), ways=[
       ("Get two people to sign", {"s": 1}, "Two strangers signed my appeal. ID back.", "sign2"),
       ("Pay the hub agent", {"m": -2}, "Paid the hub agent to 'sort it'.")]),
   ]),
}
ORDER = ["tanya", "shantha", "kavya", "manju"]
