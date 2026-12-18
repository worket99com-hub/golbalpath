import type { Band, FactorId, GapId, NoteId } from './checker';

export type Lang = 'en' | 'ru';
export type QuestionId =
  | 'country' | 'purpose' | 'employment' | 'years' | 'income' | 'savings' | 'seasoned' | 'days'
  | 'travelled' | 'refusals' | 'ties' | 'payer' | 'admission' | 'english' | 'jobOffer';
type UiKey =
  | 'next' | 'back' | 'see_result' | 'start_again' | 'step_of' | 'disclaimer' | 'needed' | 'have' | 'refusal_context'
  | 'why_points' | 'lang_en' | 'lang_ru' | 'your_file' | 'fixes' | 'choose_country' | 'savings_placeholder' | 'factors'
  | 'docs' | 'read_guide' | 'no_gaps' | 'pts' | 'checklist' | 'practice' | 'more' | 'skip_none';
export type CheckerCopy = {
  ui: Record<UiKey, string>;
  questions: Record<QuestionId, { q: string; hint?: string; options?: Record<string, string> }>;
  factors: Record<FactorId, string>;
  gaps: Record<GapId, { what: string; fix: string }>;
  notes: Record<NoteId, string>;
  bands: Record<Band, string>;
  points: Record<PointKey, string>;
};
type PointKey =
  | 'x1_5' | 'x1' | 'x0_6' | 'below' | 'job_3plus' | 'job_1to3' | 'job_lt1' | 'ties_any' | 'ties_none' | 'exp_none'
  | 'col_factor' | 'col_answer' | 'col_points' | 'basis_title' | 'basis_text' | 'ties_each' | 'scaled';

const en: CheckerCopy = {
  ui: {
    next: 'Next', back: 'Back', see_result: 'See my result', start_again: 'Start again',
    step_of: 'Question {n} of {total}',
    disclaimer: 'Self-check of your file, not a prediction.',
    needed: 'Money to show for this visa: {amount}', have: 'Money you have: {amount}',
    refusal_context: 'In {year}, {rate}% of Pakistani applicants for this visa were refused.',
    why_points: 'How the points work', lang_en: 'English', lang_ru: 'Roman Urdu', your_file: 'Your file',
    fixes: 'Fix these first', choose_country: 'Choose a country', savings_placeholder: 'e.g. 8,00,000',
    factors: 'Point by point', docs: 'Documents that help', read_guide: 'see them in the guide',
    no_gaps: 'No big gaps. Keep every document neat, recent and true.', pts: '{p} of {m}',
    checklist: 'Make my document checklist', practice: 'Practise the interview', more: 'Next steps',
    skip_none: 'Neither of these',
  },
  questions: {
    country: { q: 'Which country are you applying to?' },
    purpose: { q: 'What kind of visa?', options: { visit: 'Visit or tourist', study: 'Study', work: 'Work' } },
    employment: {
      q: 'What do you do now?',
      options: { employed: 'Salaried job', business: 'Own business', student: 'Student', unemployed: 'Not working right now', retired: 'Retired or on pension' },
    },
    years: { q: 'How long have you been in this job or business?', options: { lt1: 'Less than 1 year', '1to3': '1 to 3 years', '3plus': 'More than 3 years' } },
    income: {
      q: 'What is your monthly income?',
      options: { lt50k: 'Under Rs 50,000', '50to150k': 'Rs 50,000 to 1,50,000', '150to400k': 'Rs 1,50,000 to 4,00,000', '400kplus': 'Over Rs 4,00,000' },
    },
    savings: {
      q: 'How much money does the person paying have in the bank right now?',
      hint: 'In rupees. Count only money in accounts in your name or the payer’s name.',
    },
    seasoned: { q: 'Has this money been in the account for 6 months or more?', options: { yes: 'Yes, 6 months or more', no: 'No, most of it came in recently' } },
    days: { q: 'How long is your trip?', options: { '7': 'About a week', '14': 'About two weeks', '30': 'About a month' } },
    travelled: {
      q: 'Where have you travelled before?',
      options: { none: 'Never outside Pakistan', gcc_asia: 'Gulf or Asia (UAE, Saudi Arabia, Malaysia, Thailand…)', schengen_uk_us: 'UK, US, Canada, Australia or Schengen' },
    },
    refusals: { q: 'Has any country refused you a visa before?', options: { none: 'Never', one: 'Once', two_plus: 'Two times or more' } },
    ties: {
      q: 'What do you have in Pakistan? Pick all that apply.',
      hint: 'Pick none if neither applies.',
      options: { family: 'Spouse or children living in Pakistan', property: 'House, land or shop in my name' },
    },
    payer: { q: 'Who is paying for this?', options: { self: 'I am', family: 'Parents, spouse or close family', other: 'Someone else (a friend, or the person inviting me)' } },
    admission: { q: 'Do you have an admission letter?', options: { unconditional: 'Yes, unconditional', conditional: 'Yes, but conditional', none: 'Not yet' } },
    english: {
      q: 'Have you taken the English test the university asked for (IELTS, PTE, TOEFL…)?',
      options: { yes: 'Yes', no: 'Not yet', not_needed: 'The university waived it' },
    },
    jobOffer: { q: 'Do you have a job offer from an employer licensed to sponsor visas?', options: { yes: 'Yes', no: 'Not yet' } },
  },
  factors: {
    funds: 'Money to show', seasoned: 'How long the money has been there', work: 'Work and how long', income: 'Monthly income',
    travel: 'Travel history', refusals: 'Past refusals', ties: 'Ties in Pakistan', admission: 'Admission letter',
    english: 'English test', job_offer: 'Job offer', experience: 'Work experience',
  },
  gaps: {
    funds_short: {
      what: 'The money you can show is less than this visa needs.',
      fix: 'Show more savings, or add a close family member as sponsor with their bank statement. Do not borrow money just for the statement; officers notice.',
    },
    funds_recent: {
      what: 'Money that arrived recently looks borrowed.',
      fix: 'Let it stay in the account for a few months, or explain with proof in your cover letter where it came from (a property sale, a bonus).',
    },
    no_job: {
      what: 'Without work, officers doubt that you will return.',
      fix: 'A family member with a steady income can sponsor you. Add their letter and bank statement, and every proof of your ties to Pakistan.',
    },
    short_job: {
      what: 'A new job or business counts as a weaker tie.',
      fix: 'Get a letter from your employer approving your leave and giving your return date, plus recent salary slips (or business papers and tax number).',
    },
    student_ties: {
      what: 'Students have fewer ties of their own.',
      fix: 'Get a letter from your college or university confirming you are enrolled and when classes restart.',
    },
    low_income: {
      what: 'Your income is low for this trip.',
      fix: 'Show income proof (salary slips or tax returns). If family is paying, add a sponsor letter.',
    },
    no_travel: {
      what: 'With no travel history, the officer has little to go on.',
      fix: 'Trips to easier countries (Turkey, UAE, Malaysia) build history. Include old passports with any past visas.',
    },
    past_refusal: {
      what: 'A past refusal will be checked.',
      fix: 'Always declare it. Read the reason in the refusal letter and show in your cover letter what has changed since.',
    },
    weak_ties: {
      what: 'Few ties to Pakistan raise doubts that you will return.',
      fix: 'Show property papers, your family registration certificate or marriage certificate, and anything else waiting for you at home.',
    },
    admission: {
      what: 'No unconditional admission yet.',
      fix: 'Meet the conditions and get an unconditional offer (or CAS, I-20 or CoE) before you apply.',
    },
    english: { what: 'The English test is missing.', fix: 'Take the test the university asked for and use the same score in your application.' },
    job_offer: {
      what: 'Most work visas need a job offer from a licensed sponsor.',
      fix: 'Look for employers on the country’s official sponsor list. Never pay an agent for a job offer.',
    },
    experience: { what: 'Little work experience for a work visa.', fix: 'Collect experience letters and attested degrees; they carry weight.' },
  },
  notes: {
    sponsor_docs: 'Family is paying: add their sponsor letter, bank statement and proof of your relationship.',
    third_party: 'Someone outside your family is paying. Embassies look harder at this: show why they are paying and that they can afford it.',
    no_fixed_amount: 'We have no fixed amount for this visa, so money is not scored. Show enough for your whole stay.',
  },
  bands: { weak: 'Weak', fair: 'Fair', strong: 'Strong' },
  points: {
    x1_5: '1.5 times the money needed, or more', x1: 'At least the money needed', x0_6: 'At least 60% of it', below: 'Less than that',
    job_3plus: 'Job or business, more than 3 years', job_1to3: 'Job or business, 1 to 3 years', job_lt1: 'Job or business, under 1 year',
    ties_any: 'Family or property in Pakistan', ties_none: 'Neither', exp_none: 'No job or business now',
    col_factor: 'What counts', col_answer: 'Your answer', col_points: 'Points',
    basis_title: 'What this is based on',
    basis_text: 'Embassies refuse visit and study visas mostly for the same reasons: not enough money, doubts that you will go home, and an unclear purpose. The points follow those rules. Out of 100: Strong is 70 or more, Fair is 45 to 69, Weak is under 45.',
    ties_each: 'Family and property count 5 points each.',
    scaled: 'If we have no money figure for a visa, money is left out and the other points are scaled to 100.',
  },
};

const ru: CheckerCopy = {
  ui: {
    next: 'Agla', back: 'Wapas', see_result: 'Nateeja dekhein', start_again: 'Dobara shuru karein',
    step_of: 'Sawal {n} / {total}',
    disclaimer: 'Yeh aap ki file ka self-check hai, prediction nahi.',
    needed: 'Is visa ke liye dikhane wali raqam: {amount}', have: 'Aap ke paas: {amount}',
    refusal_context: '{year} mein is visa ke {rate}% Pakistani applicants refuse hue.',
    why_points: 'Points kaise diye gaye', lang_en: 'English', lang_ru: 'Roman Urdu', your_file: 'Aap ki file',
    fixes: 'Pehle yeh theek karein', choose_country: 'Mulk chunein', savings_placeholder: 'maslan 8,00,000',
    factors: 'Har cheez ke points', docs: 'Madadgar documents', read_guide: 'guide mein dekhein',
    no_gaps: 'Koi bari kami nahi. Har document saaf, taaza aur sach ho.', pts: '{m} mein se {p}',
    checklist: 'Meri documents checklist banayein', practice: 'Interview ki tayyari karein', more: 'Agla qadam',
    skip_none: 'In mein se koi nahi',
  },
  questions: {
    country: { q: 'Aap kis mulk ka visa lena chahte hain?' },
    purpose: { q: 'Kis qisam ka visa?', options: { visit: 'Visit ya sair', study: 'Parhai (study)', work: 'Naukri (work)' } },
    employment: {
      q: 'Aap aajkal kya karte hain?',
      options: { employed: 'Naukri (salary)', business: 'Apna karobar', student: 'Student', unemployed: 'Abhi koi kaam nahi', retired: 'Retired ya pension' },
    },
    years: { q: 'Is naukri ya karobar ko kitna arsa hua?', options: { lt1: '1 saal se kam', '1to3': '1 se 3 saal', '3plus': '3 saal se zyada' } },
    income: {
      q: 'Aap ki mahana aamdani kitni hai?',
      options: { lt50k: 'Rs 50,000 se kam', '50to150k': 'Rs 50,000 se 1,50,000', '150to400k': 'Rs 1,50,000 se 4,00,000', '400kplus': 'Rs 4,00,000 se zyada' },
    },
    savings: {
      q: 'Jo kharcha dega, us ke bank account mein abhi kitni raqam hai?',
      hint: 'Rupees mein likhein. Sirf woh raqam ginein jo aap ke ya kharcha dene wale ke naam account mein hai.',
    },
    seasoned: { q: 'Kya yeh raqam 6 mahine ya us se zyada se account mein hai?', options: { yes: 'Haan, 6 mahine ya zyada se', no: 'Nahi, zyada tar haal hi mein aayi hai' } },
    days: { q: 'Safar kitne din ka hai?', options: { '7': 'Taqreeban 1 hafta', '14': 'Taqreeban 2 haftay', '30': 'Taqreeban 1 mahina' } },
    travelled: {
      q: 'Pehle kahan kahan safar kar chuke hain?',
      options: { none: 'Kabhi Pakistan se bahar nahi gaye', gcc_asia: 'Gulf ya Asia (UAE, Saudi Arabia, Malaysia, Thailand…)', schengen_uk_us: 'UK, US, Canada, Australia ya Schengen' },
    },
    refusals: { q: 'Kya pehle kabhi kisi mulk ne aap ka visa refuse kiya hai?', options: { none: 'Kabhi nahi', one: 'Ek dafa', two_plus: 'Do ya zyada dafa' } },
    ties: {
      q: 'Pakistan mein aap ka kya hai? Jo jo laagu ho, chun lein.',
      hint: 'Agar dono laagu nahi to koi nahi chunein.',
      options: { family: 'Biwi/shohar ya bachay Pakistan mein rehte hain', property: 'Ghar, zameen ya dukaan mere naam par' },
    },
    payer: { q: 'Kharcha kaun dega?', options: { self: 'Main khud', family: 'Walidain, biwi/shohar ya qareebi rishtedar', other: 'Koi aur (dost, ya bulane wala)' } },
    admission: { q: 'Kya aap ke paas admission letter hai?', options: { unconditional: 'Haan, unconditional', conditional: 'Haan, lekin conditional', none: 'Abhi nahi' } },
    english: {
      q: 'Kya university ka manga hua English test (IELTS, PTE, TOEFL…) ho chuka hai?',
      options: { yes: 'Haan', no: 'Abhi nahi', not_needed: 'University ne chhoot de di hai' },
    },
    jobOffer: { q: 'Kya aap ke paas kisi aise employer ki job offer hai jo visa sponsor kar sakta hai?', options: { yes: 'Haan', no: 'Abhi nahi' } },
  },
  factors: {
    funds: 'Dikhane wali raqam', seasoned: 'Raqam kab se account mein', work: 'Kaam aur arsa', income: 'Mahana aamdani',
    travel: 'Safar ki history', refusals: 'Pichle refusals', ties: 'Pakistan se rishtay', admission: 'Admission letter',
    english: 'English test', job_offer: 'Job offer', experience: 'Kaam ka tajurba',
  },
  gaps: {
    funds_short: {
      what: 'Aap ki dikhai gayi raqam is visa ki zaroorat se kam hai.',
      fix: 'Zyada savings dikhayein, ya kisi qareebi rishtedar ko sponsor banayein aur un ka bank statement lagayein. Sirf statement ke liye udhaar paisa na dalwayein, officer pakar lete hain.',
    },
    funds_recent: {
      what: 'Haal hi mein aayi raqam udhaar lagti hai.',
      fix: 'Raqam ko kuch mahine account mein rehne dein, ya cover letter mein saboot ke sath batayein ke yeh kahan se aayi (jaidad ki farokht, bonus waghera).',
    },
    no_job: {
      what: 'Kaam na hone par officer ko shak hota hai ke aap wapas aayenge.',
      fix: 'Mustaqil aamdani wala koi rishtedar sponsor ban sakta hai. Un ka letter aur bank statement lagayein, aur Pakistan se rishton ka har saboot.',
    },
    short_job: {
      what: 'Nai naukri ya naya karobar kamzor rishta samjha jata hai.',
      fix: 'Employer se NOC lein jis mein chhutti ki manzoori aur wapsi ki tareekh likhi ho, sath haal ki salary slips (ya karobar ke kaghzaat aur NTN).',
    },
    student_ties: {
      what: 'Students ke apne rishtay kam samjhe jate hain.',
      fix: 'College ya university se letter lein ke aap enrolled hain aur classes kab dobara shuru hongi.',
    },
    low_income: {
      what: 'Is safar ke hisaab se aamdani kam hai.',
      fix: 'Aamdani ka saboot dein (salary slips ya tax returns). Agar ghar wale kharcha de rahe hain to sponsor letter lagayein.',
    },
    no_travel: {
      what: 'Safar ki history na ho to officer ke paas dekhne ko kam hota hai.',
      fix: 'Aasaan mulkon (Turkey, UAE, Malaysia) ke safar se history banti hai. Purane passport, jin par visay lage hon, zaroor lagayein.',
    },
    past_refusal: {
      what: 'Pichla refusal zaroor check hoga.',
      fix: 'Hamesha sach batayein. Refusal letter mein wajah parhein aur cover letter mein dikhayein ke ab kya badla hai.',
    },
    weak_ties: {
      what: 'Pakistan se rishtay kam hon to wapsi par shak hota hai.',
      fix: 'Jaidad ke kaghzaat, FRC ya nikahnama, aur ghar mein aap ka intezar karti har cheez ka saboot dein.',
    },
    admission: {
      what: 'Abhi unconditional admission nahi hai.',
      fix: 'Sharait poori karke unconditional offer (ya CAS, I-20, CoE) lein, phir apply karein.',
    },
    english: { what: 'English test abhi nahi hua.', fix: 'University ka manga hua test dein aur wahi score application mein lagayein.' },
    job_offer: {
      what: 'Zyada tar work visas ke liye licensed sponsor ki job offer chahiye.',
      fix: 'Mulk ki official sponsor list wale employers dhoondein. Job offer ke liye kabhi agent ko paisa na dein.',
    },
    experience: { what: 'Work visa ke liye tajurba kam hai.', fix: 'Experience letters aur attested degrees jama karein, in ki bari ahmiyat hai.' },
  },
  notes: {
    sponsor_docs: 'Ghar wale kharcha de rahe hain: un ka sponsor letter, bank statement aur rishte ka saboot lagayein.',
    third_party: 'Ghar se bahar ka koi kharcha de raha hai. Embassy is ko zyada ghaur se dekhti hai: batayein woh kyun de rahe hain aur un ke paas itni raqam hai.',
    no_fixed_amount: 'Hamare paas is visa ki koi fixed raqam nahi, is liye raqam ke points nahi lagaye. Poore qiyam ka kharcha dikhayein.',
  },
  bands: { weak: 'Kamzor', fair: 'Theek', strong: 'Mazboot' },
  points: {
    x1_5: 'Zaroorat se dairh guna ya zyada', x1: 'Kam az kam zaroorat jitni', x0_6: 'Zaroorat ka kam az kam 60%', below: 'Is se kam',
    job_3plus: 'Naukri ya karobar, 3 saal se zyada', job_1to3: 'Naukri ya karobar, 1 se 3 saal', job_lt1: 'Naukri ya karobar, 1 saal se kam',
    ties_any: 'Pakistan mein ghar wale ya jaidad', ties_none: 'Dono nahi', exp_none: 'Abhi koi naukri ya karobar nahi',
    col_factor: 'Kya dekha jata hai', col_answer: 'Aap ka jawab', col_points: 'Points',
    basis_title: 'Yeh kis buniyad par hai',
    basis_text: 'Embassies visit aur study visa zyada tar inhi wajahon se refuse karti hain: raqam kam ho, wapsi par shak ho, ya safar ka maqsad saaf na ho. Points inhi qawaid ke mutabiq hain. 100 mein se: 70 ya zyada Mazboot, 45 se 69 Theek, 45 se kam Kamzor.',
    ties_each: 'Ghar wale aur jaidad, dono ke 5, 5 points.',
    scaled: 'Agar kisi visa ki raqam hamare paas nahi, to raqam ke points chhor kar baqi points ko 100 mein badal diya jata hai.',
  },
};

export const COPY: Record<Lang, CheckerCopy> = { en, ru };

/** Replaces {name} placeholders. */
export function fill(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);
}
