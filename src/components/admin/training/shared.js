import { publishCourse } from "../../../api/training.js";
import { confirmAction } from "../../shared/confirm.js";

export const audienceText = (c, roles = []) => {
    if (c.targetAudience === "Role") return `Role: ${roles.find((r) => r.id?.toLowerCase() === c.targetRoleId?.toLowerCase())?.name || "Specific role"}`;
    if (c.targetAudience === "Department") return `Department: ${c.targetDepartment}`;
    return "All employees";
};

// The server stores UTC but may send it without a zone.
export const day = (v) => (v ? new Date(/Z|[+-]\d\d:\d\d$/.test(v) ? v : `${v}Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "—");

// Returns null when cancelled.
export async function confirmPublish(course) {
    if (!course.contentBody?.trim() && !course.contentUrl?.trim()) return { ok: false, error: "Add training content or a content URL before publishing." };
    const yes = await confirmAction({ title: "Publish this course?", message: `"${course.title}" (v${course.version}) will be published. Published courses cannot be edited.`, confirmLabel: "Publish" });
    return yes ? publishCourse(course.trainingCourseId) : null;
}
