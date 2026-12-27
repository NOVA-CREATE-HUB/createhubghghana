import os
os.chdir('/Users/kalayimaximillan/Documents/GSL/create-hub-ghana/design/prototype')
def head(title, desc, page):
    return f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Geist:wght@300..600&family=Geist+Mono:wght@500&display=swap" rel="stylesheet">
<link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">
<link rel="icon" type="image/png" sizes="512x512" href="assets/favicon-512.png">
<link rel="apple-touch-icon" href="assets/favicon-180.png">
<script src="ghana.js"></script>
<link rel="stylesheet" href="styles.css">
</head>
<body data-page="{page}">
<main id="main">
'''
FOOT = '''</main>
<script src="main.js"></script>
</body>
</html>
'''
ARROW = '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M2 8h11M9 3.5 13.5 8 9 12.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>'
CHIP = ''
def btn(label, href=None, contact=None, variant=''):
    inner = f'<span class="bi" aria-hidden="true">{ARROW}</span><span class="bl">{label}</span>'
    cls = ('btn ' + variant).strip()
    if href: return f'<a class="{cls}" href="{href}">{inner}</a>'
    return f'<button class="{cls}" type="button" data-contact="{contact or ""}">{inner}</button>'
def vis(kind, note=''):
    n = f'<span class="v-note">{note}</span>' if note else ''
    return f'<div class="card-visual">{n}<svg class="dot-visual" data-visual="{kind}" aria-hidden="true"></svg></div>'

PROGS = [
 dict(id='chsset', name='CHSSET', full='CREATE High School Summit &amp; Exhibition Tour', tag='<span class="tag">Senior high</span>', vis='chsset', note='Sample route',
  short='A touring summit and exhibition that brings STEM demos, career guidance and workshops to high schools.',
  points=['Tech demos','Career guidance','Workshops'],
  paras=['CHSSET brings technology demonstrations, career guidance and entrepreneurship workshops directly to high schools across Ghana.','The touring exhibition encourages students to pursue careers in STEM while building critical thinking and innovation skills.'],
  who='Senior high school students and their schools.', how='Headteachers book a visit for their school. Students take part on the day.',
  cta=('school','Book a CHSSET visit')),
 dict(id='stemeep', name='STEMeep', full='STEM Empowerment Project', tag='<span class="tag">Junior high</span>', vis='stemeep',
  short='Hands-on robotics and coding that connect the JHS curriculum to the real world.',
  paras=['STEMeep gives junior high students practical, hands-on STEM activities that complement their academic curriculum.','From robotics to coding, it makes science and technology accessible and exciting for young learners.'],
  who='Junior high school students.', how='Schools invite STEMeep in. Parents can ask us which schools take part.',
  cta=('school','Bring STEMeep to your school')),
 dict(id='rau-pam', name='RAU-PAM', full='Real African Union – Pan-African Mandate', tag='<span class="tag">Young leaders</span>', vis='raupam',
  short='Debates, dialogue and community action that build Pan-African leadership.',
  paras=['RAU-PAM cultivates Pan-African identity and solidarity among young Africans.','Through structured programmes, debates and cultural exchanges, it builds a generation that thinks continentally and acts locally.'],
  who='Young people who want to lead in their communities.', how='Join as a member through the contact form.',
  cta=('join','Join RAU-PAM')),
 dict(id='investment-tour', name='Ghana Investment Tour', full='Financial literacy and investment education', tag='<span class="tag tag-sample">Sample</span>', vis='invest',
  short='How markets, savings and enterprise work in Ghana, taught to young people.',
  paras=['Investment and financial-literacy education for young people, connecting students with how markets, savings and enterprise work in Ghana.','This is sample content. The team adds dates and details in the CMS.'],
  who='Students and young people.', how='Register your interest and we will contact you when dates are set.',
  cta=('join','Register interest')),
 dict(id='create-labs', name='CREATE Labs', full='CREATE Innovation Labs', tag='<span class="tag tag-planned">Planned</span>', vis='labs',
  short='Community innovation labs with drones, IoT and AI tools, plus training and routes into work.',
  paras=['CREATE Labs will be community-accessible innovation labs with drones, IoT devices and AI tools.','They will offer training and pathways into employment. We will share details as plans are confirmed.'],
  who='Young people and communities, once the labs open.', how='Partners can help us build the first lab.',
  cta=('partner','Help us build it')),
]

def card(p, wide=False):
    pts = ''.join(f'<li>{x}</li>' for x in p.get('points', [])) if wide else ''
    ptsl = f'<ul class="points" aria-label="What happens">{pts}</ul>' if pts else ''
    return f'''
        <a class="card{' card-wide' if wide else ''} reveal" href="programmes.html#{p['id']}" aria-labelledby="c-{p['id']}">
          {vis(p['vis'], p.get('note','') if wide else '')}
          <div class="card-body">
            {p['tag']}
            <h3 id="c-{p['id']}">{p['name']}</h3>
            <p class="desc">{p['short']}</p>
            {ptsl}
            <div class="card-foot"><span aria-hidden="true">Learn more</span><span class="arrow-btn">{ARROW}</span></div>
          </div>
        </a>'''

# ---------------- index ----------------
TABS_SECTION = """  <section class="section" id="programmes" aria-labelledby="prog-h">
    <div class="wrap">
      <div class="section-head">
        <div>
          <p class="kicker">What we do</p>
          <h2 id="prog-h" class="reveal">Programmes for every stage of school.</h2>
        </div>
        <a class="text-link" href="programmes.html">All programmes """+ARROW+"""</a>
      </div>
      <div class="bento">"""+card(PROGS[0], True)+''.join(card(p) for p in PROGS[1:])+"""
      </div>
    </div>
  </section>

"""

logos = [('absa','Absa'),('access-bank','Access Bank'),('esa','ESA'),('firefly','Firefly'),('gctu','GCTU'),('get','Ghana EdTech Alliance (GET)'),('iot-network-hub','IoT Network Hub'),('konov','Konov'),('soko','Soko Aerial')]
# ---- new home page (v6): orbit hero + Figma sections, our left-aligned text layout ----
PARTNERS_ALL = [('absa','Absa'),('access-bank','Access Bank'),(None,'COD Realty &amp; Properties'),(None,'Cyprep'),('esa','ESA'),
  ('firefly','Firefly IO'),('gctu','GCTU'),('get','Ghana EdTech Alliance'),('iot-network-hub','IoT Network Hub'),('konov','Konov'),
  (None,'Reset Global People'),('soko','Soko Aerial'),(None,'Stemaide'),(None,'Such As I Have'),(None,'XploreBot')]
def pcell(f, n):
    if f: return f'<li class="pcell"><img src="assets/partners/{f}.png" alt="{n}" loading="lazy"></li>'
    return f'<li class="pcell pcell-text"><span>{n}</span></li>'
PGRID = ''.join(pcell(f, n) for f, n in PARTNERS_ALL)

SLIDES = [
  dict(id='chsset', img='chsset-auditorium', name='CREATE High School Summit &amp; Exhibition Tour', h='Bringing science and technology to Ghana’s high schools.',
       p='CHSSET brings technology demonstrations, career guidance and entrepreneurship workshops directly to senior high schools.', cta=('Book a CHSSET visit', None, 'school')),
  dict(id='stemeep', img='stemeep-circuit', name='STEMeep · STEM Empowerment Project', h='Robotics and coding that make the JHS curriculum real.',
       p='Practical, hands-on STEM activities for junior high students, from robotics to coding.', cta=('Explore STEMeep', 'programmes.html#stemeep', None)),
  dict(id='rau-pam', img='raupam-students', name='RAU-PAM · Real African Union – Pan-African Mandate', h='Young leaders who think continentally and act locally.',
       p='Debates, dialogue and cultural exchange that build Pan-African identity and leadership.', cta=('Join RAU-PAM', None, 'join')),
  dict(id='investment-tour', img='invest-laptop', name='Ghana Investment Tour · Sample programme', h='How markets, savings and enterprise work in Ghana.',
       p='Financial-literacy and investment education for young people. Sample content: the team adds dates in the CMS.', cta=('Register interest', None, 'join')),
]
def slide(i, s):
    lab, href, contact = s['cta']
    b = btn(lab, href=href, variant='btn-on-dark') if href else btn(lab, contact=contact, variant='btn-on-dark')
    return f'''
        <article class="fs-slide{' is-on' if i == 0 else ''}" id="fs-{s['id']}" aria-roledescription="slide" aria-label="{i+1} of {len(SLIDES)}"{'' if i == 0 else ' hidden'}>
          <img class="fs-img" src="assets/photos/{s['img']}.webp" srcset="assets/photos/{s['img']}-sm.webp 800w, assets/photos/{s['img']}.webp 2000w" sizes="100vw" alt="" loading="{'eager' if i == 0 else 'lazy'}">
          <div class="wrap fs-copy">
            <p class="fs-name">{s['name']}</p>
            <h3>{s['h']}</h3>
            <p class="fs-text">{s['p']}</p>
            {b}
          </div>
        </article>'''
SLIDES_HTML = ''.join(slide(i, s) for i, s in enumerate(SLIDES))

RING_LOGOS = ''.join(f'<i style="background-image:url(assets/partners/{f}.png)"></i>' for f in ['absa','access-bank','gctu','firefly'])

idx = head('CREATE Hub Ghana · Helping young Ghanaians lead in technology','CREATE Hub Ghana is a youth tech nonprofit in Bibiani bringing hands-on STEM, career guidance and leadership programmes to schools across Ghana.','home') + f'''
  <section class="oh" aria-labelledby="hero-h">
    <div class="wrap oh-grid">
      <div class="oh-copy">
        <p class="kicker">Youth tech nonprofit · Bibiani, Western North</p>
        <h1 id="hero-h"><span>Helping young Ghanaians</span> <span class="l2">lead in technology.</span></h1>
        <p class="lede">Hands-on STEM, career guidance and leadership programmes for schools across Ghana.</p>
        <div class="actions">
          {btn('Explore programmes', href='programmes.html')}
          {btn('Book a school visit', contact='school', variant='btn-gold')}
        </div>
        <p class="oh-backers"><span class="oh-logos" aria-hidden="true">{RING_LOGOS}</span><span>Supported by Absa, Access Bank, GCTU <a href="partners.html">and more partners</a>.</span></p>
      </div>
      <div class="oh-box">
        <div class="oh-stage" aria-hidden="true">
          <div class="oh-disc"></div>
          <div class="oh-3d"><div class="oh-world">
            <img class="oh-person" src="assets/photos/hero-student.webp" width="1000" height="1098" alt="" fetchpriority="high">
            <div class="oh-ringwrap"><div class="oh-orb"><div class="oh-line"></div><div class="oh-spin"></div></div></div>
          </div></div>
          <div class="oh-card oh-card-l">
            <span class="oh-route"><b></b><b></b><b></b><b></b></span>
            <h4>Bring CHSSET to your school.</h4>
            <p>Tech demos, career talks and workshops.</p>
          </div>
          <div class="oh-card oh-card-r">
            <span class="oh-faces"><i style="background-image:url(assets/photos/face-1.webp)"></i><i style="background-image:url(assets/photos/face-2.webp)"></i><i style="background-image:url(assets/photos/face-3.webp)"></i><i class="plus">+</i></span>
            <h4>800+ students empowered.</h4>
            <p>Figure pending verification.</p>
          </div>
          <div class="oh-badge">
            <svg viewBox="0 0 140 140"><defs><path id="badge-c" d="M70 70m-55 0a55 55 0 1 1 110 0a55 55 0 1 1-110 0"/></defs><text textLength="342" lengthAdjust="spacingAndGlyphs"><textPath href="#badge-c">CAREER READINESS · EDUCATION · APPLICATIONS · TECHNOLOGY · EMPOWERMENT ·</textPath></text></svg>
            <img src="assets/logo.webp" alt="">
          </div>
        </div>
        <p class="sr-only">Photo: a student looking up through a virtual reality headset, circled by cards for our programmes.</p>
      </div>
    </div>
  </section>

  <section class="section about-home" id="about" aria-labelledby="about-h">
    <div class="wrap">
      <p class="kicker">About us</p>
      <div class="split">
        <h2 id="about-h" class="two-tone reveal"><span>CREATE Hub</span> <span class="l2">Ghana</span></h2>
        <div class="split-copy reveal">
          <p class="intro">CREATE Hub Ghana is a not-for-profit, youth-focused organisation supported by a sponsoring institution.</p>
          <p>It empowers young people through practical education, technology, innovation, entrepreneurship and economic literacy, with a focus on expanding access to opportunities.</p>
        </div>
      </div>
      <div class="photo-row reveal">
        <figure><img src="assets/photos/classroom-laptop-sm.webp" alt="Two pupils working together on a laptop in a classroom" loading="lazy"></figure>
        <figure><img src="assets/photos/labs-drone-sm.webp" alt="A young woman assembling a drone at a workbench" loading="lazy"></figure>
        <figure><img src="assets/photos/strip-students-sm.webp" alt="Two students concentrating on a shared screen" loading="lazy"></figure>
      </div>
      <div class="split split-low">
        <p class="statement reveal">Young people deserve practical routes into work. CREATE Hub Ghana brings STEM, technology and enterprise skills to students and schools, so more of them can start building the future they want.</p>
        <div class="split-copy reveal">
          <p>Our mission is to deliver world-class education, mentorship and resources through experiential learning and community-driven initiatives.</p>
          {btn('Our story', href='about.html')}
        </div>
      </div>
    </div>
  </section>

  <section class="featured" aria-roledescription="carousel" aria-labelledby="fs-h">
    <h2 id="fs-h" class="sr-only">Featured programmes</h2>
    <div class="fs-track">{SLIDES_HTML}
    </div>
    <div class="wrap fs-top">
      <p class="fs-label">Featured programme <span class="fs-count"><span data-fs-i>01</span> / {len(SLIDES):02d}</span></p>
      <div class="fs-arrows">
        <button class="fs-arrow" type="button" data-fs="-1" aria-label="Previous programme"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M14 8H3M7 3.5 2.5 8 7 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
        <button class="fs-arrow" type="button" data-fs="1" aria-label="Next programme">{ARROW}</button>
      </div>
    </div>
    <div class="wrap fs-progress" aria-hidden="true"><span></span></div>
  </section>

''' + TABS_SECTION + f'''  <section class="commit" aria-labelledby="commit-h">
    <img class="bg" src="assets/photos/commit-schoolgirl.webp" srcset="assets/photos/commit-schoolgirl-sm.webp 800w, assets/photos/commit-schoolgirl.webp 2000w" sizes="100vw" alt="" loading="lazy">
    <div class="wrap">
      <h2 class="kicker" id="commit-h">Our commitments</h2>
      <p class="statement reveal">Driven by purpose. Focused on young people. Fuelled by opportunity. CREATE Hub Ghana exists to prepare Ghana’s next generation for work and enterprise.</p>
    </div>
  </section>

  <section class="impact" id="impact" aria-labelledby="impact-h">
    <img class="bg" src="assets/photos/impact-girls.webp" srcset="assets/photos/impact-girls-sm.webp 800w, assets/photos/impact-girls.webp 2000w" sizes="100vw" alt="" loading="lazy">
    <div class="wrap">
      <h2 class="kicker" id="impact-h">Our impact</h2>
      <dl class="stats reveal">
        <div><dt>Students empowered</dt><dd class="num">800+</dd><dd class="pending">Pending verification</dd></div>
        <div><dt>Schools reached</dt><dd class="num">3+</dd><dd class="pending">Pending verification</dd></div>
        <div><dt>Communities impacted</dt><dd class="num">3+</dd><dd class="pending">Pending verification</dd></div>
        <div><dt>CREATE Club launched</dt><dd class="num">1</dd><dd class="pending">Pending verification</dd></div>
      </dl>
    </div>
  </section>

  <section class="section" aria-labelledby="trust-h">
    <div class="wrap">
      <p class="kicker">Trusted by</p>
      <div class="section-head">
        <h2 id="trust-h" class="reveal">Partners who back young people in Ghana.</h2>
        <a class="text-link" href="partners.html">Partner with us {ARROW}</a>
      </div>
      <ul class="pgrid reveal">{PGRID}</ul>
      <p class="note">Partners listed on our current website. Each partner’s approval is being confirmed before launch.</p>
    </div>
  </section>

  <section class="section involve" id="get-involved" aria-labelledby="inv-h">
    <div class="wrap">
      <p class="kicker">Join our mission</p>
      <div class="split">
        <h2 id="inv-h" class="two-tone reveal"><span>Get</span> <span class="l2">involved</span></h2>
        <div class="split-copy reveal">
          <p class="statement">CREATE Hub Ghana opens doors for young people. This work depends on students, schools, volunteers and partners who share the goal.</p>
          <p>Headteachers can book a CHSSET visit. Companies and funders can sponsor a programme. Students and volunteers can join one.</p>
          <div class="actions">
            {btn('Join a programme', contact='join', variant='btn-gold')}
            {btn('Volunteer with us', contact='other')}
          </div>
        </div>
      </div>
    </div>
  </section>

  <section class="section where" aria-labelledby="where-h">
    <div class="wrap where-grid">
      <figure class="where-map reveal"><svg data-ghana-full role="img" aria-label="Map of Ghana with Bibiani and sample CHSSET tour stops marked"></svg><figcaption><span class="dot-gold" aria-hidden="true"></span>Tour stops are sample data</figcaption></figure>
      <div>
        <p class="kicker">Where we work</p>
        <h2 id="where-h" class="reveal">Rooted in Bibiani, touring Ghana.</h2>
        <dl class="where-list reveal">
          <div><dt>Head office</dt><dd>Dk Koranye Avenue, Bibiani, Western North</dd></div>
          <div><dt>CHSSET tour</dt><dd>Senior high schools across the regions</dd></div>
          <div><dt>Partner schools</dt><dd>Listed here once confirmed</dd></div>
          <div><dt>CREATE Labs</dt><dd>Planned community innovation labs</dd></div>
        </dl>
      </div>
    </div>
  </section>

''' + FOOT
open('index.html','w').write(idx)


# ---------------- programmes ----------------
items = ''
for p in PROGS:
    items += f'''
      <article class="prog" id="{p['id']}">
        <h2 class="prog-h"><button class="prog-btn" type="button" aria-expanded="false" aria-controls="body-{p['id']}">
          <span class="prog-title"><span class="prog-name">{p['name']}</span><span class="prog-full">{p['full']}</span></span>
          {p['tag']}<span class="plus" aria-hidden="true"></span>
        </button></h2>
        <div class="prog-body" id="body-{p['id']}" role="region" aria-label="{p['name']}">
          <div class="prog-inner"><div class="prog-grid">
            <div class="prog-copy">{''.join(f'<p>{x}</p>' for x in p['paras'])}
              <dl><div><dt>Who it's for</dt><dd>{p['who']}</dd></div><div><dt>How to take part</dt><dd>{p['how']}</dd></div></dl>
              <div class="actions">{btn(p['cta'][1], contact=p['cta'][0])}</div>
            </div>
            {vis(p['vis'], p.get('note',''))}
          </div></div>
        </div>
      </article>'''
prog = head('Programmes · CREATE Hub Ghana','CHSSET, STEMeep, RAU-PAM, the Ghana Investment Tour and the planned CREATE Labs: hands-on programmes from junior high to young leaders.','programmes') + f'''
  <section class="page-hero">
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><span aria-current="page">Programmes</span></nav>
      <h1 class="reveal">Programmes</h1>
      <p class="lede reveal">Hands-on learning from junior high classrooms to young leaders. Open one to see who it's for and how to take part.</p>
      <div class="photo-row page-photos reveal"><figure><img src="assets/photos/chsset-auditorium-sm.webp" alt="Senior high students watching a CHSSET session in an auditorium" loading="lazy"></figure><figure><img src="assets/photos/stemeep-circuit-sm.webp" alt="Hands wiring a circuit board during a STEM session" loading="lazy"></figure><figure><img src="assets/photos/raupam-students-sm.webp" alt="Students in school uniform at a programme session" loading="lazy"></figure></div>
    </div>
  </section>
  <section class="section-tight">
    <div class="wrap prog-list">{items}
    </div>
  </section>
''' + FOOT
open('programmes.html','w').write(prog)

# ---------------- about ----------------
ICONS = {
 'Pan-Africanism': '<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/>',
 'Innovation': '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z"/>',
 'Empowerment': '<path d="M4 20 10 14l4 4 6-8"/><path d="M15 10h5v5"/>',
 'Sustainability': '<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15"/><path d="M5 19c3-4 6-6 9-8"/>',
}
values = ''.join(f'<li class="value reveal"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{d}</svg>{n}</li>' for n,d in ICONS.items())
acr = [('C','Career'),('R','Readiness'),('E','Education'),('A','Applications'),('T','Technology'),('E','Empowerment')]
acro = ''.join(f'<li class="reveal"><b aria-hidden="true">{l}</b><span>{w}</span></li>' for l,w in acr)
about = head('About us · CREATE Hub Ghana','CREATE Hub Ghana is a youth-focused nonprofit in Bibiani, Western North, helping young Ghanaians lead in technology, innovation and social development.','about') + f'''
  <section class="page-hero">
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><span aria-current="page">About us</span></nav>
      <h1 class="reveal">About CREATE Hub Ghana</h1>
      <p class="lede reveal">Our vision is to empower every young Ghanaian with the skills, knowledge and mindset needed to lead in technology, innovation and social development.</p>
      <div class="photo-row page-photos reveal"><figure><img src="assets/photos/impact-girls-sm.webp" alt="Two schoolgirls in uniform talking on their campus" loading="lazy"></figure><figure><img src="assets/photos/labs-drone-sm.webp" alt="A young woman assembling a drone at a workbench" loading="lazy"></figure><figure><img src="assets/photos/commit-schoolgirl-sm.webp" alt="A schoolgirl carrying her bag and exercise book" loading="lazy"></figure></div>
    </div>
  </section>

  <section class="section-tight" aria-labelledby="name-h">
    <div class="wrap">
      <h2 class="h-small" id="name-h">What CREATE stands for</h2>
      <ol class="acronym">{acro}</ol>
    </div>
  </section>

  <section class="mission" aria-labelledby="mission-h">
    <div class="wrap">
      <h2 class="h-small" id="mission-h">Our mission</h2>
      <p class="mission-text reveal">To deliver world-class education, mentorship and resources through experiential learning and community-driven initiatives.</p>
      <h2 class="h-small" id="values-h">Our values</h2>
      <ul class="values" aria-labelledby="values-h">{values}</ul>
    </div>
  </section>

  <section class="section" aria-labelledby="find-h">
    <div class="wrap find">
      <div class="find-card reveal">
        <h2 id="find-h">Find us in Bibiani</h2>
        <dl>
          <div><dt>Address</dt><dd>CREATE Hub Ghana, Dk Koranye Avenue<br>Bibiani, Western North Region</dd></div>
          <div><dt>Email</dt><dd><a href="mailto:info@createhubghana.org">info@createhubghana.org</a></dd></div>
          <div><dt>Phone</dt><dd><a href="tel:+233594849077">+233 59 484 9077</a></dd></div>
        </dl>
        <div class="actions" style="margin-top:28px">{btn('Send us a message', contact='other')}</div>
      </div>
      <figure class="find-map reveal"><svg data-ghana-crop role="img" aria-label="Map of the Western North area with Bibiani marked"></svg></figure>
    </div>
  </section>
''' + FOOT
open('about.html','w').write(about)

# ---------------- partners ----------------
tiles = ''.join(f'<li class="logo-tile reveal"><img src="assets/partners/{f}.png" alt="{n}"></li>' for f,n in logos)
partners = head('Partners · CREATE Hub Ghana','Organisations that support CREATE Hub Ghana, and how your company or institution can partner with us.','partners') + f'''
  <section class="page-hero">
    <div class="wrap">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="index.html">Home</a><span aria-hidden="true">/</span><span aria-current="page">Partners</span></nav>
      <h1 class="reveal">Partners and supporters</h1>
      <p class="lede reveal">Companies, universities and organisations that have backed our work with young people.</p>
    </div>
  </section>
  <section class="section-tight">
    <div class="wrap">
      <ul class="logos">{tiles}</ul>
      <p class="also">Also supported by <b>COD</b>, <b>Cyprep</b>, <b>Reset Global People</b>, <b>Stemaide</b> and <b>Such As I Have</b>.</p>
    </div>
  </section>
  <section class="section-tight">
    <div class="wrap">
      <div class="partner-card reveal">
        <h2>Work with us</h2>
        <p class="lede">Three ways your organisation can help young Ghanaians.</p>
        <ul class="ways">
          <li class="way"><h3>Sponsor a programme</h3>Fund a CHSSET stop, a STEMeep club or a RAU-PAM event.</li>
          <li class="way"><h3>Share expertise</h3>Send engineers, founders or mentors to speak and run workshops.</li>
          <li class="way"><h3>Equip the labs</h3>Help us build CREATE Labs with equipment and space.</li>
        </ul>
        <div class="actions">{btn('Start a conversation', contact='partner')}</div>
      </div>
    </div>
  </section>
''' + FOOT
open('partners.html','w').write(partners)
print('ok')
