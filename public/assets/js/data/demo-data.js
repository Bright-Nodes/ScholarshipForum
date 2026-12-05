
/* =====================================================================
   2. DEMO DATA (illustrative; replace via the data source below)
   ===================================================================== */
const SCHOLARSHIPS = Object.freeze([
  { id:'s01', title:'Global Excellence Scholarship', country:'Canada', level:'Masters', funding:'Fully Funded', deadline:'2026-12-05', org:'Northbridge University', desc:'Graduate funding for high-achieving international applicants across selected disciplines.' },
  { id:'s02', title:'International Research Fellowship', country:'Germany', level:'Postdoctoral', funding:'Stipend', deadline:'2026-12-12', org:'European Research Network', desc:'Research fellowship supporting early-career researchers working with German host institutions.' },
  { id:'s03', title:'Future Leaders Award', country:'United Kingdom', level:'Masters', funding:'Fully Funded', deadline:'2026-11-30', org:'Global Leadership Trust', desc:'Leadership-focused graduate scholarship with tuition, travel and living support.' },
  { id:'s04', title:'STEM Scholars Program', country:'United States', level:'Undergraduate', funding:'Partial Funding', deadline:'2027-01-10', org:'STEM Access Foundation', desc:'Merit and need-aware awards for international students in STEM disciplines.' },
  { id:'s05', title:'Africa Graduate Research Award', country:'South Africa', level:'PhD', funding:'Fully Funded', deadline:'2026-12-20', org:'African Research Council', desc:'Doctoral funding for research addressing regional development and innovation challenges.' },
  { id:'s06', title:'Pacific Innovation Fellowship', country:'Australia', level:'Fellowship', funding:'Stipend', deadline:'2027-02-01', org:'Pacific Innovation Institute', desc:'Professional fellowship for emerging innovators, researchers and social entrepreneurs.' },
  { id:'s07', title:'Asia Technology Scholarship', country:'Japan', level:'Masters', funding:'Fully Funded', deadline:'2027-01-25', org:'Future Tech Institute', desc:'Graduate scholarship for AI, engineering and technology-related programs.' },
  { id:'s08', title:'Global MBA Access Scholarship', country:'France', level:'MBA', funding:'Partial Funding', deadline:'2027-02-15', org:'International Business School', desc:'Tuition support for globally minded MBA candidates with strong leadership profiles.' },
  { id:'s09', title:'Research Mobility Grant', country:'Global', level:'Conference', funding:'Travel Grant', deadline:'2027-03-15', org:'Open Science Network', desc:'Travel and registration support for researchers presenting accepted work internationally.' },
  { id:'s10', title:'Women in Tech Undergraduate Bursary', country:'Canada', level:'Undergraduate', funding:'Partial Funding', deadline:'2026-11-28', org:'Prairie Digital Futures Fund', desc:'Bursaries for women and gender-diverse students entering computing and engineering programs.' },
  { id:'s11', title:'EdTech Innovators Seed Grant', country:'Nigeria', level:'Early Career', funding:'Seed Grant', deadline:'2027-01-31', org:'Atlantic Learning Collective', desc:'Seed funding and mentoring for young founders building learning technology for African classrooms.' },
  { id:'s12', title:'Teacher Technology Fellowship', country:'Kenya', level:'Professional', funding:'Stipend', deadline:'2026-11-10', org:'East Africa Educators Alliance', desc:'A one-year fellowship for teachers integrating digital tools into K-12 instruction.' }
]);

const FORUM_CATEGORIES = Object.freeze([
  { slug:'scholarships-funding', title:'Scholarships & Funding', desc:'Share scholarships, funding calls and application advice.' },
  { slug:'admissions-applications', title:'Admissions & Applications', desc:'Offers, rejections, waitlists, transfers and application strategy.' },
  { slug:'study-north-america', title:'Study in North America', desc:'Universities, colleges, scholarships and student life in Canada and the US.' },
  { slug:'study-africa', title:'Study in Africa', desc:'Postgraduate programs, research funding and campus life across Africa.' },
  { slug:'study-europe', title:'Study in Europe', desc:'Country-specific university and funding discussions across Europe.' },
  { slug:'fellowships-research', title:'Fellowships & Research', desc:'Research fellowships, postdocs, conferences and grants.' },
  { slug:'edtech-digital-learning', title:'EdTech & Digital Learning', desc:'Online courses, learning tools and building careers in education technology.' },
  { slug:'student-life-finance', title:'Student Life & Finance', desc:'Accommodation, budgeting, work, travel and practical student questions.' }
]);
const CATEGORY_NAMES = Object.freeze(FORUM_CATEGORIES.map(c => c.title));

// Illustrative seed conversations (shown with a "Sample" tag). Two categories are left
// empty on purpose so the "start the first conversation" flow can be seen.
const SAMPLE_POSTS = Object.freeze([
  { id:'sample-1', category:'Scholarships & Funding', title:'Welcome! Share your funding wins and questions', body:'This is the place to ask about eligibility, share deadlines you have found, and help others with their applications.\n\nTip: use the Save button on any scholarship to keep a shortlist in your account.', author:'Bright Nodes Team', uid:null, date:'2026-11-01T12:00:00Z', sample:true },
  { id:'sample-3', category:'Scholarships & Funding', title:'Fully funded vs partial funding: how do you decide?', body:'I have an offer with partial funding (tuition only) and I am waiting on a fully funded one with a later deadline. How do people weigh living costs against the risk of waiting?', author:'Amara O.', uid:null, date:'2026-11-12T18:40:00Z', sample:true },
  { id:'sample-2', category:'Admissions & Applications', title:'How early should I ask for reference letters?', body:'Most programs I am applying to want references 2–3 weeks before the deadline. Is six weeks too early to ask?', author:'Daniel K.', uid:null, date:'2026-11-08T15:20:00Z', sample:true },
  { id:'sample-4', category:'Study in North America', title:'Funding a Masters in Canada as an international student', body:'Beyond university entrance scholarships, what other funding did you combine? I am looking at research assistantships and external awards.', author:'Priya S.', uid:null, date:'2026-11-10T09:05:00Z', sample:true },
  { id:'sample-5', category:'Study in Africa', title:'PhD funding in South Africa: where do I start?', body:'I am finishing a Masters in Lagos and want to do a PhD in South Africa. Should I find a supervisor first or apply for funding first?', author:'Tunde A.', uid:null, date:'2026-11-06T13:30:00Z', sample:true },
  { id:'sample-6', category:'Fellowships & Research', title:'Postdoc fellowship timelines in Germany', body:'For those who have done a postdoc in Germany: how long did it take from application to funding decision?', author:'Lena M.', uid:null, date:'2026-11-03T10:15:00Z', sample:true },
  { id:'sample-7', category:'EdTech & Digital Learning', title:'Best free platforms to learn coding before a STEM degree?', body:'I start a computer science program next fall and want to prepare. Which free platforms actually helped you?', author:'Kwame B.', uid:null, date:'2026-11-13T20:10:00Z', sample:true }
]);
const SAMPLE_REPLIES = Object.freeze([
  { id:'sr-1', postId:'sample-1', body:'Thanks for setting this up! The deadline sorting already saved me from missing one.', author:'Priya S.', uid:null, date:'2026-11-02T08:30:00Z', sample:true },
  { id:'sr-2', postId:'sample-1', body:'Glad it helps. Post any listing you think is missing and we will look into adding it.', author:'Bright Nodes Team', uid:null, date:'2026-11-02T10:05:00Z', sample:true },
  { id:'sr-3', postId:'sample-3', body:'I made a monthly budget for both options. Seeing the actual gap made the decision much easier.', author:'Daniel K.', uid:null, date:'2026-11-13T07:50:00Z', sample:true },
  { id:'sr-4', postId:'sample-2', body:'Six weeks is perfect. Send your referees a short summary of your goals and the program details so they can write something specific.', author:'Amara O.', uid:null, date:'2026-11-08T19:00:00Z', sample:true },
  { id:'sr-5', postId:'sample-2', body:'Agree. Also send a polite reminder a week before the deadline.', author:'Lena M.', uid:null, date:'2026-11-09T11:25:00Z', sample:true },
  { id:'sr-6', postId:'sample-4', body:'I combined an entrance award with a teaching assistantship. Ask the department about TA positions early.', author:'Tunde A.', uid:null, date:'2026-11-11T16:40:00Z', sample:true },
  { id:'sr-7', postId:'sample-5', body:'Find a supervisor first. Many funded PhD places in South Africa are attached to a supervisor\u2019s grant.', author:'Lena M.', uid:null, date:'2026-11-07T09:10:00Z', sample:true },
  { id:'sr-8', postId:'sample-6', body:'About four months for me, including one round of questions from the reviewers.', author:'Daniel K.', uid:null, date:'2026-11-04T14:00:00Z', sample:true }
]);

const ROADMAP = Object.freeze([
  { flag:'scholarships', title:'Scholarship directory', desc:'Search, filter and sort by deadline, country, level and funding type.' },
  { flag:'forum', title:'Community forum', desc:'Members start discussions in moderated categories.' },
  { flag:'savedScholarships', title:'Saved scholarships', desc:'Bookmark opportunities and review your shortlist from your account.' },
  { flag:'activityHistory', title:'My activity', desc:'A private history of every scholarship and forum discussion a member has viewed, saved, posted or marked helpful.' },
  { flag:'deadlineAlerts', title:'Deadline alerts', desc:'Email and push reminders 30, 7 and 1 days before a saved deadline.' },
  { flag:'learningPaths', title:'Learning paths', desc:'Short guided courses on personal statements, references, CVs and interviews.' },
  { flag:'aiMatching', title:'Smart matching', desc:'Personalised scholarship recommendations based on a learner profile.' },
  { flag:'mentorship', title:'Mentor network', desc:'Connect applicants with past award winners for one-to-one guidance.' },
  { flag:'multiLanguage', title:'Multi-language support', desc:'French, Swahili, Yoruba, Hausa and Spanish interfaces for wider reach.' }
]);


export { SCHOLARSHIPS, FORUM_CATEGORIES, CATEGORY_NAMES, SAMPLE_POSTS, SAMPLE_REPLIES, ROADMAP };
