// Text for the public home page and its navbar.
// Every feature here exists in the app today. Check the README before adding a new claim.

export const SECTION_LINKS = [
    { label: "Features", href: "/#features" },
    { label: "University ecosystem", href: "/#ecosystem" },
    { label: "Getting started", href: "/#start" },
    { label: "FAQ", href: "/#faq" },
];

export const FEATURE_GROUPS = [
    {
        title: "People and their data",
        text: "Know whose data the university holds, and who may see it.",
        items: [
            {
                icon: "graduationCap",
                title: "Student Data Privacy",
                text: "Keep applicants, students, parents and alumni in one register, with each person's consents and requests together. Students under 18 are flagged for guardian consent.",
            },
            {
                icon: "users",
                title: "Faculty & Staff Data Protection",
                text: "Record what staff data is held, where and why. Add accounts by campus and department, and give each role only the permissions it needs.",
            },
        ],
    },
    {
        title: "Consent and transparency",
        text: "Ask clearly, record the answer and respect a change of mind.",
        items: [
            {
                icon: "consent",
                title: "Consent Management",
                text: "Students allow or refuse each purpose separately and can withdraw later. Every decision keeps its own record.",
            },
            {
                icon: "fileText",
                title: "Privacy Notices",
                text: "Start from a template, publish in English, Hindi and Marathi, and keep every earlier version.",
            },
            {
                icon: "database",
                title: "Data Processing Purpose Registry",
                text: "List why data is used, its legal basis, how long it is kept and which processors receive it. Common university purposes are ready to edit.",
            },
        ],
    },
    {
        title: "Rights and complaints",
        text: "Give every request a number, an owner and an answer.",
        items: [
            {
                icon: "userCheck",
                title: "Data Principal Rights",
                text: "Handle access, correction, erasure and portability requests, each with a reference number and a 30-day deadline.",
            },
            {
                icon: "chat",
                title: "Grievance Management",
                text: "Students raise a complaint and follow the replies. Serious cases can be escalated to a breach.",
            },
        ],
    },
    {
        title: "Oversight and evidence",
        text: "See risk early and show your work when someone asks.",
        items: [
            {
                icon: "shieldCheck",
                title: "Data Protection Officer Workspace",
                text: "The DPO reviews impact assessments before risky processing starts, then approves them or sends them back.",
            },
            {
                icon: "shieldAlert",
                title: "Data Breach Management",
                text: "Staff report incidents. Admins set the severity, name an owner and track the 72-hour window for informing the Data Protection Board.",
            },
            {
                icon: "clipboardCheck",
                title: "Audit & Compliance Tracking",
                text: "A checklist for each DPDP duty, a trail of who changed what, and 13 reports to download as PDF or CSV.",
            },
        ],
    },
];

export const ECOSYSTEM = [
    { icon: "building2", title: "Academic Departments", text: "Attendance, coursework and internal marks" },
    { icon: "bookOpen", title: "Faculty Members", text: "Service records, publications and contact details" },
    { icon: "graduationCap", title: "Students", text: "Admissions, exams, hostel and placements" },
    { icon: "briefcase", title: "Administrative Staff", text: "Fees, certificates and employee files" },
    { icon: "flask", title: "Research Departments", text: "Participant details, surveys and lab records" },
    { icon: "lock", title: "IT & Data Protection Team", text: "System access, security and risk reviews" },
];

export const START = [
    { title: "Add your campus", text: "Create your campuses, faculties, departments and offices, and invite the staff who work in each." },
    { title: "Write down your purposes", text: "Pick from common ones like admissions, exams, hostel and placements, then edit them to match your rules." },
    { title: "Bring in your students", text: "Upload each batch from your admissions or ERP system as a spreadsheet. Every row is checked first." },
    { title: "Let students choose", text: "Publish your notices. Students give or refuse consent when they sign in." },
];

export const FAQ = [
    {
        q: "Is this only for big universities?",
        a: "No. A single college with one campus uses the same steps as a university with many. You add only the departments you have.",
    },
    {
        q: "What happens with students under 18?",
        a: "Mark them as under 18 when you add or import them. KAVACH flags that a guardian's consent is needed, and lets you mark purposes that must not be used for children.",
    },
    {
        q: "Does it connect to our ERP or student portal by itself?",
        a: "No system is connected automatically. You can import students from a spreadsheet, and an administrator can set up data connectors for the sources you choose.",
    },
    {
        q: "Does it work in Indian languages?",
        a: "Yes. Notices can be published in English, Hindi and Marathi, and the screens can be machine-translated into other Indian languages from the language menu.",
    },
    {
        q: "Does using KAVACH make us compliant?",
        a: "No tool can promise that. KAVACH keeps your records and deadlines in order. Check your duties against official MeitY notifications and regulator directions, and take legal advice where needed.",
    },
];
