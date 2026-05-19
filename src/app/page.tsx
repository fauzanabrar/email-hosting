import { redirect } from "next/navigation";

export default function Home() {
    const defaultTags = (process.env.MANAGED_INBOXES || "sales").split(",");
    const defaultTag = defaultTags[0]?.trim().toLowerCase() || "sales";
    redirect(`/inbox/${defaultTag}`);
}
