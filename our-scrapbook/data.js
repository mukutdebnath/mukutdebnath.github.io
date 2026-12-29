/**
 * US - OUR STORY TIMELINE DATA
 * -------------------------------------------------------------
 * Proposal Date / Anniversary: 1 January 2026 (1st Anniversary!)
 * Actual documented dates start from 2026-02-07.
 *
 * Layouts available per inside page:
 *  - single-photo
 *  - 2-photo-side      (best for portrait pairs)
 *  - 2-photo-vertical  (best for landscape pairs)
 *  - 2-photo-1-note
 *  - 2x2-grid
 *  - diary-entry
 *  - photobooth-strip
 *  - polaroid-stack    (tap top photo to peel & shuffle!)
 *  - ticket-stub
 */

const STORY_CONFIG = {
  coupleNames: "Chandrima & Mukut",
  pageTitle: "Our Scrapbook",
  pageSubtitle: "A collection of days we've shared, one memory at a time.",
  anniversaryDate: "2026-01-01",
  // Custom split-month calendar sheets (merges trips spanning across month boundaries!)
  customCalendarSheets: [
    {
      id: "2026-05-06",
      monthName: "May – June 2026",
      monthShort: "May–Jun '26",
      startDate: "2026-05-17",
      endDate: "2026-06-20"
    },
    {
      id: "2026-10-11",
      monthName: "Oct – Nov 2026",
      monthShort: "Oct–Nov '26",
      startDate: "2026-10-11",
      endDate: "2026-11-14"
    }
  ],
  // Optional: drop an mp3 file in our-scrapbook/audio/our-song.mp3 and set path here.
  // When empty, a gentle built-in romantic music-box melody plays on the vinyl player!
  bgMusicUrl: "",
  bgMusicTitle: "Our Anniversary Melody",

  // Wax-Sealed Envelope Intro Letter
  introLetter: {
    sealText: "1 JAN",
    to: "Madam Ji,",
    title: "Happy 1st Anniversary ❤️",
    message: "Woohoo! 🥳\n\nOne full year since the special proposal on January 1, 2026! 🥹\n\nHere is a small gift from my side, a cute digital photo scrapbook to celebrate our first year together. 🎉",
    buttonText: "Open Our Scrapbook ✨"
  },

  // Peelable Sticky Notes on the Desk (click to cycle!)
  deskNotes: [
    "\"Every date with you is a core memory...\"",
    "\"Still my favorite person to sit across a café table from ☕\"",
    "\"Reminder: You're ridiculously cute when you smile ✨\"",
    "\"Fairy lights, coffee dates & endless laughs with you ♥\"",
    "\"Thank you for making ordinary days feel unforgettable ✨\"",
    "\"Here's to a thousand more dates together ❤️\""
  ],

  // Grand Finale Year Rewind Love Letter
  finaleLetter: {
    badge: "HAPPY 1ST ANNIVERSARY • 1 JANUARY 2027",
    heading: "Here's to Us Ahead",
    body: "What an amazing year we had! And these obviously are not everything, considering the endless night video calls, games, and many more precious memories.\n\nThe younger Mukutu from just over a year ago could never believe who he has become today.\n\nLooking back at all the moments we have spent together, I really feel lucky and fortunate to have you in my life.\n\nThank you for being there. I love you a lot!",
    signOff: "Mukutu"
  }
};

const MEMORIES = [
  {
    id: "2026-02-07",
    date: "2026-02-07",

    // PAGE 0: FRONT COVER
    cover: {
      title: "Rose Day",
      subtitle: "",
      stamp: "07 FEB 2026",
      vibe: "☕ Coffee Tea & Me",
      tag: "Rose Day",
      location: "Coffee Tea & Me",
      heroPhoto: {
        src: "images/2026-02-07/PXL_20260207_142637746.jpg"
      }
    },

    // INSIDE PAGES
    pages: [
      {
        layout: "3-photo-collage",
        pageHeader: "Coffee Tea & Me • 07 Feb 2026",
        photos: [
          { src: "images/2026-02-07/PXL_20260207_140723772.jpg" },
          { src: "images/2026-02-07/PXL_20260207_140839677.jpg" },
          { src: "images/2026-02-07/PXL_20260207_141057455.jpg" }
        ],
        notePosition: "bottom-right",
        note: "The first date! 🥹\nPhoto tei dekha jaitase dunujon er cheharay lojja 😂"
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Coffee Tea & Me • 07 Feb 2026",
        photos: [
          { src: "images/2026-02-07/PXL_20260207_140456204.jpg" },
          { src: "images/2026-02-07/PXL_20260207_140950503.jpg" }
        ]
      }
    ],

    // CLOSING PAGE
    closing: {
      badge: "Rose Day 🌹",
      awardTitle: "Rose Day ☕",
      note: "P.S. Happy Rose Day! ❤️",
      sticker: "heart-sparkle"
    }
  },

  {
    id: "2026-02-08",
    date: "2026-02-08",

    // PAGE 0: FRONT COVER
    cover: {
      title: "Chocolate Day",
      subtitle: "",
      stamp: "08 FEB 2026",
      vibe: "🎡 Banijjo Mela",
      tag: "Chocolate Day",
      location: "Banijjo Mela",
      heroPhoto: {
        src: "images/2026-02-08/PXL_20260208_120538766.jpg"
      }
    },

    // INSIDE PAGES
    pages: [
      {
        layout: "2x2-grid",
        pageHeader: "Banijjo Mela • 08 Feb 2026",
        items: [
          { type: "photo", src: "images/2026-02-08/PXL_20260208_114652768.PORTRAIT.jpg" },
          { type: "photo", src: "images/2026-02-08/PXL_20260208_114943058.PORTRAIT.jpg" },
          { type: "photo", src: "images/2026-02-08/PXL_20260208_115336799.PORTRAIT.jpg" },
          { type: "photo", src: "images/2026-02-08/PXL_20260208_115443674.PORTRAIT.jpg" }
        ],
        note: "Ekdom matching poses"
      },
      {
        layout: "single-photo",
        pageHeader: "Banijjo Mela • 08 Feb 2026",
        photo: {
          src: "images/2026-02-08/PXL_20260208_114423836.jpg"
        },
        note: "Shundorest photo of the year"
      },
      {
        layout: "polaroid-stack",
        pageHeader: "Banijjo Mela • 08 Feb 2026",
        photos: [
          { src: "images/2026-02-08/PXL_20260208_120158982.jpg" },
          { src: "images/2026-02-08/PXL_20260208_121659937.NIGHT.jpg" }
        ],
        note: "Do you remember something while clicking these photos?"
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Banijjo Mela • 08 Feb 2026",
        photos: [
          { src: "images/2026-02-08/PXL_20260208_120648041.jpg" },
          { src: "images/2026-02-08/PXL_20260208_120839345.PORTRAIT.webp" }
        ]
      },
      {
        layout: "single-photo",
        pageHeader: "Banijjo Mela • 08 Feb 2026",
        photo: {
          src: "images/2026-02-08/PXL_20260208_144300596.jpg"
        }
      },
      {
        layout: "2-photo-side",
        pageHeader: "Banijjo Mela • 08 Feb 2026",
        photos: [
          { src: "images/2026-02-08/PXL_20260208_152605370.PORTRAIT.webp" },
          { src: "images/2026-02-08/PXL_20260208_153304993.PORTRAIT.jpg" }
        ],
        note: "Teddy Day & Chocolate Day celebration eksathei 🎊"
      }
    ],

    // CLOSING PAGE
    closing: {
      badge: "Chocolate Day 🍫",
      awardTitle: "Chocolate Day ✨",
      note: "P.S. Happy Chocolate Day! ❤️",
      sticker: "festive-star"
    }
  },

  {
    id: "2026-02-11",
    date: "2026-02-11",

    // PAGE 0: FRONT COVER (Vertical Selfie 3:4)
    cover: {
      title: "Promise Day",
      subtitle: "",
      stamp: "11 FEB 2026",
      vibe: "☕ Coffee Tea & Me",
      tag: "Promise Day",
      location: "Coffee Tea & Me",
      heroPhoto: {
        src: "images/2026-02-11/PXL_20260211_101125843.jpg",
        focus: "center"
      }
    },

    // INSIDE PAGES (4 inside pages = 5 total, even spreads!)
    pages: [
      {
        layout: "2-photo-side",
        pageHeader: "Coffee Tea & Me • 11 Feb 2026",
        photos: [
          { src: "images/2026-02-11/PXL_20260211_091215845.jpg" },
          { src: "images/2026-02-11/PXL_20260211_092751855.jpg" }
        ]
      },
      {
        layout: "2-photo-vertical",
        pageHeader: "Coffee Tea & Me • 11 Feb 2026",
        photos: [
          { src: "images/2026-02-11/PXL_20260211_100946010.jpg" },
          { src: "images/2026-02-11/PXL_20260211_101008627.jpg" }
        ]
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Coffee Tea & Me • 11 Feb 2026",
        photo: {
          src: "images/2026-02-11/PXL_20260211_090611541.jpg",
          focus: "center"
        }
      },
      {
        layout: "single-photo",
        pageHeader: "Coffee Tea & Me • 11 Feb 2026",
        photo: {
          src: "images/2026-02-11/Screenshot_20261127-230016~3.jpg"
        }
      }
    ],

    // CLOSING PAGE
    closing: {
      badge: "Promise Day 🤙",
      awardTitle: "Promise Day ☕",
      note: "P.S. Happy Promise Day! ❤️",
      sticker: "heart-sparkle"
    }
  },

  {
    id: "2026-02-13",
    date: "2026-02-13",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Couple Portrait)
    cover: {
      title: "Kiss Day",
      subtitle: "",
      stamp: "13 FEB 2026",
      vibe: "🍽️ The Elite",
      tag: "Kiss Day",
      location: "The Elite",
      heroPhoto: {
        src: "images/2026-02-13/PXL_20260213_110125620.jpg",
        focus: "center"
      }
    },

    // INSIDE PAGES (6 inside pages = 7 total, even spreads!)
    pages: [
      {
        layout: "single-photo",
        pageHeader: "The Elite • 13 Feb 2026",
        photo: {
          src: "images/2026-02-13/PXL_20260213_101003563.jpg"
        }
      },
      {
        layout: "single-photo",
        pageHeader: "The Elite • 13 Feb 2026",
        photo: {
          src: "images/2026-02-13/PXL_20260213_105546092.jpg"
        }
      },
      {
        layout: "single-photo",
        pageHeader: "The Elite • 13 Feb 2026",
        photo: {
          src: "images/2026-02-13/PXL_20260213_110402946.jpg"
        },
        note: "Why do I look like 🌚?"
      },
      {
        layout: "2-photo-fill-vertical",
        pageHeader: "The Elite • 13 Feb 2026",
        photos: [
          { src: "images/2026-02-13/PXL_20260213_105609347.jpg", focus: "top" },
          { src: "images/2026-02-13/1770988268402.jpg", focus: "top" }
        ]
      },
      {
        layout: "single-photo",
        pageHeader: "The Elite • 13 Feb 2026",
        photo: {
          src: "images/2026-02-13/PXL_20260213_113200520.jpg"
        }
      },
      {
        layout: "single-photo",
        pageHeader: "The Elite • 13 Feb 2026",
        photo: {
          src: "images/2026-02-13/collage.jpg"
        },
        note: "Wait, is it already Valentine's Day? 🤔",
        easterEgg: {
          href: "../v-2026/",
          text: "14·02",
          title: "14 Feb"
        }
      }
    ]
  },

  {
    id: "2026-05-28",
    date: "2026-05-28",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Shadow Photo)
    cover: {
      title: "Ice Cream & Park Date",
      subtitle: "",
      stamp: "28 MAY 2026",
      vibe: "🍨 BR & Eco Park",
      tag: "May '26",
      location: "Baskin Robbins & Eco Park",
      locations: ["Baskin Robbins", "Eco Park"],
      heroPhoto: {
        src: "images/2026-05-28/PXL_20260528_103817210.jpg",
        focus: "center"
      }
    },

    // INSIDE PAGES (8 inside pages = 9 total, even spreads!)
    pages: [
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Baskin Robbins • 28 May 2026",
        photo: {
          src: "images/2026-05-28/PXL_20260528_105758423.jpg",
          focus: "top"
        }
      },
      {
        layout: "single-photo",
        frame: "stamp",
        pageHeader: "Baskin Robbins • 28 May 2026",
        photo: {
          src: "images/2026-05-28/PXL_20260528_110319666.jpg"
        }
      },
      {
        layout: "2x2-grid",
        pageHeader: "Baskin Robbins • 28 May 2026",
        items: [
          { type: "photo", src: "images/2026-05-28/PXL_20260528_110102997.jpg" },
          { type: "photo", src: "images/2026-05-28/PXL_20260528_110151415.jpg" },
          { type: "photo", src: "images/2026-05-28/PXL_20260528_111456946.jpg" },
          { type: "photo", src: "images/2026-05-28/PXL_20260528_111514773.jpg" }
        ],
        note: "Can't get tired of these selfies!\nAlso first day unplanned white twinning"
      },
      {
        layout: "single-video",
        pageHeader: "Baskin Robbins • 28 May 2026",
        video: {
          src: "images/2026-05-28/PXL_20260528_111124015.mp4",
          poster: "images/2026-05-28/PXL_20260528_111124015.poster.jpg"
        },
        note: "This video does get a special place in the scrapbook! Digital scrapbook howar full faida uthamu ami 😎"
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Eco Park • 28 May 2026",
        photos: [
          { src: "images/2026-05-28/PXL_20260528_114758526.jpg" },
          { src: "images/2026-05-28/PXL_20260528_115203973.jpg" }
        ],
        note: "Amra ekdike takaya ki bhabtasi? 🤔"
      },
      {
        layout: "2-photo-side",
        pageHeader: "Eco Park • 28 May 2026",
        photos: [
          { src: "images/2026-05-28/PXL_20260528_120843210.PORTRAIT.jpg" },
          { src: "images/2026-05-28/PXL_20260528_125954616.jpg" }
        ],
        note: "Eibar ekjon arekjon er dike takaya bhabtasi! 😏"
      },
      {
        layout: "2-photo-side",
        pageHeader: "Eco Park • 28 May 2026",
        photos: [
          { src: "images/2026-05-28/PXL_20260528_121522274.jpg" },
          { src: "images/2026-05-28/PXL_20260528_122647023.jpg" }
        ],
        note: "Cuties!!!"
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Eco Park • 28 May 2026",
        photo: {
          src: "images/2026-05-28/PXL_20260528_120352757.jpg",
          focus: "center"
        }
      }
    ]
  },

  {
    id: "2026-05-29",
    date: "2026-05-29",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Couple Selfie)
    cover: {
      title: "Movie Date",
      subtitle: "",
      stamp: "29 MAY 2026",
      vibe: "🎬 Social Klub, Rupashi & BR",
      tag: "May '26",
      location: "The Social Klub, Rupashi & Baskin Robbins",
      locations: ["The Social Klub", "Rupashi", "Baskin Robbins"],
      heroPhoto: {
        src: "images/2026-05-29/PXL_20260529_121128241.jpg",
        focus: "center"
      }
    },

    // INSIDE PAGES
    pages: [
      {
        layout: "2-photo-side",
        pageHeader: "The Social Klub • 29 May 2026",
        photos: [
          { src: "images/2026-05-29/PXL_20260529_090550886.jpg" },
          { src: "images/2026-05-29/PXL_20260529_090625397.jpg" }
        ],
        note: "Yes my favourite Crispy Chilli Baby Corn\nAnd yours Special Chicken Soup 🤭"
      },
      {
        layout: "2x2-grid",
        pageHeader: "The Social Klub • 29 May 2026",
        items: [
          { type: "photo", src: "images/2026-05-29/PXL_20260529_085815539.jpg" },
          { type: "photo", src: "images/2026-05-29/PXL_20260529_085844138.jpg" },
          { type: "photo", src: "images/2026-05-29/PXL_20260529_085846877.jpg" },
          { type: "photo", src: "images/2026-05-29/PXL_20260529_092654374.jpg" }
        ],
        note: "Full tutorial on how to eat!"
      },
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "Rupashi • 29 May 2026",
        photo: {
          src: "images/2026-05-29/PXL_20260529_120809867.PORTRAIT.jpg"
        },
        note: "Oinky special entry 🐷"
      },
      {
        layout: "single-photo",
        frame: "torn",
        pageHeader: "Baskin Robbins • 29 May 2026",
        photo: {
          src: "images/2026-05-29/PXL_20260529_123129301.jpg"
        }
      }
    ]
  },

  {
    id: "2026-05-31",
    date: "2026-05-31",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Hand-Holding Photo)
    cover: {
      title: "Shopping Time",
      subtitle: "",
      stamp: "31 MAY 2026",
      vibe: "🛍️ Polo Central Mall",
      tag: "May '26",
      location: "Polo Central Mall",
      heroPhoto: {
        src: "images/2026-05-31/PXL_20260531_122431821.jpg",
        focus: "center"
      }
    },

    // INSIDE PAGES
    pages: [
      {
        layout: "single-photo",
        pageHeader: "Polo Central Mall • 31 May 2026",
        photo: {
          src: "images/2026-05-31/PXL_20260531_122808152.jpg"
        }
      },
      {
        layout: "single-photo",
        pageHeader: "Polo Central Mall • 31 May 2026",
        photo: {
          src: "images/2026-05-31/PXL_20260531_125300184.jpg"
        },
        note: "Mone ase ni ki shopping korsilam? 🤔"
      },
      {
        layout: "single-photo",
        pageHeader: "Polo Central Mall • 31 May 2026",
        photo: {
          src: "images/2026-05-31/PXL_20260531_125805996.jpg"
        }
      },
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "Polo Central Mall • 31 May 2026",
        photo: {
          src: "images/2026-05-31/PXL_20260531_134650385.jpg"
        },
        note: "Boi da pura porsos?"
      },
      {
        layout: "single-photo",
        pageHeader: "Polo Central Mall • 31 May 2026",
        photo: {
          src: "images/2026-05-31/PXL_20260531_134951678.jpg"
        }
      },
      {
        layout: "thermal-bill",
        pageHeader: "Polo Central Mall • 31 May 2026",
        billId: "horror-house",
        caption: "Remember this special horror experience? 🌚"
      }
    ]
  },

  {
    id: "2026-06-01",
    date: "2026-06-01",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Boba Teas 3:4)
    cover: {
      title: "5 Months Anniversary Date",
      subtitle: "",
      stamp: "01 JUN 2026",
      vibe: "🧋 Sippin' Stories",
      tag: "June '26",
      location: "Sippin' Stories",
      heroPhoto: {
        src: "images/2026-06-01/PXL_20260601_135625450.jpg",
        focus: "center"
      }
    },

    // INSIDE PAGES (4 inside pages = 5 total, even spreads!)
    pages: [
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "Sippin' Stories • 01 Jun 2026",
        photo: {
          src: "images/2026-06-01/PXL_20260601_142607026.jpg",
          focus: "center"
        },
        note: "Ki dekhtasi amra camera r bhitre? 🧐"
      },
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "Sippin' Stories • 01 Jun 2026",
        photo: {
          src: "images/2026-06-01/PXL_20260601_142636404.jpg",
          focus: "center"
        },
        note: "Accha ekhon ektu dure gesi aager thika"
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Sippin' Stories • 01 Jun 2026",
        photos: [
          { src: "images/2026-06-01/PXL_20260601_135424358.jpg" },
          { src: "images/2026-06-01/PXL_20260601_135544208.jpg" }
        ],
        note: "Wow ki pretty photos amrar"
      },
      {
        layout: "2x2-grid",
        pageHeader: "Sippin' Stories • 01 Jun 2026",
        items: [
          { type: "photo", src: "images/2026-06-01/PXL_20260601_142431747.jpg" },
          { type: "photo", src: "images/2026-06-01/PXL_20260601_142513516.jpg" },
          { type: "photo", src: "images/2026-06-01/PXL_20260601_142527379.jpg" },
          { type: "photo", src: "images/2026-06-01/PXL_20260601_142538510.jpg" }
        ],
        note: "Yes, another set of our crazy selfies!! 😏"
      }
    ]
  },

  {
    id: "2026-06-02",
    date: "2026-06-02",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Birthday Boy with Cake)
    cover: {
      title: "Mukutu Birthday",
      subtitle: "",
      stamp: "02 JUN 2026",
      vibe: "🎂 Aquilaria",
      tag: "Birthday",
      location: "Aquilaria",
      locations: ["Aquilaria", "Polo Central Mall"],
      heroPhoto: {
        src: "images/2026-06-02/IMG-20260602-WA0155.jpg",
        focus: "top"
      }
    },

    // INSIDE PAGES (14 Pages — All 30 Photos)
    pages: [
      {
        layout: "single-photo",
        frame: "stamp",
        pageHeader: "Aquilaria • 02 Jun 2026",
        photo: {
          src: "images/2026-06-02/PXL_20260602_101050442.jpg"
        },
        note: "Amar first birthday celebration 😭"
      },
      {
        layout: "3-photo-collage",
        variant: "top-1-bottom-2",
        pageHeader: "Aquilaria • 02 Jun 2026",
        photos: [
          { src: "images/2026-06-02/PXL_20260602_095049512.jpg" },
          { src: "images/2026-06-02/PXL_20260602_102441256.jpg" },
          { src: "images/2026-06-02/PXL_20260602_124000556.jpg" }
        ],
        note: "Cute selfies"
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Aquilaria • 02 Jun 2026",
        photos: [
          { src: "images/2026-06-02/IMG-20260602-WA0074.jpg" },
          { src: "images/2026-06-02/IMG-20260602-WA0159.jpg" }
        ],
        note: "Cake khao Cake khawao 🎂"
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Aquilaria • 02 Jun 2026",
        photo: {
          src: "images/2026-06-02/IMG-20260602-WA0144.jpg",
          focus: "top"
        }
      },
      {
        layout: "polaroid-stack",
        pageHeader: "Aquilaria • 02 Jun 2026",
        photos: [
          { src: "images/2026-06-02/IMG-20260602-WA0135.jpg" },
          { src: "images/2026-06-02/IMG-20260602-WA0079.jpg" },
          { src: "images/2026-06-02/IMG-20260602-WA0093.jpg" },
          { src: "images/2026-06-02/IMG-20260602-WA0098.jpg" },
          { src: "images/2026-06-02/IMG-20260602-WA0110.jpg" },
          { src: "images/2026-06-02/IMG-20260602-WA0124.jpg" },
          { src: "images/2026-06-02/IMG-20260602-WA0132.jpg" },
          { src: "images/2026-06-02/IMG-20260602-WA0161.jpg" }
        ],
        note: "Best set of photos 🫶"
      },
      {
        layout: "2-photo-side",
        pageHeader: "Aquilaria • 02 Jun 2026",
        photos: [
          { src: "images/2026-06-02/PXL_20260602_123240829.jpg" },
          { src: "images/2026-06-02/PXL_20260602_123247842.jpg" }
        ],
        note: "Aladai level er bossy behaviour 😤"
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Aquilaria • 02 Jun 2026",
        photos: [
          { src: "images/2026-06-02/PXL_20260602_123019204.jpg" },
          { src: "images/2026-06-02/PXL_20260602_123027182.jpg" }
        ],
        note: "Emne dekhis na amar dike, ami goilla jamuga 🫠"
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Aquilaria • 02 Jun 2026",
        photo: {
          src: "images/2026-06-02/PXL_20260602_122658854.jpg",
          focus: "top"
        }
      },
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "Aquilaria • 02 Jun 2026",
        photo: {
          src: "images/2026-06-02/PXL_20260602_122824810.jpg"
        }
      },
      {
        layout: "single-photo",
        pageHeader: "Aquilaria • 02 Jun 2026",
        photo: {
          src: "images/2026-06-02/IMG-20260602-WA0133.jpg"
        }
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Aquilaria • 02 Jun 2026",
        photo: {
          src: "images/2026-06-02/PXL_20260602_122341182.jpg",
          focus: "center"
        }
      },
      {
        layout: "single-photo",
        frame: "torn",
        pageHeader: "Aquilaria • 02 Jun 2026",
        photo: {
          src: "images/2026-06-02/IMG-20260602-WA0069.jpg"
        }
      },
      {
        layout: "2x2-grid",
        pageHeader: "Aquilaria • 02 Jun 2026",
        items: [
          { type: "photo", src: "images/2026-06-02/PXL_20260602_123325033.jpg" },
          { type: "photo", src: "images/2026-06-02/PXL_20260602_123337191.jpg" },
          { type: "photo", src: "images/2026-06-02/PXL_20260602_123419811.jpg" },
          { type: "photo", src: "images/2026-06-02/PXL_20260602_123439448.jpg" }
        ]
      },
      {
        layout: "single-photo",
        pageHeader: "Aquilaria • 02 Jun 2026",
        photo: {
          src: "images/2026-06-02/PXL_20260602_123906341.jpg"
        },
        note: "Sesh Budday! Okay Bye 🫡"
      }
    ]
  },

  {
    id: "2026-06-03",
    date: "2026-06-03",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Portrait 3:4)
    cover: {
      title: "Evening Walk",
      subtitle: "",
      stamp: "03 JUN 2026",
      vibe: "🌅 TU",
      tag: "June '26",
      location: "TU",
      heroPhoto: {
        src: "images/2026-06-03/PXL_20260603_120603540.jpg",
        focus: "top"
      }
    },

    // INSIDE PAGES
    pages: [
      {
        layout: "single-photo",
        pageHeader: "TU • 03 Jun 2026",
        photo: {
          src: "images/2026-06-03/PXL_20260603_121058274.jpg"
        },
        note: "Best peaceful evening walk I had in this year 🌅"
      },
      {
        layout: "polaroid-stack",
        pageHeader: "TU • 03 Jun 2026",
        photos: [
          { src: "images/2026-06-03/PXL_20260603_120448093.jpg" },
          { src: "images/2026-06-03/PXL_20260603_120508023.webp" },
          { src: "images/2026-06-03/PXL_20260603_120519275.jpg" },
          { src: "images/2026-06-03/PXL_20260603_120542398.jpg" },
          { src: "images/2026-06-03/PXL_20260603_120717712.jpg" }
        ]
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "TU • 03 Jun 2026",
        photo: {
          src: "images/2026-06-03/PXL_20260603_121257959.jpg",
          focus: "top"
        }
      },
      {
        layout: "2-photo-fill-vertical",
        pageHeader: "TU • 03 Jun 2026",
        photos: [
          { src: "images/2026-06-03/PXL_20260603_121250105.jpg", focus: "top" },
          { src: "images/2026-06-03/PXL_20260603_142951052.jpg", focus: "top" }
        ]
      }
    ]
  },

  {
    id: "2026-06-04",
    date: "2026-06-04",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Peace Photo)
    cover: {
      title: "Cakes Shakes Date",
      subtitle: "",
      stamp: "04 JUN 2026",
      vibe: "🍰 Soni Cake & London Shakes",
      tag: "June '26",
      location: "Soni Cake & The London Shakes",
      locations: ["Soni Cake", "The London Shakes"],
      heroPhoto: {
        src: "images/2026-06-04/PXL_20260604_132317423.jpg",
        focus: "top"
      }
    },

    // INSIDE PAGES
    pages: [
      {
        layout: "single-photo",
        frame: "stamp",
        pageHeader: "Soni Cake • 04 Jun 2026",
        photo: {
          src: "images/2026-06-04/PXL_20260604_130058382.jpg"
        }
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Soni Cake • 04 Jun 2026",
        photo: {
          src: "images/2026-06-04/PXL_20260604_132735321.jpg",
          focus: "top"
        }
      },
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "The London Shakes • 04 Jun 2026",
        photo: {
          src: "images/2026-06-04/PXL_20260604_134123923.jpg"
        }
      },
      {
        layout: "2x2-grid",
        pageHeader: "The London Shakes • 04 Jun 2026",
        items: [
          { type: "photo", src: "images/2026-06-04/PXL_20260604_134158897.jpg" },
          { type: "photo", src: "images/2026-06-04/PXL_20260604_134203637.jpg" },
          { type: "photo", src: "images/2026-06-04/PXL_20260604_134210835.jpg" },
          { type: "photo", src: "images/2026-06-04/PXL_20260604_134223248.jpg" }
        ],
        note: "Dhuikka jaiga amar phone"
      }
    ]
  },

  {
    id: "2026-06-05",
    date: "2026-06-05",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Vertical Group Selfie)
    cover: {
      title: "TU Walk & Cafe",
      subtitle: "",
      stamp: "05 JUN 2026",
      vibe: "☕ TU & Chhaya Cafe",
      tag: "June '26",
      location: "TU & Chhaya Cafe",
      locations: ["TU", "Chhaya Cafe"],
      heroPhoto: {
        src: "images/2026-06-05/PXL_20260605_134915297.jpg",
        focus: "center"
      }
    },

    // INSIDE PAGES (6 Pages = 7 total, even spreads!)
    pages: [
      {
        layout: "2-photo-diagonal",
        pageHeader: "Chhaya Cafe • 05 Jun 2026",
        photos: [
          { src: "images/2026-06-05/PXL_20260605_125240192.jpg" },
          { src: "images/2026-06-05/PXL_20260605_125839804.jpg" }
        ]
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Chhaya Cafe • 05 Jun 2026",
        photo: {
          src: "images/2026-06-05/IMG-20260606-WA0009.jpg",
          focus: "top"
        }
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Chhaya Cafe • 05 Jun 2026",
        photo: {
          src: "images/2026-06-05/PXL_20260605_140355947.jpg",
          focus: "top"
        }
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Chhaya Cafe • 05 Jun 2026",
        photo: {
          src: "images/2026-06-05/PXL_20260605_141446870.PORTRAIT.jpg",
          focus: "top"
        }
      },
      {
        layout: "2x2-grid",
        pageHeader: "Chhaya Cafe • 05 Jun 2026",
        items: [
          { type: "photo", src: "images/2026-06-05/PXL_20260605_142152616.PORTRAIT.jpg" },
          { type: "photo", src: "images/2026-06-05/PXL_20260605_142242460.PORTRAIT.jpg" },
          { type: "photo", src: "images/2026-06-05/PXL_20260605_142252699.PORTRAIT.jpg" },
          { type: "photo", src: "images/2026-06-05/PXL_20260605_142340966.PORTRAIT.jpg" }
        ]
      },
      {
        layout: "2-photo-vertical",
        pageHeader: "Chhaya Cafe • 05 Jun 2026",
        photos: [
          { src: "images/2026-06-05/IMG-20260605-WA0118.jpg" },
          { src: "images/2026-06-05/IMG-20260605-WA0119.jpg" }
        ],
        note: "Wow, ekjon arekjon upre thika nojor shorei na ekdom 🫣"
      }
    ]
  },

  {
    id: "2026-06-06",
    date: "2026-06-06",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Vertical Couple Selfie)
    cover: {
      title: "June Last Date",
      subtitle: "",
      stamp: "06 JUN 2026",
      vibe: "🍨 Park, Dining & Gelato",
      tag: "June '26",
      location: "Heritage Park, Pahuna Dining & Frozen Gelato",
      locations: ["Heritage Park", "Pahuna Dining", "Frozen Gelato"],
      heroPhoto: {
        src: "images/2026-06-06/PXL_20260606_143425464.jpg",
        focus: "center"
      }
    },

    // INSIDE PAGES (8 Pages — All 18 Photos)
    pages: [
      {
        layout: "2-photo-vertical",
        pageHeader: "Heritage Park • 06 Jun 2026",
        photos: [
          { src: "images/2026-06-06/PXL_20260606_121557320.jpg" },
          { src: "images/2026-06-06/PXL_20260606_121615044.jpg" }
        ]
      },
      {
        layout: "2-photo-side",
        pageHeader: "Heritage Park • 06 Jun 2026",
        photos: [
          { src: "images/2026-06-06/PXL_20260606_121653242.jpg" },
          { src: "images/2026-06-06/PXL_20260606_121719351.jpg" }
        ]
      },
      {
        layout: "2x2-grid",
        pageHeader: "Pahuna Dining • 06 Jun 2026",
        items: [
          { type: "photo", src: "images/2026-06-06/PXL_20260606_131257455.jpg" },
          { type: "photo", src: "images/2026-06-06/PXL_20260606_131312253.jpg" },
          { type: "photo", src: "images/2026-06-06/PXL_20260606_131315323.jpg" },
          { type: "photo", src: "images/2026-06-06/PXL_20260606_131330348.jpg" }
        ]
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Pahuna Dining • 06 Jun 2026",
        photos: [
          { src: "images/2026-06-06/PXL_20260606_130837929.PORTRAIT.jpg" },
          { src: "images/2026-06-06/PXL_20260606_130624407.PORTRAIT.jpg" }
        ]
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Frozen Gelato • 06 Jun 2026",
        photos: [
          { src: "images/2026-06-06/PXL_20260606_141142655.PORTRAIT.jpg" },
          { src: "images/2026-06-06/PXL_20260606_141319664.PORTRAIT.jpg" }
        ]
      },
      {
        layout: "2-photo-vertical",
        pageHeader: "Frozen Gelato • 06 Jun 2026",
        photos: [
          { src: "images/2026-06-06/PXL_20260606_142603665.jpg" },
          { src: "images/2026-06-06/PXL_20260606_143307460.jpg" }
        ]
      },
      {
        layout: "single-photo",
        pageHeader: "Frozen Gelato • 06 Jun 2026",
        photo: {
          src: "images/2026-06-06/PXL_20260606_143455140.jpg"
        },
        note: "Are baapre fida e dibo lagtase 😥"
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Frozen Gelato • 06 Jun 2026",
        photos: [
          { src: "images/2026-06-06/PXL_20260606_142917698.jpg" },
          { src: "images/2026-06-06/PXL_20260606_142905240.jpg" }
        ],
        note: "Ektu crazy photos o toh laage 🤭"
      }
    ]
  },

  {
    id: "2026-10-14",
    date: "2026-10-14",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Mirror Selfie)
    cover: {
      title: "Shopping & Dinner",
      subtitle: "",
      stamp: "14 OCT 2026",
      vibe: "🛍️ Bikaner",
      tag: "Oct '26",
      location: "Bikaner",
      heroPhoto: {
        src: "images/2026-10-14/PXL_20261014_102441610.jpg",
        focus: "top"
      }
    },

    // INSIDE PAGES (2 inside pages = 3 total, even spreads!)
    pages: [
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "Bikaner • 14 Oct 2026",
        photo: {
          src: "images/2026-10-14/PXL_20261014_124628342.jpg"
        },
        note: "I look so rugi in this photo 🥲\nAnd as always first day unplanned white twinning is mandatory!"
      },
      {
        layout: "thermal-bill",
        pageHeader: "Bikaner • 14 Oct 2026",
        billId: "bikaner-express",
        caption: "Yes, idli dosa and jol for the rugi manush 😭"
      }
    ]
  },

  {
    id: "2026-10-15",
    date: "2026-10-15",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Selfie 45113)
    cover: {
      title: "Movie & Dinner",
      subtitle: "",
      stamp: "15 OCT 2026",
      vibe: "🎬 Rupashi & The Social Klub",
      tag: "Oct '26",
      location: "Rupashi & The Social Klub",
      locations: ["Rupashi", "The Social Klub"],
      heroPhoto: {
        src: "images/2026-10-15/PXL_20261015_110145113.jpg",
        focus: "top"
      }
    },

    // INSIDE PAGES (6 inside pages = 7 total, even spreads!)
    pages: [
      {
        layout: "2-photo-vertical",
        pageHeader: "Rupashi • 15 Oct 2026",
        photos: [
          { src: "images/2026-10-15/PXL_20261015_110239708.jpg" },
          { src: "images/2026-10-15/PXL_20261015_133531072.jpg" }
        ]
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "The Social Klub • 15 Oct 2026",
        photos: [
          { src: "images/2026-10-15/PXL_20261015_141507944.jpg" },
          { src: "images/2026-10-15/PXL_20261015_141643926.jpg" }
        ],
        note: "Black twinning and ki shundor selfies ⚫"
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "The Social Klub • 15 Oct 2026",
        photos: [
          { src: "images/2026-10-15/PXL_20261015_145520715.jpg" },
          { src: "images/2026-10-15/PXL_20261015_145903368.jpg" }
        ]
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "The Social Klub • 15 Oct 2026",
        photo: {
          src: "images/2026-10-15/PXL_20261015_145352965.jpg",
          focus: "top"
        }
      },
      {
        layout: "2-photo-vertical",
        pageHeader: "The Social Klub • 15 Oct 2026",
        photos: [
          { src: "images/2026-10-15/PXL_20261015_141520379.jpg" },
          { src: "images/2026-10-15/PXL_20261015_141552804.jpg" }
        ]
      },
      {
        layout: "2x2-grid",
        pageHeader: "The Social Klub • 15 Oct 2026",
        items: [
          { type: "photo", src: "images/2026-10-15/PXL_20261015_150423335.jpg" },
          { type: "photo", src: "images/2026-10-15/PXL_20261015_150443720.jpg" },
          { type: "photo", src: "images/2026-10-15/PXL_20261015_150520861.jpg" },
          { type: "photo", src: "images/2026-10-15/PXL_20261015_150530805.jpg" }
        ],
        note: "Selfies aar sesh hoi na",
        easterEgg: {
          href: "./bills.html",
          icon: "₹",
          text: "",
          title: "Saved bills",
          sameTab: true
        }
      }
    ]
  },

  {
    id: "2026-10-16",
    date: "2026-10-16",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Portrait 36777 3:4)
    cover: {
      title: "Shosthi",
      subtitle: "",
      stamp: "16 OCT 2026",
      vibe: "🪔 Durga Puja",
      tag: "Puja '26",
      location: "",
      heroPhoto: {
        src: "images/2026-10-16/PXL_20261016_161836777_c.jpg",
        focus: "top"
      }
    },

    // INSIDE PAGES (4 Pages — All 16 Photos)
    pages: [
      {
        layout: "2x2-grid",
        pageHeader: "Shosthi • 16 Oct 2026",
        items: [
          { type: "photo", src: "images/2026-10-16/PXL_20261016_122538630.jpg" },
          { type: "photo", src: "images/2026-10-16/PXL_20261016_142929703.jpg" },
          { type: "photo", src: "images/2026-10-16/PXL_20261016_155136688.jpg" },
          { type: "photo", src: "images/2026-10-16/PXL_20261016_155233119.jpg" }
        ],
        note: "Woohoo! Abar selfies, and blue twinning 🩵"
      },
      {
        layout: "polaroid-stack",
        pageHeader: "Shosthi • 16 Oct 2026",
        photos: [
          { src: "images/2026-10-16/PXL_20261016_161856316.jpg" },
          { src: "images/2026-10-16/PXL_20261016_161945275.jpg" },
          { src: "images/2026-10-16/PXL_20261016_161946094.jpg" },
          { src: "images/2026-10-16/PXL_20261016_161950926.jpg" },
          { src: "images/2026-10-16/PXL_20261016_161952162.jpg" },
          { src: "images/2026-10-16/PXL_20261016_162006991.jpg" },
          { src: "images/2026-10-16/PXL_20261016_162031810 (1).jpg" },
          { src: "images/2026-10-16/PXL_20261016_162034067.jpg" }
        ],
        note: "Eittooo crazy couple photos 🫶"
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Shosthi • 16 Oct 2026",
        photos: [
          { src: "images/2026-10-16/PXL_20261016_164648113.jpg" },
          { src: "images/2026-10-16/PXL_20261016_164651083.jpg" }
        ],
        note: "Best!! 💕"
      },
      {
        layout: "single-photo",
        pageHeader: "Shosthi • 16 Oct 2026",
        photo: {
          src: "images/2026-10-16/PXL_20261016_142858825.jpg"
        },
        note: "Oh! Ektu shoytani toh ami na koira pari na 🤭"
      }
    ]
  },

  {
    id: "2026-10-17",
    date: "2026-10-17",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed 3898 3:4)
    cover: {
      title: "Shaptami Day 1",
      subtitle: "",
      stamp: "17 OCT 2026",
      vibe: "🪔 Durga Puja",
      tag: "Puja '26",
      location: "",
      heroPhoto: {
        src: "images/2026-10-17/PXL_20261017_142653898.jpg",
        focus: "top"
      }
    },

    // INSIDE PAGES (4 inside pages = 5 total, even spreads!)
    pages: [
      {
        layout: "2-photo-diagonal",
        pageHeader: "Shaptami Day 1 • 17 Oct 2026",
        photos: [
          { src: "images/2026-10-17/PXL_20261017_153204372.jpg" },
          { src: "images/2026-10-17/PXL_20261017_153218079.jpg" }
        ],
        note: "Woooo! Another day another twinning 🤎"
      },
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "Shaptami Day 1 • 17 Oct 2026",
        photo: {
          src: "images/2026-10-17/PXL_20261017_153144534.jpg"
        }
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Shaptami Day 1 • 17 Oct 2026",
        photo: {
          src: "images/2026-10-17/PXL_20261017_155007029.jpg",
          focus: "top"
        }
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Shaptami Day 1 • 17 Oct 2026",
        photo: {
          src: "images/2026-10-17/PXL_20261017_145103348.jpg",
          focus: "top"
        }
      }
    ]
  },

  {
    id: "2026-10-18",
    date: "2026-10-18",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Portrait 4704 3:4)
    cover: {
      title: "Shaptami Day 2",
      subtitle: "",
      stamp: "18 OCT 2026",
      vibe: "🪔 Durga Puja",
      tag: "Puja '26",
      location: "",
      heroPhoto: {
        src: "images/2026-10-18/PXL_20261018_142134704.PORTRAIT.jpg",
        focus: "top"
      }
    },

    // INSIDE PAGES (4 inside pages = 5 total, even spreads!)
    pages: [
      {
        layout: "2-photo-vertical",
        pageHeader: "Shaptami Day 2 • 18 Oct 2026",
        photos: [
          { src: "images/2026-10-18/PXL_20261018_165648344.jpg" },
          { src: "images/2026-10-18/PXL_20261018_165654880.jpg" }
        ],
        note: "Pout selfies 😚"
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Shaptami Day 2 • 18 Oct 2026",
        photos: [
          { src: "images/2026-10-18/PXL_20261018_155210403.jpg" },
          { src: "images/2026-10-18/PXL_20261018_165614325.jpg" }
        ]
      },
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "Shaptami Day 2 • 18 Oct 2026",
        photo: {
          src: "images/2026-10-18/PXL_20261018_141945634.jpg"
        }
      },
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "Shaptami Day 2 • 18 Oct 2026",
        photo: {
          src: "images/2026-10-18/PXL_20261018_142141735.PORTRAIT.jpg"
        },
        note: "Ei photo da ektu beshi e shundor 🩵🤍"
      }
    ]
  },

  {
    id: "2026-10-19",
    date: "2026-10-19",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Selfie 5501 3:4)
    cover: {
      title: "Ashtami",
      subtitle: "",
      stamp: "19 OCT 2026",
      vibe: "🪔 Durga Puja",
      tag: "Puja '26",
      location: "",
      heroPhoto: {
        src: "images/2026-10-19/PXL_20261019_181805501.jpg",
        focus: "top"
      }
    },

    // INSIDE PAGES (6 inside pages = 7 total, even spreads!)
    pages: [
      {
        layout: "single-photo",
        pageHeader: "Ashtami • 19 Oct 2026",
        photo: {
          src: "images/2026-10-19/PXL_20261019_152143493.jpg"
        }
      },
      {
        layout: "single-photo",
        pageHeader: "Ashtami • 19 Oct 2026",
        photo: {
          src: "images/2026-10-19/PXL_20261019_152046957.jpg"
        }
      },
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "Ashtami • 19 Oct 2026",
        photo: {
          src: "images/2026-10-19/PXL_20261019_153003148.PORTRAIT.jpg"
        }
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Ashtami • 19 Oct 2026",
        photos: [
          { src: "images/2026-10-19/PXL_20261019_164100648.jpg" },
          { src: "images/2026-10-19/PXL_20261019_164309409.jpg" }
        ],
        note: "Planned non-twinning 🖤💙"
      },
      {
        layout: "2-photo-vertical",
        pageHeader: "Ashtami • 19 Oct 2026",
        photos: [
          { src: "images/2026-10-19/PXL_20261019_164157522.jpg" },
          { src: "images/2026-10-19/PXL_20261019_164220870.jpg" }
        ]
      },
      {
        layout: "2-photo-vertical",
        pageHeader: "Ashtami • 19 Oct 2026",
        photos: [
          { src: "images/2026-10-19/PXL_20261019_181515425.jpg" },
          { src: "images/2026-10-19/PXL_20261019_181537861.jpg" }
        ],
        note: "Ohooo ki cute!! 🫣"
      }
    ]
  },

  {
    id: "2026-10-20",
    date: "2026-10-20",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Navami Selfie 9880 3:4)
    cover: {
      title: "Navami",
      subtitle: "",
      stamp: "20 OCT 2026",
      vibe: "🪔 Durga Puja",
      tag: "Puja '26",
      location: "",
      heroPhoto: {
        src: "images/2026-10-20/PXL_20261020_125249880.jpg",
        focus: "center"
      }
    },

    // INSIDE PAGES (12 inside pages = 13 total, even spreads!)
    pages: [
      {
        layout: "2x2-grid",
        pageHeader: "Navami • 20 Oct 2026",
        items: [
          { type: "photo", src: "images/2026-10-20/PXL_20261020_121722656.jpg" },
          { type: "photo", src: "images/2026-10-20/PXL_20261020_122255666.jpg" },
          { type: "photo", src: "images/2026-10-20/PXL_20261020_122320325.jpg" },
          { type: "photo", src: "images/2026-10-20/PXL_20261020_122421409.jpg" }
        ]
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Navami • 20 Oct 2026",
        photos: [
          { src: "images/2026-10-20/PXL_20261020_125324176.jpg" },
          { src: "images/2026-10-20/PXL_20261020_125347971.jpg" }
        ],
        note: "Selfie Selfie Selfie!!!"
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Navami • 20 Oct 2026",
        photo: {
          src: "images/2026-10-20/PXL_20261020_124501021.jpg",
          focus: "top"
        }
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Navami • 20 Oct 2026",
        photo: {
          src: "images/2026-10-20/PXL_20261020_124548317.PORTRAIT.ORIGINAL.jpg",
          focus: "top"
        }
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Navami • 20 Oct 2026",
        photo: {
          src: "images/2026-10-20/PXL_20261020_123900823.PORTRAIT.jpg",
          focus: "top"
        }
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Navami • 20 Oct 2026",
        photo: {
          src: "images/2026-10-20/PXL_20261020_125041946.PORTRAIT.jpg",
          focus: "top"
        }
      },
      {
        layout: "single-photo",
        pageHeader: "Navami • 20 Oct 2026",
        photo: {
          src: "images/2026-10-20/PXL_20261020_150357672.PORTRAIT.jpg"
        }
      },
      {
        layout: "2-photo-diagonal",
        pageHeader: "Navami • 20 Oct 2026",
        photos: [
          { src: "images/2026-10-20/PXL_20261020_150335560.PORTRAIT.jpg" },
          { src: "images/2026-10-20/PXL_20261020_150336515.PORTRAIT.jpg" }
        ],
        note: "Dayum one of the best portraits I think! 📸"
      },
      {
        layout: "single-photo",
        pageHeader: "Navami • 20 Oct 2026",
        photo: {
          src: "images/2026-10-20/PXL_20261020_154905425.jpg"
        },
        note: "Eitto rides 🎡, amrar relationship er most special moment! 🥹",
        easterEgg: {
          href: "./bills.html",
          icon: "₹",
          text: "",
          title: "Saved bills",
          sameTab: true
        }
      },
      {
        layout: "2-photo-vertical",
        pageHeader: "Navami • 20 Oct 2026",
        photos: [
          { src: "images/2026-10-20/PXL_20261020_125238519.jpg" },
          { src: "images/2026-10-20/PXL_20261020_125216913.jpg" }
        ]
      },
      {
        layout: "single-photo",
        style: "paste-over-print",
        pageHeader: "Navami • 20 Oct 2026",
        photo: {
          src: "images/2026-10-20/PXL_20261020_121605807.PORTRAIT.jpg"
        }
      },
      {
        layout: "single-photo",
        fill: true,
        pageHeader: "Navami • 20 Oct 2026",
        photo: {
          src: "images/2026-10-20/PXL_20261020_124025056.PORTRAIT.jpg",
          focus: "top"
        }
      }
    ]
  },

  {
    id: "2026-10-23",
    date: "2026-10-23",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Latte Art & Tea 3:4)
    cover: {
      title: "Carnival Day Evening Coffee",
      subtitle: "",
      stamp: "23 OCT 2026",
      vibe: "☕ Sippin' Stories",
      tag: "Oct '26",
      location: "Sippin' Stories",
      heroPhoto: {
        src: "images/2026-10-23/PXL_20261023_133038376.jpg",
        focus: "bottom"
      }
    },

    // INSIDE PAGES (2 inside pages = 3 total, even spreads!)
    pages: [
      {
        layout: "single-photo",
        pageHeader: "Sippin' Stories • 23 Oct 2026",
        photo: {
          src: "images/2026-10-23/PXL_20261023_134342454.jpg"
        }
      },
      {
        layout: "thermal-bill",
        pageHeader: "Sippin' Stories • 23 Oct 2026",
        billId: "sippin-stories",
        caption: "Bill da dekh 😂",
        easterEgg: {
          href: "./bills.html",
          icon: "₹",
          text: "",
          title: "Saved bills",
          sameTab: true
        }
      }
    ]
  },

  {
    id: "2026-11-03",
    date: "2026-11-03",

    // PAGE 0: FRONT COVER (Hard-Printed Full-Bleed Airport Selfie)
    cover: {
      title: "Airport Tata",
      subtitle: "",
      stamp: "03 NOV 2026",
      vibe: "✈️ Agartala Airport",
      tag: "Nov '26",
      location: "Agartala Airport",
      heroPhoto: {
        src: "images/2026-11-03/PXL_20261103_083047170.jpg",
        focus: "center"
      }
    },

    // INSIDE PAGES
    pages: [
      {
        layout: "2x2-grid",
        pageHeader: "Agartala Airport • 03 Nov 2026",
        items: [
          { type: "photo", src: "images/2026-11-03/PXL_20261103_083101652.jpg" },
          { type: "photo", src: "images/2026-11-03/PXL_20261103_083103720.jpg" },
          { type: "photo", src: "images/2026-11-03/PXL_20261103_083405020.jpg" },
          { type: "photo", src: "images/2026-11-03/PXL_20261103_083420231.jpg" }
        ],
        note: "Woohoo! Airport eo abar twinning! Ariii eto kemne twinning 🤔"
      },
      {
        layout: "single-photo",
        pageHeader: "Agartala Airport • 03 Nov 2026",
        photo: {
          src: "images/2026-11-03/PXL_20261103_083032975.jpg"
        },
        note: "Sesh! Tata!"
      }
    ]
  }
];
