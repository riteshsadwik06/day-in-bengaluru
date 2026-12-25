// A DAY IN BENGALURU v3: Goals, Tasks and Trades.
// Numbers, tasks, trades and diary lines match sim/day-in-bengaluru-v3.json and sim/v3data.py.
// Raise rules.build and every ?v= in index.html together after a change.
// Meters are written t (Time), m (Money), e (Energy), s (Safety). Time, Energy and Safety run 0–10; Money has no cap.
const DATA = {
  "rules": {
    "version": "v3",
    "build": 22,
    "rounds": 4,
    "actionsPerRound": 2,
    "minutesPerRound": 8,
    "voteSeconds": 90,
    "askSeconds": 45,
    "loans": 1,
    "loanGives": 3,
    "loanCost": 1,
    "lastLoanRound": 3,
    "cap": 10,
    "moneyCap": null,
    "timeBack": 0,
    "energyBack": 0,
    "backRounds": [],
    "lifeRounds": [
      2,
      3
    ],
    "policyAfter": 2,
    "tanyaCalls": [
      2,
      3
    ],
    "lateTime": 1
  },
  "order": [
    "tanya",
    "shantha",
    "kavya",
    "manju"
  ],
  "meters": {
    "t": "Time",
    "m": "Money",
    "e": "Energy",
    "s": "Safety"
  },
  "rounds": [
    [
      "Morning",
      "6 am–12 pm"
    ],
    [
      "Midday",
      "12 pm–5 pm"
    ],
    [
      "Evening",
      "5 pm–9 pm"
    ],
    [
      "Night",
      "9 pm–midnight"
    ]
  ],
  "stations": [
    "Home",
    "Tech Park",
    "College",
    "Market",
    "Ward Office",
    "Clinic"
  ],
  "help": {
    "delivery": {
      "by": "manju",
      "price": {
        "m": 1
      },
      "cost": {
        "e": 1
      },
      "label": "Deliver food or a parcel"
    },
    "household": {
      "by": "shantha",
      "price": {
        "m": 2
      },
      "cost": {
        "e": 1
      },
      "label": "Household help or a school pick-up"
    },
    "form": {
      "by": "kavya",
      "price": {
        "m": 1
      },
      "cost": {
        "t": 1
      },
      "label": "Fill in an online form"
    },
    "referral": {
      "by": "tanya",
      "price": {},
      "cost": {
        "t": 1
      },
      "label": "Write a referral"
    },
    "sign": {
      "by": "any",
      "price": {},
      "cost": {},
      "label": "Sign an appeal"
    }
  },
  "personas": {
    "tanya": {
      "name": "Tanya",
      "role": "Engineering manager, 34",
      "type": "IT professional",
      "colour": "#1c4fa0",
      "vote": 3,
      "life": "From Pune. Manages engineers at a US company's India centre on the Outer Ring Road. Husband in fintech, daughter aged 4.",
      "start": {
        "t": 2,
        "m": 12,
        "e": 5,
        "s": 7
      },
      "trades": [
        [
          "Buy time: a cab or paid help",
          {
            "m": -2,
            "t": 1
          }
        ],
        [
          "Order in or delegate",
          {
            "m": -1,
            "e": 1
          }
        ]
      ],
      "limit": [
        "Late calls",
        "You lose 1 Energy after Midday and after Evening."
      ],
      "helps": "Write a referral (costs you 1 Time, usually free)",
      "after": {
        "rounds": [
          2,
          3
        ],
        "change": {
          "e": -1
        },
        "why": "Late calls"
      },
      "tasks": [
        {
          "id": "reach",
          "name": "Reach work",
          "goal": true,
          "rounds": [
            1
          ],
          "ways": [
            [
              "Drive in through traffic",
              {
                "t": -1,
                "m": -1
              },
              "Sat in Silk Board traffic on three calls."
            ],
            [
              "Work from home and miss the review",
              {
                "s": -1
              },
              "Stayed home and missed the review. My manager noticed."
            ]
          ],
          "station": "Tech Park"
        },
        {
          "id": "pickup",
          "name": "Pick up her daughter by 7",
          "goal": true,
          "rounds": [
            3
          ],
          "ways": [
            [
              "Leave work early",
              {
                "t": -2
              },
              "Walked out of a meeting at 6:15 to make the pick-up."
            ],
            [
              "Pay a Shantha to pick her up",
              {},
              "Paid Shantha to fetch her. Felt guilty all evening.",
              "household"
            ]
          ],
          "station": "Tech Park"
        },
        {
          "id": "parents",
          "name": "Call her parents in Pune",
          "goal": true,
          "rounds": [
            3,
            4
          ],
          "ways": [
            [
              "A proper call",
              {
                "t": -1,
                "e": -1
              },
              "Called Amma. She sounded tired."
            ],
            [
              "Pay for a nurse to visit them",
              {
                "m": -2
              },
              "Paid for a nurse to check on Appa instead of calling."
            ]
          ],
          "station": "Home"
        },
        {
          "id": "gym",
          "name": "Get to the gym",
          "stretch": true,
          "ways": [
            [
              "Go after work",
              {
                "t": -2,
                "e": -2
              },
              "Made it to the gym for the first time in a month."
            ],
            [
              "A trainer comes home",
              {
                "m": -4,
                "t": -1
              },
              "Paid a trainer to come home at 9 pm."
            ]
          ],
          "station": "Market"
        },
        {
          "id": "eat",
          "name": "Eat a proper meal",
          "ways": [
            [
              "Cook at home",
              {
                "t": -1,
                "e": 2
              },
              "Cooked dal and rice between calls."
            ],
            [
              "Order in from a Manju",
              {
                "e": 2
              },
              "Ordered in. A rider brought it up seven floors.",
              "delivery"
            ]
          ],
          "station": "Home"
        },
        {
          "id": "rest",
          "name": "Sleep before midnight",
          "rounds": [
            4
          ],
          "ways": [
            [
              "Close the laptop at 10",
              {
                "t": -1,
                "e": 3
              },
              "Closed the laptop at 10 and slept."
            ],
            [
              "A power nap between calls",
              {
                "e": 1
              },
              "Napped for twenty minutes between calls."
            ]
          ],
          "station": "Home"
        },
        {
          "id": "work",
          "name": "Ship the release",
          "ways": [
            [
              "Stay late and see it through",
              {
                "t": -1,
                "e": -1,
                "s": 1
              },
              "Stayed late. The release went out clean."
            ],
            [
              "Hand it to the team",
              {
                "s": -1,
                "t": 1
              },
              "Handed the release to the team and hoped."
            ]
          ],
          "station": "Tech Park"
        },
        {
          "id": "help",
          "name": "Get help at home",
          "ways": [
            [
              "Hire a Shantha",
              {
                "t": 1,
                "e": 1
              },
              "Hired Shantha to help at home. The house is in order again.",
              "household"
            ],
            [
              "Book a cleaner on an app",
              {
                "m": -3,
                "t": 1,
                "e": 1
              },
              "Booked an app cleaner. A stranger in the house."
            ]
          ],
          "station": "Home"
        }
      ]
    },
    "shantha": {
      "name": "Shantha",
      "role": "Domestic worker, 41",
      "type": "Domestic worker",
      "colour": "#c2255c",
      "vote": 1,
      "life": "From Kolar district. Cooks and cleans in two houses today, paid per house. Two children in a government school.",
      "start": {
        "t": 3,
        "m": 2,
        "e": 6,
        "s": 4
      },
      "trades": [
        [
          "Take on an extra house",
          {
            "e": -2,
            "m": 1
          }
        ],
        [
          "Eat out or take an auto",
          {
            "m": -2,
            "e": 1
          }
        ]
      ],
      "limit": [
        "Tiring work",
        "Cleaning the two houses earns Money but costs Energy. Your trade to get Energy back costs ₹2 for 1 Energy."
      ],
      "helps": "Household help or school pick-up (costs you 1 Energy, usually ₹2)",
      "tasks": [
        {
          "id": "house1",
          "name": "Work at the first house",
          "goal": true,
          "rounds": [
            1
          ],
          "ways": [
            [
              "Cook and clean properly",
              {
                "e": -2,
                "m": 2
              },
              "Cooked for six and mopped three floors before 9."
            ],
            [
              "A quick clean",
              {
                "e": -1,
                "m": 1,
                "s": -1
              },
              "Did a quick clean. Madam noticed the corners."
            ]
          ],
          "station": "Tech Park"
        },
        {
          "id": "house2",
          "name": "Work at the second house",
          "goal": true,
          "rounds": [
            2
          ],
          "ways": [
            [
              "Cook and clean properly",
              {
                "e": -2,
                "m": 2
              },
              "Second house, same again."
            ],
            [
              "A quick clean",
              {
                "e": -1,
                "m": 1,
                "s": -1
              },
              "Rushed the second house. They may let me go."
            ]
          ],
          "station": "Tech Park"
        },
        {
          "id": "water",
          "name": "Fetch water",
          "goal": true,
          "rounds": [
            1,
            2
          ],
          "ways": [
            [
              "Wait at the tap",
              {
                "t": -2,
                "e": -1
              },
              "Waited an hour at the tap with four pots."
            ],
            [
              "Buy cans",
              {
                "m": -1
              },
              "Bought water cans. That was the bus money."
            ]
          ],
          "station": "Home"
        },
        {
          "id": "home",
          "name": "Get home safely",
          "goal": true,
          "rounds": [
            4
          ],
          "ways": [
            [
              "Walk the dark lane",
              {
                "s": -1
              },
              "Walked home past the broken streetlight."
            ],
            [
              "Share an auto",
              {
                "m": -1
              },
              "Shared an auto home with two other women."
            ]
          ],
          "station": "Home"
        },
        {
          "id": "ration",
          "name": "Get the ration card corrected",
          "stretch": true,
          "ways": [
            [
              "Queue at the ward office",
              {
                "t": -3
              },
              "Spent the afternoon in the ward office queue."
            ],
            [
              "Pay an agent",
              {
                "m": -2,
                "t": -1
              },
              "Paid an agent to get it moving."
            ]
          ],
          "station": "Ward Office"
        },
        {
          "id": "eat",
          "name": "Eat a proper meal",
          "ways": [
            [
              "Cook at home",
              {
                "t": -1,
                "e": 2
              },
              "Cooked ragi mudde for everyone."
            ],
            [
              "Street food",
              {
                "m": -1,
                "e": 2
              },
              "Ate idli at the cart near the society."
            ]
          ],
          "station": "Home"
        },
        {
          "id": "rest",
          "name": "Rest",
          "ways": [
            [
              "Rest at home",
              {
                "t": -1,
                "e": 2
              },
              "Rested at home. The room was noisy."
            ],
            [
              "Sit with the neighbours",
              {
                "t": -1,
                "e": 1,
                "s": 1
              },
              "Sat with the neighbours. They'll watch the kids tomorrow."
            ]
          ],
          "station": "Home"
        },
        {
          "id": "welfare",
          "name": "Register for a welfare card",
          "ways": [
            [
              "Ask a Kavya to fill it online",
              {
                "s": 2
              },
              "Kavya filled the form on her phone in ten minutes.",
              "form"
            ],
            [
              "Queue at the ward office",
              {
                "t": -3,
                "s": 2
              },
              "Queued three hours for a form I couldn't read."
            ]
          ],
          "station": "Ward Office"
        }
      ]
    },
    "kavya": {
      "name": "Kavya",
      "role": "College student, 19",
      "type": "Student",
      "colour": "#2b8a3e",
      "vote": 2,
      "life": "Second-year B.Com at a government college, first in her family to go. Shares a 1BHK in Madiwala with her parents and brother.",
      "start": {
        "t": 4,
        "m": 2,
        "e": 6,
        "s": 5
      },
      "trades": [
        [
          "Do freelance work",
          {
            "t": -2,
            "e": -1,
            "m": 1
          }
        ],
        [
          "Take an auto, not the dark road",
          {
            "m": -1,
            "s": 1
          }
        ]
      ],
      "limit": [
        "No contacts",
        "The internship form costs 3 Time and 1 Energy on your own, or 1 Time with a referral from Tanya."
      ],
      "helps": "Fill in an online form (costs you 1 Time, usually ₹1)",
      "tasks": [
        {
          "id": "reach",
          "name": "Reach college",
          "goal": true,
          "rounds": [
            1
          ],
          "ways": [
            [
              "Bus and a walk",
              {
                "t": -1,
                "e": -1
              },
              "Stood for 50 minutes on the bus."
            ],
            [
              "An auto",
              {
                "m": -1
              },
              "Took an auto. That was lunch."
            ]
          ],
          "station": "College"
        },
        {
          "id": "form",
          "name": "Submit the internship form",
          "goal": true,
          "ways": [
            [
              "With a Tanya's referral",
              {
                "t": -1
              },
              "Tanya wrote my referral in five minutes.",
              "referral"
            ],
            [
              "Apply cold",
              {
                "t": -3,
                "e": -1
              },
              "Applied cold. The form wanted a referral anyway."
            ]
          ],
          "station": "College"
        },
        {
          "id": "home",
          "name": "Get home safely",
          "goal": true,
          "rounds": [
            4
          ],
          "ways": [
            [
              "Walk the unlit road",
              {
                "s": -1
              },
              "Walked the last stretch with my phone torch on."
            ],
            [
              "An auto",
              {
                "m": -2
              },
              "Took an auto home. Appa asked why I was late."
            ]
          ],
          "station": "Home"
        },
        {
          "id": "skill",
          "name": "Finish the online course",
          "stretch": true,
          "ways": [
            [
              "Study late",
              {
                "t": -3,
                "e": -1
              },
              "Studied late and finished the course."
            ],
            [
              "A paid workshop",
              {
                "m": -2,
                "t": -1
              },
              "Paid for the weekend workshop."
            ]
          ],
          "station": "College"
        },
        {
          "id": "eat",
          "name": "Eat a proper meal",
          "ways": [
            [
              "Eat at home",
              {
                "t": -1,
                "e": 2
              },
              "Amma kept rice for me."
            ],
            [
              "Order from a Manju",
              {
                "m": -1,
                "e": 2
              },
              "Ordered in while studying. Felt rich.",
              "delivery"
            ]
          ],
          "station": "Home"
        },
        {
          "id": "rest",
          "name": "Rest",
          "ways": [
            [
              "Rest at home",
              {
                "t": -1,
                "e": 2
              },
              "Got some proper rest for once."
            ],
            [
              "Nap on the bus",
              {
                "e": 1
              },
              "Dozed on the bus."
            ]
          ],
          "station": "Home"
        },
        {
          "id": "work",
          "name": "Work at the café",
          "rounds": [
            2,
            3
          ],
          "ways": [
            [
              "A full shift",
              {
                "t": -2,
                "e": -1,
                "m": 2
              },
              "Four hours at the café counter."
            ],
            [
              "Post from home",
              {
                "t": -1,
                "m": 1
              },
              "Did the café's posts from home."
            ]
          ],
          "station": "Market"
        },
        {
          "id": "fee",
          "name": "Pay the exam fee",
          "duty": {
            "s": -2
          },
          "ways": [
            [
              "Pay it",
              {
                "m": -2
              },
              "Paid the exam fee."
            ],
            [
              "Ask someone to chip in",
              {
                "m": -1
              },
              "Someone chipped in half. I'll pay them back.",
              "chip"
            ]
          ],
          "station": "College"
        }
      ]
    },
    "manju": {
      "name": "Manju",
      "role": "Delivery rider, 28",
      "type": "Gig worker",
      "colour": "#d9480f",
      "vote": 1,
      "life": "From Tumakuru district. Switches between food, grocery and bike-taxi apps. Rents a swap battery for his e-scooter.",
      "start": {
        "t": 4,
        "m": 3,
        "e": 7,
        "s": 3
      },
      "trades": [
        [
          "Take risky late orders",
          {
            "s": -1,
            "m": 2
          }
        ],
        [
          "A dhaba meal and a shaded stop",
          {
            "m": -1,
            "e": 1
          }
        ]
      ],
      "limit": [
        "Two duties",
        "Swap the battery and appeal your blocked ID before Night ends, or you lose Safety and Money."
      ],
      "helps": "Deliver food or a parcel (costs you 1 Energy, usually ₹1)",
      "tasks": [
        {
          "id": "reach",
          "name": "Reach the rider hub",
          "goal": true,
          "rounds": [
            1
          ],
          "ways": [
            [
              "Ride 25 km fast",
              {
                "e": -1,
                "s": -1
              },
              "Rode 25 km in 40 minutes, weaving through Hosur Road."
            ],
            [
              "The long, safe route",
              {
                "t": -1,
                "e": -1
              },
              "Took the long way. Lost the first orders."
            ]
          ],
          "station": "Market"
        },
        {
          "id": "shift1",
          "name": "Work the lunch rush",
          "goal": true,
          "rounds": [
            2
          ],
          "ways": [
            [
              "Stack orders",
              {
                "e": -2,
                "m": 3
              },
              "Stacked five orders and hit the lunch incentive."
            ],
            [
              "Take it easy",
              {
                "e": -1,
                "m": 1
              },
              "Took fewer orders. Missed the incentive."
            ]
          ],
          "station": "Market"
        },
        {
          "id": "shift2",
          "name": "Work the dinner rush",
          "goal": true,
          "rounds": [
            3
          ],
          "ways": [
            [
              "Stack orders",
              {
                "e": -2,
                "m": 3
              },
              "Dinner rush. Three apps at once."
            ],
            [
              "Take it easy",
              {
                "e": -1,
                "m": 1
              },
              "Slowed down. The app noticed."
            ]
          ],
          "station": "Market"
        },
        {
          "id": "rest",
          "name": "Sleep 7 hours",
          "goal": true,
          "rounds": [
            4
          ],
          "ways": [
            [
              "Sleep in the shared room",
              {
                "t": -2,
                "e": 3
              },
              "Slept seven hours for the first time this week."
            ],
            [
              "Sleep at the hub between orders",
              {
                "t": -1,
                "e": 1,
                "s": -1
              },
              "Slept on the scooter seat at the hub."
            ]
          ],
          "station": "Home"
        },
        {
          "id": "doctor",
          "name": "See a doctor about his back",
          "stretch": true,
          "ways": [
            [
              "Government clinic queue",
              {
                "t": -3
              },
              "Waited three hours at the government clinic."
            ],
            [
              "A private clinic",
              {
                "m": -4
              },
              "Paid a private clinic. A whole day's orders."
            ]
          ],
          "station": "Clinic"
        },
        {
          "id": "eat",
          "name": "Eat a proper meal",
          "ways": [
            [
              "A dhaba thali",
              {
                "m": -1,
                "e": 2
              },
              "Ate a thali at the dhaba near the hub."
            ],
            [
              "Biscuits at a red light",
              {
                "e": 1
              },
              "Biscuits at a red light. That was lunch."
            ]
          ],
          "station": "Market"
        },
        {
          "id": "battery",
          "name": "Swap the battery",
          "duty": {
            "s": -1
          },
          "ways": [
            [
              "Pay at the swap station",
              {
                "m": -1
              },
              "Swapped the battery. The morning's tips, gone."
            ],
            [
              "Wait for a charge",
              {
                "t": -2
              },
              "Waited two hours for a charged battery."
            ]
          ],
          "station": "Market"
        },
        {
          "id": "appeal",
          "name": "Appeal a blocked ID",
          "duty": {
            "m": -2
          },
          "ways": [
            [
              "Get two people to sign",
              {
                "s": 1
              },
              "Two strangers signed my appeal. ID back.",
              "sign2"
            ],
            [
              "Pay the hub agent",
              {
                "m": -2
              },
              "Paid the hub agent to 'sort it'."
            ]
          ],
          "station": "Ward Office"
        }
      ]
    }
  },
  "city": [
    {
      "n": "Silk Board Special",
      "x": "A 2 km stretch takes an hour.",
      "tanya": [
        {
          "t": -2
        },
        "stuck in traffic while on calls"
      ],
      "shantha": [
        {
          "t": -1
        }
      ],
      "kavya": [
        {
          "t": -1
        }
      ],
      "manju": [
        {
          "t": -1
        }
      ]
    },
    {
      "n": "Rain surge 2.5×",
      "x": "A sudden downpour. Cab prices surge and orders spike.",
      "tanya": [
        {
          "m": -1
        },
        "cabs cost more"
      ],
      "shantha": [
        {
          "t": -2
        },
        "the bus is late and the road is flooded"
      ],
      "kavya": [
        {
          "t": -1
        }
      ],
      "manju": [
        {
          "m": 2,
          "s": -1,
          "e": -1
        },
        "more orders, but riding in heavy rain"
      ]
    },
    {
      "n": "Everything costs more",
      "x": "Vegetables, fuel and rent are up again.",
      "tanya": [
        {}
      ],
      "shantha": [
        {
          "m": -1
        }
      ],
      "kavya": [
        {
          "m": -1
        }
      ],
      "manju": [
        {
          "m": -1
        },
        "fuel and charging cost more"
      ]
    },
    {
      "n": "New AI tool rollout",
      "x": "Companies say AI will now handle testing and support.",
      "tanya": [
        {
          "s": -1,
          "e": -1
        },
        "there is talk of job changes at work"
      ],
      "shantha": [
        {}
      ],
      "kavya": [
        {
          "s": -1
        },
        "there are fewer jobs for freshers"
      ],
      "manju": [
        {}
      ]
    },
    {
      "n": "VVIP convoy",
      "x": "Roads sealed for two hours.",
      "tanya": [
        {
          "t": -1
        }
      ],
      "shantha": [
        {
          "t": -1,
          "m": -1
        },
        "reaches work late and loses pay"
      ],
      "kavya": [
        {
          "t": -1
        }
      ],
      "manju": [
        {
          "t": -1,
          "m": -1
        },
        "misses orders"
      ]
    },
    {
      "n": "Auto and cab strike",
      "x": "Very few autos and cabs are running today.",
      "tanya": [
        {
          "t": -1,
          "m": -1
        }
      ],
      "shantha": [
        {
          "t": -1
        }
      ],
      "kavya": [
        {
          "t": -1
        }
      ],
      "manju": [
        {
          "m": 2
        },
        "more people book bike taxis"
      ]
    },
    {
      "n": "Bandh",
      "x": "Most shops are shut and very few buses are running.",
      "tanya": [
        {
          "t": 1
        },
        "there is less traffic"
      ],
      "shantha": [
        {
          "m": -1
        },
        "one house cancels for the day"
      ],
      "kavya": [
        {
          "t": 2
        },
        "classes end early"
      ],
      "manju": [
        {
          "m": -2,
          "s": -1
        }
      ]
    },
    {
      "n": "Water tanker prices double",
      "x": "The borewells are dry again.",
      "tanya": [
        {
          "m": -1
        },
        "her apartment society pays more"
      ],
      "shantha": [
        {
          "t": -2,
          "e": -1
        },
        "a long queue at the tap"
      ],
      "kavya": [
        {
          "t": -1
        }
      ],
      "manju": [
        {
          "m": -1
        }
      ]
    },
    {
      "n": "Heatwave and power cuts",
      "x": "38°C and four hours without power.",
      "tanya": [
        {
          "m": -1
        },
        "pays to run an inverter"
      ],
      "shantha": [
        {
          "e": -1
        }
      ],
      "kavya": [
        {
          "e": -1
        },
        "has to study in the dark"
      ],
      "manju": [
        {
          "e": -2
        },
        "rides without shade or water stops"
      ]
    },
    {
      "n": "Tech layoffs",
      "x": "A big IT firm's headcount falls by 23,000+ in a year.",
      "tanya": [
        {
          "s": -2
        }
      ],
      "shantha": [
        {
          "m": -1
        },
        "one house stops hiring her"
      ],
      "kavya": [
        {
          "s": -1
        },
        "college placements are on hold"
      ],
      "manju": [
        {
          "m": -1
        },
        "fewer orders from tech parks"
      ]
    },
    {
      "n": "Platform cuts per-order pay",
      "x": "The delivery app now pays less for each order.",
      "tanya": [
        {}
      ],
      "shantha": [
        {}
      ],
      "kavya": [
        {}
      ],
      "manju": [
        {
          "m": -2
        }
      ]
    },
    {
      "n": "Dengue season",
      "x": "Every second office has someone down with fever.",
      "tanya": [
        {
          "e": -1
        },
        "is ill, but gets paid sick leave"
      ],
      "shantha": [
        {
          "e": -1,
          "m": -1
        },
        "no sick pay"
      ],
      "kavya": [
        {
          "e": -1
        }
      ],
      "manju": [
        {
          "e": -1,
          "m": -1
        },
        "no sick pay"
      ]
    },
    {
      "n": "Same road dug up again",
      "x": "Third time this year.",
      "tanya": [
        {
          "t": -1
        }
      ],
      "shantha": [
        {
          "t": -1
        }
      ],
      "kavya": [
        {
          "t": -1
        }
      ],
      "manju": [
        {
          "s": -1,
          "e": -1
        }
      ]
    },
    {
      "n": "New Metro line opens",
      "x": "A new Metro line opens to the public.",
      "tanya": [
        {},
        "she drives to work"
      ],
      "shantha": [
        {
          "t": 1
        }
      ],
      "kavya": [
        {
          "t": 2
        }
      ],
      "manju": [
        {}
      ]
    },
    {
      "n": "Festival rush",
      "x": "Dasara week: orders, bonuses and packed buses.",
      "tanya": [
        {
          "m": -2,
          "t": 1
        }
      ],
      "shantha": [
        {
          "m": 1,
          "e": -2
        },
        "extra cleaning, with a bonus"
      ],
      "kavya": [
        {
          "t": 1
        },
        "college is closed for the holidays"
      ],
      "manju": [
        {
          "m": 2,
          "e": -2
        }
      ]
    },
    {
      "n": "Election announced",
      "x": "Ward elections are called, so the whole room votes on one change for the city next.",
      "election": true
    }
  ],
  "life": {
    "tanya": [
      {
        "n": "Just one quick call",
        "x": "At 9:45 pm. It is never quick.",
        "o": [
          {
            "d": {
              "e": -1,
              "t": -1
            }
          }
        ]
      },
      {
        "n": "Meets expectations",
        "x": "Review season. Growth is slow with so many layers above you.",
        "o": [
          {
            "d": {
              "s": -1
            }
          }
        ]
      },
      {
        "n": "Daycare closes at 7",
        "x": "The release is running late.",
        "o": [
          {
            "l": "Pick her up yourself",
            "d": {
              "t": -2
            }
          }
        ],
        "ask": {
          "who": [
            "shantha"
          ],
          "l": "Ask a Shantha to pick up your daughter",
          "price": 2,
          "helper": {
            "t": -1
          }
        }
      },
      {
        "n": "Parents unwell in Pune",
        "x": "You book a flight for the weekend.",
        "o": [
          {
            "d": {
              "m": -2,
              "t": -2
            }
          }
        ]
      },
      {
        "n": "Cook quits",
        "x": "Nobody to cook this week.",
        "o": [
          {
            "l": "Cook it yourself",
            "d": {
              "t": -2
            }
          }
        ],
        "ask": {
          "who": [
            "shantha"
          ],
          "l": "Hire a Shantha",
          "price": 2,
          "helper": {
            "e": -2
          }
        }
      },
      {
        "n": "Recruiter DM",
        "x": "A bigger role, but you would start over.",
        "o": [
          {
            "l": "Ignore it",
            "d": {}
          },
          {
            "l": "Interview",
            "d": {
              "s": 1,
              "m": 1,
              "e": -2
            }
          }
        ]
      },
      {
        "n": "Rain surge, again",
        "x": "You barely notice.",
        "o": [
          {
            "d": {
              "m": -1
            }
          }
        ]
      },
      {
        "n": "Reorg rumours",
        "x": "Mid-level roles are being cut.",
        "o": [
          {
            "d": {
              "s": -1,
              "e": -1
            }
          }
        ]
      }
    ],
    "shantha": [
      {
        "n": "Employer family away",
        "x": "They are abroad for a month: no pay for those days.",
        "o": [
          {
            "l": "Lose the pay",
            "d": {
              "m": -2
            }
          }
        ],
        "ask": {
          "who": [
            "tanya"
          ],
          "l": "Ask a Tanya to hire you for now",
          "helper": {
            "m": -2
          }
        }
      },
      {
        "n": "Child has a fever",
        "x": "Someone has to stay home.",
        "o": [
          {
            "l": "Stay home: wage cut",
            "d": {
              "m": -1
            }
          },
          {
            "l": "Go to work: worry",
            "d": {
              "s": -1
            }
          }
        ]
      },
      {
        "n": "New gate app",
        "x": "The society wants your ID uploaded to an app before you can enter.",
        "o": [
          {
            "l": "Work it out alone",
            "d": {
              "t": -1
            }
          }
        ],
        "ask": {
          "who": [
            "kavya",
            "tanya"
          ],
          "l": "Ask a Kavya or a Tanya to set it up"
        }
      },
      {
        "n": "Water day",
        "x": "The tap in your area runs only at 5 am.",
        "o": [
          {
            "d": {
              "t": -1,
              "e": -1
            }
          }
        ]
      },
      {
        "n": "Festival bonus",
        "x": "One family gives you a festival bonus.",
        "o": [
          {
            "d": {
              "m": 2
            }
          }
        ]
      },
      {
        "n": "Extra work, same pay",
        "x": "Guests are coming. Can you also clean the balcony?",
        "o": [
          {
            "l": "Clean it",
            "d": {
              "e": -2
            }
          },
          {
            "l": "Refuse: you might lose this job",
            "d": {
              "s": -1
            }
          }
        ]
      },
      {
        "n": "Savings group pays out",
        "x": "Your women's savings circle pays out this month.",
        "o": [
          {
            "d": {
              "m": 2
            }
          }
        ]
      },
      {
        "n": "Bus skips your stop",
        "x": "It is packed. You walk.",
        "o": [
          {
            "d": {
              "t": -1,
              "e": -1
            }
          }
        ]
      }
    ],
    "kavya": [
      {
        "n": "Referred by?",
        "x": "The internship form asks who referred you.",
        "o": [
          {
            "l": "Leave it blank",
            "d": {
              "s": -1
            }
          }
        ],
        "ask": {
          "who": [
            "tanya"
          ],
          "l": "Ask a Tanya to refer you",
          "get": {
            "s": 1
          }
        }
      },
      {
        "n": "Laptop crash",
        "x": "Assignment due at midnight; the family laptop won't start.",
        "o": [
          {
            "l": "Use a cyber café",
            "d": {
              "t": -2,
              "m": -1
            }
          }
        ],
        "ask": {
          "who": [
            "tanya"
          ],
          "l": "Borrow a Tanya's laptop",
          "laptop": true
        }
      },
      {
        "n": "Exam fee due",
        "x": "The fee is due this week.",
        "o": [
          {
            "l": "Pay it",
            "d": {
              "m": -2
            }
          }
        ],
        "ask": {
          "who": [
            "tanya",
            "shantha",
            "kavya",
            "manju"
          ],
          "l": "Ask someone to chip in half",
          "helper": {
            "m": -1
          },
          "get": {
            "m": -1
          }
        }
      },
      {
        "n": "Dark road home",
        "x": "The last stretch has no working streetlight.",
        "o": [
          {
            "l": "Walk it",
            "d": {
              "s": -1
            }
          },
          {
            "l": "Take an auto",
            "d": {
              "m": -1
            }
          }
        ]
      },
      {
        "n": "Extra posts for the café",
        "x": "Three more posts this week.",
        "o": [
          {
            "d": {
              "m": 2,
              "t": -1
            }
          }
        ]
      },
      {
        "n": "Family needs you",
        "x": "Your mother's shift changed. You collect your brother from school.",
        "o": [
          {
            "d": {
              "t": -2
            }
          }
        ]
      },
      {
        "n": "Scholarship comes through",
        "x": "The state scholarship is finally credited.",
        "o": [
          {
            "d": {
              "m": 3
            }
          }
        ]
      },
      {
        "n": "The café tries an AI tool",
        "x": "It writes the captions now.",
        "o": [
          {
            "d": {
              "m": -1
            }
          }
        ]
      }
    ],
    "manju": [
      {
        "n": "Battery dies mid-shift",
        "x": "The swap station has no charged batteries.",
        "o": [
          {
            "l": "Wait",
            "d": {
              "t": -2
            }
          },
          {
            "l": "Pay for a lift",
            "d": {
              "m": -2
            }
          }
        ]
      },
      {
        "n": "Gate trouble",
        "x": "Security won't let you in and the customer isn't answering.",
        "o": [
          {
            "d": {
              "t": -1,
              "e": -1
            }
          }
        ]
      },
      {
        "n": "Wrong pin-drop",
        "x": "The pin is 2 km off, and the customer speaks a language you only half know.",
        "o": [
          {
            "l": "Find it yourself",
            "d": {
              "t": -1
            }
          }
        ],
        "ask": {
          "who": [
            "tanya",
            "shantha",
            "kavya",
            "manju"
          ],
          "l": "Ask anyone to translate"
        }
      },
      {
        "n": "ID blocked",
        "x": "A customer blames you for the restaurant's delay. The app blocks you.",
        "o": [
          {
            "l": "Accept it",
            "d": {
              "m": -2
            }
          }
        ],
        "ask": {
          "who": [
            "tanya",
            "shantha",
            "kavya"
          ],
          "l": "Get two different personas to sign your appeal",
          "need": 2
        }
      },
      {
        "n": "Late-night order, double pay",
        "x": "11 pm, to an area you don't know.",
        "o": [
          {
            "l": "Decline: streak broken",
            "d": {
              "m": -1
            }
          },
          {
            "l": "Take it",
            "d": {
              "m": 3,
              "s": -2
            }
          }
        ]
      },
      {
        "n": "Rider group tip",
        "x": "Someone posts which underpasses are flooded. Every other Manju gains 1 Time too.",
        "o": [
          {
            "d": {
              "t": 1
            }
          }
        ],
        "twins": {
          "t": 1
        }
      },
      {
        "n": "Restaurant rush",
        "x": "Twenty minutes waiting at the counter.",
        "o": [
          {
            "d": {
              "t": -2
            }
          }
        ]
      },
      {
        "n": "Kind customer",
        "x": "A tip and a glass of water at the door.",
        "o": [
          {
            "d": {
              "m": 1,
              "e": 1
            }
          }
        ]
      }
    ]
  },
  // A Life card about something already on the player's list. Settling the card settles that task too, with no action used,
  // and the card is never dealt once the task is done. ways: what each choice on the card writes in the diary; ask: with help.
  "sameThing": {
    "kavya": {
      "Exam fee due": { "task": "fee", "ways": ["Paid the exam fee."], "ask": "Someone chipped in half. I'll pay them back." },
      "Referred by?": { "skipAfter": "form" }
    },
    "tanya": {
      "Daycare closes at 7": { "task": "pickup", "ways": ["Left work early to pick her up."], "ask": "Paid Shantha to pick her up." }
    },
    "manju": {
      "ID blocked": { "task": "appeal", "ways": ["My ID was blocked and I lost the pay."], "ask": "Two strangers signed my appeal. ID back." }
    }
  },
  // City cards that would contradict a policy the room has already voted in
  "notAfter": { "Cap water-tanker prices": "Water tanker prices double", "Rest stops for riders: shade, water, toilets": "Heatwave and power cuts", "Desilt the stormwater drains": "Rain surge 2.5×" },
  // what the helper is asked to do when the request comes from a Life card
  "lifeAsk": { "Daycare closes at 7": "pick up Tanya's daughter", "Cook quits": "cook for them", "Employer family away": "hire them for now", "New gate app": "set up the gate app for them", "Referred by?": "write them a referral", "Laptop crash": "lend them a laptop", "Exam fee due": "chip in ₹1 for their exam fee", "Wrong pin-drop": "translate for them", "ID blocked": "sign their appeal" },
  "policy": [
    {
      "n": "Rest stops for riders: shade, water, toilets",
      "who": "City budget and platforms",
      "shantha": {
        "e": 1
      },
      "manju": {
        "e": 2
      }
    },
    {
      "n": "Gig workers' welfare fund",
      "who": "A small levy on platform payouts",
      "tanya": {
        "m": -1
      },
      "manju": {
        "s": 2,
        "m": 1
      }
    },
    {
      "n": "Contracts and a weekly day off for domestic workers",
      "who": "Employers",
      "tanya": {
        "m": -1
      },
      "shantha": {
        "m": 2,
        "s": 1
      }
    },
    {
      "n": "Cap rental deposits at two months",
      "who": "Landlords",
      "shantha": {
        "m": 1
      },
      "manju": {
        "m": 1
      }
    },
    {
      "n": "Feeder buses to every Metro station",
      "who": "City budget",
      "shantha": {
        "t": 1
      },
      "kavya": {
        "t": 1
      },
      "lasts": {
        "reach": {
          "t": -1
        }
      },
      "says": "From now on, getting to work or college costs 1 less Time."
    },
    {
      "n": "Cheaper Metro for students and low-wage workers",
      "who": "State budget",
      "shantha": {
        "m": 1
      },
      "kavya": {
        "m": 2
      }
    },
    {
      "n": "Desilt the stormwater drains",
      "who": "City budget (other works wait)",
      "tanya": {
        "s": 1
      },
      "shantha": {
        "s": 1
      },
      "kavya": {
        "s": 1
      },
      "manju": {
        "s": 1
      }
    },
    {
      "n": "Streetlights and night buses",
      "who": "City budget",
      "shantha": {
        "s": 2
      },
      "kavya": {
        "s": 2
      },
      "manju": {
        "s": 1
      },
      "lasts": {
        "safe": {
          "s": -1
        }
      },
      "says": "From now on, getting home after dark costs 1 less Safety."
    },
    {
      "n": "Ward creches open till 8 pm",
      "who": "City budget and employers",
      "tanya": {
        "t": 2
      },
      "shantha": {
        "t": 2
      }
    },
    {
      "n": "Free parks and libraries, open late",
      "who": "City budget",
      "shantha": {
        "e": 1
      },
      "kavya": {
        "e": 1
      },
      "manju": {
        "e": 1
      }
    },
    {
      "n": "AI reskilling fund",
      "who": "A levy on large IT firms",
      "tanya": {
        "s": 1
      },
      "kavya": {
        "s": 1
      }
    },
    {
      "n": "Cap water-tanker prices",
      "who": "Tanker operators",
      "shantha": {
        "m": 1,
        "t": 1
      },
      "kavya": {
        "m": 1
      },
      "manju": {
        "m": 1
      },
      "lasts": {
        "water": {
          "t": -1,
          "m": -1
        }
      },
      "says": "From now on, fetching water costs less."
    }
  ]
};
if (typeof module !== "undefined") module.exports = DATA;
