// GET /api/Auth/me does not send the user's permissions, and GET /api/Roles/my-permissions/grouped
// sends only the display names ("User & Role Management" / "View Users"), not the system names
// ("Users.View") that the menu and the pages check. This table (copied from the backend DataSeeder)
// turns one into the other. A permission that is not listed here is ignored.
const SYSTEM_NAMES = new Map([
    ["User & Role Management::View Users", "Users.View"],
    ["User & Role Management::Add New User", "Users.Create"],
    ["User & Role Management::Edit User Status", "Users.Edit"],
    ["User & Role Management::Manage Roles & Permissions", "Roles.Manage"],
    ["DPIA Management::View DPIA Records", "DPIA.View"],
    ["DPIA Management::Create New DPIA", "DPIA.Create"],
    ["DPIA Management::Approve / Reject DPIA", "DPIA.Approve"],
    ["Privacy Requests::View Requests", "PrivacyRequest.View"],
    ["Privacy Requests::Resolve Requests", "PrivacyRequest.Resolve"],
    ["Privacy Requests::Manage Requests", "PrivacyRequest.Manage"],
    ["Privacy Requests::Create Own Requests", "PrivacyRequest.CreatePublic"],
    ["Privacy Requests::Read Own Requests", "PrivacyRequest.ReadPublic"],
    ["Consent Management::View Consent Records", "Consent.View"],
    ["Consent Management::Manage Consent Records", "Consent.Manage"],
    ["Consent Management::Read Own Consents", "Consent.ReadPublic"],
    ["Consent Management::Give or Withdraw Consent", "Consent.CreatePublic"],
    ["Data Inventory::View Inventory", "DataInventory.View"],
    ["Data Inventory::Manage Inventory", "DataInventory.Manage"],
    ["Grievance Management::View Grievances", "Grievances.View"],
    ["Grievance Management::Manage Grievances", "Grievances.Manage"],
    ["Breach Management::View Breaches", "Breaches.View"],
    ["Breach Management::Manage Breaches", "Breaches.Manage"],
    ["Campaign Management::View Campaigns", "Campaigns.View"],
    ["Campaign Management::Create Campaigns", "Campaigns.Create"],
    ["Audit Management::Audit View", "Audit.View"],
    ["Audit Management::Audit Manage", "Audit.Manage"],
    ["Notice Template::Notice Template View", "NoticeTemplates.View"],
    ["Notice Template::Notice Template Manage", "NoticeTemplates.Manage"],
    ["Notice Template::Read Public Notices", "Notice.ReadPublic"],
    ["Rules and Acts::Manage Rules", "Rules.Manage"],
    ["Notices::View Notices", "Notices.View"],
    ["Notices::Create Notices", "Notices.Create"],
    ["Notices::Update Notices", "Notices.Update"],
    ["Notices::Publish Notices", "Notices.Publish"],
    ["Organization::Organization View", "OrgUnit.View"],
    ["Organization::Organization Manage", "OrgUnit.Manage"],
    ["Retention Policy Management::View Retention Policies", "RetentionPolicy.View"],
    ["Retention Policy Management::Manage Retention Policies", "RetentionPolicy.Manage"],
    ["Data Principal::View Data Principals", "DataPrincipal.View"],
    ["Data Principal::Manage Data Principals", "DataPrincipal.Manage"],
    ["Privacy Training & Awareness::View Training Courses", "Training.View"],
    ["Privacy Training & Awareness::Manage Training Courses", "Training.Manage"],
    ["Bulk Import::View Imports", "Import.View"],
    ["Bulk Import::Manage Imports", "Import.Manage"],
]);

// The exact display names of the Vendor permissions are not known here, so they are read by their wording,
// for example "Vendor Governance" / "Approve Vendors" -> "Vendor.Approve".
function vendorName(moduleName, actionName) {
    if (!/vendor|third[\s-]*party/i.test(`${moduleName} ${actionName}`)) return null;
    if (/off[\s-]*board/i.test(actionName)) return "Vendor.Offboard";
    if (/approv|review/i.test(actionName)) return "Vendor.Approve";
    if (/manage|create|add|edit|update/i.test(actionName)) return "Vendor.Manage";
    return /view|read/i.test(actionName) ? "Vendor.View" : null;
}

export function toSystemName(moduleName, actionName) {
    const module = String(moduleName ?? "").trim();
    const action = String(actionName ?? "").trim();
    return SYSTEM_NAMES.get(`${module}::${action}`) ?? vendorName(module, action);
}
