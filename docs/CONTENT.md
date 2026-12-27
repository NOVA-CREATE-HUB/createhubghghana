# Real content we have, and where it came from

> **Use the current site for facts only.** In the user's words it is "raw and dull". Do not replicate anything about it: not its look, layout, colours (emerald), fonts (Space Grotesk/Outfit), glass cards, rotating hero carousel, section labels or page structure.

All of this comes from the organisation's current site, https://www.createhubghana.org/ (Vite/React, read on 2026-12-21), and from the brief. Anything marked **UNVERIFIED** must be seeded with `verified = false` and shown on the public site with a small, honest "figure pending verification" marker until an admin confirms it in the CMS. Never invent statistics, names, quotes or photos. Where we need sample content to show a feature, seed it with `is_demo = true`. The public site marks demo items visibly, as the brief requires.

## Identity
- **Name:** CREATE Hub Ghana
- **Expansion:** Career Readiness through Education, Applications, Technology, and Empowerment
- **Self-description on the current site:** "CREATE Hub Ghana is a Pan-African social tech enterprise committed to empowering communities through education, technology, and innovation. We believe Africa's greatest resource is its people — and our mission is to unlock that potential."
  - Note: the brief calls the organisation a **not-for-profit, youth-focused organisation**. Lead with the brief's framing.
- **Vision:** "To empower every young Ghanaian with the skills, knowledge, and mindset needed to lead in technology, innovation, and social development."
- **Mission:** "To deliver world-class education, mentorship, and resources through experiential learning and community-driven initiatives."
- **Values:** Pan-Africanism, Innovation, Empowerment, Sustainability.
- **Contact:**
  - info@createhubghana.org
  - +233 59 484 9077
  - Bibiani, Western North Region, Ghana
  - CREATE Hub Ghana, Dk Koranye Avenue
- **Logo:** `public/brand/create-hub-ghana-logo.png`, 2000×2000 on white.
  - A Ghana map silhouette with a gradient from deep indigo (about #1B1338, north) to teal (about #06B49A, south), overlaid with a node-and-line network.
  - A condensed uppercase wordmark: "CREATE / HUB / GHANA".
  - The tagline in a geometric sans.
- **Social links:** none found. Leave them empty and editable in the CMS.
- **Sponsoring institution:** not named anywhere. The CMS has a "Sponsor" slot, seeded as demo, to be filled with the approved logo. (The site's phone number matches Nova Create Hub Ltd's. That is unconfirmed, so don't name them.)

## Programmes (current site; impact figures UNVERIFIED)
1. **CHSSET: CREATE High School Summit & Exhibition Tour**
   - Summary: "Inspiring the next generation through immersive STEM exhibitions and summits across Ghana's high schools."
   - Description: "CHSSET brings cutting-edge technology demonstrations, career guidance, and entrepreneurship workshops directly to high schools across Ghana. Our touring exhibition inspires students to pursue careers in STEM while developing critical thinking and innovation skills."
   - Claimed: 5,000 students, 45 schools, 12 clubs (UNVERIFIED).
   - Audience: senior high school (SHS) students and schools.
2. **STEMeep: STEM Empowerment Project**
   - Summary: "Hands-on STEM education for junior high school students, bridging the gap between curriculum and real-world application."
   - Description: "STEMeep targets JHS students with practical, hands-on STEM activities that complement their academic curriculum. From robotics to coding, we make science and technology accessible and exciting for young learners."
   - Claimed: 3,500 students, 30 schools, 150 projects (UNVERIFIED).
3. **RAU-PAM: Real African Union – Pan-African Mandate**
   - Summary: "Building Pan-African consciousness and leadership through education, dialogue, and community action."
   - Description: "RAU-PAM is a movement to cultivate Pan-African identity and solidarity among young Africans. Through structured programs, debates, and cultural exchanges, we foster a generation that thinks continentally and acts locally."
   - Claimed: 1,200 members, 8 chapters, 30 events (UNVERIFIED).
4. **Ghana Investment Tour**
   - Required by the brief and **absent** from the current site.
   - It belongs to the core area "entrepreneurship, financial literacy and investment education".
   - Seed it as a programme with `is_demo = true` and a neutral, factual description: "Investment and financial-literacy education for young people, connecting students with how markets, savings and enterprise work in Ghana." Do not invent dates, venues or partners.
5. **CREATE Labs: CREATE Innovation Labs (FUTURE INITIATIVE)**
   - The current site calls it an existing "for-profit lab network". **The brief overrides this: it must be presented as a future initiative.**
   - Planned: "community-accessible innovation labs providing technology (drones, IoT devices, AI tools), training, and employment pathways".
   - Status label: "Planned". Use future tense throughout.

## Headline impact numbers (home page of the current site; UNVERIFIED)
- 800+ students empowered
- 1 CREATE Club launched
- 3+ schools reached
- 3+ communities impacted

These **contradict** the programme figures above (800 vs 5,000 students). Seed both sets as unverified. The home page uses the conservative set (800+, 3+ schools) until an admin verifies otherwise. This is a deliberate data-integrity feature: every statistic has a `source` and a `verified_at`.

## Partners (logos on the current site)
Absa, Access Bank, COD, Cyprep, ESA, Firefly, GCTU, GET, IoT Network Hub, Konov, Reset Global People, Soko, Stemaide, Such As I Have, XploreBot.
- Logos we have are in `seed-assets/partners/`: absa, access-bank, esa, firefly, gctu, get, iot-network-hub, konov, soko.
- Partners without a logo file get a text-only entry.
- Mark them all "listed on the current site; approval to be confirmed" (`approved = false` until confirmed in the CMS).

## Other content on the current site
- **Campaign:** "Make Africa Borderless Now!" A people-powered movement uniting Africans on the continent and in the diaspora behind a single call to action: let Africans move, trade and thrive freely within the continent. Petition: https://makeafricaborderlessnow.com/ . This is optional, secondary content; it must not lead the home page.
- **Courses ("Learn"):** Introduction to Pan-Africanism, AI Fundamentals for Africa, Financial Literacy 101, Youth Leadership Program, Entrepreneurship in Africa, Research Methods. Seed them as resources with `is_demo = true`.
- **Blog post titles:** "CHSSET 2026: Recap of Our Biggest Tour Yet", "CREATE Labs: Bridging the Digital Divide", "The Case for Pan-African Tech Collaboration", "How AI is Transforming Agriculture in Ghana". These are titles only. Seed them as demo posts and keep the body copy short and factual.
- **Team:** placeholders only on the current site. Do not invent names. Leave the team section empty and manageable in the CMS, or seed it clearly as demo.

## Photography
**We have no real photos yet.** Requested from the organiser.
- Until they arrive, the design must work beautifully without stock "smiling African kids" imagery. That is exactly the irrelevant-imagery penalty.
- Use typographic, map and illustration-led compositions, plus clearly marked image slots in the CMS.
- Do not hotlink or ship unlicensed stock.
