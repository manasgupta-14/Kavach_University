// University presets. Kavach is set up for universities and colleges only, so forms offer
// these as starting points. Every preset can be edited before it is saved, and nothing here
// is sent to the backend unless an admin chooses it.
//
// Retention periods and legal bases are examples, not legal advice. Check them against the
// university's ordinances, regulator directions and your legal team before you publish.

export const INSTITUTION = {
    kind: "University",
    tagline: "DPDP compliance for universities and colleges",
    emailPlaceholder: "name@university.ac.in",
};

// Processing purposes most universities need. Codes are lowercase with underscores, as the API expects.
export const PURPOSE_PRESETS = [
    {
        code: "admissions",
        name: "Admissions & enrolment",
        description: "We use the details and documents in your application to check eligibility, run counselling and seat allotment, and complete your enrolment.",
        legalBasis: "Consent (Sec 6)",
        risk: "Medium risk",
        retention: { value: "1", unit: "years" },
        mandatory: true,
    },
    {
        code: "academic_records",
        name: "Academic records & examinations",
        description: "We use your enrolment details, attendance and marks to conduct examinations, publish results and issue grade cards, transcripts and your degree.",
        legalBasis: "Consent (Sec 6)",
        risk: "Medium risk",
        retention: { value: "50", unit: "years" },
        mandatory: true,
    },
    {
        code: "fees_scholarships",
        name: "Fees, scholarships & refunds",
        description: "We use your payment, bank and family income details to collect fees, process scholarships and fee waivers, and pay refunds.",
        legalBasis: "Consent (Sec 6)",
        risk: "High risk",
        retention: { value: "8", unit: "years" },
        mandatory: true,
    },
    {
        code: "learning_platform",
        name: "Attendance & learning platform (LMS)",
        description: "We record your attendance and use the learning platform to share course material, collect assignments and give you feedback.",
        legalBasis: "Consent (Sec 6)",
        risk: "Low risk",
        retention: { value: "2", unit: "years" },
        mandatory: true,
    },
    {
        code: "hostel_mess",
        name: "Hostel & mess allotment",
        description: "We use your details, guardian contacts and room preferences to allot hostel rooms, run the mess and contact your guardian in an emergency.",
        legalBasis: "Consent (Sec 6)",
        risk: "Medium risk",
        retention: { value: "1", unit: "years" },
        mandatory: false,
    },
    {
        code: "health_centre",
        name: "Campus health centre",
        description: "The campus health centre keeps your medical history and visit notes so it can treat you and act quickly in an emergency.",
        legalBasis: "Consent (Sec 6)",
        risk: "High risk",
        retention: { value: "3", unit: "years" },
        mandatory: false,
    },
    {
        code: "campus_security_cctv",
        name: "Campus security & CCTV",
        description: "CCTV cameras in common areas and ID checks at the gates keep students, staff and visitors safe on campus.",
        legalBasis: "Legitimate use (Sec 7)",
        risk: "Medium risk",
        retention: { value: "30", unit: "days" },
        mandatory: true,
    },
    {
        code: "library",
        name: "Library membership",
        description: "The library uses your name, enrolment number and borrowing history to issue books and give you access to e-resources.",
        legalBasis: "Consent (Sec 6)",
        risk: "Low risk",
        retention: { value: "1", unit: "years" },
        mandatory: false,
    },
    {
        code: "placements",
        name: "Placements & internships",
        description: "With your consent, the placement cell shares your CV, marks and contact details with recruiters who visit the campus.",
        legalBasis: "Consent (Sec 6)",
        risk: "Medium risk",
        retention: { value: "2", unit: "years" },
        mandatory: false,
    },
    {
        code: "parent_communication",
        name: "Updates to parents & guardians",
        description: "We send your attendance, results and fee reminders to the parent or guardian you name.",
        legalBasis: "Consent (Sec 6)",
        risk: "Low risk",
        retention: { value: "1", unit: "years" },
        mandatory: false,
    },
    {
        code: "photos_publicity",
        name: "Photos & videos in university media",
        description: "We may use photos and videos of campus events in which you appear on the university website, social media and brochures.",
        legalBasis: "Consent (Sec 6)",
        risk: "Low risk",
        retention: { value: "3", unit: "years" },
        mandatory: false,
        prohibitedForChildren: true,
    },
    {
        code: "alumni_relations",
        name: "Alumni relations",
        description: "After you graduate, we keep your contact details to invite you to alumni events, share news and ask for feedback.",
        legalBasis: "Consent (Sec 6)",
        risk: "Low risk",
        retention: { value: "5", unit: "years" },
        mandatory: false,
        lapses: true,
    },
    {
        code: "regulatory_reporting",
        name: "Regulatory reporting (UGC, AISHE, NAAC, NIRF)",
        description: "We share the student and staff figures that regulators and accreditation bodies require by law or as a condition of recognition.",
        legalBasis: "Legitimate use (Sec 7)",
        risk: "Low risk",
        retention: { value: "8", unit: "years" },
        mandatory: true,
    },
];

// Data categories for the data inventory. Shown as suggestions; any other text still works.
export const DATA_CATEGORIES = [
    "Identity & contact details",
    "Parent / guardian details",
    "Government IDs (Aadhaar, ABC / APAAR ID)",
    "Admission documents",
    "Academic records",
    "Attendance",
    "Examinations & results",
    "Fee & payment details",
    "Scholarship & family income",
    "Hostel & mess",
    "Health centre records",
    "Disability & accommodation records",
    "CCTV footage",
    "Library records",
    "Placement records",
    "Alumni records",
    "Faculty & staff HR records",
    "Research participant data",
];

// Starting entries for the Rules & Acts library. Titles and types only; add the official link yourself.
export const RULE_PRESETS = [
    { title: "Digital Personal Data Protection Act, 2023", category: "DPDP_Act", description: "India's data protection law. Applies to every university that handles personal data in digital form." },
    { title: "Digital Personal Data Protection Rules, 2025", category: "DPDP_Rules", description: "Rules under the DPDP Act: notices, consent, children's data, security, breach reporting and timelines. Check the exemptions for educational institutions." },
    { title: "UGC regulations applicable to the university", category: "Sector_Regulation", description: "University Grants Commission regulations on admissions, degrees, records and student grievances." },
    { title: "AICTE Approval Process Handbook", category: "Sector_Regulation", description: "For technical programmes: data the university must keep and submit to AICTE." },
    { title: "NAAC, NIRF and AISHE data submissions", category: "Sector_Regulation", description: "Student and staff data shared for accreditation, rankings and the All India Survey on Higher Education." },
    { title: "Academic Bank of Credits and APAAR ID", category: "Sector_Regulation", description: "How students' academic credits and APAAR IDs are created, stored and shared." },
    { title: "Right to Information Act, 2005", category: "Other", description: "For public universities: requests for information, and the exemption for personal information." },
    { title: "IT Act, 2000 and CERT-In directions", category: "Other", description: "Reasonable security practices, and reporting cyber incidents to CERT-In." },
    { title: "University records retention policy", category: "Internal_Policy", description: "How long each kind of student, staff and research record is kept, and how it is destroyed." },
    { title: "IT acceptable use and student code of conduct", category: "Internal_Policy", description: "How students and staff may use campus systems, email and student data." },
];
