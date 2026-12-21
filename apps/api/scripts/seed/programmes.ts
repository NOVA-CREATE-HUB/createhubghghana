import { paragraphs } from "@create/contract";

/** From docs/CONTENT.md (createhubghana.org, read 2026-12-21). Impact figures live in stats.ts, unverified. */
export const PROGRAMMES = [
  {
    slug: "chsset",
    isDemo: false,
    draft: {
      title: "CREATE High School Summit & Exhibition Tour",
      shortName: "CHSSET",
      summary:
        "Inspiring the next generation through immersive STEM exhibitions and summits across Ghana's high schools.",
      description: paragraphs(
        "CHSSET brings cutting-edge technology demonstrations, career guidance, and entrepreneurship workshops directly to high schools across Ghana. Our touring exhibition inspires students to pursue careers in STEM while developing critical thinking and innovation skills.",
      ),
      programmeStatus: "active",
      coreAreas: ["stem_education", "ai_robotics_coding", "innovation_tech_skills", "entrepreneurship_finance"],
      audiences: ["students", "schools"],
      objectives: [
        "Bring technology demonstrations to high schools across Ghana",
        "Give students career guidance in STEM",
        "Run entrepreneurship workshops in schools",
        "Develop critical thinking and innovation skills",
      ],
      beneficiaries: ["Senior high school (SHS) students", "Senior high schools and their teachers"],
      eligibility: ["Senior high schools in Ghana can ask for a tour visit"],
      howToParticipate: paragraphs(
        "If you teach at or lead a senior high school, register your school's interest. We will contact you about tour dates and what the visit involves.",
      ),
      applicationForm: { enabled: true, formType: "school_interest", closedMessage: "" },
    },
  },
  {
    slug: "stemeep",
    isDemo: false,
    draft: {
      title: "STEM Empowerment Project",
      shortName: "STEMeep",
      summary:
        "Hands-on STEM education for junior high school students, bridging the gap between curriculum and real-world application.",
      description: paragraphs(
        "STEMeep targets JHS students with practical, hands-on STEM activities that complement their academic curriculum. From robotics to coding, we make science and technology accessible and exciting for young learners.",
      ),
      programmeStatus: "active",
      coreAreas: ["stem_education", "ai_robotics_coding"],
      audiences: ["students", "schools"],
      objectives: [
        "Complement the JHS curriculum with practical STEM activities",
        "Introduce robotics and coding to young learners",
        "Make science and technology accessible and exciting",
      ],
      beneficiaries: ["Junior high school (JHS) students", "Junior high schools"],
      eligibility: ["JHS students", "Junior high schools in Ghana"],
      howToParticipate: paragraphs(
        "Students can apply using the form on this page. Schools can register interest so we can plan activities with their teachers.",
      ),
      applicationForm: { enabled: true, formType: "student_application", closedMessage: "" },
    },
  },
  {
    slug: "rau-pam",
    isDemo: false,
    draft: {
      title: "Real African Union – Pan-African Mandate",
      shortName: "RAU-PAM",
      summary: "Building Pan-African consciousness and leadership through education, dialogue, and community action.",
      description: paragraphs(
        "RAU-PAM is a movement to cultivate Pan-African identity and solidarity among young Africans. Through structured programs, debates, and cultural exchanges, we foster a generation that thinks continentally and acts locally.",
      ),
      programmeStatus: "active",
      coreAreas: ["youth_leadership"],
      audiences: ["students", "volunteers"],
      objectives: [
        "Cultivate Pan-African identity and solidarity among young Africans",
        "Run structured programmes, debates and cultural exchanges",
        "Encourage young people to think continentally and act locally",
      ],
      beneficiaries: ["Young Africans in Ghana and beyond"],
      eligibility: ["Young people interested in Pan-African leadership"],
      howToParticipate: paragraphs("Apply to join using the form on this page, or volunteer to help run activities."),
      applicationForm: { enabled: true, formType: "student_application", closedMessage: "" },
    },
  },
  {
    slug: "ghana-investment-tour",
    isDemo: true,
    draft: {
      title: "Ghana Investment Tour",
      shortName: "",
      summary:
        "Investment and financial-literacy education for young people, connecting students with how markets, savings and enterprise work in Ghana.",
      description: paragraphs(
        "Investment and financial-literacy education for young people, connecting students with how markets, savings and enterprise work in Ghana.",
      ),
      programmeStatus: "active",
      coreAreas: ["entrepreneurship_finance"],
      audiences: ["students", "schools"],
      objectives: [
        "Explain how markets, savings and enterprise work in Ghana",
        "Build financial literacy among young people",
      ],
      beneficiaries: ["Students"],
      eligibility: [],
      howToParticipate: paragraphs("Register your interest using the form on this page. Dates will be announced here."),
      applicationForm: { enabled: true, formType: "student_application", closedMessage: "" },
    },
  },
  {
    slug: "create-labs",
    isDemo: false,
    draft: {
      title: "CREATE Innovation Labs",
      shortName: "CREATE Labs",
      summary:
        "A planned network of community-accessible innovation labs that will provide technology, training and employment pathways.",
      description: paragraphs(
        "CREATE Labs is a future initiative. The labs will be community-accessible spaces providing technology (drones, IoT devices, AI tools), training, and employment pathways.",
      ),
      programmeStatus: "planned",
      coreAreas: ["innovation_tech_skills", "ai_robotics_coding", "entrepreneurship_finance"],
      audiences: ["students", "partners"],
      objectives: [
        "Give communities access to drones, IoT devices and AI tools",
        "Provide hands-on technology training",
        "Create pathways into employment",
      ],
      beneficiaries: ["Young people and communities across Ghana"],
      eligibility: [],
      howToParticipate: paragraphs(
        "CREATE Labs is not open yet. Organisations that want to help build the labs can send a partnership enquiry.",
      ),
      applicationForm: {
        enabled: false,
        formType: "school_interest",
        closedMessage: "CREATE Labs is a planned initiative and is not taking applications yet.",
      },
    },
  },
] as const;
